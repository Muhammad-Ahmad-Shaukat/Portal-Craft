import crypto from "node:crypto";
import { HttpError } from "./storefront.server";

/**
 * Error handling for the merchant APIs (Orders API and Fields API).
 *
 * Every reply carries an X-Request-Id header. Every error reply has the same JSON shape:
 *   { "error": "Readable message", "code": "machine_code", "request_id": "req_…", "fields"?: … }
 * so the merchant's system can act on `code`, show `error`, and quote `request_id` to support.
 * Temporary problems (limits, Shopify busy, database busy) are 429/502/503 with Retry-After,
 * and are always safe to retry: sending the same order id again never makes a duplicate.
 */

export type ApiErrorCode =
  | "missing_api_key"
  | "invalid_api_key"
  | "missing_shop"
  | "shop_mismatch"
  | "plan_required"
  | "store_not_connected"
  | "rate_limited"
  | "daily_limit_reached"
  | "method_not_allowed"
  | "unsupported_media_type"
  | "payload_too_large"
  | "invalid_json"
  | "invalid_body"
  | "too_many_orders"
  | "no_orders"
  | "missing_order_type"
  | "orders_api_off"
  | "order_type_off"
  | "validation_failed"
  | "duplicate_ids"
  | "storage_full"
  | "missing_id"
  | "not_found"
  | "no_fields_defined"
  | "nothing_to_save"
  | "shopify_busy"
  | "shopify_unavailable"
  | "service_unavailable"
  | "internal_error";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: ApiErrorCode,
    message: string,
    public extra: {
      fields?: unknown;
      headers?: Record<string, string>;
      data?: Record<string, unknown>;
    } = {},
  ) {
    super(message);
  }
}

/** Uses the caller's X-Request-Id when it looks safe, otherwise makes one */
export function requestIdFor(request: Request) {
  const given = (request.headers.get("x-request-id") || "").trim();
  return /^[A-Za-z0-9._-]{8,64}$/.test(given)
    ? given
    : `req_${crypto.randomBytes(9).toString("base64url")}`;
}

const json = (status: number, data: unknown, headers: Record<string, string>) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });

/** Seconds until the next whole minute / UTC midnight (for Retry-After) */
export const secondsToNextMinute = (now = new Date()) =>
  Math.max(1, 60 - now.getUTCSeconds());
export const secondsToMidnightUtc = (now = new Date()) => {
  const next = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
  );
  return Math.max(1, Math.ceil((next - now.getTime()) / 1000));
};

/** Turns any thrown value into a known API error (Shopify and database problems included) */
export function classify(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  if (e instanceof HttpError) {
    const code: ApiErrorCode =
      e.status === 404
        ? "not_found"
        : e.status === 409
          ? "storage_full"
          : e.status === 502
            ? "shopify_unavailable"
            : e.status >= 500
              ? "internal_error"
              : "invalid_body";
    return new ApiError(e.status, code, e.message);
  }
  const err = e as any;
  const name = String(err?.name ?? "");
  const message = String(err?.message ?? "");
  const prismaCode = String(err?.code ?? "");

  // Database: can't connect, connection pool busy, timed out
  if (
    name === "PrismaClientInitializationError" ||
    /^P10\d\d$/.test(prismaCode) ||
    prismaCode === "P2024" ||
    prismaCode === "P2034"
  ) {
    return new ApiError(
      503,
      "service_unavailable",
      "We're briefly unable to save or read data. Please retry in a few seconds.",
      {
        headers: { "Retry-After": "5" },
      },
    );
  }
  // Shopify: the store's API budget is used up for a moment
  if (/throttl/i.test(message) || err?.response?.code === 429) {
    return new ApiError(
      503,
      "shopify_busy",
      "Shopify is busy for this store right now. Please retry in a few seconds.",
      {
        headers: { "Retry-After": "2" },
      },
    );
  }
  // Shopify: the app was removed or its access was revoked
  if (
    name === "SessionNotFoundError" ||
    err?.response?.code === 401 ||
    /invalid api key or access token|session not found|could not find a session/i.test(
      message,
    )
  ) {
    return new ApiError(
      403,
      "store_not_connected",
      "AccountCraft isn't connected to this store any more. Open the app from the Shopify admin to reconnect it.",
    );
  }
  // Shopify: network or server problem
  if (
    /^Http(Request|Retriable|Internal|Max)/.test(name) ||
    name === "GraphqlQueryError" ||
    /fetch failed|ECONNRESET|ETIMEDOUT|socket hang up/i.test(message)
  ) {
    return new ApiError(
      502,
      "shopify_unavailable",
      "We couldn't reach Shopify. Please retry in a few seconds.",
      {
        headers: { "Retry-After": "5" },
      },
    );
  }
  return new ApiError(
    500,
    "internal_error",
    "Something went wrong on our side. Please retry; if it keeps happening, contact support with the request_id.",
  );
}

/** JSON error reply in the standard shape */
export function errorReply(
  err: ApiError,
  requestId: string,
  headers: Record<string, string> = {},
) {
  return json(
    err.status,
    {
      error: err.message,
      code: err.code,
      request_id: requestId,
      ...(err.extra.fields !== undefined ? { fields: err.extra.fields } : {}),
      ...(err.extra.data ?? {}),
    },
    { ...headers, ...(err.extra.headers ?? {}), "X-Request-Id": requestId },
  );
}

/**
 * Runs one API request: gives it a request id, turns every failure into a clean JSON error,
 * and logs unexpected ones (one line, with the request id and store, never the API key or body).
 */
export async function runApi(
  request: Request,
  api: string,
  fn: (ctx: {
    requestId: string;
    setShop: (shop: string) => void;
    /** Headers sent on every reply from here on, errors included (e.g. rate limit counters) */
    headers: Record<string, string>;
  }) => Promise<{ status: number; data: unknown }>,
): Promise<Response> {
  const requestId = requestIdFor(request);
  let shop = "";
  const headers: Record<string, string> = {};
  const started = Date.now();
  try {
    const r = await fn({ requestId, setShop: (s) => (shop = s), headers });
    return json(r.status, r.data, { ...headers, "X-Request-Id": requestId });
  } catch (e) {
    // A ready reply thrown from deep inside (kept for older helpers)
    if (e instanceof Response) {
      const headers = new Headers(e.headers);
      headers.set("X-Request-Id", requestId);
      return new Response(e.body, { status: e.status, headers });
    }
    const err = classify(e);
    if (err.status >= 500) {
      console.error(
        JSON.stringify({
          level: "error",
          api,
          request_id: requestId,
          shop: shop || undefined,
          method: request.method,
          code: err.code,
          ms: Date.now() - started,
          error: String((e as any)?.stack ?? (e as any)?.message ?? e).slice(
            0,
            2000,
          ),
        }),
      );
    }
    return errorReply(err, requestId, headers);
  }
}

/** Reads a JSON request body safely: size limit, content type, valid JSON object */
export async function readJsonBody(request: Request, maxBytes: number) {
  const type = (request.headers.get("content-type") || "").toLowerCase();
  if (type && !type.includes("application/json") && !type.includes("+json")) {
    throw new ApiError(
      415,
      "unsupported_media_type",
      "Send the body as JSON with the header Content-Type: application/json.",
    );
  }
  const declared = Number(request.headers.get("content-length") || 0);
  const tooLarge = () =>
    new ApiError(
      413,
      "payload_too_large",
      `Request too large (max ${maxBytes.toLocaleString("en")} bytes). Send fewer orders per request.`,
    );
  if (declared > maxBytes) throw tooLarge();
  const text = await request.text();
  if (Buffer.byteLength(text, "utf8") > maxBytes) throw tooLarge();
  if (!text.trim())
    throw new ApiError(
      400,
      "invalid_body",
      "The request body is empty. Send a JSON object.",
    );
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch (e: any) {
    throw new ApiError(
      400,
      "invalid_json",
      `The body isn't valid JSON (${String(e?.message ?? "parse error").slice(0, 120)}).`,
    );
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(
      400,
      "invalid_body",
      'The body must be a JSON object, like { ... } or { "orders": [ ... ] }.',
    );
  }
  return body as Record<string, any>;
}
