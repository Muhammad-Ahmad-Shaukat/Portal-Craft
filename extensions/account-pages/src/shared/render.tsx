import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useCallback, useEffect, useReducer, useState } from "preact/hooks";
import { api, humanize, money, niceDate } from "./api";
import { tr } from "./i18n";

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
  shipments: {
    status: string;
    date: string;
    tracking: {
      company: string | null;
      number: string | null;
      url: string | null;
    }[];
  }[];
  shippingAddress: Record<string, string> | null;
  editableUntil: string | null;
  canCancel: boolean;
  canEditAddress: boolean;
  invoiceUrl: string;
};

// ---------------------------------------------------------------- navigation

/** Each menu link is its own extension with the handle "account-page-N" */
const goToSlot = (slot: number) =>
  navigation.navigate(`extension://account-page-${slot}`);

// ---------------------------------------------------------------- data hook

function useData<T>(path: string | null) {
  const [state, setState] = useState<{
    loading: boolean;
    data: T | null;
    error: string | null;
  }>({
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
      setState({
        loading: false,
        data: null,
        error: e?.message || tr("Couldn't load this right now."),
      });
    }
  }, [path]);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

// ---------------------------------------------------------------- app

/** Shown when a menu link has no page yet: a short message for customers plus a hint for the store owner. */
function NotAvailable({
  heading,
  message,
  ownerHint,
}: {
  heading: string;
  message: string;
  ownerHint: string;
}) {
  return (
    <s-page heading={heading}>
      <s-section>
        <s-stack direction="block" gap="base">
          <s-paragraph>{message}</s-paragraph>
          <s-banner tone="info" heading={tr("Note for the store owner")}>
            <s-paragraph>{ownerHint}</s-paragraph>
          </s-banner>
        </s-stack>
      </s-section>
    </s-page>
  );
}

function App({ slot }: { slot: number }) {
  const { loading, data, error, reload } = useData<SlotResponse>(
    `/api/account?slot=${slot}`,
  );

  if (loading) {
    return (
      <s-page heading={tr("Loading…")}>
        <s-section>
          <s-skeleton-paragraph />
          <s-skeleton-paragraph />
        </s-section>
      </s-page>
    );
  }
  if (error || !data) {
    return (
      <s-page heading={tr("Something went wrong")}>
        <s-banner tone="critical" heading={tr("We couldn't load this page")}>
          <s-paragraph>{error}</s-paragraph>
          <s-button onClick={reload}>{tr("Try again")}</s-button>
        </s-banner>
      </s-page>
    );
  }

  if (data.status === "unset" || !data.page) {
    return (
      <NotAvailable
        heading={tr("Page not set up")}
        message={tr(
          "This page hasn't been set up yet. Please check back soon.",
        )}
        ownerHint={tr(
          "This menu item (AccountCraft page {slot}) has no page. In the AccountCraft app, open Account pages and click “Sync menu now” — your menu will then only show your live pages.",
          { slot },
        )}
      />
    );
  }
  // Hidden or over the plan limit: customers only see a neutral message (the reason is shown in the app's admin)
  if (data.status === "hidden" || data.status === "plan") {
    return (
      <s-page heading={data.page.title}>
        <s-section>
          <s-paragraph>
            {tr(
              "This page isn't available right now. Please check back later.",
            )}
          </s-paragraph>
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
            <s-paragraph color="subdued">
              {tr("This page is empty for now.")}
            </s-paragraph>
          </s-section>
        ) : null}

        {page.blocks.map((b) => (
          <BlockView key={b.id} block={b} links={data.links} slot={slot} />
        ))}

        {data.poweredBy ? (
          <s-text color="subdued" type="small">
            {tr("Powered by AccountCraft")}
          </s-text>
        ) : null}
      </s-stack>
    </s-page>
  );
}

// ---------------------------------------------------------------- blocks

function BlockView({
  block,
  links,
  slot,
}: {
  block: Block;
  links: PageLink[];
  slot: number;
}) {
  const s = block.settings || {};
  switch (block.type) {
    case "heading":
      return <s-heading>{s.text}</s-heading>;
    case "text":
      return <s-paragraph>{s.text}</s-paragraph>;
    case "image":
      return s.url ? (
        <s-image
          src={s.url}
          alt={s.alt || ""}
          borderRadius="base"
          inlineSize="fill"
        />
      ) : null;
    case "button":
      return s.url ? (
        <s-stack direction="inline">
          <s-button
            href={s.url}
            variant={s.style === "secondary" ? "secondary" : "primary"}
          >
            {s.label || tr("Open link")}
          </s-button>
        </s-stack>
      ) : null;
    case "banner":
      return (
        <s-banner
          heading={s.title || undefined}
          tone={
            s.tone === "success"
              ? "success"
              : s.tone === "warning"
                ? "warning"
                : "info"
          }
        >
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
                {tr("Email:")}{" "}
                <s-link href={`mailto:${s.email}`}>{s.email}</s-link>
              </s-text>
            ) : null}
            {s.phone ? (
              <s-text>
                {tr("Phone:")}{" "}
                <s-link href={`tel:${String(s.phone).replace(/\s/g, "")}`}>
                  {s.phone}
                </s-link>
              </s-text>
            ) : null}
            {s.hours ? (
              <s-text color="subdued">
                {tr("Hours:")} {s.hours}
              </s-text>
            ) : null}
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
              <s-button
                key={p.slot}
                variant="secondary"
                onClick={() => goToSlot(p.slot)}
              >
                {p.title}
              </s-button>
            ))}
          </s-stack>
        </s-section>
      );
    }
    case "table":
      return (
        <TableBlock
          title={s.title}
          table={s.table}
          striped={Boolean(s.striped)}
        />
      );
    case "invoice_table":
      return (
        <InvoiceTable
          title={s.title}
          pageSize={Number(s.pageSize) || 10}
          search={s.search !== false}
        />
      );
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
      return (
        <RequestForm title={s.title} intro={s.intro} kinds={s.kinds || "all"} />
      );
    case "profile_fields":
      return (
        <ProfileFields
          title={s.title}
          intro={s.intro}
          buttonLabel={s.buttonLabel}
        />
      );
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
      {retry ? <s-button onClick={retry}>{tr("Try again")}</s-button> : null}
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

// ---------------------------------------------------------------- tables (Premium)

/** Wide screens: a real table. Narrow (phones): one card per row with "Column: value" lines. */
const WIDE = "@container account-table (inline-size > 520px)";

function ResponsiveTable({
  columns,
  rows,
  striped,
  rowKey,
  action,
}: {
  columns: string[];
  rows: string[][];
  striped?: boolean;
  rowKey?: (i: number) => string;
  action?: (i: number) => preact.ComponentChildren;
}) {
  // Every row is its own grid, so all sizes must be fixed: "auto" would make the button column
  // wider in rows than in the (empty) header and push the headings out of line.
  // Each column gets at least 110px so words don't break mid-word. When they don't all fit,
  // the table scrolls sideways (heading row included) instead of squeezing.
  const template =
    columns.map(() => "minmax(110px, 1fr)").join(" ") +
    (action ? " 140px" : "");
  const minWidth = columns.length * 126 + (action ? 156 : 0) + 24;
  return (
    <s-query-container containerName="account-table">
      {/* Table layout */}
      <s-box display={`${WIDE} auto, none`}>
        <s-scroll-box overflow="hidden auto">
          <s-box minInlineSize={`${minWidth}px`}>
            <s-grid
              gridTemplateColumns={template}
              columnGap="base"
              alignItems="center"
              paddingBlock="small-200"
              paddingInline="small-300"
            >
              {columns.map((c, i) => (
                <s-box key={`h${i}`}>
                  <s-text type="strong" color="subdued">
                    {c}
                  </s-text>
                </s-box>
              ))}
              {action ? <s-box /> : null}
            </s-grid>
            <s-divider />
            {rows.map((r, ri) => (
              <s-box
                key={rowKey ? rowKey(ri) : ri}
                background={striped && ri % 2 ? "subdued" : undefined}
                borderRadius="small"
              >
                <s-grid
                  gridTemplateColumns={template}
                  columnGap="base"
                  alignItems="center"
                  paddingBlock="small-200"
                  paddingInline="small-300"
                >
                  {columns.map((_, ci) => (
                    <s-text key={ci}>{r[ci] || "—"}</s-text>
                  ))}
                  {action ? (
                    <s-stack direction="inline" justifyContent="end">
                      {action(ri)}
                    </s-stack>
                  ) : null}
                </s-grid>
              </s-box>
            ))}
          </s-box>
        </s-scroll-box>
      </s-box>
      {/* Card layout for phones */}
      <s-box display={`${WIDE} none, auto`}>
        <s-stack direction="block" gap="small">
          {rows.map((r, ri) => (
            <s-box
              key={rowKey ? rowKey(ri) : ri}
              border="base"
              borderRadius="base"
              padding="small"
            >
              <s-stack direction="block" gap="small-300">
                {columns.map((c, ci) => (
                  <s-stack
                    key={ci}
                    direction="inline"
                    justifyContent="space-between"
                    gap="small"
                  >
                    <s-text color="subdued">{c}</s-text>
                    <s-text type={ci === 0 ? "strong" : undefined}>
                      {r[ci] || "—"}
                    </s-text>
                  </s-stack>
                ))}
                {action ? action(ri) : null}
              </s-stack>
            </s-box>
          ))}
        </s-stack>
      </s-box>
    </s-query-container>
  );
}

function TableBlock({
  title,
  table,
  striped,
}: {
  title?: string;
  table?: { columns?: string[]; rows?: string[][] };
  striped: boolean;
}) {
  const columns = (table?.columns ?? []).filter((c) => c !== undefined);
  if (!columns.length) return null;
  return (
    <s-section heading={title || undefined}>
      <ResponsiveTable
        columns={columns}
        rows={table?.rows ?? []}
        striped={striped}
      />
    </s-section>
  );
}

type InvoiceRows = {
  columns: { id: string; label: string }[];
  rows: { id: string; cells: string[]; invoiceUrl: string }[];
  nextCursor: string | null;
};

function InvoiceTable({
  title,
  pageSize,
  search,
}: {
  title?: string;
  pageSize: number;
  search: boolean;
}) {
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [cursors, setCursors] = useState<string[]>([""]); // cursor of each page we've visited
  const page = cursors.length - 1;
  const path = `/api/invoices?size=${pageSize}&q=${encodeURIComponent(applied)}&after=${encodeURIComponent(cursors[page])}`;
  const { loading, data, error, reload } = useData<InvoiceRows>(path);
  const runSearch = () => {
    setApplied(query.trim());
    setCursors([""]);
  };

  return (
    <s-section heading={title || undefined}>
      <s-stack direction="block" gap="base">
        {search ? (
          <s-grid
            gridTemplateColumns={
              applied ? "minmax(0, 1fr) auto auto" : "minmax(0, 1fr) auto"
            }
            columnGap="small"
            alignItems="end"
          >
            <s-box>
              <s-text-field
                label={tr("Search by order or PO number")}
                value={query}
                onInput={(e: any) => setQuery(e.currentTarget.value)}
                onChange={(e: any) => {
                  setQuery(e.currentTarget.value);
                }}
              />
            </s-box>
            <s-button onClick={runSearch}>{tr("Search")}</s-button>
            {applied ? (
              <s-button
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setApplied("");
                  setCursors([""]);
                }}
              >
                {tr("Clear")}
              </s-button>
            ) : null}
          </s-grid>
        ) : null}
        {loading ? <Loading /> : null}
        {error ? <ErrorNote error={error} retry={reload} /> : null}
        {data && !data.rows.length ? (
          <s-paragraph color="subdued">
            {applied
              ? tr("No orders match “{q}”.", { q: applied })
              : tr("Invoices will appear here after your first order.")}
          </s-paragraph>
        ) : null}
        {data && data.rows.length && !loading ? (
          <ResponsiveTable
            columns={data.columns.map((c) => c.label)}
            rows={data.rows.map((r) => r.cells)}
            rowKey={(i) => data.rows[i].id}
            action={(i) => (
              <s-button
                href={data.rows[i].invoiceUrl}
                target="_blank"
                variant="secondary"
              >
                {tr("View invoice")}
              </s-button>
            )}
          />
        ) : null}
        {data && (page > 0 || data.nextCursor) ? (
          <s-stack
            direction="inline"
            gap="small"
            justifyContent="space-between"
          >
            <s-button
              variant="secondary"
              disabled={page === 0 || loading}
              onClick={() => setCursors((c) => c.slice(0, -1))}
            >
              {tr("Previous")}
            </s-button>
            <s-button
              variant="secondary"
              disabled={!data.nextCursor || loading}
              onClick={() => setCursors((c) => [...c, data.nextCursor!])}
            >
              {tr("Next")}
            </s-button>
          </s-stack>
        ) : null}
      </s-stack>
    </s-section>
  );
}

// ---------------------------------------------------------------- order tracking

function shipmentLabel(o: Order) {
  if (o.cancelled) return tr("Cancelled");
  const last = o.shipments[0];
  if (last?.status) return tr(humanize(last.status));
  return o.fulfillmentStatus
    ? tr(humanize(o.fulfillmentStatus))
    : tr("Processing");
}

function OrderTracking({ title, count }: { title?: string; count: number }) {
  const { loading, data, error, reload } = useData<{ orders: Order[] }>(
    `/api/orders?count=${count}`,
  );
  return (
    <s-section heading={title || undefined}>
      {loading ? <Loading /> : null}
      {error ? <ErrorNote error={error} retry={reload} /> : null}
      {data && !data.orders.length ? (
        <s-paragraph color="subdued">
          {tr("You haven't placed any orders yet.")}
        </s-paragraph>
      ) : null}
      <s-stack direction="block" gap="base">
        {data?.orders.map((o) => {
          const tracking = o.shipments
            .flatMap((sh) => sh.tracking)
            .filter((t) => t.url || t.number);
          return (
            <Card key={o.id}>
              <s-stack direction="block" gap="small">
                <s-stack
                  direction="inline"
                  justifyContent="space-between"
                  alignItems="center"
                  gap="small"
                >
                  <s-stack direction="block" gap="none">
                    <s-text type="strong">
                      {tr("Order {name}", { name: o.name })}
                    </s-text>
                    <s-text color="subdued">
                      {niceDate(o.createdAt)} ·{" "}
                      {tr("{count} item(s)", {
                        count: o.items.reduce((n, i) => n + i.quantity, 0),
                      })}
                    </s-text>
                  </s-stack>
                  <s-badge tone={o.cancelled ? "critical" : "auto"}>
                    {shipmentLabel(o)}
                  </s-badge>
                </s-stack>
                {tracking.length ? (
                  <s-stack direction="inline" gap="small">
                    {tracking.map((t, i) =>
                      t.url ? (
                        <s-button
                          key={i}
                          href={t.url}
                          target="_blank"
                          variant="primary"
                        >
                          {t.company
                            ? tr("Track with {company}", { company: t.company })
                            : tr("Track parcel")}
                        </s-button>
                      ) : (
                        <s-text key={i} color="subdued">
                          {t.company ?? tr("Tracking")}: {t.number}
                        </s-text>
                      ),
                    )}
                  </s-stack>
                ) : !o.cancelled ? (
                  <s-text color="subdued">
                    {tr(
                      "We'll add tracking details as soon as your order ships.",
                    )}
                  </s-text>
                ) : null}
                {o.statusPageUrl ? (
                  <s-link href={o.statusPageUrl}>
                    {tr("View order details")}
                  </s-link>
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
  const { loading, data, error, reload } = useData<{ orders: Order[] }>(
    `/api/orders?count=${count}`,
  );
  return (
    <s-section heading={title || undefined}>
      {loading ? <Loading /> : null}
      {error ? <ErrorNote error={error} retry={reload} /> : null}
      {data && !data.orders.length ? (
        <s-paragraph color="subdued">
          {tr("Invoices will appear here after your first order.")}
        </s-paragraph>
      ) : null}
      <s-stack direction="block" gap="none">
        {data?.orders.map((o, i) => (
          <s-stack key={o.id} direction="block" gap="none">
            {i ? <s-divider /> : null}
            <s-box paddingBlock="small">
              <s-stack
                direction="inline"
                justifyContent="space-between"
                alignItems="center"
                gap="small"
              >
                <s-stack direction="block" gap="none">
                  <s-text type="strong">
                    {tr("Order {name}", { name: o.name })}
                  </s-text>
                  <s-text color="subdued">
                    {niceDate(o.createdAt)} · {money(o.total)}
                    {o.cancelled ? ` · ${tr("Cancelled")}` : ""}
                  </s-text>
                </s-stack>
                <s-button
                  href={o.invoiceUrl}
                  target="_blank"
                  variant="secondary"
                >
                  {tr("View invoice")}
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
  if (mins >= 120)
    return tr("{hours} hours left to make changes", {
      hours: Math.floor(mins / 60),
    });
  if (mins >= 60)
    return tr("1 hour {mins} min left to make changes", { mins: mins - 60 });
  return tr("{mins} min left to make changes", { mins });
}

function OrderChanges({ title, intro }: { title?: string; intro?: string }) {
  const { loading, data, error, reload } = useData<{
    orders: Order[];
    windowMinutes: number;
    refundOnCancel: boolean;
  }>("/api/orders?count=10");
  const [, tick] = useReducer((n: number) => n + 1, 0);
  const [mode, setMode] = useState<{
    id: string;
    kind: "cancel" | "address";
  } | null>(null);
  const [done, setDone] = useState<string | null>(null);

  // refresh countdowns every 30s
  useEffect(() => {
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, []);

  const editable = (data?.orders ?? []).filter(
    (o) =>
      (o.canCancel || o.canEditAddress) && minutesLeft(o.editableUntil) > 0,
  );

  return (
    <s-section heading={title || undefined}>
      <s-stack direction="block" gap="base">
        {intro ? <s-paragraph>{intro}</s-paragraph> : null}
        {done ? (
          <s-banner tone="success" heading={tr("Done!")}>
            <s-paragraph>{done}</s-paragraph>
          </s-banner>
        ) : null}
        {loading ? <Loading /> : null}
        {error ? <ErrorNote error={error} retry={reload} /> : null}
        {data && !editable.length ? (
          <s-paragraph color="subdued">
            {tr(
              "None of your orders can be changed right now. Orders can be changed for {window} after they're placed, and before they ship. Need help? Please contact us.",
              { window: formatWindow(data.windowMinutes) },
            )}
          </s-paragraph>
        ) : null}
        {editable.map((o) => {
          const mins = minutesLeft(o.editableUntil);
          const active = mode?.id === o.id ? mode.kind : null;
          return (
            <Card key={o.id}>
              <s-stack direction="block" gap="base">
                <s-stack
                  direction="inline"
                  justifyContent="space-between"
                  alignItems="center"
                  gap="small"
                >
                  <s-stack direction="block" gap="none">
                    <s-text type="strong">
                      {tr("Order {name}", { name: o.name })}
                    </s-text>
                    <s-text color="subdued">
                      {niceDate(o.createdAt)} · {money(o.total)}
                    </s-text>
                  </s-stack>
                  <s-badge>{timeLeftLabel(mins)}</s-badge>
                </s-stack>

                {!active ? (
                  <s-stack direction="inline" gap="small">
                    {o.canEditAddress ? (
                      <s-button
                        variant="secondary"
                        onClick={() => {
                          setDone(null);
                          setMode({ id: o.id, kind: "address" });
                        }}
                      >
                        {tr("Change address")}
                      </s-button>
                    ) : null}
                    {o.canCancel ? (
                      <s-button
                        variant="secondary"
                        tone="critical"
                        onClick={() => {
                          setDone(null);
                          setMode({ id: o.id, kind: "cancel" });
                        }}
                      >
                        {tr("Cancel order")}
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
                      setDone(
                        tr(
                          "Order {name} has been cancelled. You'll get an email confirmation shortly.",
                          { name: o.name },
                        ),
                      );
                      reload();
                    }}
                  />
                ) : null}
                {active === "address" ? (
                  <AddressForm
                    order={o}
                    onClose={() => setMode(null)}
                    onDone={(taxChanged) => {
                      setMode(null);
                      const msg = tr(
                        "The delivery address for order {name} has been updated.",
                        { name: o.name },
                      );
                      setDone(
                        taxChanged
                          ? `${msg} ${tr("Tax is different at your new address, so your order total has changed slightly. The store will contact you if anything is needed.")}`
                          : msg,
                      );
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
  if (mins % 60 === 0 && mins >= 60)
    return mins === 60
      ? tr("1 hour")
      : tr("{hours} hours", { hours: mins / 60 });
  return mins === 1 ? tr("1 minute") : tr("{mins} minutes", { mins });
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
      await api("/api/order-change", {
        method: "POST",
        body: { orderId: order.id, action: "cancel" },
      });
      onDone();
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  };
  return (
    <s-stack direction="block" gap="small">
      <s-banner
        tone="warning"
        heading={tr("Cancel order {name}?", { name: order.name })}
      >
        <s-paragraph>
          {autoRefund
            ? tr(
                "This can't be undone. If you've already paid, your money goes back to your original payment method.",
              )
            : tr(
                "This can't be undone. If you've already paid, the store will contact you about your refund.",
              )}
        </s-paragraph>
      </s-banner>
      {err ? <ErrorNote error={err} /> : null}
      <s-stack direction="inline" gap="small">
        <s-button
          tone="critical"
          variant="primary"
          loading={busy}
          onClick={confirm}
        >
          {tr("Yes, cancel my order")}
        </s-button>
        <s-button variant="secondary" disabled={busy} onClick={onClose}>
          {tr("Keep my order")}
        </s-button>
      </s-stack>
    </s-stack>
  );
}

function AddressForm({
  order,
  onClose,
  onDone,
}: {
  order: Order;
  onClose: () => void;
  onDone: (taxChanged: boolean) => void;
}) {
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
      onInput={(e: any) =>
        setForm((f) => ({ ...f, [key]: e.currentTarget.value }))
      }
    />
  );

  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await api<{ taxChanged?: boolean }>("/api/order-change", {
        method: "POST",
        body: { orderId: order.id, action: "address", address: form },
      });
      onDone(Boolean(res?.taxChanged));
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  };

  return (
    <s-stack direction="block" gap="small">
      <s-text type="strong">{tr("New delivery address")}</s-text>
      <s-grid gridTemplateColumns="1fr 1fr" gap="small">
        {field("firstName", tr("First name"))}
        {field("lastName", tr("Last name"))}
      </s-grid>
      {field("address1", tr("Street address"), true)}
      {field("address2", tr("Apartment, suite, etc. (optional)"))}
      <s-grid gridTemplateColumns="1fr 1fr" gap="small">
        {field("city", tr("City"), true)}
        {field("zip", tr("Postcode / ZIP"), true)}
      </s-grid>
      {field("phone", tr("Phone (optional)"))}
      <s-text color="subdued">
        {tr("Country: {country} (can't be changed here)", {
          country: [a.country || tr("unchanged"), a.province]
            .filter(Boolean)
            .join(", "),
        })}
      </s-text>
      {err ? <ErrorNote error={err} /> : null}
      <s-stack direction="inline" gap="small">
        <s-button variant="primary" loading={busy} onClick={save}>
          {tr("Save new address")}
        </s-button>
        <s-button variant="secondary" disabled={busy} onClick={onClose}>
          {tr("Never mind")}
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
  const { loading, data, error, reload } = useData<{
    deals: Deal[];
    shopUrl?: string;
  }>("/api/deals");
  const [copied, setCopied] = useState<string | null>(null);

  // No deals right now: a warm thank-you instead of an empty box
  if (data && !data.deals.length) {
    return (
      <s-section heading={title || undefined}>
        <s-stack direction="block" gap="base" alignItems="center">
          <s-heading>{tr("Thank you for being a customer 💛")}</s-heading>
          <s-paragraph>
            {empty ||
              tr(
                "There are no special deals right now. We'll have new offers for you soon — keep an eye on this page!",
              )}
          </s-paragraph>
          {data.shopUrl ? (
            <s-button variant="primary" href={data.shopUrl}>
              {tr("Continue shopping")}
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
              {d.imageUrl ? (
                <s-image
                  src={d.imageUrl}
                  alt=""
                  borderRadius="base"
                  aspectRatio="3/1"
                  objectFit="cover"
                  inlineSize="fill"
                />
              ) : null}
              <s-heading>{d.title}</s-heading>
              {d.description ? (
                <s-paragraph>{d.description}</s-paragraph>
              ) : null}
              {d.endsAt ? (
                <s-text color="subdued">
                  {tr("Ends {date}", { date: niceDate(d.endsAt) })}
                </s-text>
              ) : null}
              <s-stack direction="inline" gap="small" alignItems="center">
                <s-box
                  border="base"
                  borderStyle="dashed"
                  borderRadius="base"
                  paddingInline="base"
                  paddingBlock="small-200"
                >
                  <s-text type="strong">{d.code}</s-text>
                </s-box>
                <s-clipboard-item
                  id={`code-${d.id}`}
                  text={d.code}
                  onCopy={() => setCopied(d.id)}
                />
                <s-button
                  variant="secondary"
                  command="--copy"
                  commandFor={`code-${d.id}`}
                >
                  {copied === d.id ? tr("Copied!") : tr("Copy code")}
                </s-button>
                <s-button variant="primary" href={d.buttonUrl}>
                  {d.buttonLabel || tr("Shop now")}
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

type WishProduct = {
  id: string;
  title: string;
  url: string | null;
  handle: string;
  image: string | null;
  price: { amount: string; currencyCode: string } | null;
};

function Wishlist({ title, empty }: { title?: string; empty?: string }) {
  const { loading, data, error, reload } = useData<{
    products: WishProduct[];
    shopUrl: string;
  }>("/api/wishlist");
  const [removing, setRemoving] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const remove = async (id: string) => {
    setRemoving(id);
    setRemoveError(null);
    try {
      await api("/api/wishlist", {
        method: "POST",
        body: { productId: id, add: false },
      });
      await reload();
    } catch (e: any) {
      setRemoveError(
        e?.message || tr("Couldn't remove this item. Please try again."),
      );
    } finally {
      setRemoving(null);
    }
  };

  return (
    <s-section heading={title || undefined}>
      {loading ? <Loading /> : null}
      {error ? <ErrorNote error={error} retry={reload} /> : null}
      {removeError ? <ErrorNote error={removeError} /> : null}
      {data && !data.products.length ? (
        <s-paragraph color="subdued">
          {empty || tr("Your wishlist is empty.")}
        </s-paragraph>
      ) : null}
      <s-stack direction="block" gap="none">
        {data?.products.map((p, i) => (
          <s-stack key={p.id} direction="block" gap="none">
            {i ? <s-divider /> : null}
            <s-box paddingBlock="small">
              <s-stack
                direction="inline"
                gap="base"
                alignItems="center"
                justifyContent="space-between"
              >
                <s-stack direction="inline" gap="base" alignItems="center">
                  <s-product-thumbnail
                    src={p.image || undefined}
                    alt={p.title}
                  />
                  <s-stack direction="block" gap="none">
                    <s-text type="strong">{p.title}</s-text>
                    {p.price ? (
                      <s-text color="subdued">
                        {tr("From {price}", { price: money(p.price) })}
                      </s-text>
                    ) : null}
                  </s-stack>
                </s-stack>
                <s-stack direction="inline" gap="small">
                  <s-button
                    variant="primary"
                    href={p.url || `${data.shopUrl}/products/${p.handle}`}
                  >
                    {tr("View")}
                  </s-button>
                  <s-button
                    variant="secondary"
                    loading={removing === p.id}
                    onClick={() => remove(p.id)}
                  >
                    {tr("Remove")}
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
  return: [
    "Wrong size",
    "Damaged or faulty",
    "Not as described",
    "Changed my mind",
    "Other",
  ],
  exchange: [
    "Different size",
    "Different colour",
    "Damaged or faulty",
    "Other",
  ],
  support: [
    "Question about my order",
    "Delivery problem",
    "Product question",
    "Account help",
    "Other",
  ],
};

function RequestForm({
  title,
  intro,
  kinds,
}: {
  title?: string;
  intro?: string;
  kinds: string;
}) {
  const kindOptions =
    kinds === "returns"
      ? [
          { value: "return", label: tr("Return an item") },
          { value: "exchange", label: tr("Exchange an item") },
        ]
      : kinds === "support"
        ? [{ value: "support", label: tr("Get help") }]
        : [
            { value: "return", label: tr("Return an item") },
            { value: "exchange", label: tr("Exchange an item") },
            { value: "support", label: tr("Get help with something else") },
          ];

  const orders = useData<{ orders: Order[] }>("/api/orders?count=15");
  const history = useData<{
    requests: {
      id: string;
      kind: string;
      orderName: string | null;
      reason: string;
      status: string;
      createdAt: string;
    }[];
  }>("/api/requests");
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
      await api("/api/requests", {
        method: "POST",
        body: { kind, orderName, reason, message },
      });
      setSent(true);
      setMessage("");
      history.reload();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const statusLabel: Record<string, string> = {
    open: tr("Received"),
    in_progress: tr("In progress"),
    resolved: tr("Resolved"),
  };

  return (
    <s-section heading={title || undefined}>
      <s-stack direction="block" gap="base">
        {intro ? <s-paragraph>{intro}</s-paragraph> : null}
        {sent ? (
          <s-banner
            tone="success"
            heading={tr("Thanks — we've got your request")}
          >
            <s-paragraph>
              {tr("We'll reply by email soon. You can see its status below.")}
            </s-paragraph>
            <s-button variant="secondary" onClick={() => setSent(false)}>
              {tr("Send another request")}
            </s-button>
          </s-banner>
        ) : (
          <s-stack direction="block" gap="small">
            {kindOptions.length > 1 ? (
              <s-select
                label={tr("What do you need?")}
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
            <s-select
              label={tr("Which order? (optional)")}
              value={orderName}
              onChange={(e: any) => setOrderName(e.currentTarget.value)}
            >
              <s-option value="">{tr("Not about a specific order")}</s-option>
              {(orders.data?.orders ?? []).map((o) => (
                <s-option key={o.id} value={o.name}>
                  {`${o.name} – ${niceDate(o.createdAt)}`}
                </s-option>
              ))}
            </s-select>
            <s-select
              label={tr("Reason")}
              value={reason}
              onChange={(e: any) => setReason(e.currentTarget.value)}
            >
              {REASONS[kind].map((r) => (
                <s-option key={r} value={r}>
                  {tr(r)}
                </s-option>
              ))}
            </s-select>
            <s-text-area
              label={tr("Tell us more")}
              rows={4}
              value={message}
              maxLength={2000}
              onInput={(e: any) => setMessage(e.currentTarget.value)}
            />
            {err ? <ErrorNote error={err} /> : null}
            <s-stack direction="inline">
              <s-button
                variant="primary"
                loading={busy}
                disabled={message.trim().length < 5}
                onClick={submit}
              >
                {tr("Send request")}
              </s-button>
            </s-stack>
          </s-stack>
        )}

        {history.data?.requests.length ? (
          <s-stack direction="block" gap="small">
            <s-divider />
            <s-text type="strong">{tr("Your recent requests")}</s-text>
            {history.data.requests.map((r) => (
              <s-stack
                key={r.id}
                direction="inline"
                justifyContent="space-between"
                alignItems="center"
                gap="small"
              >
                <s-text>
                  {tr(humanize(r.kind))}
                  {r.orderName ? ` · ${r.orderName}` : ""} ·{" "}
                  {niceDate(r.createdAt)}
                </s-text>
                <s-badge tone={r.status === "resolved" ? "neutral" : "auto"}>
                  {statusLabel[r.status] ?? r.status}
                </s-badge>
              </s-stack>
            ))}
          </s-stack>
        ) : null}
      </s-stack>
    </s-section>
  );
}

// ---------------------------------------------------------------- profile fields

type ProfileField = {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "date" | "select" | "checkbox";
  required: boolean;
  editable: boolean;
  help: string;
  options: string[];
  pastOnly: boolean;
};

/** Field messages come from the server in English; translate the known ones */
function profileError(msg: string) {
  const known: Record<string, string> = {
    "This field is required.": tr("This field is required."),
    "This is too long.": tr("This is too long."),
    "Please use a single line.": tr("Please use a single line."),
    "Please enter a number.": tr("Please enter a number."),
    "Please choose a valid date.": tr("Please choose a valid date."),
    "This date can't be in the future.": tr(
      "This date can't be in the future.",
    ),
    "Please choose one of the options.": tr(
      "Please choose one of the options.",
    ),
  };
  return known[msg] ?? msg;
}

function ProfileFields({
  title,
  intro,
  buttonLabel,
}: {
  title?: string;
  intro?: string;
  buttonLabel?: string;
}) {
  const { data, loading, error, reload } = useData<{
    fields: ProfileField[];
    values: Record<string, string>;
  }>("/api/profile");
  const [form, setForm] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) setForm(data.values ?? {});
  }, [data]);

  if (loading) return <Loading />;
  if (error) return <ErrorNote error={error} retry={reload} />;
  const fields = data?.fields ?? [];
  // Nothing set up yet: show nothing to customers
  if (!fields.length) return null;

  const set = (key: string, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
    if (errors[key]) setErrors(({ [key]: _, ...rest }) => rest);
  };
  const today = new Date().toISOString().slice(0, 10);
  const label = (f: ProfileField) => (f.required ? `${f.label} *` : f.label);

  const save = async () => {
    setBusy(true);
    setErr(null);
    setSaved(false);
    try {
      const res = await api<{ values: Record<string, string> }>(
        "/api/profile",
        { method: "POST", body: { values: form } },
      );
      setForm(res.values ?? form);
      setErrors({});
      setSaved(true);
    } catch (e: any) {
      setErrors(e?.data?.errors ?? {});
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  // Each field with its hint underneath
  const row = (f: ProfileField) => (
    <s-stack key={f.key} direction="block" gap="small-500">
      {input(f)}
      {f.help ? <s-text color="subdued">{f.help}</s-text> : null}
    </s-stack>
  );

  const input = (f: ProfileField) => {
    const value = form[f.key] ?? "";
    const error = errors[f.key] ? profileError(errors[f.key]) : undefined;
    if (!f.editable) {
      return (
        <s-stack key={f.key} direction="block" gap="small-500">
          <s-text color="subdued">{label(f)}</s-text>
          <s-text>
            {f.type === "checkbox"
              ? value === "true"
                ? tr("Yes")
                : tr("No")
              : value || "—"}
          </s-text>
        </s-stack>
      );
    }
    switch (f.type) {
      case "textarea":
        return (
          <s-text-area
            key={f.key}
            label={label(f)}
            error={error}
            required={f.required}
            rows={3}
            maxLength={2000}
            value={value}
            onInput={(e: any) => set(f.key, e.currentTarget.value)}
          />
        );
      case "number":
        return (
          <s-number-field
            key={f.key}
            label={label(f)}
            error={error}
            required={f.required}
            value={value}
            onInput={(e: any) => set(f.key, e.currentTarget.value)}
          />
        );
      case "date":
        return (
          <s-date-field
            key={f.key}
            label={label(f)}

            error={error}
            required={f.required}
            value={value}
            allow={f.pastOnly ? `--${today}` : ""}
            onChange={(e: any) => set(f.key, e.currentTarget.value)}
          />
        );
      case "select":
        return (
          <s-select
            key={f.key}
            label={label(f)}
            error={error}
            required={f.required}
            value={value}
            onChange={(e: any) => set(f.key, e.currentTarget.value)}
          >
            {!f.required || !value ? (
              <s-option value="">{tr("Choose…")}</s-option>
            ) : null}
            {f.options.map((o) => (
              <s-option key={o} value={o}>
                {o}
              </s-option>
            ))}
          </s-select>
        );
      case "checkbox":
        return (
          <s-checkbox
            key={f.key}
            error={error}
            checked={value === "true"}
            onChange={(e: any) =>
              set(f.key, e.currentTarget.checked ? "true" : "false")
            }
          >
            {f.label}
          </s-checkbox>
        );
      default:
        return (
          <s-text-field
            key={f.key}
            label={label(f)}
            error={error}
            required={f.required}
            maxLength={255}
            value={value}
            onInput={(e: any) => set(f.key, e.currentTarget.value)}
          />
        );
    }
  };

  const hasEditable = fields.some((f) => f.editable);
  return (
    <s-section heading={title || undefined}>
      <s-stack direction="block" gap="base">
        {intro ? <s-paragraph>{intro}</s-paragraph> : null}
        {fields.some((f) => f.required) ? (
          <s-text color="subdued">{tr("Fields marked * are required.")}</s-text>
        ) : null}
        <s-stack direction="block" gap="small">
          {fields.map(row)}
        </s-stack>
        {saved ? (
          <s-banner tone="success" heading={tr("Your details are saved")} />
        ) : null}
        {err ? <ErrorNote error={err} /> : null}
        {hasEditable ? (
          <s-stack direction="inline">
            <s-button variant="primary" loading={busy} onClick={save}>
              {buttonLabel || tr("Save details")}
            </s-button>
          </s-stack>
        ) : null}
      </s-stack>
    </s-section>
  );
}
