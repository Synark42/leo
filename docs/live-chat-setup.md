# In-site Leo → human-agent chat

The customer stays in Leo’s widget. The separate green WhatsApp button remains optional; bot handoff no longer redirects to WhatsApp.

## Flow

1. Customer selects **Connect to a real agent** or asks Leo for a human.
2. Leo collects name, contact, trip/event, dates, people, and optional notes. Customer reviews and agrees to share/store these details.
3. Server creates a waiting conversation in Supabase. The widget shows waiting only after the server confirms persistence. A random customer capability is held in an HttpOnly, SameSite cookie; the database stores only its SHA-256 hash.
4. Staff sign in at `/agent` with an individually provisioned account and a verified TOTP authenticator. The unclaimed queue shows minimal lead details. Claiming is atomic; one agent can join. Only the assigned agent can retrieve contact information or send/close a conversation.
5. Human replies appear in the same widget, polling every four seconds while visible. The bot stops producing replies during human chat. Failed messages retain stable IDs for safe retry. No simulated agents, online promise, delivery estimate, or automatic WhatsApp message is used.
6. Staff close the conversation; customer can start a new one. Reloading recovers the conversation using its cookie for up to seven days. Only the latest 500 messages are returned. Closing the browser or clearing cookies on that device can end access; there is no cross-device customer login yet.

## Activation (not configured in this checkout)

1. Create a Leo-owned **staging** Supabase project and approve its region, billing and data retention. Apply the foundation migration, then `supabase/migrations/202611110002_live_chat.sql`.
2. In `apps/web/.env.local`, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `CHAT_SITE_ORIGIN`. Copy the variable names from `.env.example`. Keep service credentials server-only and out of chat, commits and logs. `CHAT_SITE_ORIGIN` must match the exact browser origin, including local host/port. Use HTTPS in staging and production for secure cookies.
3. Provision each staff member in Supabase Auth, insert their matching UUID into `public.profiles` with `sales` or `owner`, and enroll/verify a TOTP factor through an approved account-enrollment flow. This inbox supports verifying existing factors; self-service factor enrollment/recovery is not implemented. Browser clients cannot grant themselves roles.
4. Restart Next.js, sign in at `/agent`, enter the authenticator code, and keep the inbox open. Password-only access is rejected. Sessions expire after at most one hour; sign in again (no refresh-token storage). No staff signup endpoint is provided.
5. On a second browser/device, request an agent using synthetic details. Confirm the queue → claim → messages in both directions → close flow. Repeat with a second staff member and customer to verify isolation. A customer must not be able to access another browser’s session.
6. Agree support hours/duty coverage and retention before public use. Put gateway rate limits and bot protection on intake/login; current per-process limits are a best-effort fallback, with a transactional per-session message rate limit in SQL. Trust proxy IP headers only behind your controlled hosting gateway. Set up alerts for failed handoffs and stale queues.
7. Agree and implement database retention cleanup, backups and recovery. Seven-day session expiry blocks access; it **does not delete stored chat/contact data**. No cleanup job runs automatically. Disable body/cookie logging in application and hosting diagnostics. Complete staging acceptance and Leo launch approval before production deployment.

## Database controls

Chat tables have RLS enabled and browser table grants revoked. Customer/agent mutations use server-only RPCs with explicit actor/ownership checks and row locks. RPC execute permission is revoked from public/anonymous/authenticated roles and granted only to service_role. The server validates the Supabase user, role and AAL2 assurance before any inbox operation. Claims/replies/closures add metadata to the audit log without copying message contents into it. Browser code does not receive service keys, agent JWTs or capability hashes.

The queue is limited to 100 open waiting/assigned conversations. This initial inbox has no reassignment, agent notifications outside the visible tab, attachments, SSO or recovery UI. Owner reassignment should be a separately audited workflow.

## Verification

Both SQL migrations applied successfully to a disposable PostgreSQL 16 container with a minimal synthetic Auth schema. `supabase/tests/live-chat.sql` passed: role denial, competing claimant denial, reply ownership, replay deduplication, token mismatch, closed/expired rejection, and denied browser grants. A separate concurrent test produced exactly one winner and one join message from two agent claims. The container is removed after verification.

`npm test` includes intake, same-origin POST, body size, and server role/MFA checks, alongside the domain tests. These mocked-auth tests do not replace a real Supabase Auth/TOTP integration test. Production provider configuration and full browser/customer-agent end-to-end verification are still required. Previous browser access-policy restrictions prevented visual QA in this session.

Reference implementation guidance: [Supabase Auth REST API](https://github.com/supabase/auth/blob/master/openapi.yaml), [database functions and permissions](https://supabase.com/docs/guides/database/functions), and [server-only service credentials](https://supabase.com/docs/guides/database/secure-data).
