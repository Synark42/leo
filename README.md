# Leo Events & Tours

A Next.js / TypeScript website and evolving private operations workspace, based on `AGENTS.md`.

## Run

Use Node 22 LTS (Node 20.19+ also supported).

```sh
npm install
npm run dev
```

Open http://127.0.0.1:3000. Use **Team workspace** in the footer for the new operations workspace; **My journeys** opens the customer preview.

```sh
npm run typecheck
npm test
npm run build
```

## Current implementation

See [latest implementation and remaining scope](docs/implementation-status.md) for the authoritative status. Customer portal: `/portal`; journal: `/#journal`; staff delivery and content tools: `/admin`.


The public website and its older local demonstrations are accompanied by a new server-backed operations workspace at `/admin`. It opens in a read-only synthetic preview until staff sign-in. A dedicated local Supabase backend and synthetic accounts are configured; cloud deployment is not. The new API supports scoped enquiries, departures, quote versions and acceptance, bookings, event projects, manually recorded collections, support creation and audit records.

The complete platform in AGENTS.md is still in progress. Public enquiry forms now route to the canonical operations inbox when configured. CMS stories/banners, package publishing, review moderation, customer portal and delivery tools are implemented. Payments, complete event/finance workflows, native apps, full translations and production launch checks remain unfinished.

See [core rebuild and setup](docs/core-rebuild.md) for schema ownership, package choices, verified behaviour and limitations. Apply all migration files in filename order and then the seed on a dedicated staging database. Never put real customer data in the demo or expose service credentials.

```sh
npm run lint
npm run test:db # requires Docker; disposable database only
```

## Media

Existing logo PNGs are preserved. Refreshed vector assets derive from their orange shield and serif L. Landscape and celebration photography uses remotely hosted Unsplash images; no rights or brand approval is implied. Replace them with Leo-approved media before launch. Fonts are served through Google Fonts with local system fallbacks. The app needs internet access for these optional media resources.

## Deployment

No production deployment or migration is performed. Follow AGENTS.md: establish accounts and staging, approve content and workflows, test access/capacity/retries, record restore evidence, and obtain Leo's launch sign-off. `npm run build` creates the deployable Next.js output. Hosting must support the selected Next.js version. No customer records belong in commits.

## Local test accounts

The owner/customer/field account details are in `apps/web/.env.local-accounts.json`, an ignored file with restricted permissions. These accounts are synthetic and local only. For staff sign-in, add the owner TOTP setup secret to an authenticator app, then use `/admin` or `/agent`. Customer sign-in is at `/portal`.

```sh
npm run local:db
npm run local:setup
npm run dev
# With the server running:
npm run test:local-api
```

`npm run local:stop` stops this project's database services. Never use local generated credentials in a cloud environment.

## Contact and assistant

The floating WhatsApp button uses the client-provided business number +91 90372 64535. Override `NEXT_PUBLIC_WHATSAPP_NUMBER` at build time to change it. The button opens an editable greeting in WhatsApp and does not send automatically.

**Leo** is a local guided travel assistant with catalogue suggestions and enquiry handoff. It is not connected to a generative AI provider. Messages stay in memory; an AI service can be integrated separately when approved.

### Real-agent handoff inside Leo

The customer now stays inside Leo’s chat after entering basic details and agreeing to share them. Staff use the authenticated `/agent` inbox to accept and reply; messages persist in Supabase and poll into the customer widget. The separate WhatsApp button is unchanged.

**Local activation complete:** the dedicated local Supabase instance and synthetic accounts support in-widget handoff. Cloud accounts and actual staff provisioning are still required for deployment. Follow [live-chat setup](docs/live-chat-setup.md) for migrations, environment variables, staff roles, TOTP sign-in and staging verification.
