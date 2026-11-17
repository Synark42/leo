# Leo Events & Tours Workspace Plan

Prepared by Synark42 for Anunath and the Leo Events & Tours team · 10 November 2026  
**Status:** Proposed working agreement and build plan. Place this file at the root of the project repository as `AGENTS.md` so contributors and coding agents can follow the same rules.

## 1. What we are building

Leo will have one website under its existing brand, with a private workspace for managing the business. Customers can browse tours and events, send an enquiry, and access their booking or support details. Leo staff can update content, follow up on enquiries, prepare quotes, coordinate departures and events, and see what needs attention. Finance can track deposits, outstanding balances, supplier costs, and project contribution. Customer and staff mobile experiences use the same records as the web workspace.

The website will cover Leo's domestic, foreign and custom packages, North India, North East India and South India tours, trekking, rafting, adventure and Bullet trips, live events, destination weddings, and corporate events and tours. A tour departure and an event project have different workflows. They share contacts, suppliers, staff, payment tracking, and reports.

**Recommended starting point:** Pilot the website and web workspace with one tour and one event. Add mobile capabilities and provider integrations in the order the pilot validates them. The full scope includes customer and staff mobile experiences. The launch date, fixed price, approved integrations, and length and coverage of support are separate commercial decisions.

## 2. Workspace ownership and access

| Workspace or account | Proposed owner | Working rule |
| --- | --- | --- |
| Project board and decisions | Leo sponsor and Synark42 lead | One shared backlog, one decision log, and a weekly demo. Give Leo visibility into scope, blockers and acceptance. |
| Private source repository | Leo-controlled GitHub organisation or explicitly agreed owner | Give Synark42 named collaborator access. Record a primary and backup administrator and the agreed code ownership and handover terms. |
| Domain, production hosting, database and backups | Leo or named owner agreed in writing | Record billing, renewal and recovery ownership. Grant named deployment access to Synark42. Limit production administration and document emergency access. |
| Payment, messaging, email and app store accounts | Leo or a named account owner approved by Leo | Create separate test and live credentials. Keep legal and billing ownership with the approved business account. |
| Design and content files | Leo content owner and Synark42 design lead | Keep approved logo, copy, policies and media in a shared folder. Record permission to use photos and testimonials. |
| Support queue and operating runbook | Leo operations lead and Synark42 support lead | Keep customer/travel cases with Leo. Route platform bugs and outages to Synark42. Agree service hours and escalation coverage. |

Use individual work accounts and multifactor authentication for privileged users. Grant the minimum access needed, review it before each release, and revoke it when a role changes or a contributor leaves. Keep recovery contacts and credentials in an approved password manager. Keep customer records out of GitHub issues, design samples and project chat.

### Application permissions

| Role | Default access | Restricted actions |
| --- | --- | --- |
| Leo owner | Business overview, staff access, scope and release approval | Sensitive refunds and adjustments follow the approval policy. Access changes are logged. |
| Content editor and publisher | Editor drafts banners, packages and pages. Publisher approves, schedules and rolls back content. | Customer data and finance are outside content permissions. |
| Sales and customer support | Assigned enquiries, customer contact history, quotes, callbacks and support tickets | Finance access is limited to the payment status needed to answer customers. |
| Tour and event coordinator | Assigned departures or projects, manifests, rosters, checklists and vendors | Limit sensitive traveller fields, cross-project access and finance exports. |
| Field staff | Assigned work, permitted guest details, check-in, incident and expense submission | Published content, role changes and accounting approvals require separate permissions. |
| Finance | Payment matching, supplier costs, approvals and authorised reports | A user requesting a sensitive refund or adjustment cannot approve that same request. |
| Customer | Own bookings, itinerary, documents shared with them, payment links and support cases | Each booking and document must pass an ownership check. |
| Synark42 technical support | Diagnostics, deployments and time-limited incident access as needed | Log access. Minimise customer data exposure and confirm the access purpose. |

A role grants the ability to perform an action. Ownership, branch or assignment checks decide which records it can act on. Test both layers, including exports and download links.

## 3. How we run the work

- **Backlog:** Use epics for Website and CMS, Enquiries and Quotes, Tour Operations, Events and Staff, Finance and Reports, Customer Mobile, Staff Mobile, and Integrations and Launch. Each ticket includes owner, target phase, acceptance criteria, dependencies, and test evidence.
- **Status:** Backlog → Ready → In Progress → Review → Staging → Leo Acceptance → Done. Use a blocker label and record what decision or input is needed.
- **Approvals:** Anunath or a nominated Leo sponsor approves scope and launch. Module owners approve their workflows. Synark42 reviews implementation, test evidence, migrations and rollback. A shared decision log records what was decided, by whom, and when.
- **Change requests:** Capture the request, business reason, impact on the current scope, delivery and cost, and approval. Keep the approved release scope visible to everyone.
- **Weekly review:** Demo working flows on staging. Record decisions, overdue inputs, bugs, and priorities for the next week. Use synthetic demo data until the team has approved a migration process.

## 4. Repository and environments

**Proposed stack:** Next.js and TypeScript for the public website and private admin. PostgreSQL with Supabase Auth and private storage for shared data. React Native with Expo for the customer and staff apps. Use a single codebase repository, shared validation and types, and server-controlled business rules. Decide hosting, deployment regions, provider plans and the app store distribution model during discovery.

| Path | Purpose |
| --- | --- |
| `AGENTS.md` and `README.md` | Working rules, setup commands, prerequisites and contributor onboarding |
| `apps/web` | Public website, private admin, customer portal and server endpoints |
| `apps/customer-mobile` | Customer app for iOS and Android, added in the mobile phase |
| `apps/staff-mobile` | Staff app for iOS and Android, added in the mobile phase |
| `packages/domain` | Shared types, validation and business rules that can run safely in both environments |
| `supabase/migrations` and `supabase/seed.sql` | Versioned schema, access policies and synthetic fixtures |
| `docs/` | Decisions, role matrix, runbooks, release notes and data migration instructions |

- **Local:** Use synthetic seed data, documented setup, and test credentials. Commit only an `.env.example` with variable names and safe placeholders.
- **Staging:** Use its own database, storage, domains and sandbox integrations. Restrict access to the team and invited reviewers. Test payments, alerts, imports and migrations here.
- **Production:** Use separate live credentials, approved domains, controlled access, monitoring and backups. Protect `main` with pull requests, review and passing checks where the GitHub plan supports enforcement. Keep changes small and protect database deploys with a tested migration and recovery plan.
- **CI:** Run lint, type checks, build, targeted tests and migration/policy checks. Keep staging deploys traceable to a commit. Promote the reviewed release to production after approval. For each deployment record the commit, migration, smoke test owner and rollback procedure.

## 5. Business rules that every implementation must follow

| Module | Rule |
| --- | --- |
| CMS | Use Draft → Review → Published → Archived. Schedule start and expiry in a defined timezone. Require preview and a valid destination link. Use the default banner on expiry. Keep revisions and audit who published or rolled back. |
| Enquiries and quotes | Assign every enquiry to an owner with a next action. Record channel, customer timezone and callback outcome. Keep quote versions and expiry. Only an accepted, valid version may create the booking or project, and replaying acceptance must return the existing result. |
| Tour capacity | Store packages separately from dated departures. Use request-to-book for unconfirmed supply, instant booking only for verified capacity, and custom quotes for private tours. Confirm and release holds transactionally. Count confirmed seats plus active holds and prevent double-selling under concurrent requests. |
| Event projects | Give each event an owner, schedule, approved scope, staffing, supplier commitments and budget. Track approved scope changes. Flag staffing conflicts and overdue milestones. Preserve check-in history and restrict guest access to assigned staff. |
| Customer support | Assign every open case to a named owner. Use Leo's approved support hours and contact route. Escalate active-trip incidents to the duty contact. Send only relevant operational alerts and separate marketing consent. |
| Finance | Store money in minor units with a currency. Keep confirmed value, collections, refunds, customer balances, supplier commitments, actual costs, gateway settlements and bank reconciliation distinct. Finance approves corrections through auditable entries. Leo's accountant owns formal tax and accounting treatment. |
| Payments | Use hosted checkout or payment links. Verify signed provider webhooks against the raw body, validate amount/currency/reference, and process each event ID once. Handle retries and out-of-order events. Keep a reconciliation queue for mismatches. Record who authorised refunds and reconcile gateway status separately. |
| Reports | Define every metric, filter and source before coding. Show update timestamps and stale-feed states. Examples include seat fill, overdue balances, first human response time, budget variance and direct contribution. Link report figures to source records within the user's permissions. |
| Mobile sync | Give staff and customers separate access scopes. Queue approved offline field actions with stable IDs, retry safely, deduplicate check-ins and show sync status. Store only essential offline data and clear cached data when access expires or is revoked as soon as the device can enforce it. |

### Security and data handling

- Enforce permissions on the server and enable row-level policies on exposed tables. Apply equivalent rules to files, exports and mobile APIs. Keep service credentials server-only.
- Collect the minimum customer details needed for the workflow. Keep sensitive travel documents in private storage when Leo confirms a need and retention policy. Use scoped, expiring links and avoid raw personal information in logs or alerts.
- Audit publishing, access changes, payments, refunds and sensitive exports with actor, time, action and record ID. Mask contact and payment details in diagnostics. Review failed access and recurring integration errors.
- Set backup frequency, retention, and recovery targets with Leo. Test a restore before launch. If a production migration is hard to reverse, document the backup, staged rollout and forward recovery procedure before running it.

## 6. Build order and acceptance

| Phase | Deliverables | Evidence required before moving on |
| --- | --- | --- |
| 0. Discovery and foundation | Account inventory, Leo owners, workflow map, private repo, staging, roles, baseline schema, seed data, CI, migration and launch plan | Team can sign in to staging as test roles. The agreed workflows and account ownership are recorded. |
| 1. Website and enquiry flow | Branded pages, package and event catalogue, CMS, banner scheduling, forms, sales inbox and basic callback log | Editor drafts a rafting banner, publisher schedules it and confirms expiry. A new enquiry appears once with its source and assigned owner. |
| 2. Quotes, tours and events | Quote versioning, bookings and capacity, calendar, manifests, suppliers, event projects, tasks and staff assignments | Accepted quote creates exactly one booking or project. Competing requests for the last seat cannot oversell. Staff see only assigned guest lists. |
| 3. Finance and reporting | Deposit and balance tracking, supplier costs, refund approvals, dashboard, exports and accounting handoff. Add payment automation after gateway approval. | Replayed payment events have one financial effect. Finance reconciles one sample event and one departure. Owner can drill into each report figure. |
| 4. Customer and staff mobile | Mobile web portal, then native apps for agreed use cases. Staff assignments, check-in and incidents. Customer itinerary, vouchers, support and essential alerts. | Role and offline tests pass on agreed devices. Retry does not duplicate check-ins. A customer cannot open another booking. |
| 5. Migration, pilot and launch | Dry-run import, approved content, redirects, production accounts, support runbook and staff training | Leo signs off after piloting one tour and one event. Backup restore, support escalation, payment sandbox and release smoke tests have evidence. |
| 6. Stabilisation and extensions | Proposed first month of launch support, then agreed ongoing support and integrations | Review issues, adoption and reports weekly. Prioritise remaining integrations and fixes by impact. |

**Optional scope to estimate separately:** WhatsApp or telephony integration, full accounting sync, international gateway activation, agent and supplier portals, reseller inventory, multi-branch features, ticketing, and hotel or flight inventory integrations. Record eligibility, recurring fees, data mapping and fallback for each integration before committing it.

### Release checklist

- Verify mobile and desktop content, form validation, accessibility of critical journeys, and approved links.
- Test ownership and role denials, booking concurrency, failed and repeated payments, cancellations, refunds, notifications and offline retries.
- Rehearse migration on staging. Reconcile row counts, sample records, open balances and flagged exceptions. Securely remove temporary copies after review.
- Confirm live credentials, monitoring, known issues, backup restore evidence, rollback owner, staff training and Leo's sign-off.
- After release, verify public website, a test enquiry, staff access, dashboard health, alert delivery and the agreed payment smoke path.

## 7. Launch support and handover

| Responsibility | Leo Events & Tours | Synark42 |
| --- | --- | --- |
| Customer enquiries, international callbacks and travel issues | Own the response and duty rota | Configure routing and help resolve platform incidents |
| Publishing and booking operations | Nominate publishers and coordinators | Provide training, initial support and defect fixes |
| Refunds and supplier payments | Approve and reconcile | Maintain the workflow and integration |
| Outages and recovery | Nominate an escalation contact and approve business decisions | Triage, communicate impact, restore service and record the incident |
| Handover | Verify administrators, billing and recovery contacts | Deliver setup guide, role guide, release history, runbooks and restore instructions |

**Proposed first month after launch:** Week 1 daily checks on critical journeys and admin help. Week 2 review enquiries, bookings and event records. Week 3 review field use, finance matching and reports. Week 4 agree ongoing priorities and coverage. Confirm start date, included work, support channels, response expectations and urgent coverage in the commercial agreement.

## 8. Kickoff decisions and first tickets

At kickoff, record the named Leo sponsor, content publisher, operations lead, finance approver and travel duty contact. Confirm domain and account access, approved content, the pilot tour and event, sample data, deposit and cancellation rules, finance and gateway ownership, app priorities, and support coverage. Agree which third-party fees Leo will pay and how changes will be approved.

| Ticket | First action | Completion evidence |
| --- | --- | --- |
| LEO-01 | Create the agreed private repository and project board. Place this file at the root. | Named access, approved owners and initial backlog recorded. |
| LEO-02 | Set up TypeScript web workspace, versioned database migrations, seed and CI. | New contributor can run the web app and database from the README. |
| LEO-03 | Build role and record access, and publish a restricted staging environment. | Owner, editor, coordinator, finance and customer access checks pass. |
| LEO-04 | Build the first real website flow from banner preview to public enquiry and admin assignment. | A synthetic enquiry appears once with its source, owner and next action. |
| LEO-05 | Walk through the pilot with Leo and sign off the next scope. | Feedback, owners, acceptance criteria and sequencing are recorded. |

## 9. Rules for contributors and coding agents

Read this file and the relevant issue before changing code. Work in small reviewable changes. Preserve existing data and access behavior unless the approved scope changes it. Keep state transitions and financial calculations in one shared source of truth. Apply schema changes through versioned migrations. Use synthetic fixtures, avoid real customer details in prompts or demos, and keep private keys out of client code and logs. Verify the normal user journey and the relevant failure case. Before marking work done, record what changed, what was tested, deployment and migration notes, and any remaining decision. Production changes follow the agreed release approval.

## References

- [Leo Events & Tours Platform Proposal](https://chatgpt.com/library?file_id=libfile_1870189444a08191bcce6bc39a5b356e&account_id=personal)
- [GitHub protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
- [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Razorpay webhook validation and testing](https://razorpay.com/docs/webhooks/validate-test/)
- [OWASP Application Security Verification Standard](https://asvs.owasp.org/)
