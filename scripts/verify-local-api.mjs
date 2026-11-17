// Synthetic local integration check; never logs passwords, secrets or cookies.
import { readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { totp } from "./local-totp.mjs";
const file = new URL("../apps/web/.env.local-accounts.json", import.meta.url),
  accounts = JSON.parse(readFileSync(file, "utf8"));
const origin = "http://127.0.0.1:3000";
async function call(path, body, cookie = "", method) {
  const r = await fetch(origin + path, {
    method: method || (body ? "POST" : "GET"),
    headers: {
      ...(body ? { "Content-Type": "application/json", Origin: origin } : {}),
      ...(method === "DELETE" ? { Origin: origin } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    status: r.status,
    data: await r.json(),
    cookie: r.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; "),
  };
}
function expect(condition, message) {
  if (!condition) throw new Error(message);
}
expect(
  (await call("/api/admin")).status === 401,
  "Anonymous staff access must be denied",
);
const customer = await call("/api/customer/auth", {
  email: accounts.customer.email,
  password: accounts.customer.password,
});
expect(customer.status === 200, "Customer sign-in failed");
const records = await call("/api/customer", undefined, customer.cookie);
expect(
  records.status === 200 &&
    records.data.bookings.some((b) => b.id === accounts.seed.booking),
  "Linked booking missing",
);
expect(
  (await call("/api/people", undefined, customer.cookie)).status === 401,
  "Customer entered staff directory",
);
const first = await call("/api/live-chat/auth", {
  email: accounts.owner.email,
  password: accounts.owner.password,
});
expect(
  first.status === 200 && first.data.mfaRequired,
  "Staff sign-in did not require MFA",
);
let owner = await call(
  "/api/live-chat/auth",
  {
    action: "verify",
    factorId: first.data.factorId,
    code: totp(accounts.owner.totpSecret),
  },
  first.cookie,
);
if (owner.status !== 200) {
  await new Promise((r) => setTimeout(r, 31000 - (Date.now() % 30000)));
  owner = await call(
    "/api/live-chat/auth",
    {
      action: "verify",
      factorId: first.data.factorId,
      code: totp(accounts.owner.totpSecret),
    },
    first.cookie,
  );
}
expect(owner.status === 200, "Staff TOTP verification failed");
for (const [path, property] of [
  ["/api/catalogue", "packages"],
  ["/api/content", "items"],
  ["/api/delivery", "projects"],
  ["/api/reports", "currencies"],
]) {
  const result = await call(path, undefined, owner.cookie);
  expect(
    result.status === 200 && Array.isArray(result.data[property]),
    `Connected module failed: ${path}`,
  );
}
const publicCatalogue = await call("/api/public");
expect(
  publicCatalogue.status === 200 && publicCatalogue.data.packages.length >= 4,
  "Published catalogue unavailable",
);
const enquiries = await call(
  "/api/admin?module=enquiries",
  undefined,
  owner.cookie,
);
expect(
  enquiries.status === 200 && Array.isArray(enquiries.data.data.rows),
  "Owner workspace unavailable",
);
accounts.publicVerificationKey ??= randomUUID();
writeFileSync(file, JSON.stringify(accounts, null, 2), { mode: 0o600 });
const payload = {
  key: accounts.publicVerificationKey,
  name: "Synthetic API Visitor",
  email: "visitor@leo.example",
  phone: "",
  interest: "Synthetic API verification",
  message: "Development verification only; no real enquiry.",
  locale: "en",
  timezone: "Asia/Kolkata",
  consent: true,
};
const one = await call("/api/public", payload),
  two = await call("/api/public", payload);
expect(
  one.status === 200 && two.status === 200 && one.data.id === two.data.id,
  "Public enquiry replay failed",
);
const inbox = await call(
  "/api/admin?module=enquiries",
  undefined,
  owner.cookie,
);
expect(
  inbox.data.data.rows.some((r) => r.id === one.data.id),
  "Website enquiry did not reach staff inbox",
);
const chatCookie = (await call("/api/live-chat/session")).cookie;
const chat = await call(
  "/api/live-chat/session",
  {
    action: "create",
    consent: true,
    details: {
      name: "Synthetic Chat Visitor",
      phone: "+910000000000",
      interest: "Synthetic local test",
      dates: "Flexible",
      people: "2",
      note: "Development test only",
    },
  },
  chatCookie,
);
expect(chat.status === 200, "Live chat creation failed");
const sessionId = chat.data.conversation.session.id;
expect(
  (
    await call(
      "/api/live-chat/agent",
      { action: "claim", sessionId },
      owner.cookie,
    )
  ).status === 200,
  "Agent claim failed",
);
const messageId = randomUUID();
const reply = {
  action: "reply",
  sessionId,
  messageId,
  text: "Synthetic real-agent API reply",
};
expect(
  (await call("/api/live-chat/agent", reply, owner.cookie)).status === 200,
  "Agent reply failed",
);
expect(
  (await call("/api/live-chat/agent", reply, owner.cookie)).status === 200,
  "Agent reply replay failed",
);
const conversation = await call(
  "/api/live-chat/session",
  undefined,
  chatCookie,
);
expect(
  conversation.data.conversation.messages.filter((m) => m.id === messageId)
    .length === 1,
  "Reply duplicated or missing in customer widget data",
);
expect(
  (await call("/api/live-chat/session")).data.conversation === null,
  "Anonymous visitor read another chat",
);
expect(
  (
    await call(
      "/api/live-chat/agent",
      { action: "close", sessionId },
      owner.cookie,
    )
  ).status === 200,
  "Chat close failed",
);
expect(
  (await call("/api/customer/auth", undefined, customer.cookie, "DELETE"))
    .status === 200,
  "Customer logout failed",
);
expect(
  (await call("/api/live-chat/auth", undefined, owner.cookie, "DELETE"))
    .status === 200,
  "Staff logout failed",
);
console.log(
  "Passed: real local customer sign-in, ownership-scoped portal, staff password + TOTP, denied anonymous staff access, public enquiry → staff inbox with replay protection, visitor → agent claim → reply → visitor with replay protection and conversation isolation, and sign-out. Browser rendering remains unverified.",
);
