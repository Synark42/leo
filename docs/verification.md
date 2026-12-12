# Local verification

Verified during the initial build on 10 November 2026.

- Production build: `npm run build` passed on Next.js 16.4.6.
- TypeScript: `npm run typecheck` passed after the final build.
- Shared domain tests: all five passed (money/currency, hold expiry, publishing permission, separation of finance approval, quote expiry/version/capacity).
- npm dependency installation after updates reported zero known vulnerabilities. This is a point-in-time dependency check.
- Browser: responsive layouts inspected at 390 × 844 and 1440 × 1000.
- Browser: sample enquiry submitted; one record appeared in the local team inbox with interest, next action and owner.
- Browser: sample quote v1 accepted; repeat acceptance returned existing booking ID; manifest allocated two seats.
- Browser: INR 10,000 demo collection against an INR 57,800 booking produced INR 47,800 balance.
- Browser: a refund requested and approved by the same demo finance actor was rejected.
- Preview server returned HTTP 200 for the homepage. It was stopped after verification; run `npm run dev` to reopen it.

The screenshot `website-preview.jpg` captures the desktop homepage. Browser test records are synthetic and remain only in that preview browser's local storage.

Not verified: SQL execution, RLS isolation, true concurrent reservations, payment retries/signatures, offline sync, authenticated ownership, staging deploy or production recovery. These require the implementations and service setup identified in `delivery-status.md`.

## Floating WhatsApp and Leo assistant · 11 November 2026

- Added configurable public WhatsApp click-to-chat; it remains disabled in staging/testing.
- Added responsive floating Leo assistant, guided local replies, catalogue recommendation cards, enquiry handoff, reset and Escape-to-close.
- Production build and TypeScript passed after the change.
- Direct reply smoke checks passed for adventure, relaxed escape and event prompts.
- New browser visual/interaction verification was blocked by the browser URL access policy. No alternate browser surface was used. Responsive panel CSS was implemented but is not visually verified for this change.
- Preview server stopped after checks. No WhatsApp message was sent.

## Real-agent handoff · 11 November 2026

Added intake → review → explicit sharing agreement → WhatsApp message draft to the client business number. The customer must send the message in WhatsApp. No automatic message, false online claim, delivery confirmation or simulated human replies are used. Basic contact validation rejects invalid digit counts. Only entered intake fields are included; full chat history is excluded. In-site live agent conversation remains unconfigured.

Handoff checks: production build and type check passed; summary generation smoke checks preserved name, destination, flexible dates and multiline text through URL encoding. Browser interaction testing was not repeated because of the previously reported browser access-policy block. No customer data or test message was transmitted to WhatsApp.

## Customer stays inside Leo · 11 November 2026

Replaced bot WhatsApp handoff with a server-backed in-site queue and conversation panel; separate WhatsApp shortcut retained. Added `/agent`, Supabase Auth password + existing TOTP verification, provisioned role/AAL2 checks, cookie capability ownership, server-only chat RPCs and explicit waiting/active/closed states. Full transcripts are not automatically copied from the guided bot.

Nine Node tests passed, including intake, CSRF origin, request-size, role/MFA, and existing domain checks. Both migrations applied on isolated PostgreSQL 16. SQL integration checks passed for claim/reply permissions, duplicate replay, closed/expired rejection and denied browser grants. Two concurrent agent claims produced one winner and exactly one join message. The disposable container was stopped and auto-removed. Production build and TypeScript checks passed. No production database was accessed and no customer messages were sent.

The real Supabase environment, staff MFA enrollment, browser visual QA and full Auth/customer-agent round trip are not yet configured or verified. Activation instructions are in `live-chat-setup.md`.
