# Operations core rebuild — 11 November 2026

See [current implementation status](implementation-status.md) for subsequent additions. This document describes the initial server-backed operational slice. It is not a completed production platform or launch approval.

## Open and configure

Run `npm ci` and `npm run dev`, then open `/admin`. Without credentials the workspace offers an explicitly read-only synthetic preview. The public website still includes legacy browser-storage demonstrations; those records are not synchronised to the new workspace.

For staging, use a separate Supabase project. Apply all migration files in `supabase/migrations` in filename order, then `supabase/seed.sql`. Set the variables from `.env.example` in `apps/web/.env.local`. Keep the service role key server-only. Follow `docs/live-chat-setup.md` to provision named staff profiles and TOTP. The same session protects `/admin` and `/agent`; the latter remains limited to sales and owner roles. Do not create privileged roles through user-editable metadata.

The additive `leo` schema is canonical for the new operations workspace. Earlier `public` prototype tables remain intact; live chat continues using its existing public tables. There is no automatic legacy data migration. Browser roles have no direct access to the canonical schema. Server RPCs check both staff permissions and record assignment, using the actor from the verified session. `leo.role_grants` supports additional roles; an owner is privileged. Capability results tailor navigation but do not replace database checks. Migration `202612120011_capacity_lifecycle.sql` adds protected expiring hold acquire/release and booking cancellation commands. Migration `202612120012_refund_approvals.sql` adds finance-only refund approval and durable outbox events. Migration `202612120013_customer_quote_acceptance.sql` adds a customer-linked quote list and server-authorised quote acceptance; these migrations do not issue a gateway refund or settle a payment.

## Working slice

- Enquiry creation and scoped queues, with owner and next action.
- Verified departures, immutable quote versions and acceptance evidence.
- Atomic acceptance creates one booking or event project. Concurrent capacity checks include confirmed seats and active holds.
- Finance records collections and allocations separately from confirmed value. Currency mismatches and overpayments are rejected. Collections here are manually recorded receipts, not gateway confirmations or formal accounting entries.
- Assigned support case creation, immutable audit entries and transactional outbox records.
- Shared strict command validation, integer minor-unit money, stable retry keys and server pagination/search.
- Read-only preview, light/dark admin themes, six-language navigation and Arabic RTL. Operational forms and detailed text remain English; translations need fluent review.

Packages and roles are provisioned administratively at this stage. Lookup selectors fetch at most 100 permitted records. Larger datasets need dedicated searchable selectors. Offset pagination and indexed queues are a pilot baseline, not a measured performance guarantee.

## Package choices

Next.js/TypeScript route handlers and PostgreSQL keep business transactions in one deployable application. Zod validates command boundaries; Supabase SDK accesses service-only RPCs; TanStack Query handles server state and TanStack Table v9 renders tables. React Hook Form and Radix Dialog support forms and dialogs. next-intl and next-themes provide localisation and theme foundations. Exact versions are locked in package-lock.json. Avoid replacing atomic database rules with client calculations.

## Verification

`npm run lint`, `npm test`, `npm run typecheck`, `npm run build`, and `npm run test:db` are the checks. Database verification requires Docker, starts an isolated PostgreSQL 16 container without exposed ports, applies all migrations, runs chat and operations SQL tests, tests competing last-seat requests, and removes its container. It uses synthetic data only. CI includes this verification.

Checks cover replay safety, role denials, immutable quote versions, expired/superseded acceptance, unverified supply, money/currency restrictions, event conversion, service-only grants and concurrent capacity. They do not prove a configured Supabase authentication flow or production behaviour. Browser visual QA was unavailable because browser access was denied by tool policy; responsive layout, focus, Arabic rendering and actual sign-in need browser validation before acceptance.

## Remaining work

The public enquiry and catalogue must be connected to this canonical backend. CMS publishing/scheduling, blogs, verified reviews, staff administration, supplier commitments, event schedules/tasks, manifests, gateway reconciliation, payment webhooks, support resolution, notification workers and exports are not complete. Refund approval now has a protected API slice, but refund execution and settlement remain incomplete. Quote revision has a validated API and form foundation, while customer quote acceptance is now available in the portal. Payment links, native Expo apps, offline sync and private document workflows remain future increments. Outbox rows do not deliver notifications yet.

Before launch: configure staging accounts, test actual MFA and live human chat, complete browser and accessibility checks, measure real datasets, rehearse restore and migration, approve business policies and content, and obtain Leo's sign-off. No production deployment or database migration was performed by this increment.
