import WebSocket from "ws";
// Local-only synthetic provisioning. Never use this against a hosted project.
import { totp } from "./local-totp.mjs";
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { randomBytes, randomUUID, createHash } from "node:crypto";
const root = new URL("../", import.meta.url),
  accountFile = new URL(
    "../apps/web/.env.local-accounts.json",
    import.meta.url,
  );
const status = spawnSync(
  "npx",
  ["--yes", "supabase@3.1.0", "status", "--output", "json"],
  { cwd: root, encoding: "utf8" },
);
if (status.status !== 0)
  throw new Error("Start the Leo local Supabase project first.");
const env = JSON.parse(status.stdout);
const url = env.API_URL;
if (url !== "http://127.0.0.1:57321")
  throw new Error(
    "Refusing to provision anything except the dedicated Leo local API on 57321.",
  );
const admin = createClient(url, env.SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
  realtime: { transport: WebSocket },
});
function check(result) {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}
const accounts = existsSync(accountFile)
  ? JSON.parse(readFileSync(accountFile, "utf8"))
  : {};
for (const role of ["owner", "customer", "field"]) {
  if (!accounts[role]) {
    const password = randomBytes(24).toString("base64url");
    const email = `${role}@leo.example`;
    const { user } = check(
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      }),
    );
    accounts[role] = { id: user.id, email, password };
    writeFileSync(accountFile, JSON.stringify(accounts, null, 2), {
      mode: 0o600,
    });
  }
  check(
    await admin.from("profiles").upsert({
      id: accounts[role].id,
      display_name: `Local Demo ${role}`,
      role,
    }),
  );
}

const client = createClient(url, env.ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
  realtime: { transport: WebSocket },
});
check(
  await client.auth.signInWithPassword({
    email: accounts.owner.email,
    password: accounts.owner.password,
  }),
);
if (!accounts.owner.totpSecret) {
  const factor = check(
    await client.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Leo local test authenticator",
    }),
  );
  accounts.owner.totpSecret = factor.totp.secret;
  accounts.owner.factorId = factor.id;
  writeFileSync(accountFile, JSON.stringify(accounts, null, 2), {
    mode: 0o600,
  });
  check(
    await client.auth.mfa.challengeAndVerify({
      factorId: factor.id,
      code: totp(factor.totp.secret),
    }),
  );
}
async function rpc(name, args) {
  if (args.p_key) {
    const { p_key, ...stable } = args;
    void p_key;
    const signature = createHash("sha256")
      .update(name + JSON.stringify(stable))
      .digest("hex");
    accounts.commandKeys ??= {};
    accounts.commandKeys[signature] ??= randomUUID();
    args.p_key = accounts.commandKeys[signature];
    writeFileSync(accountFile, JSON.stringify(accounts, null, 2), {
      mode: 0o600,
    });
  }
  return check(await admin.rpc(name, args));
}
const actor = accounts.owner.id;
async function cmd(action, payload, key = randomUUID()) {
  return rpc("leo_command", {
    p_actor: actor,
    p_key: key,
    p_action: action,
    p_payload: payload,
  });
}
if (!accounts.seed) {
  const pack = spawnSync(
    "docker",
    [
      "exec",
      "supabase_db_leo-local",
      "psql",
      "-U",
      "postgres",
      "-At",
      "-c",
      "select id from leo.packages where slug='spiti'",
    ],
    { encoding: "utf8" },
  );
  if (pack.status !== 0 || !pack.stdout.trim())
    throw new Error("Synthetic catalogue seed is missing.");
  const departure = await cmd("departure.create", {
    package_id: pack.stdout.trim(),
    starts_at: "2026-12-12T06:00:00Z",
    capacity: 12,
    verified_supply: true,
  });
  const enquiry = await cmd("enquiry.create", {
    name: "Local Demo Traveller",
    email: accounts.customer.email,
    phone: "",
    timezone: "Asia/Kolkata",
    locale: "en",
    interest: "Synthetic Spiti pilot",
    next_action: "Confirm travel preferences",
  });
  const quote = await cmd("quote.create", {
    enquiry_id: enquiry.id,
    kind: "tour",
    departure_id: departure.id,
    total_minor: 5780000,
    currency: "INR",
    people: 2,
    expires_at: "2099-01-01T00:00:00Z",
    scope:
      "SYNTHETIC DEMO ONLY. Two travellers on a sample mountain journey. Accommodation, route, transport and cancellation terms require an approved real quote before travel.",
  });
  const quotes = await rpc("leo_workspace", {
    p_actor: actor,
    p_module: "quotes",
    p_limit: 100,
  });
  const row = quotes.rows.find((q) => q.id === quote.id);
  const booking = await cmd("quote.accept", {
    id: quote.id,
    version_id: row.version_id,
    acceptance_note:
      "Synthetic acceptance for local development only; no real customer consent or booking.",
  });
  await rpc("leo_people", {
    p_actor: actor,
    p_action: "link",
    p_payload: {
      profile_id: accounts.customer.id,
      contact_id: (
        await rpc("leo_workspace", { p_actor: actor, p_module: "enquiries" })
      ).rows.find((e) => e.id === enquiry.id).contact_id,
    },
  });
  const enquiryEvent = await cmd("enquiry.create", {
    name: "Local Demo Event Client",
    email: "event@leo.example",
    phone: "",
    timezone: "Asia/Kolkata",
    locale: "en",
    interest: "Synthetic celebration pilot",
    next_action: "Approve event scope",
  });
  const eq = await cmd("quote.create", {
    enquiry_id: enquiryEvent.id,
    kind: "event",
    departure_id: "",
    total_minor: 45000000,
    currency: "INR",
    people: 60,
    expires_at: "2099-01-01T00:00:00Z",
    scope:
      "SYNTHETIC DEMO ONLY. A 60-guest celebration planning example. No supplier or venue is reserved.",
  });
  const ev = (
    await rpc("leo_workspace", { p_actor: actor, p_module: "quotes" })
  ).rows.find((q) => q.id === eq.id);
  const event = await cmd("quote.accept", {
    id: eq.id,
    version_id: ev.version_id,
    acceptance_note: "Synthetic event acceptance for local development only.",
  });
  await cmd("receipt.record", {
    id: booking.id,
    kind: "tour",
    amount_minor: 1000000,
    currency: "INR",
    reference: "LOCAL-DEMO-001",
  });
  for (const [kind, id] of [
    ["tour", departure.id],
    ["event", event.id],
  ])
    await rpc("leo_delivery", {
      p_actor: actor,
      p_kind: kind,
      p_id: id,
      p_action: "task.create",
      p_payload: { title: "Review synthetic pilot checklist", due_at: "" },
      p_key: randomUUID(),
    });
  accounts.seed = {
    departure: departure.id,
    booking: booking.id,
    event: event.id,
  };
  writeFileSync(accountFile, JSON.stringify(accounts, null, 2), {
    mode: 0o600,
  });
}
const config = `NEXT_PUBLIC_SUPABASE_URL=${url}\nNEXT_PUBLIC_SUPABASE_ANON_KEY=${env.ANON_KEY}\nSUPABASE_SERVICE_ROLE_KEY=${env.SERVICE_ROLE_KEY}\nCHAT_SITE_ORIGIN=http://127.0.0.1:3000\nNEXT_PUBLIC_WHATSAPP_NUMBER=919037264535\nLEO_ENQUIRY_OWNER_ID=${actor}\n`;
const envFile = new URL("../apps/web/.env.local", import.meta.url);
if (
  existsSync(envFile) &&
  !readFileSync(envFile, "utf8").includes("http://127.0.0.1:57321")
)
  throw new Error("Refusing to replace a non-Leo-local environment file.");
writeFileSync(envFile, config, { mode: 0o600 });
console.log(
  "Dedicated local backend and synthetic accounts are ready. Credentials are in apps/web/.env.local-accounts.json (ignored by Git). Restart the web server.",
);
