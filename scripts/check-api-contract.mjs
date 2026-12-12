import { readFileSync } from "node:fs";

const route = readFileSync(new URL("../apps/web/app/api/capacity/route.ts", import.meta.url), "utf8");
const server = readFileSync(new URL("../apps/web/lib/admin-server.ts", import.meta.url), "utf8");
for (const name of ["hold.acquire", "hold.release", "booking.cancel"]) {
  if (!route.includes(name)) throw new Error(`Missing capacity action: ${name}`);
}
if (!server.includes('"leo_capacity_command"')) throw new Error("Capacity RPC is not allow-listed");
const finance = readFileSync(new URL("../apps/web/app/api/finance/route.ts", import.meta.url), "utf8");
for (const name of ["refund.request", "refund.approve", "refund.reject"]) {
  if (!finance.includes(name)) throw new Error(`Missing finance action: ${name}`);
}
if (!server.includes('"leo_finance"')) throw new Error("Finance RPC is not allow-listed");
const customer = readFileSync(new URL("../apps/web/app/api/customer/route.ts", import.meta.url), "utf8");
if (!customer.includes('"quote.accept"')) throw new Error("Customer quote acceptance is missing");
if (!server.includes('"leo_customer_quotes"') || !server.includes('"leo_customer_accept_quote"'))
  throw new Error("Customer quote RPCs are not allow-listed");
console.log("Capacity, finance, and customer API contract checks passed.");
