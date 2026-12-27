// Tiny test server for PortalCraft order webhooks. Not part of the app.
//
//   node scripts/webhook-receiver.mjs
//   $env:WEBHOOK_SECRET="pcwh_..."; node scripts/webhook-receiver.mjs   (PowerShell: also checks signatures)
//
// Listens on http://localhost:3000 (point ngrok at it). Every call is printed and saved to
// scripts/webhook-received/<time>.json so you can open the full order afterwards.
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.PORT || 3000);
const SECRET = process.env.WEBHOOK_SECRET || "";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "webhook-received");
fs.mkdirSync(OUT, { recursive: true });

http
  .createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      const h = req.headers;
      let sig = "not checked (start with WEBHOOK_SECRET set to check it)";
      if (SECRET) {
        const expected = crypto.createHmac("sha256", SECRET).update(raw, "utf8").digest("base64");
        sig = expected === h["x-portalcraft-hmac-sha256"] ? "VALID" : "INVALID";
      }
      let body = null;
      try {
        body = JSON.parse(raw);
      } catch {}
      const o = body?.order;
      console.log(`\n=== ${new Date().toLocaleTimeString()}  ${req.method} ${req.url}`);
      console.log(`topic:     ${h["x-portalcraft-topic"] ?? "-"}`);
      console.log(`shop:      ${h["x-portalcraft-shop-domain"] ?? "-"}`);
      console.log(`id:        ${h["x-portalcraft-webhook-id"] ?? "-"}`);
      console.log(`signature: ${sig}`);
      if (o) {
        const items = (o.line_items || []).map((l) => `${l.quantity}x ${l.title}`).join(", ");
        console.log(`order:     ${o.name} · ${o.total_price} ${o.currency} · ${o.email ?? "no email"}`);
        console.log(`items:     ${items || "-"}`);
      } else if (raw) {
        console.log(`body:      ${raw.slice(0, 300)}`);
      }
      if (raw) {
        const file = path.join(OUT, `${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
        fs.writeFileSync(file, body ? JSON.stringify({ headers: h, body }, null, 2) : raw);
        console.log(`saved:     ${file}`);
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"ok":true}');
    });
  })
  .listen(PORT, () => console.log(`Webhook receiver listening on http://localhost:${PORT}  (signature check: ${SECRET ? "on" : "off"})`));
