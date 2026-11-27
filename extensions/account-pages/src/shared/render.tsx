import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useCallback, useEffect, useReducer, useState } from "preact/hooks";
import { api, humanize, money, niceDate } from "./api";

/** Every "AccountCraft page N" extension calls this with its own N. */
export function renderSlot(slot: number) {
  render(<App slot={slot} />, document.body);
}

// ---------------------------------------------------------------- types

type Block = { id: string; type: string; settings: Record<string, any> };
type AcctPage = { id: string; title: string; blocks: Block[] };
type PageLink = { slot: number; title: string };
type SlotResponse = {
  slot: number;
  /** ok = show it, unset = no page uses this menu link, hidden = page switched off, plan = over plan limit */
  status: "ok" | "unset" | "hidden" | "plan";
  page: AcctPage | null;
  links: PageLink[];
  poweredBy: boolean;
};

type Order = {
  id: string;
  name: string;
  createdAt: string;
  cancelled: boolean;
  financialStatus: string;
  fulfillmentStatus: string;
  statusPageUrl: string;
  total: { amount: string; currencyCode: string } | null;
  items: { title: string; quantity: number; image: string | null }[];
  shipments: { status: string; date: string; tracking: { company: string | null; number: string | null; url: string | null }[] }[];
  shippingAddress: Record<string, string> | null;
  editableUntil: string | null;
  canCancel: boolean;
  canEditAddress: boolean;
  invoiceUrl: string;
};

// ---------------------------------------------------------------- navigation

/** Each menu link is its own extension with the handle "account-page-N" */
const goToSlot = (slot: number) => navigation.navigate(`extension://account-page-${slot}`);

// ---------------------------------------------------------------- data hook

function useData<T>(path: string | null) {
  const [state, setState] = useState<{ loading: boolean; data: T | null; error: string | null }>({
    loading: Boolean(path),
    data: null,
    error: null,
  });
  const load = useCallback(async () => {
    if (!path) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await api<T>(path);
      setState({ loading: false, data, error: null });
    } catch (e: any) {
      setState({ loading: false, data: null, error: e?.message || "Couldn't load this right now." });
    }
  }, [path]);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

// ---------------------------------------------------------------- app

/** Shown when a menu link has no page yet: a short message for customers plus a hint for the store owner. */
function NotAvailable({ heading, message, ownerHint }: { heading: string; message: string; ownerHint: string }) {
  return (
    <s-page heading={heading}>
      <s-section>
        <s-stack direction="block" gap="base">
          <s-paragraph>{message}</s-paragraph>
          <s-banner tone="info" heading="Note for the store owner">
            <s-paragraph>{ownerHint}</s-paragraph>
          </s-banner>
        </s-stack>
      </s-section>
    </s-page>
  );
}

function App({ slot }: { slot: number }) {
  const { loading, data, error, reload } = useData<SlotResponse>(`/api/account?slot=${slot}`);

  if (loading) {
    return (
      <s-page heading="Loading…">
        <s-section>
          <s-skeleton-paragraph />
          <s-skeleton-paragraph />
        </s-section>
      </s-page>
    );
  }
  if (error || !data) {
    return (
      <s-page heading="Something went wrong">
        <s-banner tone="critical" heading="We couldn't load this page">
          <s-paragraph>{error}</s-paragraph>
          <s-button onClick={reload}>Try again</s-button>
        </s-banner>
      </s-page>
    );
  }

  if (data.status === "unset" || !data.page) {
    return (
      <NotAvailable
        heading="Page not set up"
        message="This page hasn't been set up yet. Please check back soon."
        ownerHint={`This menu item (AccountCraft page ${slot}) has no page. In the AccountCraft app, open Account pages and click “Sync menu now” — your menu will then only show your live pages.`}
      />
    );
  }
  // Hidden or over the plan limit: customers only see a neutral message (the reason is shown in the app's admin)
  if (data.status === "hidden" || data.status === "plan") {
    return (
      <s-page heading={data.page.title}>
        <s-section>
          <s-paragraph>This page isn't available right now. Please check back later.</s-paragraph>
        </s-section>
      </s-page>
    );
  }

  const page = data.page;
  return (
    <s-page heading={page.title}>
      <s-stack direction="block" gap="base">
        {page.blocks.length === 0 ? (
          <s-section>
            <s-paragraph color="subdued">This page is empty for now.</s-paragraph>
          </s-section>
        ) : null}

        {page.blocks.map((b) => (
          <BlockView key={b.id} block={b} links={data.links} slot={slot} />
        ))}

        {data.poweredBy ? (
          <s-text color="subdued" type="small">
            Powered by AccountCraft
          </s-text>
        ) : null}
      </s-stack>
    </s-page>
  );
}

// ---------------------------------------------------------------- blocks

function BlockView({ block, links, slot }: { block: Block; links: PageLink[]; slot: number }) {
  const s = block.settings || {};
  switch (block.type) {
    case "heading":
      return <s-heading>{s.text}</s-heading>;
    case "text":
      return <s-paragraph>{s.text}</s-paragraph>;
    case "image":
      return s.url ? <s-image src={s.url} alt={s.alt || ""} borderRadius="base" inlineSize="fill" /> : null;
    case "button":
      return s.url ? (
        <s-stack direction="inline">
          <s-button href={s.url} variant={s.style === "secondary" ? "secondary" : "primary"}>
            {s.label || "Open"}
          </s-button>
        </s-stack>
      ) : null;
    case "banner":
      return (
        <s-banner heading={s.title || undefined} tone={s.tone === "success" ? "success" : s.tone === "warning" ? "warning" : "info"}>
          {s.text ? <s-paragraph>{s.text}</s-paragraph> : null}
        </s-banner>
      );
    case "divider":
      return <s-divider />;
    case "faq":
      return (
        <s-section heading={s.title || undefined}>
          <s-stack direction="block" gap="small">
            {(s.items || [])
              .filter((it: any) => it?.q)
              .map((it: any, i: number) => (
                <s-details key={i}>
                  <s-summary>{it.q}</s-summary>
                  <s-paragraph>{it.a}</s-paragraph>
                </s-details>
              ))}
          </s-stack>
        </s-section>
      );
    case "contact":
      return (
        <s-section heading={s.title || undefined}>
          <s-stack direction="block" gap="small-200">
            {s.email ? (
              <s-text>
                Email: <s-link href={`mailto:${s.email}`}>{s.email}</s-link>
              </s-text>
            ) : null}
            {s.phone ? (
              <s-text>
                Phone: <s-link href={`tel:${String(s.phone).replace(/\s/g, "")}`}>{s.phone}</s-link>
              </s-text>
            ) : null}
            {s.hours ? <s-text color="subdued">Hours: {s.hours}</s-text> : null}
          </s-stack>
        </s-section>
      );
    case "page_links": {
      const others = links.filter((p) => p.slot !== slot);
      if (!others.length) return null;
      return (
        <s-section heading={s.title || undefined}>
          <s-stack direction="inline" gap="small">
            {others.map((p) => (
              <s-button key={p.slot} variant="secondary" onClick={() => goToSlot(p.slot)}>
                {p.title}
              </s-button>
            ))}
          </s-stack>
        </s-section>
      );
    }
    case "order_tracking":
      return <OrderTracking title={s.title} count={Number(s.count) || 5} />;
    case "invoices":
      return <Invoices title={s.title} count={Number(s.count) || 10} />;
    case "order_changes":
      return <OrderChanges title={s.title} intro={s.intro} />;
    case "deals":
      return <Deals title={s.title} empty={s.empty} />;
    case "wishlist":
      return <Wishlist title={s.title} empty={s.empty} />;
    case "request_form":
      return <RequestForm title={s.title} intro={s.intro} kinds={s.kinds || "all"} />;
    default:
      return null;
  }
}

// ---------------------------------------------------------------- shared bits

function Loading() {
  return <s-skeleton-paragraph />;
}

function ErrorNote({ error, retry }: { error: string; retry?: () => void }) {
  return (
    <s-banner tone="warning">
      <s-paragraph>{error}</s-paragraph>
      {retry ? <s-button onClick={retry}>Try again</s-button> : null}
    </s-banner>
  );
}

function Card({ children }: { children: preact.ComponentChildren }) {
  return (
    <s-box border="base" borderRadius="base" padding="base">
      {children}
    </s-box>
  );
}

// ---------------------------------------------------------------- order tracking

function shipmentLabel(o: Order) {
  if (o.cancelled) return "Cancelled";
  const last = o.shipments[0];
  if (last?.status) return humanize(last.status);
  return humanize(o.fulfillmentStatus) || "Processing";
}

function OrderTracking({ title, count }: { title?: string; count: number }) {
  const { loading, data, error, reload } = useData<{ orders: Order[] }>(`/api/orders?count=${count}`);
  return (
    <s-section heading={title || undefined}>
      {loading ? <Loading /> : null}
      {error ? <ErrorNote error={error} retry={reload} /> : null}
      {data && !data.orders.length ? <s-paragraph color="subdued">You haven't placed any orders yet.</s-paragraph> : null}
      <s-stack direction="block" gap="base">
        {data?.orders.map((o) => {
          const tracking = o.shipments.flatMap((sh) => sh.tracking).filter((t) => t.url || t.number);
          return (
            <Card key={o.id}>
              <s-stack direction="block" gap="small">
                <s-stack direction="inline" justifyContent="space-between" alignItems="center" gap="small">
                  <s-stack direction="block" gap="none">
                    <s-text type="strong">Order {o.name}</s-text>
                    <s-text color="subdued">
                      {niceDate(o.createdAt)} · {o.items.reduce((n, i) => n + i.quantity, 0)} item(s)
                    </s-text>
                  </s-stack>
                  <s-badge tone={o.cancelled ? "critical" : "auto"}>{shipmentLabel(o)}</s-badge>
                </s-stack>
                {tracking.length ? (
                  <s-stack direction="inline" gap="small">
                    {tracking.map((t, i) =>
                      t.url ? (
                        <s-button key={i} href={t.url} target="_blank" variant="primary">
                          Track {t.company ? `with ${t.company}` : "parcel"}
                        </s-button>
                      ) : (
                        <s-text key={i} color="subdued">
                          {t.company ?? "Tracking"}: {t.number}
                        </s-text>
                      ),
                    )}
                  </s-stack>
                ) : !o.cancelled ? (
                  <s-text color="subdued">We'll add tracking details as soon as your order ships.</s-text>
                ) : null}
                {o.statusPageUrl ? (
                  <s-link href={o.statusPageUrl}>View order details</s-link>
                ) : null}
              </s-stack>
            </Card>
          );
        })}
      </s-stack>
    </s-section>
  );
}

// ---------------------------------------------------------------- invoices

function Invoices({ title, count }: { title?: string; count: number }) {
  const { loading, data, error, reload } = useData<{ orders: Order[] }>(`/api/orders?count=${count}`);
  return (
    <s-section heading={title || undefined}>
      {loading ? <Loading /> : null}
      {error ? <ErrorNote error={error} retry={reload} /> : null}
      {data && !data.orders.length ? <s-paragraph color="subdued">Invoices will appear here after your first order.</s-paragraph> : null}
      <s-stack direction="block" gap="none">
        {data?.orders.map((o, i) => (
          <s-stack key={o.id} direction="block" gap="none">
            {i ? <s-divider /> : null}
            <s-box paddingBlock="small">
              <s-stack direction="inline" justifyContent="space-between" alignItems="center" gap="small">
                <s-stack direction="block" gap="none">
                  <s-text type="strong">Order {o.name}</s-text>
                  <s-text color="subdued">
                    {niceDate(o.createdAt)} · {money(o.total)}
                    {o.cancelled ? " · Cancelled" : ""}
                  </s-text>
                </s-stack>
                <s-button href={o.invoiceUrl} target="_blank" variant="secondary">
                  View invoice
                </s-button>
              </s-stack>
            </s-box>
          </s-stack>
        ))}
      </s-stack>
    </s-section>
  );
}

// ---------------------------------------------------------------- order changes

function minutesLeft(iso: string | null) {
  if (!iso) return 0;
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 60000));
}

function timeLeftLabel(mins: number) {
  if (mins >= 120) return `${Math.floor(mins / 60)} hours left to make changes`;
  if (mins >= 60) return `1 hour ${mins - 60 ? `${mins - 60} min ` : ""}left to make changes`;
  return `${mins} min left to make changes`; // "min" reads fine for 1 and many
}

function OrderChanges({ title, intro }: { title?: string; intro?: string }) {
  const { loading, data, error, reload } = useData<{ orders: Order[]; windowMinutes: number; refundOnCancel: boolean }>(
    "/api/orders?count=10",
  );
  const [, tick] = useReducer((n: number) => n + 1, 0);
  const [mode, setMode] = useState<{ id: string; kind: "cancel" | "address" } | null>(null);
  const [done, setDone] = useState<string | null>(null);

  // refresh countdowns every 30s
  useEffect(() => {
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, []);

  const editable = (data?.orders ?? []).filter((o) => (o.canCancel || o.canEditAddress) && minutesLeft(o.editableUntil) > 0);

  return (
    <s-section heading={title || undefined}>
      <s-stack direction="block" gap="base">
        {intro ? <s-paragraph>{intro}</s-paragraph> : null}
        {done ? (
          <s-banner tone="success" heading="Done!">
            <s-paragraph>{done}</s-paragraph>
          </s-banner>
        ) : null}
        {loading ? <Loading /> : null}
        {error ? <ErrorNote error={error} retry={reload} /> : null}
        {data && !editable.length ? (
          <s-paragraph color="subdued">
            None of your orders can be changed right now. Orders can be changed for {formatWindow(data.windowMinutes)} after
            they're placed, and before they ship. Need help? Please contact us.
          </s-paragraph>
        ) : null}
        {editable.map((o) => {
          const mins = minutesLeft(o.editableUntil);
          const active = mode?.id === o.id ? mode.kind : null;
          return (
            <Card key={o.id}>
              <s-stack direction="block" gap="base">
                <s-stack direction="inline" justifyContent="space-between" alignItems="center" gap="small">
                  <s-stack direction="block" gap="none">
                    <s-text type="strong">Order {o.name}</s-text>
                    <s-text color="subdued">
                      {niceDate(o.createdAt)} · {money(o.total)}
                    </s-text>
                  </s-stack>
                  <s-badge>{timeLeftLabel(mins)}</s-badge>
                </s-stack>

                {!active ? (
                  <s-stack direction="inline" gap="small">
                    {o.canEditAddress ? (
                      <s-button variant="secondary" onClick={() => {
                        setDone(null);
                        setMode({ id: o.id, kind: "address" });
                      }}>
                        Change address
                      </s-button>
                    ) : null}
                    {o.canCancel ? (
                      <s-button variant="secondary" tone="critical" onClick={() => {
                        setDone(null);
                        setMode({ id: o.id, kind: "cancel" });
                      }}>
                        Cancel order
                      </s-button>
                    ) : null}
                  </s-stack>
                ) : null}

                {active === "cancel" ? (
                  <CancelConfirm
                    order={o}
                    autoRefund={data?.refundOnCancel ?? false}
                    onClose={() => setMode(null)}
                    onDone={() => {
                      setMode(null);
                      setDone(`Order ${o.name} has been cancelled. You'll get an email confirmation shortly.`);
                      reload();
                    }}
                  />
                ) : null}
                {active === "address" ? (
                  <AddressForm
                    order={o}
                    onClose={() => setMode(null)}
                    onDone={() => {
                      setMode(null);
                      setDone(`The delivery address for order ${o.name} has been updated.`);
                      reload();
                    }}
                  />
                ) : null}
              </s-stack>
            </Card>
          );
        })}
      </s-stack>
    </s-section>
  );
}

function formatWindow(mins: number) {
  if (mins % 60 === 0 && mins >= 60) return `${mins / 60} hour${mins === 60 ? "" : "s"}`;
  return `${mins} minute${mins === 1 ? "" : "s"}`;
}

function CancelConfirm({
  order,
  autoRefund,
  onClose,
  onDone,
}: {
  order: Order;
  autoRefund: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const confirm = async () => {
    setBusy(true);
    setErr(null);
    try {
      await api("/api/order-change", { method: "POST", body: { orderId: order.id, action: "cancel" } });
      onDone();
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  };
  return (
    <s-stack direction="block" gap="small">
      <s-banner tone="warning" heading={`Cancel order ${order.name}?`}>
        <s-paragraph>
          {autoRefund
            ? "This can't be undone. If you've already paid, your money goes back to your original payment method."
            : "This can't be undone. If you've already paid, the store will contact you about your refund."}
        </s-paragraph>
      </s-banner>
      {err ? <ErrorNote error={err} /> : null}
      <s-stack direction="inline" gap="small">
        <s-button tone="critical" variant="primary" loading={busy} onClick={confirm}>
          Yes, cancel my order
        </s-button>
        <s-button variant="secondary" disabled={busy} onClick={onClose}>
          Keep my order
        </s-button>
      </s-stack>
    </s-stack>
  );
}

function AddressForm({ order, onClose, onDone }: { order: Order; onClose: () => void; onDone: () => void }) {
  const a = order.shippingAddress || {};
  const [form, setForm] = useState({
    firstName: a.firstName || "",
    lastName: a.lastName || "",
    address1: a.address1 || "",
    address2: a.address2 || "",
    city: a.city || "",
    zip: a.zip || "",
    phone: a.phone || "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const field = (key: keyof typeof form, label: string, required = false) => (
    <s-text-field
      label={label}
      value={form[key]}
      required={required}
      onInput={(e: any) => setForm((f) => ({ ...f, [key]: e.currentTarget.value }))}
    />
  );

  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      await api("/api/order-change", { method: "POST", body: { orderId: order.id, action: "address", address: form } });
      onDone();
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  };

  return (
    <s-stack direction="block" gap="small">
      <s-text type="strong">New delivery address</s-text>
      <s-grid gridTemplateColumns="1fr 1fr" gap="small">
        {field("firstName", "First name")}
        {field("lastName", "Last name")}
      </s-grid>
      {field("address1", "Street address", true)}
      {field("address2", "Apartment, suite, etc. (optional)")}
      <s-grid gridTemplateColumns="1fr 1fr" gap="small">
        {field("city", "City", true)}
        {field("zip", "Postcode / ZIP", true)}
      </s-grid>
      {field("phone", "Phone (optional)")}
      <s-text color="subdued">
        Country: {a.country || "unchanged"}
        {a.province ? `, ${a.province}` : ""} (can't be changed here)
      </s-text>
      {err ? <ErrorNote error={err} /> : null}
      <s-stack direction="inline" gap="small">
        <s-button variant="primary" loading={busy} onClick={save}>
          Save new address
        </s-button>
        <s-button variant="secondary" disabled={busy} onClick={onClose}>
          Never mind
        </s-button>
      </s-stack>
    </s-stack>
  );
}

// ---------------------------------------------------------------- deals

type Deal = {
  id: string;
  title: string;
  description: string;
  code: string;
  imageUrl: string | null;
  buttonLabel: string;
  buttonUrl: string;
  endsAt: string | null;
};

function Deals({ title, empty }: { title?: string; empty?: string }) {
  const { loading, data, error, reload } = useData<{ deals: Deal[]; shopUrl?: string }>("/api/deals");
  const [copied, setCopied] = useState<string | null>(null);

  // No deals right now: a warm thank-you instead of an empty box
  if (data && !data.deals.length) {
    return (
      <s-section heading={title || undefined}>
        <s-stack direction="block" gap="base" alignItems="center">
          <s-heading>Thank you for being a customer 💛</s-heading>
          <s-paragraph>
            {empty || "There are no special deals right now. We'll have new offers for you soon — keep an eye on this page!"}
          </s-paragraph>
          {data.shopUrl ? (
            <s-button variant="primary" href={data.shopUrl}>
              Continue shopping
            </s-button>
          ) : null}
        </s-stack>
      </s-section>
    );
  }

  return (
    <s-section heading={title || undefined}>
      {loading ? <Loading /> : null}
      {error ? <ErrorNote error={error} retry={reload} /> : null}
      <s-stack direction="block" gap="base">
        {data?.deals.map((d) => (
          <Card key={d.id}>
            <s-stack direction="block" gap="small">
              {d.imageUrl ? <s-image src={d.imageUrl} alt="" borderRadius="base" aspectRatio="3/1" objectFit="cover" inlineSize="fill" /> : null}
              <s-heading>{d.title}</s-heading>
              {d.description ? <s-paragraph>{d.description}</s-paragraph> : null}
              {d.endsAt ? <s-text color="subdued">Ends {niceDate(d.endsAt)}</s-text> : null}
              <s-stack direction="inline" gap="small" alignItems="center">
                <s-box border="base" borderStyle="dashed" borderRadius="base" paddingInline="base" paddingBlock="small-200">
                  <s-text type="strong">{d.code}</s-text>
                </s-box>
                <s-clipboard-item id={`code-${d.id}`} text={d.code} onCopy={() => setCopied(d.id)} />
                <s-button variant="secondary" command="--copy" commandFor={`code-${d.id}`}>
                  {copied === d.id ? "Copied!" : "Copy code"}
                </s-button>
                <s-button variant="primary" href={d.buttonUrl}>
                  {d.buttonLabel || "Shop now"}
                </s-button>
              </s-stack>
            </s-stack>
          </Card>
        ))}
      </s-stack>
    </s-section>
  );
}

// ---------------------------------------------------------------- wishlist

type WishProduct = { id: string; title: string; url: string | null; handle: string; image: string | null; price: { amount: string; currencyCode: string } | null };

function Wishlist({ title, empty }: { title?: string; empty?: string }) {
  const { loading, data, error, reload } = useData<{ products: WishProduct[]; shopUrl: string }>("/api/wishlist");
  const [removing, setRemoving] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const remove = async (id: string) => {
    setRemoving(id);
    setRemoveError(null);
    try {
      await api("/api/wishlist", { method: "POST", body: { productId: id, add: false } });
      await reload();
    } catch (e: any) {
      setRemoveError(e?.message || "Couldn't remove this item. Please try again.");
    } finally {
      setRemoving(null);
    }
  };

  return (
    <s-section heading={title || undefined}>
      {loading ? <Loading /> : null}
      {error ? <ErrorNote error={error} retry={reload} /> : null}
      {removeError ? <ErrorNote error={removeError} /> : null}
      {data && !data.products.length ? <s-paragraph color="subdued">{empty || "Your wishlist is empty."}</s-paragraph> : null}
      <s-stack direction="block" gap="none">
        {data?.products.map((p, i) => (
          <s-stack key={p.id} direction="block" gap="none">
            {i ? <s-divider /> : null}
            <s-box paddingBlock="small">
              <s-stack direction="inline" gap="base" alignItems="center" justifyContent="space-between">
                <s-stack direction="inline" gap="base" alignItems="center">
                  <s-product-thumbnail src={p.image || undefined} alt={p.title} />
                  <s-stack direction="block" gap="none">
                    <s-text type="strong">{p.title}</s-text>
                    {p.price ? <s-text color="subdued">From {money(p.price)}</s-text> : null}
                  </s-stack>
                </s-stack>
                <s-stack direction="inline" gap="small">
                  <s-button variant="primary" href={p.url || `${data.shopUrl}/products/${p.handle}`}>
                    View
                  </s-button>
                  <s-button variant="secondary" loading={removing === p.id} onClick={() => remove(p.id)}>
                    Remove
                  </s-button>
                </s-stack>
              </s-stack>
            </s-box>
          </s-stack>
        ))}
      </s-stack>
    </s-section>
  );
}

// ---------------------------------------------------------------- returns & support

const REASONS: Record<string, string[]> = {
  return: ["Wrong size", "Damaged or faulty", "Not as described", "Changed my mind", "Other"],
  exchange: ["Different size", "Different colour", "Damaged or faulty", "Other"],
  support: ["Question about my order", "Delivery problem", "Product question", "Account help", "Other"],
};

function RequestForm({ title, intro, kinds }: { title?: string; intro?: string; kinds: string }) {
  const kindOptions =
    kinds === "returns"
      ? [
          { value: "return", label: "Return an item" },
          { value: "exchange", label: "Exchange an item" },
        ]
      : kinds === "support"
        ? [{ value: "support", label: "Get help" }]
        : [
            { value: "return", label: "Return an item" },
            { value: "exchange", label: "Exchange an item" },
            { value: "support", label: "Get help with something else" },
          ];

  const orders = useData<{ orders: Order[] }>("/api/orders?count=15");
  const history = useData<{ requests: { id: string; kind: string; orderName: string | null; reason: string; status: string; createdAt: string }[] }>(
    "/api/requests",
  );
  const [kind, setKind] = useState(kindOptions[0].value);
  const [orderName, setOrderName] = useState("");
  const [reason, setReason] = useState(REASONS[kindOptions[0].value][0]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      await api("/api/requests", { method: "POST", body: { kind, orderName, reason, message } });
      setSent(true);
      setMessage("");
      history.reload();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const statusLabel: Record<string, string> = { open: "Received", in_progress: "In progress", resolved: "Resolved" };

  return (
    <s-section heading={title || undefined}>
      <s-stack direction="block" gap="base">
        {intro ? <s-paragraph>{intro}</s-paragraph> : null}
        {sent ? (
          <s-banner tone="success" heading="Thanks — we've got your request">
            <s-paragraph>We'll reply by email soon. You can see its status below.</s-paragraph>
            <s-button variant="secondary" onClick={() => setSent(false)}>
              Send another request
            </s-button>
          </s-banner>
        ) : (
          <s-stack direction="block" gap="small">
            {kindOptions.length > 1 ? (
              <s-select
                label="What do you need?"
                value={kind}
                onChange={(e: any) => {
                  const k = e.currentTarget.value;
                  setKind(k);
                  setReason(REASONS[k][0]);
                }}
              >
                {kindOptions.map((k) => (
                  <s-option key={k.value} value={k.value}>
                    {k.label}
                  </s-option>
                ))}
              </s-select>
            ) : null}
            <s-select label="Which order? (optional)" value={orderName} onChange={(e: any) => setOrderName(e.currentTarget.value)}>
              <s-option value="">Not about a specific order</s-option>
              {(orders.data?.orders ?? []).map((o) => (
                <s-option key={o.id} value={o.name}>
                  {`${o.name} – ${niceDate(o.createdAt)}`}
                </s-option>
              ))}
            </s-select>
            <s-select label="Reason" value={reason} onChange={(e: any) => setReason(e.currentTarget.value)}>
              {REASONS[kind].map((r) => (
                <s-option key={r} value={r}>
                  {r}
                </s-option>
              ))}
            </s-select>
            <s-text-area
              label="Tell us more"
              rows={4}
              value={message}
              maxLength={2000}
              onInput={(e: any) => setMessage(e.currentTarget.value)}
            />
            {err ? <ErrorNote error={err} /> : null}
            <s-stack direction="inline">
              <s-button variant="primary" loading={busy} disabled={message.trim().length < 5} onClick={submit}>
                Send request
              </s-button>
            </s-stack>
          </s-stack>
        )}

        {history.data?.requests.length ? (
          <s-stack direction="block" gap="small">
            <s-divider />
            <s-text type="strong">Your recent requests</s-text>
            {history.data.requests.map((r) => (
              <s-stack key={r.id} direction="inline" justifyContent="space-between" alignItems="center" gap="small">
                <s-text>
                  {humanize(r.kind)}
                  {r.orderName ? ` · ${r.orderName}` : ""} · {niceDate(r.createdAt)}
                </s-text>
                <s-badge tone={r.status === "resolved" ? "neutral" : "auto"}>{statusLabel[r.status] ?? r.status}</s-badge>
              </s-stack>
            ))}
          </s-stack>
        ) : null}
      </s-stack>
    </s-section>
  );
}
