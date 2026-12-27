import type { LoaderFunctionArgs } from "@remix-run/node";
import { redirect } from "@remix-run/node";
import { Form, useLoaderData } from "@remix-run/react";

import { login } from "../../shopify.server";

import { PRIVACY_POLICY_URL, SUPPORT_EMAIL } from "../../lib/support";
import styles from "./styles.module.css";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);

  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  return { showForm: Boolean(login) };
};

export default function App() {
  const { showForm } = useLoaderData<typeof loader>();

  return (
    <div className={styles.index}>
      <div className={styles.content}>
        <img className={styles.logo} src="/apple-touch-icon.png?v=3" alt="" width={72} height={72} />
        <h1 className={styles.heading}>PortalCraft: Account Pages</h1>
        <p className={styles.text}>
          Give customers helpful account pages — invoices, order tracking, special deals and more — so they need less
          support.
        </p>
        {showForm && (
          <Form className={styles.form} method="post" action="/auth/login">
            <label className={styles.label}>
              <span>Shop domain</span>
              <input className={styles.input} type="text" name="shop" />
              <span>e.g: my-shop-domain.myshopify.com</span>
            </label>
            <button className={styles.button} type="submit">
              Log in
            </button>
          </Form>
        )}
        <ul className={styles.list}>
          <li>
            <strong>Ready-made pages</strong>. Invoices, order tracking, special deals, wishlist, returns and a help
            center — live in your customer accounts in minutes.
          </li>
          <li>
            <strong>Self-service orders</strong>. Customers cancel or fix their address within the time you set, so
            you answer fewer emails.
          </li>
          <li>
            <strong>No code</strong>. Click-to-edit builder, automatic account menu and your store's own branding.
          </li>
        </ul>
        <p className={styles.footer}>
          <a href={PRIVACY_POLICY_URL}>Privacy policy</a> · <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </p>
      </div>
    </div>
  );
}
