import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { api } from "./api";

export default async () => {
  let eligible = false;
  try {
    const res = await api<{ eligible: boolean }>(`/api/order-eligibility?orderId=${encodeURIComponent(shopify.orderId)}`);
    eligible = res.eligible;
  } catch {
    eligible = false;
  }
  render(<MenuItem show={eligible} />, document.body);
};

function MenuItem({ show }: { show: boolean }) {
  if (!show) return null;
  // No href: clicking opens the modal from ActionModal.tsx
  return <s-button>Change or cancel</s-button>;
}
