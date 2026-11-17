# Delivery status and next acceptance work

10 November 2026. Local implementation; no staging or production accounts connected.

## Working preview

The public journey catalogue filters by region. Heart controls save journeys on this device. All tour/event actions open an enquiry form with the selected interest. Required fields and email validation run before submission. Submitted sample records appear in the local team inbox once per submit. Search, ownership text, next actions and status edits persist on this device. Customer preview displays saved journeys and a demo support form. Privacy information explains local retention and offers a reset. Local operations also include quote versions, expiry and latest-version validation, repeat acceptance returning the existing record, seat allocation and cancellation, persistent event milestones/owners, finance entries with separate refund approvers, source-derived balance reports, CSV exports and a local activity log. Banner draft/review/publish/archive transitions and scheduled date fields are preview-only. These simulate workflows; browser state is not transactional across devices or tabs and demo actor selection is not authentication.

## Backend foundation

Money is represented as integer minor units. Pure rule tests cover currency mismatch, invalid money, active/expired holds, content review/publishing, and separation of refund approval. SQL defines profiles, packages, enquiries, departures, quotes, bookings, event projects, assignments, financial entries and audit records. Row access is denied by default. Capacity changes lock the parent departure; accepted quote IDs and payment event IDs have uniqueness constraints. This is not a completed quote acceptance or webhook implementation.

## Not implemented / not verified

- Authenticated web workspace, customer ownership journeys, provisioned role accounts.
- API validation, spam/rate limiting, durable enquiry delivery and automatic owner selection.
- Transactional, expiring quote acceptance and booking/project creation; changes to departure capacity after bookings need a protected operation.
- Full CMS publishing, scheduled banner fallback, revisions, destination previews and audit.
- Supplier commitments, staffing conflict detection, manifests, guest check-in and private file access.
- Payment provider signature checks, raw-body validation, event processing, out-of-order reconciliation and refund approvals.
- Native Expo apps and offline action queue/revocation.
- Staging database migration execution, RLS integration tests and concurrent database tests.
- Approved policy copy, support contacts/hours, content/photos, supplier dates and commercial pricing.
- Production deployment, backups/restore rehearsal, migration/import, monitoring and support handover.

## Next build order

1. Confirm pilot tour/event, named account owners, hosting/region, support contacts and Leo-approved media.
2. Provision staging Supabase; validate migration and RLS with owner, editor, coordinator, finance and two customers. Add audited server writes and server-side auth.
3. Replace local enquiry adapter with durable API and rate limiting. Test duplicate requests and assignment. Keep production unavailable until this flow passes.
4. Implement versioned quotes and transactional acceptance, holds, guest permissions and event operations with real integration tests.
5. Add CMS, finance, approved gateway sandbox, reporting definitions, customer portal and mobile work.
6. Rehearse restore and migration; pilot one departure and event; obtain launch approval.

## Deployment and migration notes

No migrations have been applied. No external service is configured. No live messages or payment requests have been sent. Roll back the local UI by reverting source; local browser reset clears prototype data. Before using SQL, take a backup and run the versioned migration in staging. Production schema recovery needs a separately reviewed forward recovery plan.

## In-site live chat update · 11 November 2026

Implemented server-backed chat routes, customer capability sessions, persisted messages, an authenticated `/agent` inbox with role/MFA checks, atomic agent claiming and idempotent replies. The customer remains in Leo’s widget; bot replies pause during human chat. Added migration `202611110002_live_chat.sql`, applied and tested on isolated local PostgreSQL with synthetic records. This supersedes the earlier WhatsApp bot-handoff implementation. The separate WhatsApp button remains. Supabase project credentials, enrolled staff accounts, staging authentication/browser validation and deployment remain outstanding. See `live-chat-setup.md`.
