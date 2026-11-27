import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { api, money } from "./api";

export default async () => {
  render(<ActionModal />, document.body);
};

type Eligible = {
  eligible: boolean;
  refundOnCancel?: boolean;
  order?: {
    id: string;
    name: string;
    total: { amount: string; currencyCode: string } | null;
    canCancel: boolean;
    canEditAddress: boolean;
    editableUntil: string | null;
    shippingAddress: Record<string, string> | null;
  };
};

function minutesLeft(iso?: string | null) {
  if (!iso) return 0;
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 60000));
}

function ActionModal() {
  const [data, setData] = useState<Eligible | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [mode, setMode] = useState<"choose" | "address" | "cancel" | "done">("choose");
  const [doneMsg, setDoneMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => {
    api<Eligible>(`/api/order-eligibility?orderId=${encodeURIComponent(shopify.orderId)}`)
      .then((d) => {
        setData(d);
        const a = d.order?.shippingAddress || {};
        setForm({
          firstName: a.firstName || "",
          lastName: a.lastName || "",
          address1: a.address1 || "",
          address2: a.address2 || "",
          city: a.city || "",
          zip: a.zip || "",
          phone: a.phone || "",
        });
      })
      .catch((e) => setErr(e.message));
  }, []);

  const order = data?.order;
  const heading = order ? `Change order ${order.name}` : "Change your order";

  const run = async (body: Record<string, unknown>, msg: string) => {
    setBusy(true);
    setErr(null);
    try {
      await api("/api/order-change", { method: "POST", body: { orderId: shopify.orderId, ...body } });
      setDoneMsg(msg);
      setMode("done");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!data && !err) {
    return (
      <s-customer-account-action heading={heading}>
        <s-skeleton-paragraph />
      </s-customer-account-action>
    );
  }

  if (!order || !data?.eligible) {
    return (
      <s-customer-account-action heading={heading}>
        <s-paragraph>{err || "Sorry, this order can no longer be changed. Please contact us if you need help."}</s-paragraph>
        <s-button slot="primary-action" onClick={() => shopify.close()}>
          Close
        </s-button>
      </s-customer-account-action>
    );
  }

  if (mode === "done") {
    return (
      <s-customer-account-action heading={heading}>
        <s-banner tone="success" heading="All done">
          <s-paragraph>{doneMsg}</s-paragraph>
        </s-banner>
        <s-button slot="primary-action" onClick={() => shopify.close()}>
          Close
        </s-button>
      </s-customer-account-action>
    );
  }

  if (mode === "cancel") {
    return (
      <s-customer-account-action heading={`Cancel order ${order.name}?`}>
        <s-stack direction="block" gap="base">
          <s-paragraph>
            {data?.refundOnCancel
              ? `This can't be undone. If you've already paid ${money(order.total)}, it goes back to your original payment method.`
              : "This can't be undone. If you've already paid, the store will contact you about your refund."}
          </s-paragraph>
          {err ? (
            <s-banner tone="critical">
              <s-paragraph>{err}</s-paragraph>
            </s-banner>
          ) : null}
        </s-stack>
        <s-button
          slot="primary-action"
          tone="critical"
          loading={busy}
          onClick={() => run({ action: "cancel" }, `Order ${order.name} is cancelled. We've sent you a confirmation email.`)}
        >
          Yes, cancel order
        </s-button>
        <s-button slot="secondary-actions" disabled={busy} onClick={() => setMode("choose")}>
          Go back
        </s-button>
      </s-customer-account-action>
    );
  }

  if (mode === "address") {
    const a = order.shippingAddress || {};
    const field = (key: string, label: string, required = false) => (
      <s-text-field
        label={label}
        value={form[key]}
        required={required}
        onInput={(e: any) => setForm((f) => ({ ...f, [key]: e.currentTarget.value }))}
      />
    );
    return (
      <s-customer-account-action heading="New delivery address">
        <s-stack direction="block" gap="small">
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
          {err ? (
            <s-banner tone="critical">
              <s-paragraph>{err}</s-paragraph>
            </s-banner>
          ) : null}
        </s-stack>
        <s-button
          slot="primary-action"
          loading={busy}
          onClick={() => run({ action: "address", address: form }, `The delivery address for order ${order.name} is updated.`)}
        >
          Save address
        </s-button>
        <s-button slot="secondary-actions" disabled={busy} onClick={() => setMode("choose")}>
          Go back
        </s-button>
      </s-customer-account-action>
    );
  }

  const mins = minutesLeft(order.editableUntil);
  return (
    <s-customer-account-action heading={heading}>
      <s-stack direction="block" gap="base">
        <s-paragraph>
          You have about {mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`} left to change this
          order. What would you like to do?
        </s-paragraph>
        <s-stack direction="block" gap="small">
          {order.canEditAddress ? (
            <s-button variant="secondary" inlineSize="fill" onClick={() => setMode("address")}>
              Change delivery address
            </s-button>
          ) : null}
          {order.canCancel ? (
            <s-button variant="secondary" tone="critical" inlineSize="fill" onClick={() => setMode("cancel")}>
              Cancel order
            </s-button>
          ) : null}
        </s-stack>
      </s-stack>
      <s-button slot="primary-action" variant="secondary" onClick={() => shopify.close()}>
        Close
      </s-button>
    </s-customer-account-action>
  );
}
