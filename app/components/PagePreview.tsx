import type { CSSProperties, ReactNode } from "react";
import type { Block } from "../lib/catalog";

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

const SAMPLE_ORDERS = [
  { name: "#1042", date: "Nov 24", status: "On its way", tone: "#2c6ecb", total: "$84.00" },
  { name: "#1039", date: "Nov 12", status: "Delivered", tone: "#29845a", total: "$129.50" },
];

export function PagePreview({ title, blocks, selectedId, onSelect, otherPages = [] }: Props) {
  return (
    <div
      style={{
        background: c.bg,
        borderRadius: 16,
        border: `1px solid ${c.line}`,
        overflow: "hidden",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        color: c.ink,
      }}
    >
      {/* Fake account header */}
      <div style={{ background: c.surface, borderBottom: `1px solid ${c.line}`, padding: "10px 14px", display: "flex", gap: 14, fontSize: 12, color: c.muted, alignItems: "center" }}>
        <strong style={{ color: c.ink, fontSize: 13 }}>Your store</strong>
        <span>Orders</span>
        <span>Profile</span>
        <span style={{ color: c.ink, fontWeight: 600, borderBottom: `2px solid ${c.ink}`, paddingBottom: 2 }}>
          {title || "Untitled"}
        </span>
      </div>

      <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12, maxHeight: 640, overflowY: "auto" }}>
        <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em" }}>{title || "Untitled page"}</div>
        {blocks.length === 0 && (
          <div style={{ ...card, textAlign: "center", color: c.muted, padding: 32 }}>
            Your page is empty. Add a block to get started.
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
              outline: selectedId === b.id ? "2px solid #2c6ecb" : "2px solid transparent",
              outlineOffset: 3,
              borderRadius: 12,
              transition: "outline-color .15s",
            }}
            title="Click to edit this block"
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
      {title ? <div style={{ fontWeight: 650, marginBottom: 10 }}>{title}</div> : null}
      {children}
    </div>
  );
}

function Pill({ children, color }: { children: ReactNode; color: string }) {
  return (
    <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 99, background: `${color}1a`, color, fontWeight: 600 }}>
      {children}
    </span>
  );
}

function Btn({ children, primary = true }: { children: ReactNode; primary?: boolean }) {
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

export function PreviewBlock({ block, otherPages }: { block: Block; otherPages: string[] }) {
  const s = block.settings || {};
  switch (block.type) {
    case "heading":
      return <div style={{ fontSize: 17, fontWeight: 700 }}>{s.text}</div>;
    case "text":
      return <div style={{ fontSize: 14, lineHeight: 1.5, color: "#333", whiteSpace: "pre-wrap" }}>{s.text}</div>;
    case "image":
      return s.url ? (
        <img src={s.url} alt={s.alt || ""} style={{ width: "100%", borderRadius: 12, display: "block" }} />
      ) : (
        <div style={{ ...card, height: 120, display: "grid", placeItems: "center", color: c.muted, borderStyle: "dashed" }}>
          Image — add a link in the block settings
        </div>
      );
    case "button":
      return (
        <div>
          <Btn primary={s.style !== "secondary"}>{s.label || "Button"}</Btn>
        </div>
      );
    case "banner": {
      const tone = s.tone === "success" ? "#29845a" : s.tone === "warning" ? "#b28400" : "#2c6ecb";
      return (
        <div style={{ borderRadius: 12, padding: 12, background: `${tone}14`, borderLeft: `4px solid ${tone}` }}>
          {s.title ? <div style={{ fontWeight: 650 }}>{s.title}</div> : null}
          {s.text ? <div style={{ fontSize: 13, color: "#333" }}>{s.text}</div> : null}
        </div>
      );
    }
    case "divider":
      return <hr style={{ border: 0, borderTop: `1px solid ${c.line}`, margin: "4px 0" }} />;
    case "faq":
      return (
        <Section title={s.title}>
          {(s.items || []).map((it: any, i: number) => (
            <div key={i} style={{ borderTop: i ? `1px solid ${c.line}` : "none", padding: "8px 0", display: "flex", justifyContent: "space-between", fontSize: 14 }}>
              <span>{it.q || "Question"}</span>
              <span style={{ color: c.muted }}>＋</span>
            </div>
          ))}
        </Section>
      );
    case "contact":
      return (
        <Section title={s.title}>
          <div style={{ fontSize: 13, display: "grid", gap: 4 }}>
            {s.email ? <div>✉️ {s.email}</div> : <div style={{ color: c.muted }}>✉️ your@email.com</div>}
            {s.phone ? <div>📞 {s.phone}</div> : null}
            {s.hours ? <div>🕘 {s.hours}</div> : null}
          </div>
        </Section>
      );
    case "page_links":
      return (
        <Section title={s.title}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {(otherPages.length ? otherPages : ["Your other pages"]).map((p) => (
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
            <div key={o.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderTop: `1px solid ${c.line}` }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Order {o.name}</div>
                <div style={{ fontSize: 12, color: c.muted }}>{o.date}</div>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Pill color={o.tone}>{o.status}</Pill>
                <Btn primary={false}>Track</Btn>
              </div>
            </div>
          ))}
        </Section>
      );
    case "invoices":
      return (
        <Section title={s.title}>
          {SAMPLE_ORDERS.map((o) => (
            <div key={o.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderTop: `1px solid ${c.line}` }}>
              <div style={{ fontSize: 14 }}>
                <strong>Order {o.name}</strong> · {o.total}
              </div>
              <Btn primary={false}>View invoice</Btn>
            </div>
          ))}
        </Section>
      );
    case "order_changes":
      return (
        <Section title={s.title}>
          <div style={{ fontSize: 13, color: "#333", marginBottom: 8 }}>{s.intro}</div>
          <div style={{ ...card, background: "#fafafa" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 14 }}>Order #1043</strong>
              <Pill color="#b28400">12 min left to change</Pill>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <Btn primary={false}>Change address</Btn>
              <Btn primary={false}>Cancel order</Btn>
            </div>
          </div>
        </Section>
      );
    case "deals":
      return (
        <Section title={s.title}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {["20% off sneakers", "Free shipping"].map((d, i) => (
              <div key={d} style={{ border: `1px dashed ${c.line}`, borderRadius: 10, padding: 10 }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{d}</div>
                <div style={{ fontFamily: "monospace", fontSize: 12, background: "#f1f1f1", display: "inline-block", padding: "2px 6px", borderRadius: 4, margin: "6px 0" }}>
                  {i ? "SHIPFREE" : "VIP20"}
                </div>
                <div>
                  <Btn>Shop now</Btn>
                </div>
              </div>
            ))}
          </div>
        </Section>
      );
    case "wishlist":
      return (
        <Section title={s.title}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
            {["Linen shirt", "Leather bag", "Sunglasses"].map((p) => (
              <div key={p} style={{ fontSize: 12 }}>
                <div style={{ aspectRatio: "1", background: "#ececec", borderRadius: 8, marginBottom: 4 }} />
                {p}
              </div>
            ))}
          </div>
        </Section>
      );
    case "request_form":
      return (
        <Section title={s.title}>
          <div style={{ fontSize: 13, color: "#333", marginBottom: 8 }}>{s.intro}</div>
          {["What do you need?", "Order number", "Tell us more"].map((l) => (
            <div key={l} style={{ border: `1px solid ${c.line}`, borderRadius: 8, padding: "8px 10px", fontSize: 13, color: c.muted, marginBottom: 6 }}>
              {l}
            </div>
          ))}
          <Btn>Send request</Btn>
        </Section>
      );
    default:
      return null;
  }
}
