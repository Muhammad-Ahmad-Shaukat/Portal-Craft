// Account deletion (Advance plan): shared between the admin screen and the server. No server-only imports.

export type DeletionMode = "review" | "automatic";

export interface DeletionSettings {
  enabled: boolean;
  /** review: the merchant approves each request; automatic: Shopify starts erasing right away */
  mode: DeletionMode;
  /** Don't accept a request while the customer has an order that isn't fulfilled yet */
  blockOpenOrders: boolean;
  /** Even in automatic mode, B2B (company) customers wait for the merchant */
  reviewB2b: boolean;
  /** B2B (company) customers don't see "Delete account" at all */
  hideB2b: boolean;
  /** Optional extra text shown above the delete button, e.g. what the store keeps */
  message: string;
}

export const DEFAULT_DELETION_SETTINGS: DeletionSettings = {
  enabled: false,
  mode: "review",
  blockOpenOrders: true,
  reviewB2b: true,
  hideB2b: false,
  message: "",
};

export const DELETION_LIMITS = {
  message: 500,
  reason: 40,
  /** Requests a customer can send per hour (a real customer needs one) */
  perHour: 3,
};

/** Optional "Why are you leaving?" answers. English is the key; the Profile block translates them. */
export const DELETION_REASONS = [
  "I don't shop here any more",
  "I have another account",
  "Privacy concerns",
  "Too many emails",
  "Other",
] as const;

/** pending: waiting for the merchant · erasing: sent to Shopify · declined · cancelled · failed */
export type DeletionStatus =
  "pending" | "erasing" | "declined" | "cancelled" | "failed";

export function cleanDeletionSettings(input: unknown): DeletionSettings {
  const o = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  return {
    enabled: o.enabled === true,
    mode: o.mode === "automatic" ? "automatic" : "review",
    blockOpenOrders: o.blockOpenOrders !== false,
    reviewB2b: o.reviewB2b !== false,
    hideB2b: o.hideB2b === true,
    message:
      typeof o.message === "string"
        ? o.message.trim().slice(0, DELETION_LIMITS.message)
        : "",
  };
}

/** Only known reasons are kept; anything else is dropped */
export function cleanReason(input: unknown): string {
  return typeof input === "string" &&
    (DELETION_REASONS as readonly string[]).includes(input)
    ? input
    : "";
}

/**
 * Shopify's fulfillment statuses that mean an order is still on its way to the customer.
 * Erasing the customer then could leave the store unable to contact them about it.
 */
export const OPEN_FULFILLMENT = new Set([
  "UNFULFILLED",
  "PARTIALLY_FULFILLED",
  "IN_PROGRESS",
  "ON_HOLD",
  "OPEN",
  "PENDING_FULFILLMENT",
  "SCHEDULED",
  "REQUEST_DECLINED",
]);
