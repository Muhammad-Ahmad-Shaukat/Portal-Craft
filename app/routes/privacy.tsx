import { redirect } from "@remix-run/node";
import { PRIVACY_POLICY_URL } from "../lib/support";

/** /privacy → the company's privacy policy (one policy, kept in one place) */
export const loader = async () => redirect(PRIVACY_POLICY_URL, 301);
