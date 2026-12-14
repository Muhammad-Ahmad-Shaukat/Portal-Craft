import type { CSSProperties, ReactNode } from "react";
import type { Block } from "../lib/catalog";
import { useT } from "../i18n/react";

/**
 * An approximate preview of how the page looks in the customer account.
 * The real page automatically uses the store's own fonts and colours.
 */
interface Props {
  title: string;
  blocks: Block[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  otherPages?: string[];
}

const c = {
  ink: "#1a1a1a",
  muted: "#707070",
  line: "#e6e6e6",
  surface: "#ffffff",
  bg: "#f4f4f5",
  accent: "#1a1a1a",
};

const card: CSSProperties = {
  background: c.surface,
  border: `1px solid ${c.line}`,
  borderRadius: 12,
  padding: 14,
};

// Text keys are under builder.preview.sample
const SAMPLE_ORDERS = [
  {
    name: "#1042",
    date: "date1",
    status: "onItsWay",
    tone: "#2c6ecb",
    total: "$84.00",
  },
  {
    name: "#1039",
    date: "date2",
    status: "delivered",
    tone: "#29845a",
    total: "$129.50",
  },
];

export function PagePreview({
  title,
  blocks,
  selectedId,
  onSelect,
  otherPages = [],
}: Props) {
  const { t } = useT();
  return (
    <div
      style={{
        background: c.bg,
        borderRadius: 16,
        border: `1px solid ${c.line}`,
        overflow: "hidden",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        color: c.ink,
      }}
    >
      {/* Fake account header */}
      <div
        style={{
          background: c.surface,
          borderBottom: `1px solid ${c.line}`,
          padding: "10px 14px",
          display: "flex",
          gap: 14,
          fontSize: 12,
          color: c.muted,
          alignItems: "center",
        }}
      >
        <strong style={{ color: c.ink, fontSize: 13 }}>
          {t("builder.canvas.yourStore")}
        </strong>
        <span>{t("builder.canvas.orders")}</span>
        <span>{t("builder.canvas.profile")}</span>
        <span
          style={{
            color: c.ink,
            fontWeight: 600,
            borderBottom: `2px solid ${c.ink}`,
            paddingBottom: 2,
          }}
        >
          {title || t("builder.preview.untitled")}
        </span>
      </div>

      <div
        style={{
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 12,
          maxHeight: 640,
          overflowY: "auto",
        }}
      >
        <div
          style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em" }}
        >
          {title || t("builder.preview.untitledPage")}
        </div>
        {blocks.length === 0 && (
          <div
            style={{
              ...card,
              textAlign: "center",
              color: c.muted,
              padding: 32,
            }}
          >
            {t("builder.preview.empty")}
          </div>
        )}
        {blocks.map((b) => (
          <div
            key={b.id}
            role="button"
            tabIndex={0}
            onClick={() => onSelect?.(b.id)}
            onKeyDown={(e) => e.key === "Enter" && onSelect?.(b.id)}
            style={{
              cursor: onSelect ? "pointer" : "default",
              outline:
                selectedId === b.id
                  ? "2px solid #2c6ecb"
                  : "2px solid transparent",
              outlineOffset: 3,
              borderRadius: 12,
              transition: "outline-color .15s",
            }}
            title={t("builder.preview.clickToEdit")}
          >
            <PreviewBlock block={b} otherPages={otherPages} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div style={card}>
      {title ? (
        <div style={{ fontWeight: 650, marginBottom: 10 }}>{title}</div>
      ) : null}
      {children}
    </div>
  );
}

function Pill({ children, color }: { children: ReactNode; color: string }) {
  return (
    <span
      style={{
        fontSize: 11,
        padding: "2px 8px",
        borderRadius: 99,
        background: `${color}1a`,
        color,
        fontWeight: 600,
      }}
    >
      {children}
    </span>
  );
}

function Btn({
  children,
  primary = true,
}: {
  children: ReactNode;
  primary?: boolean;
}) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "7px 14px",
        borderRadius: 8,
        fontSize: 13,
        fontWeight: 600,
        background: primary ? c.accent : "transparent",
        color: primary ? "#fff" : c.ink,
        border: `1px solid ${primary ? c.accent : c.line}`,
      }}
    >
      {children}
    </span>
  );
}

export function PreviewBlock({
  block,
  otherPages,
}: {
  block: Block;
  otherPages: string[];
}) {
  const { t } = useT();
  const s = block.settings || {};
  const sample = (key: string) => t(`builder.preview.sample.${key}`);
  switch (block.type) {
    case "heading":
      return <div style={{ fontSize: 17, fontWeight: 700 }}>{s.text}</div>;
    case "text":
      return (
        <div
          style={{
            fontSize: 14,
            lineHeight: 1.5,
            color: "#333",
            whiteSpace: "pre-wrap",
          }}
        >
          {s.text}
        </div>
      );
    case "image":
      return s.url ? (
        <img
          src={s.url}
          alt={s.alt || ""}
          style={{ width: "100%", borderRadius: 12, display: "block" }}
        />
      ) : (
        <div
          style={{
            ...card,
            height: 120,
            display: "grid",
            placeItems: "center",
            color: c.muted,
            borderStyle: "dashed",
          }}
        >
          {t("builder.preview.imagePlaceholder")}
        </div>
      );
    case "button":
      return (
        <div>
          <Btn primary={s.style !== "secondary"}>
            {s.label || t("builder.preview.button")}
          </Btn>
        </div>
      );
    case "banner": {
      const tone =
        s.tone === "success"
          ? "#29845a"
          : s.tone === "warning"
            ? "#b28400"
            : "#2c6ecb";
      return (
        <div
          style={{
            borderRadius: 12,
            padding: 12,
            background: `${tone}14`,
            borderLeft: `4px solid ${tone}`,
          }}
        >
          {s.title ? <div style={{ fontWeight: 650 }}>{s.title}</div> : null}
          {s.text ? (
            <div style={{ fontSize: 13, color: "#333" }}>{s.text}</div>
          ) : null}
        </div>
      );
    }
    case "divider":
      return (
        <hr
          style={{
            border: 0,
            borderTop: `1px solid ${c.line}`,
            margin: "4px 0",
          }}
        />
      );
    case "faq":
      return (
        <Section title={s.title}>
          {(s.items || []).map((it: any, i: number) => (
            <div
              key={i}
              style={{
                borderTop: i ? `1px solid ${c.line}` : "none",
                padding: "8px 0",
                display: "flex",
                justifyContent: "space-between",
                fontSize: 14,
              }}
            >
              <span>{it.q || t("builder.preview.question")}</span>
              <span style={{ color: c.muted }}>＋</span>
            </div>
          ))}
        </Section>
      );
    case "contact":
      return (
        <Section title={s.title}>
          <div style={{ fontSize: 13, display: "grid", gap: 4 }}>
            {s.email ? (
              <div>✉️ {s.email}</div>
            ) : (
              <div style={{ color: c.muted }}>
                ✉️ {t("builder.preview.emailPlaceholder")}
              </div>
            )}
            {s.phone ? <div>📞 {s.phone}</div> : null}
            {s.hours ? <div>🕘 {s.hours}</div> : null}
          </div>
        </Section>
      );
    case "page_links":
      return (
        <Section title={s.title}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {(otherPages.length
              ? otherPages
              : [t("builder.preview.otherPages")]
            ).map((p) => (
              <Btn key={p} primary={false}>
                {p} →
              </Btn>
            ))}
          </div>
        </Section>
      );
    case "order_tracking":
      return (
        <Section title={s.title}>
          {SAMPLE_ORDERS.map((o) => (
            <div
              key={o.name}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "8px 0",
                borderTop: `1px solid ${c.line}`,
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>
                  {t("builder.preview.order", { name: o.name })}
                </div>
                <div style={{ fontSize: 12, color: c.muted }}>
                  {sample(o.date)}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Pill color={o.tone}>{sample(o.status)}</Pill>
                <Btn primary={false}>{t("builder.preview.track")}</Btn>
              </div>
            </div>
          ))}
        </Section>
      );
    case "invoices":
      return (
        <Section title={s.title}>
          {SAMPLE_ORDERS.map((o) => (
            <div
              key={o.name}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "8px 0",
                borderTop: `1px solid ${c.line}`,
              }}
            >
              <div style={{ fontSize: 14 }}>
                <strong>{t("builder.preview.order", { name: o.name })}</strong>{" "}
                · {o.total}
              </div>
              <Btn primary={false}>{t("builder.preview.viewInvoice")}</Btn>
            </div>
          ))}
        </Section>
      );
    case "table": {
      const tbl = s.table ?? { columns: [], rows: [] };
      const cols: string[] = tbl.columns ?? [];
      if (!cols.length)
        return (
          <Section title={s.title}>
            <div style={{ color: c.muted, fontSize: 13 }}>
              {t("builder.table.addColumnFirst")}
            </div>
          </Section>
        );
      return (
        <Section title={s.title}>
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 13,
              }}
            >
              <thead>
                <tr>
                  {cols.map((h, i) => (
                    <th
                      key={i}
                      style={{
                        textAlign: "left",
                        padding: "6px 8px",
                        borderBottom: `1px solid ${c.line}`,
                        color: c.muted,
                        fontWeight: 600,
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(tbl.rows ?? []).map((r: string[], ri: number) => (
                  <tr
                    key={ri}
                    style={{
                      background: s.striped && ri % 2 ? "#f7f7f7" : undefined,
                    }}
                  >
                    {cols.map((_, ci) => (
                      <td
                        key={ci}
                        style={{
                          padding: "6px 8px",
                          borderBottom: `1px solid ${c.line}`,
                        }}
                      >
                        {r[ci]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      );
    }
    case "invoice_table":
      return (
        <Section title={s.title}>
          {s.search ? (
            <div
              style={{
                border: `1px solid ${c.line}`,
                borderRadius: 8,
                padding: "6px 10px",
                fontSize: 13,
                color: c.muted,
                marginBottom: 10,
              }}
            >
              {t("builder.preview.searchOrders")}
            </div>
          ) : null}
          <table
            style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}
          >
            <thead>
              <tr>
                {[
                  t("builder.preview.colOrder"),
                  t("builder.preview.colPo"),
                  t("builder.preview.colDate"),
                  t("builder.preview.colTotal"),
                  "",
                ].map((h, i) => (
                  <th
                    key={i}
                    style={{
                      textAlign: "left",
                      padding: "6px 8px",
                      borderBottom: `1px solid ${c.line}`,
                      color: c.muted,
                      fontWeight: 600,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SAMPLE_ORDERS.map((o, i) => (
                <tr key={o.name}>
                  <td
                    style={{
                      padding: "6px 8px",
                      borderBottom: `1px solid ${c.line}`,
                      fontWeight: 600,
                    }}
                  >
                    {o.name}
                  </td>
                  <td
                    style={{
                      padding: "6px 8px",
                      borderBottom: `1px solid ${c.line}`,
                    }}
                  >
                    {i ? "PO-2210" : "PO-2231"}
                  </td>
                  <td
                    style={{
                      padding: "6px 8px",
                      borderBottom: `1px solid ${c.line}`,
                    }}
                  >
                    {sample(o.date)}
                  </td>
                  <td
                    style={{
                      padding: "6px 8px",
                      borderBottom: `1px solid ${c.line}`,
                    }}
                  >
                    {o.total}
                  </td>
                  <td
                    style={{
                      padding: "6px 8px",
                      borderBottom: `1px solid ${c.line}`,
                      textAlign: "right",
                    }}
                  >
                    <Btn primary={false}>
                      {t("builder.preview.viewInvoice")}
                    </Btn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ fontSize: 11, color: c.muted, marginTop: 8 }}>
            {t("builder.preview.invoiceColumnsHint")}
          </div>
        </Section>
      );
    case "profile_fields":
      return (
        <Section title={s.title}>
          {s.intro ? (
            <div style={{ fontSize: 13, color: "#333", marginBottom: 10 }}>
              {s.intro}
            </div>
          ) : null}
          {[
            t("builder.preview.profileBirthday"),
            t("builder.preview.profileCompany"),
          ].map((label) => (
            <div key={label} style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 12, color: c.muted, marginBottom: 3 }}>
                {label}
              </div>
              <div
                style={{
                  border: `1px solid ${c.line}`,
                  borderRadius: 8,
                  height: 30,
                }}
              />
            </div>
          ))}
          <Btn>{s.buttonLabel || t("builder.preview.profileSave")}</Btn>
          <div style={{ fontSize: 11, color: c.muted, marginTop: 8 }}>
            {t("builder.preview.profileHint")}
          </div>
        </Section>
      );
    case "order_changes":
      return (
        <Section title={s.title}>
          <div style={{ fontSize: 13, color: "#333", marginBottom: 8 }}>
            {s.intro}
          </div>
          <div style={{ ...card, background: "#fafafa" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <strong style={{ fontSize: 14 }}>
                {t("builder.preview.order", { name: "#1043" })}
              </strong>
              <Pill color="#b28400">
                {t("builder.preview.minutesLeft", { count: 12 })}
              </Pill>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <Btn primary={false}>{t("builder.preview.changeAddress")}</Btn>
              <Btn primary={false}>{t("builder.preview.cancelOrder")}</Btn>
            </div>
          </div>
        </Section>
      );
    case "deals":
      return (
        <Section title={s.title}>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}
          >
            {[sample("deal1"), sample("deal2")].map((d, i) => (
              <div
                key={d}
                style={{
                  border: `1px dashed ${c.line}`,
                  borderRadius: 10,
                  padding: 10,
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 13 }}>{d}</div>
                <div
                  style={{
                    fontFamily: "monospace",
                    fontSize: 12,
                    background: "#f1f1f1",
                    display: "inline-block",
                    padding: "2px 6px",
                    borderRadius: 4,
                    margin: "6px 0",
                  }}
                >
                  {i ? "SHIPFREE" : "VIP20"}
                </div>
                <div>
                  <Btn>{t("builder.preview.shopNow")}</Btn>
                </div>
              </div>
            ))}
          </div>
        </Section>
      );
    case "wishlist":
      return (
        <Section title={s.title}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 8,
            }}
          >
            {[sample("wish1"), sample("wish2"), sample("wish3")].map((p) => (
              <div key={p} style={{ fontSize: 12 }}>
                <div
                  style={{
                    aspectRatio: "1",
                    background: "#ececec",
                    borderRadius: 8,
                    marginBottom: 4,
                  }}
                />
                {p}
              </div>
            ))}
          </div>
        </Section>
      );
    case "request_form":
      return (
        <Section title={s.title}>
          <div style={{ fontSize: 13, color: "#333", marginBottom: 8 }}>
            {s.intro}
          </div>
          {[sample("formNeed"), sample("formOrder"), sample("formMore")].map(
            (l) => (
              <div
                key={l}
                style={{
                  border: `1px solid ${c.line}`,
                  borderRadius: 8,
                  padding: "8px 10px",
                  fontSize: 13,
                  color: c.muted,
                  marginBottom: 6,
                }}
              >
                {l}
              </div>
            ),
          )}
          <Btn>{t("builder.preview.sendRequest")}</Btn>
        </Section>
      );
    default:
      return null;
  }
}
