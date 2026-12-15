import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { api, niceDate } from "../../account-pages/src/shared/api";
import { tr } from "../../account-pages/src/shared/i18n";

export default async () => {
  render(<ProfileBlock />, document.body);
};

type State =
  | { enabled: false }
  | {
      enabled: true;
      status: "none" | "pending" | "erasing";
      requestedAt?: string;
      message?: string;
      reasons?: string[];
      openOrders?: string[];
    };

const MODAL_ID = "acc-delete-modal";

function ProfileBlock() {
  const [data, setData] = useState<State | null>(null);
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const modal = useRef<any>(null);

  const load = () =>
    api<State>("/api/account-deletion")
      .then(setData)
      // If the app can't be reached, the Profile page simply doesn't show this section
      .catch(() => setData({ enabled: false }));

  useEffect(() => {
    load();
  }, []);

  const send = async (body: Record<string, unknown>) => {
    setBusy(true);
    setErr(null);
    try {
      const res = await api<{ status: "none" | "pending" | "erasing" }>(
        "/api/account-deletion",
        {
          method: "POST",
          body,
        },
      );
      modal.current?.hideOverlay?.();
      setConfirmed(false);
      setReason("");
      // Reload so a withdrawn request shows the delete button (and order checks) again
      if (res.status === "none") await load();
      else
        setData((d) =>
          d && d.enabled
            ? {
                ...d,
                status: res.status,
                requestedAt: new Date().toISOString(),
              }
            : d,
        );
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  // Switched off, not on the merchant's plan, or the app couldn't be reached: show nothing on the Profile page
  if (!data || !data.enabled) return null;

  if (data.status === "erasing") {
    return (
      <s-section heading={tr("Delete account")}>
        <s-paragraph>
          {tr(
            "Your account is being deleted. This can take a few days. If you change your mind, contact the store as soon as possible.",
          )}
        </s-paragraph>
      </s-section>
    );
  }

  if (data.status === "pending") {
    return (
      <s-section heading={tr("Delete account")}>
        <s-stack gap="base">
          <s-paragraph>
            {data.requestedAt
              ? tr(
                  "You asked to delete your account on {date}. The store will review your request and let you know.",
                  {
                    date: niceDate(data.requestedAt),
                  },
                )
              : tr(
                  "You asked to delete your account. The store will review your request and let you know.",
                )}
          </s-paragraph>
          {err ? <s-banner tone="critical">{err}</s-banner> : null}
          <s-stack direction="inline">
            <s-button
              variant="secondary"
              loading={busy}
              onClick={() => send({ withdraw: true })}
            >
              {tr("Withdraw request")}
            </s-button>
          </s-stack>
        </s-stack>
      </s-section>
    );
  }

  const openOrders = data.openOrders ?? [];
  return (
    <s-section heading={tr("Delete account")}>
      <s-stack gap="base">
        <s-paragraph>
          {tr(
            "Permanently delete your account and the personal details this store keeps about you.",
          )}
        </s-paragraph>
        {data.message ? <s-paragraph>{data.message}</s-paragraph> : null}
        {openOrders.length ? (
          <s-banner tone="info">
            {tr(
              "You have an order that's still on its way ({orders}). You can delete your account once it has arrived.",
              {
                orders: openOrders.slice(0, 3).join(", "),
              },
            )}
          </s-banner>
        ) : (
          <s-stack direction="inline">
            <s-button
              tone="critical"
              variant="secondary"
              command="--show"
              commandFor={MODAL_ID}
            >
              {tr("Delete account")}
            </s-button>
          </s-stack>
        )}
      </s-stack>

      <s-modal id={MODAL_ID} ref={modal} heading={tr("Delete your account?")}>
        <s-stack gap="base">
          <s-unordered-list>
            <s-list-item>
              {tr(
                "You won't be able to sign in or see your orders here any more.",
              )}
            </s-list-item>
            <s-list-item>
              {tr(
                "Your saved addresses, wishlist and profile details will be removed.",
              )}
            </s-list-item>
            <s-list-item>
              {tr(
                "The store may keep records it needs by law, such as invoices.",
              )}
            </s-list-item>
          </s-unordered-list>
          <s-select
            label={tr("Why are you leaving? (optional)")}
            value={reason}
            onChange={(e: any) =>
              setReason(String(e.currentTarget?.value ?? ""))
            }
          >
            <s-option value="">{tr("Choose a reason")}</s-option>
            {(data.reasons ?? []).map((r) => (
              <s-option key={r} value={r}>
                {tr(r)}
              </s-option>
            ))}
          </s-select>
          <s-checkbox
            checked={confirmed}
            onChange={(e: any) =>
              setConfirmed(Boolean(e.currentTarget?.checked))
            }
          >
            {tr("I understand this can't be undone.")}
          </s-checkbox>
          {err ? <s-banner tone="critical">{err}</s-banner> : null}
        </s-stack>
        <s-button
          slot="primary-action"
          tone="critical"
          variant="primary"
          disabled={!confirmed}
          loading={busy}
          onClick={() => send({ confirm: true, reason })}
        >
          {tr("Delete my account")}
        </s-button>
        <s-button
          slot="secondary-actions"
          variant="secondary"
          command="--hide"
          commandFor={MODAL_ID}
        >
          {tr("Keep my account")}
        </s-button>
      </s-modal>
    </s-section>
  );
}
