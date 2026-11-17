# Leo completeness and release-readiness audit

11 November 2026. Assessment against root AGENTS.md, subsequent conversation decisions and current source. This is an audit and scope register, not a claim of production readiness or a zero-defect guarantee. Application behaviour was not changed during this audit.

## Executive finding

The repository is a public website/local operations prototype with a coded, unconfigured server-backed live-chat module. The planned production platform is not complete. Later discussions added theme switching, six languages/RTL, blog, reviews, trip-planning tools and more mobile scope; these have not been implemented. Neither a successful build nor nine passing unit tests verifies the entire organisation's workflow.

Status definitions: **Prototype** = functional locally with synthetic/browser state; **Coded, inactive** = implementation requires external configuration and integration verification; **Foundation** = partial schema/rules; **Planned** = discussed but absent; **Decision** = requires an operational/commercial choice; **Unverified** = no current evidence.

## Scope register

| ID | Area | Required completion | Current status | Completion evidence |
|---|---|---|---|---|
| F01 | Public identity | Approved logo, original media/permissions, real business contacts, team/about information | Prototype / Decision | Leo approves content and media; accurate contact paths |
| F02 | Theme system | Light/dark/system preference, persistence, first-render consistency, all component states | Planned | No flash/unreadable content in both themes on agreed browsers |
| F03 | Six languages | English, Malayalam, Hindi, Tamil, German, Arabic, translated critical flows and metadata | Planned | Fluent review; correct lang/dir, pluralisation, dates and fallback; German layout and Arabic bidi tests |
| F04 | Navigation / catalogue | Deep links, search/filter/sort, reset/no-results states, real published catalogue | Prototype | Direct navigation/reload/back/forward and filtered content work |
| F05 | Trip detail | Day plan, route, dates, difficulty/pace, confirmed inclusions/exclusions, accommodation/transport, price terms | Planned | Reviewed pilot itinerary and working trip-specific enquiry |
| F06 | Planner / compare / share | Preference questions, explainable catalogue shortlist, comparison, sharing public content only | Planned | Results match rules; no accidental customer/booking data sharing |
| F07 | Event presentation | Wedding/corporate/live-event pages, approved portfolio, service boundaries, event brief | Prototype / Planned | Event-specific brief reaches the correct staff workflow |
| F08 | Blog | Categories/search, authors, reviewed dates, editorial revisions, scheduled publishing, languages, related trips | Planned | Draft/review/publish/archive and unpublish/rollback tested |
| F09 | Reviews | Completed-record eligibility, genuine attribution, moderation/appeal, photo consent, staff responses, complaint follow-up | Planned | Customer ownership and duplicate/spam checks; no fabricated verified badges |
| F10 | Durable enquiries | Validation, spam protection, deduplication, source/channel/timezone, named owner and next action, callback outcome | Prototype only | Record survives across devices; duplicate request has one effect; failure is recoverable |
| F11 | Quotes | Version history, expiry, approved terms, acceptance evidence, exactly-once booking/project creation | Prototype / Foundation | Server transaction with valid latest version; replay returns existing result |
| F12 | Tour bookings | Package/departure split, verified-supply mode, active holds, seat locking, expiry, cancellation and change history | Prototype / Foundation | Simultaneous last-seat requests cannot oversell; cancellation releases seats correctly |
| F13 | Traveller operations | Manifest, room/transport allocation where needed, accessibility requests, essential emergency details, scoped document access | Planned | Assigned staff only; sensitive fields minimised and access tested |
| F14 | Tour changes | Reschedule/cancel/rebook, itinerary change approval, supplier/customer updates and financial effects | Incomplete plan | Change preserves history and reconciles capacity, notifications and balances |
| F15 | Event delivery | Project scope/budget, milestones, vendor commitments, staff calendar/conflict checks, guest list/check-in, scope-change approvals | Prototype / Foundation | Pilot event is operable end-to-end with correct guest permissions |
| F16 | Suppliers | Shared contact directory, quotes/commitments, service dates, costs and permitted attachment access | Foundation / Planned | Supplier changes and costs trace to a departure/project |
| F17 | Live human chat | Secure customer session, real inbox, agent assignment, retries, closure and return access | Coded, inactive | Real Supabase/TOTP and two-browser customer-agent round trip |
| F18 | Chat operations | Reassignment, queue pagination, off-tab notification, support hours, timezone/language routing, missed-chat callback | Planned / Decision | No request silently stranded; actual presence never simulated |
| F19 | AI concierge | Approved catalogue grounding, trip context, escalation, visible limits; language/translation review | Guided local replies only | Cannot invent availability/prices; multilingual escalation is tested |
| F20 | Support / incidents | Owned cases, priorities, duty rota, escalation, follow-up and relevant operational alerts | Planned | Active-trip incident reaches agreed duty route; marketing consent separate |
| F21 | Customer accounts | Registration/sign-in/recovery, ownership enforcement, bookings, quotes, itinerary, vouchers, support | Portal placeholder | Two customers cannot access each other's pages/files/exports |
| F22 | Staff access | Role/assignment checks, MFA enrollment/recovery, join/leave/revoke lifecycle, expiring technical support access | Agent verification only / Foundation | Provisioning and revocation tested across APIs/files/devices |
| F23 | Financial records | Minor units/currency, deposits/collections/refunds, commitments/costs, settlements/reconciliation, credit balances | Prototype / Foundation | Accountant-reviewed pilot departure and event; corrections auditable |
| F24 | Gateway | Approved hosted checkout, signed raw-body webhooks, amount/currency/reference checks, event replay/order handling | Planned / Decision | Sandbox normal/failure/retry/mismatch/cancel/refund paths reconcile |
| F25 | Reporting | Defined metrics, drill-down, filters, permissions, data timestamps/staleness, export audit | Local illustrative reports | Each number links to authorised source records |
| F26 | CMS / translations | Editor/publisher roles, previews, revision history, schedule/timezone/fallback, media library and translation approval | Local banner simulation | Expiry returns default banner; unauthorised publication denied |
| F27 | Notifications | Email/push templates, language/timezone, delivery/retry/failure handling, preferences and permitted contact channels | Planned / Decision | Enquiry acknowledgement, agent alert and changed-itinerary examples delivered |
| F28 | Customer mobile | Responsive portal first; native Expo app for agreed needs and distribution | Planned; no app directory | Agreed-device sign-in, itinerary, support, notification and ownership tests |
| F29 | Staff mobile | Assignments, permitted guests, check-in, incident/expense capture, sync/revocation | Planned; no app directory | Offline retry cannot duplicate check-in; conflicts and denied access visible |
| F30 | Privacy / retention | Approved notices/consent, retention and cleanup, access/deletion handling, private files and log redaction | Prototype disclosure only | Retention implemented; scoped links expire; sensitive content absent from telemetry |
| F31 | SEO / discovery | Language URLs/hreflang/canonicals, sitemap/robots, social previews, accurate structured data, redirects/404s | Basic global metadata only | Crawl checks and locale relationships verified; no indexing private pages |
| F32 | Reliability | Monitored staging/production, migration/rollback, backup/restore, alert routing, stale integration handling | Unverified | Restore rehearsal and release/incident runbooks with named owners |
| F33 | Commercial ownership | Domains/accounts/billing, provider fees, support hours, policies, pilot owners, app-store ownership | Decision | Written account inventory and approved operating rules |
| F34 | Optional extensions | Full HR/payroll, statutory accounting sync, supplier/agent portals, reseller inventory, hotel/flight APIs, ticketing, multi-branch | Separately scoped | Eligibility, costs, mappings and fallbacks approved before work |

## Often-missed requirements to add explicitly

- State transitions for amendments, cancellations, reschedules, failed payments and refunds; changing a trip must not leave seat counts or customer balances inconsistent.
- Waitlists are optional; if adopted, define who receives an offer, how long it lasts and when seats become held. Do not silently turn availability into a promise.
- Callback timezone and preferred/supported language; the UI being translated does not mean a human agent is fluent in that language.
- Staff handover/reassignment, absence coverage, overdue work and escalation. A chat inbox alone is not a complete support system.
- Account recovery and MFA enrollment, staff offboarding, technical-support expiry and cross-device access revocation.
- Notification failure queues and provider outages; customers need a way to retry or contact the team when an integration is unavailable.
- Media/review permissions, moderation decisions, translated-content review dates and removal/withdrawal workflows.
- Back/forward/reload continuity, expired sessions, slow networks, missing images, unavailable maps, denied device permissions and empty states.
- Retention cleanup distinct from session expiry: the current chat cookie expiry does not delete database records.
- Migration/import mapping, duplicate contacts, source ownership, row/balance reconciliation and exception handling.

## Concrete UI / implementation findings

1. **Production data is not connected.** `apps/web/app/page.tsx` stores enquiries and saves in browser storage. `operations.tsx` does the same for quotes/finance/content demonstrations. Do not expose this as an authenticated production admin or accept real records there.
2. **Multilingual and theme systems are absent.** `layout.tsx` fixes `lang="en"`; text is embedded in components. There are no locale routes, translation dictionaries, RTL root direction or theme switcher. Arabic cannot be achieved merely by replacing strings.
3. **Tiny annotations need redesign.** `cinematic.css` includes mobile text as small as 4.5–6px. These labels need readable sizes, fewer words and real-device checks. This is not a measured accessibility conformance finding, but it is a concrete legibility concern.
4. **Interaction semantics are incomplete.** The homepage mobile-menu control lacks expanded/control relationships; catalogue filters lack a programmatic selected/pressed state. Keyboard/screen-reader testing is required in addition to visual styling.
5. **Image delivery needs optimisation.** Public cards use plain images without explicit responsive source sets; the hero loads a large CSS background. Establish responsive image sizing, stable aspect ratios and deliberate hero loading priority; measure rather than assume an improvement.
6. **Fonts depend on a CSS Google Fonts import.** Evaluate self-hosted/build-managed fonts and script-specific subsets when adding six languages. Test fallback metrics and font-loading failures.
7. **Public/admin client code is coupled.** The homepage imports the operations prototype and switches views with local state. Separate routable public, staff and customer boundaries and load private/prototype modules only where needed. Client-side visibility is not authorisation.
8. **Browser storage is insufficiently validated.** Homepage JSON parse accepts valid JSON of the wrong shape; corrupted or edited storage can break array operations. Add schema/version checks and graceful reset before relying on demo persistence.
9. **Agent operations have known limits.** Current queue is capped at 100, conversations return the latest 500 messages, and there is no reassignment, external alerting or MFA enrollment/recovery UI. Service configuration and provider integration tests remain missing.
10. **Existing automation is narrow.** CI runs type checks, nine Node tests and build. It does not currently run lint, SQL migrations/policies, booking concurrency, browser/accessibility tests, mobile/offline tests or performance budgets.
11. **Current verification limits matter.** Earlier responsive screenshots predate recent cinematic and handoff changes. The browser policy blocked later UI QA. A current HTTP 200/build result does not establish appearance, accessibility, performance or end-to-end correctness.
12. **Working documents need consolidation.** Delivery/verification notes preserve historical states; some older paragraphs now contradict later amendments. This audit is the current cross-check; promote an agreed issue backlog with one status/owner/evidence field per requirement.

## Quality gates before calling a release ready

### UI and accessibility

- Agree a browser/device matrix: current mobile Safari, Android Chrome and desktop Chrome/Edge/Firefox/Safari on representative hardware. Record actual versions when tested.
- Inspect narrow/mobile/tablet/desktop widths, orientation, zoom, keyboard opening and long/translated text. No horizontal page overflow, clipped controls or floating-widget obstruction of important actions.
- Verify both themes and all six languages, including Arabic mixed-direction telephone/email/numbers, German labels and Indic-script line heights.
- Target WCAG 2.2 AA for critical journeys; test keyboard order, visible/unobscured focus, labels, contrast, errors/status announcements, dialogs and touch targets. Automated scanning supplements manual checks, not replaces them.
- Honour reduced motion; stop invisible 3D/animation work; allow essential content without WebGL or third-party media. Preserve native scrolling.

### Performance

- Define representative pages and journeys on a mid-range phone and a throttled network. Capture repeatable lab measurements before/after changes; collect field data after launch.
- Target good Core Web Vitals at the 75th percentile: LCP <=2.5s, INP <=200ms, CLS <=0.1. These are targets, not results measured here.
- Set measured image/JS/font/3D budgets; load interactive maps/3D progressively, reserve media space, avoid loading all six language fonts/dictionaries together, and check long sessions for memory/CPU growth.
- Do not use a Lighthouse score of 100 as the sole release criterion or claim it guarantees a good experience.

### Functional, security and reliability

- Verify enquiry → assigned sales owner → quote → one booking/project → finance → support/review with real staging services and synthetic records.
- Compete for the last seat; expire/release holds; amend/cancel; replay payment and message events; test refunds and mismatched money.
- Verify every role and assignment denial, two-customer isolation, files/downloads/exports, staff revocation, MFA recovery and session expiry.
- Test offline check-in replay/conflicts on agreed devices; keep only necessary cached personal data and clear when access expires/revokes as enforceable.
- Test email/push/provider failure/retry paths, rate limits, database migration and restore, monitoring/incident routing, rollback and deployment smoke checks.
- Pilot one tour and event with Leo owners. No unresolved release-blocking defects, no unexplained financial/capacity/security failures. Record accepted minor issues and the responsible owner.

## Verification performed in this audit

Reran the existing Node suite (nine tests), type checker and production build; results are recorded in the chat. Reviewed local source, migrations, CI, setup and prior verification evidence. No real customer data, live payments or external messages were used. SQL and concurrent chat checks are historical evidence from the earlier disposable-container run; they were not rerun in this audit. No current browser performance, accessibility or mobile conformance result is claimed.

## Recommended sequence

1. Convert this register into tickets with acceptance criteria, owner, phase, dependency, evidence and status.
2. Fix/verify foundations: staging, durable APIs, authentication/assignment, media delivery and readable responsive design.
3. Establish theme/i18n/RTL content architecture before rebuilding all screens; then implement public trip/event/blog/review experiences.
4. Complete organisation workflows and customer portal, including financial/cancellation/recovery failure paths.
5. Implement and pilot mobile field/customer use cases using the same authorised server records.
6. Run release gates and obtain Leo acceptance. Optional commercial extensions remain separate.

Sources for quality targets: [Core Web Vitals](https://web.dev/articles/vitals), [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [Google multilingual-page annotations](https://developers.google.com/search/docs/specialty/international/localized-versions).
