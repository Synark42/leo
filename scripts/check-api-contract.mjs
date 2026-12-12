import { readFileSync } from "node:fs";

const route = readFileSync(new URL("../apps/web/app/api/capacity/route.ts", import.meta.url), "utf8");
const server = readFileSync(new URL("../apps/web/lib/admin-server.ts", import.meta.url), "utf8");
for (const name of ["hold.acquire", "hold.release", "booking.cancel"]) {
  if (!route.includes(name)) throw new Error(`Missing capacity action: ${name}`);
}
if (!server.includes('"leo_capacity_command"')) throw new Error("Capacity RPC is not allow-listed");
console.log("Capacity API contract checks passed.");
