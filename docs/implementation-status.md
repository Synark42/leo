# Leo implementation status — 11 November 2026

This file supersedes older feature-status descriptions. The repository contains a working set of web interfaces and database commands, not the entire production scope in AGENTS.md.

## Implemented in the latest increment

| Area | Implementation | Verification |
| --- | --- | --- |
| Customer website | Cinematic landing, public light/dark/system preference, six-language hero/navigation and Arabic direction, editorial journal with individual article routes, FAQ, review section | Production build; visual/browser acceptance pending |
| Website enquiry | Strict validation, explicit consent, configured named owner, canonical database insertion and retry deduplication; failure never claims delivery | Disposable database routing and replay tests |
| Shared catalogue | Database-backed public journey cards and detail pages, package drafts/editing, publisher review/archive; shared package IDs with departures | Catalogue role/publication SQL tests; local public API returns four synthetic packages |
| Content studio | Story/banner drafts, editing, review, preview, publisher-only scheduling/archive, immutable revision snapshots and restore interface; expired banners return to default | Draft/publication/archive and role-denial SQL tests |
| Reviews | Customer booking/event-linked submission, pending moderation, publisher approval/rejection, approved public list; no fake testimonials | Ownership and unpublished-review denial tests |
| Customer portal | Separate HttpOnly session, explicitly linked own bookings/events, accepted scope, balances, support threads and feedback | Database isolation, unlink/revocation and support tests; local Auth API integration passed; browser sign-in acceptance pending |
| People & access | Owner-only profile/contact directory and audited customer link/revoke commands | Role denial and revocation tests |
| Sales | Enquiry update control, immutable quote revision control, atomic acceptance and customer evidence | Unit/SQL replay, state and last-seat concurrency tests |
| Support | Assigned staff inbox, replies, resolve/reopen, customer thread history and duplicate-safe commands | SQL customer/staff thread and resolved-case tests |
| Delivery board | Tour/event tasks, staff schedules with database conflict prevention, manifests, idempotent check-in, incidents, suppliers and distinct commitment/actual cost records | SQL assignment-denial, overlap, check-in deduplication and finance-denial tests |
| Reports | Finance-only totals separated by currency, defined measures, timestamps and departure fill | SQL permission and query execution; no load benchmark |
| Capacity lifecycle | Protected expiring seat-hold acquire/release and booking cancellation API with a staff booking action, retry keys, assignment checks, audit events and cancellation outbox records | TypeScript/build/API contract checks; staging SQL execution and concurrent database verification still required |
| Refund approvals | Finance-only refund request, two-person approval/rejection, amount/currency/collected-balance checks, audit events and durable outbox payloads; approval does not claim gateway settlement | TypeScript/build/API contract checks; staging SQL execution and finance-role workflow verification still required |
| Customer quote acceptance | Customer-linked quote list, latest-version/expiry display and server-authorised acceptance that creates one booking or event project without collecting payment | TypeScript/build/API contract checks; staging customer-link, replay, expiry and capacity verification still required |

Local preview: `/`, `/admin`, `/portal`, `/journal/a-slower-way-through-kerala`, `/agent`.

## Activation

Use a dedicated Supabase staging project. Apply every migration in filename order, then seed.sql. Set the keys documented in .env.example in apps/web/.env.local, plus LEO_ENQUIRY_OWNER_ID for a named sales/owner profile. Never expose the service role key. Privileged staff need verified TOTP; customer profiles must have role customer. An owner verifies identity and explicitly links a profile to the appropriate contact through People & access. No customer signup can self-grant booking access.

A dedicated local Supabase project is now running with synthetic owner/customer/field accounts and pilot data. The website is connected to it through ignored local environment files. Admin opens in a read-only preview until a staff member signs in. These migrations were applied to disposable test databases and the dedicated local Supabase project, never to a Leo cloud staging or production account. No payment or outbound-notification provider is configured.

## Explicit unfinished scope

- Full page/form/editorial translations: language controls currently translate navigation, not all content. Fluent review is still required.
- Payment links and gateway-backed collection. Customer quote acceptance is implemented, but payment is not collected from the portal.
- Gateway refund execution, adjustment approval workflows and payment settlement reconciliation.
- Payment gateway onboarding, signed raw-body webhook handling, settlements, bank reconciliation and formal accounting/export handoff.
- Private document upload/download, retention rules, approved itineraries/vouchers beyond accepted quote scope and signed storage URLs.
- Staff account invitation, authenticator enrollment/recovery and full role administration. People currently manages customer links, not account creation or role changes.
- Full event schedule, budget approvals, supplier lifecycle, scope-change approvals and expenses. Current delivery board implements tasks, staffing, manifests and cost recording only.
- Outbox workers, email/push delivery, service hours/duty escalation configuration, monitoring and restore rehearsal.
- Native Expo customer/staff apps, secure native sessions, approved offline queue/sync and app-store distribution.
- Source-linked financial drilldowns, accounting corrections, broader reports, large-data selectors/pagination and performance benchmarks.
- Publisher controls are server-authorised; editors may encounter an explicit permission error on restricted controls.
- Automated browser/visual/accessibility testing. Earlier browser access was denied by tool policy and was not bypassed. HTTP and production builds are not evidence of correct rendering on real devices.

## Checks

`npm run lint` covers admin, new public components, portal, API handlers and shared command code. `npm test` runs 11 unit tests. `npm run test:db` requires Docker, applies every migration and runs six SQL suites plus the independent concurrent final-seat check, then removes its disposable container. `npm run build` includes TypeScript verification. `npm audit --omit=dev` reported zero known production dependency vulnerabilities at the time of this increment.

Do not mark the entire project complete or ready to launch from these results. Production rollout requires the acceptance evidence, account ownership, approved policies and Leo sign-off specified in AGENTS.md.

## Dedicated local backend

`supabase/config.toml` uses project `leo-local` and ports 57320–57329 to avoid the existing projects on this computer. Run `npm run local:db`, then `npm run local:setup`, then restart `npm run dev`. The local setup refuses any API URL except `http://127.0.0.1:57321` and creates synthetic owner/customer/field profiles and pilot records. It writes the local environment and generated credentials only to ignored files under apps/web. The account file has mode 0600; never commit or use these credentials outside local development. The owner account has a real TOTP factor; its setup secret is in the local account file for your authenticator. Public signup does not grant access.

Run `npm run local:stop` from this project to stop only this local Supabase project. Do not reset or stop unrelated projects. No gateway or outbound notification provider is configured.

## Local integration evidence

`npm run test:local-api` passed against the running local Supabase and Next.js application. It verified customer password sign-in and own booking visibility; customer denial from staff APIs; staff password + real TOTP verification; anonymous staff denial; public enquiry → shared inbox with replay protection; visitor chat → staff claim → reply → visitor message retrieval; message replay deduplication; other-visitor conversation isolation; and sign-out. It also checked the connected catalogue, content studio, delivery and report endpoints. No browser rendering was exercised.

The real local run found and fixed Node 20 WebSocket transport initialization and pgcrypto extension-schema differences. Migration 007 switches the command fingerprint to PostgreSQL’s built-in SHA-256 without changing the resulting fingerprint. The `ws` dependency is used only on the server/local scripts.

## Landing navigation and motion update

Added explicit translated Customer login (`/portal`) and Admin login (`/admin?login=1`) links in the main navigation and footer. The admin query opens the existing sign-in dialog; an already-authenticated staff session proceeds to the workspace. Mobile navigation exposes expanded state and closes with Escape.

The existing CSS 3D compass now supports pointer/touch drag, keyboard arrows, Enter rotation, reset and motion pause. Background depth responds to fine pointers. Reduced-motion preferences disable interaction/motion; mobile compass dragging preserves vertical page scrolling. This uses CSS transforms and requestAnimationFrame without adding a WebGL dependency.

Fixed the unreachable saved-journey collection, event footer enquiry routing, missing catalogue loading/empty/error states, and malformed saved-preference handling. Removed the unreachable legacy operations/customer preview branch from the public entry page; canonical routes remain /admin and /portal. Public dialogs use the shared Radix focus trap and restore focus to their opener. No database migration or production deployment is part of this update.

Validation: production build and scoped lint passed; HTTP checks confirmed the login links, motion controls, saved collection trigger and successful /admin?login=1, /portal and /journeys/spiti responses. Browser interaction and visual verification remain pending because the previous browser-tool access denial was not bypassed. No claim of complete link or device coverage is made.

## Single-header login chooser

Consolidated the default landing navigation and theme/language selectors into one header row. A single header Login button opens the focus-managed account chooser with Customer login → /portal and Admin login → /admin?login=1. Footer Login opens the same chooser. At smaller widths, site links/preferences move into the menu while Login stays visible. Only an explicitly published campaign banner appears as separate page content. Build, lint and HTTP button checks passed; browser visual verification remains pending.

## Public 3D redesign — 13 November 2026

Rebuilt the public visual system around original Three.js compass, island and celebration scenes, motion photography, larger editorial layouts and staggered tour cards. Journey and journal detail pages carry the same visual direction. Added global motion pause, local scene controls, SVG fallbacks, lazy loading and offscreen/hidden-tab suspension. The single header, login chooser and existing business connections remain. See [3D design system](3d-design-system.md) for implementation, Qwen/Blender asset handoff and verification limits. Actual video footage and GPU/browser visual acceptance are not included.

## Full HD video background — 17 November 2026

Replaced the landing hero's plain backdrop with locally served nature footage, sourced from Adrian Hoparda's “Mountains Drone Shot” on [Pexels](https://www.pexels.com/video/mountains-drone-shot-5715137/) under the [Pexels license](https://www.pexels.com/license/). The current request used “dashboard”; implementation targets the home-page hero visible at `/`, rather than changing the private operations tables.

Assets: 1920×1080 landscape MP4 (~7.4 MiB), 608×1080 portrait MP4 (~2.8 MiB), matching landscape/portrait JPEG stills. Audio was removed. A forward/reverse edit gives a continuous 13.42-second loop without a start/end position jump. `+faststart` moves MP4 metadata ahead of the frames; the static server supports byte-range requests. Sources and checksums are in hero-video-assets.json.

The media covers its container without stretching. The portrait source is selected at 760px and below; larger screens use the landscape source. The hero now extends to the available viewport width, including ultrawide layouts. Dark overlays keep headings, links and the 3D panel readable. No 4K/native-retina resolution guarantee is made from the Full HD source.

Playback is muted and inline. Poster images appear before playback and on failure. Reduced-motion/data-saving users receive a still by default and can explicitly play. Local pause and the global website motion preference are respected; playback pauses offscreen and in hidden tabs. Autoplay rejection retains the poster and Play control. Browser autoplay policies can prevent automatic playback.

Validation: production build and scoped lint; media metadata/dimensions, silent streams and local still-frame inspection; HTTP media/range-delivery checks. Browser/device playback and responsive visual acceptance remain pending because the earlier browser-tool access denial was not bypassed. No schema migration or production deployment.

## Unobstructed home hero video — 17 November 2026

Removed the hero's 3D explorer panel and its labels. The hero uses one content column with a bounded headline area, leaving the nature video visible across the background. Mobile retains a 640px minimum hero height and space for playback controls. Responsive video sources, posters, motion preferences and lower-page 3D chapters remain in place.

Validation: lint and production build passed. Local HTTP check confirmed the video remains in the hero, the hero 3D panel is absent and lower motion chapters remain. Browser/device visual acceptance remains pending due to the earlier browser access denial. No database migration or deployment.

## Taj Mahal hero trial — 17 November 2026

Switched the home hero to Rapstar Nsp's Taj Mahal footage from Pexels (source and license in hero-taj-video-assets.json). Created silent 24fps Full HD desktop and portrait mobile clips with matching posters from the 4K source. Kept existing pause, reduced-motion, data-saving and failure handling. Mountain assets remain available for reverting. The current trial features the Taj Mahal in India, rather than a multi-destination montage.

Validation: inspected extracted landscape and portrait frames; lint and production build passed; home references the new poster and both MP4s return HTTP 206 for byte-range requests. Browser/device playback and overlay visual acceptance remain pending. No migration or deployment.
