import { spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
const name = `leo-core-test-${randomUUID().slice(0, 8)}`;
function command(args, input) {
  const r = spawnSync("docker", args, { input, encoding: "utf8" });
  if (r.status !== 0)
    throw new Error(r.stderr || r.error?.message || "Docker command failed");
  return r.stdout;
}
const psql = [
  "exec",
  "-i",
  name,
  "psql",
  "-U",
  "postgres",
  "-v",
  "ON_ERROR_STOP=1",
  "-At",
];
function sql(text) {
  return command(psql, text);
}
function concurrent(text) {
  return new Promise((resolve, reject) => {
    const p = spawn("docker", psql, { stdio: ["pipe", "pipe", "pipe"] });
    let output = "";
    p.stdout.on("data", (b) => (output += b));
    p.stderr.on("data", (b) => (output += b));
    p.on("error", reject);
    p.on("close", (status) => resolve({ status, output }));
    p.stdin.end(text);
  });
}
let started = false;
try {
  command([
    "run",
    "--rm",
    "--name",
    name,
    "-e",
    "POSTGRES_PASSWORD=leo-synthetic-only",
    "-d",
    "postgres:16-alpine",
  ]);
  started = true;
  for (let i = 0; i < 50; i++) {
    const r = spawnSync(
      "docker",
      [
        "exec",
        name,
        "sh",
        "-c",
        '[ "$(cat /proc/1/comm)" = postgres ] && pg_isready -U postgres',
      ],
      { stdio: "ignore" },
    );
    if (r.status === 0) break;
    await new Promise((r) => setTimeout(r, 200));
    if (i === 49) throw new Error("Postgres did not become ready");
  }
  sql(
    "create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;",
  );
  for (const file of [
    "supabase/migrations/202611100001_foundation.sql",
    "supabase/migrations/202611110002_live_chat.sql",
    "supabase/migrations/202611110003_operations_core.sql",
    "supabase/migrations/202611110004_content_public.sql",
    "supabase/migrations/202611110005_customer_portal.sql",
    "supabase/migrations/202611110006_delivery.sql",
    "supabase/migrations/202611110007_portable_hash.sql",
    "supabase/migrations/202611110008_catalogue.sql",
    "supabase/migrations/202611110009_query_indexes.sql",
    "supabase/migrations/202611110010_review_eligibility.sql",
    "supabase/tests/catalogue.sql",
    "supabase/tests/delivery.sql",
    "supabase/tests/content-public.sql",
    "supabase/tests/customer-portal.sql",
    "supabase/tests/live-chat.sql",
    "supabase/tests/operations-core.sql",
  ]) {
    sql(readFileSync(new URL("../" + file, import.meta.url), "utf8"));
    console.log(`Passed: ${file}`);
  }
  const a = "20000000-0000-4000-8000-000000000001",
    b = "20000000-0000-4000-8000-000000000002",
    pack = "20000000-0000-4000-8000-000000000010",
    dep = "20000000-0000-4000-8000-000000000011";
  sql(
    `insert into auth.users(id)values('${a}'),('${b}');insert into public.profiles(id,display_name,role)values('${a}','Concurrent A','sales'),('${b}','Concurrent B','sales');insert into leo.packages(id,slug,title)values('${pack}','concurrent','Concurrent synthetic pilot');insert into leo.departures(id,package_id,coordinator_id,starts_at,capacity,verified_supply)values('${dep}','${pack}','${a}',now()+interval '30 days',2,true);`,
  );
  const quotes = [];
  for (const actor of [a, b]) {
    const e = JSON.parse(
      sql(
        `select public.leo_command('${actor}','${randomUUID()}','enquiry.create','${JSON.stringify({ name: "Synthetic Traveller", email: "demo@example.com", phone: "", timezone: "Asia/Kolkata", locale: "en", interest: "Concurrent test", next_action: "Prepare quote" })}'::jsonb);`,
      ),
    ).id;
    const q = JSON.parse(
      sql(
        `select public.leo_command('${actor}','${randomUUID()}','quote.create','${JSON.stringify({ enquiry_id: e, kind: "tour", departure_id: dep, total_minor: 10000, currency: "INR", people: 2, expires_at: "2099-01-01T00:00:00Z", scope: "Synthetic concurrent test only" })}'::jsonb);`,
      ),
    ).id;
    const v = sql(
      `select id from leo.quote_versions where quote_id='${q}';`,
    ).trim();
    quotes.push({ actor, q, v });
  }
  const outcomes = await Promise.all(
    quotes.map(({ actor, q, v }) =>
      concurrent(
        `select public.leo_command('${actor}','${randomUUID()}','quote.accept','${JSON.stringify({ id: q, version_id: v, acceptance_note: "Recorded synthetic acceptance for concurrent test" })}'::jsonb);`,
      ),
    ),
  );
  if (
    outcomes.filter((x) => x.status === 0).length !== 1 ||
    sql(
      `select count(*) from leo.bookings where departure_id='${dep}';`,
    ).trim() !== "1"
  )
    throw new Error(
      "Concurrent final-seat protection failed: " + JSON.stringify(outcomes),
    );
  console.log(
    "Passed: competing last-seat requests produce exactly one booking",
  );
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  if (started) command(["stop", name]);
}
