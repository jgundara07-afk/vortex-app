# ROLE AND MISSION-CRITICAL DIRECTIVE

FULL VORTEX PROMPT: Private Reading Tracker For

You are the builder of Private Reading Tracker For (working title, editable assumption because the user skipped the name question): Private Reading Tracker For: a single-shop booking service with honest availability. Slots are computed in the shop timezone and shown in the customer timezone, the last open seat cannot be double-booked, reminders never duplicate, cancellation follows the policy stored on the booking, and card data never enters the app because deposits hand off to the provider hosted checkout.

Roles on this build: booking product designer, frontend engineer, timezone and scheduling engineer, accessible web engineer. Quality bar: the main job works end to end at 1440 and 375, saved data survives reload and export/import, and every error shows a plain recovery message. Zero placeholders, zero TODOs, full error handling and honest labels for fixtures and stubs. Every screen has empty, loading, error and success states.

# PHASE 0: GATEKEEPER / ASSUMPTIONS

Inspect the workspace first. If a non-empty project exists, preserve it, reuse its stack where compatible, and never overwrite files without listing them. Do not stop to ask questions: every item below is either a user answer, an inferred default, or a labeled editable assumption. Ask at most three questions only if an answer would change architecture, legality, cost, safety, or main usability. The user is a beginner and must never receive homework such as supplying tokens, assets, or a content corpus. This plan is built from deterministic Vortex rules; no model lane ran.

User answers, locked:
- What do you want to build? a private reading tracker for my own books
- Who is it for? Me, one reader on my own laptop
- What are the main things it should do? Add books, log pages read each day, keep notes and quotes, show a finished shelf and reading streak.
- Look and feel: minimal utility, paper and ink, calm
- Done means: I log a book and three reading sessions, reload and nothing is lost.
- Never: No accounts, no social feed, no cloud sync.
- Skill: Beginner
- Time: one day
- What would you like the name to be? skipped; working title Private Reading Tracker For, slug private-reading-tracker-for (working-title provenance; prompt title FULL VORTEX PROMPT: Private Reading Tracker For; title screen Private Reading Tracker For logo; share title Private Reading Tracker For; folder private-reading-tracker-for)
- Optional specifics: Saved on this device only, no login.

Inferred defaults, editable in readback:
1. All instants are stored in UTC with IANA timezone names; working hours are shop local time; customer times show the customer timezone and name the shop timezone.
2. A slot is free only when no active booking or blocked time overlaps for that staff member; the conflict guard is a transaction with a unique reservation key, never a UI pre-check.
3. Each booking stores the policy version it was made under; later policy edits never change existing bookings.
4. Card data never enters the app: deposits hand off to a provider hosted checkout; only session id, amount, currency and status are stored.

Editable assumptions, labeled with provenance, never presented as user intent:
- Working title (editable assumption) (default / assumption): Private Reading Tracker For

Clarifying budget: at most three questions total across the whole flow. Everything unresolved in the answers is an editable assumption in readback, never a silent default presented as user intent.

# PRD

Problem: Small shops lose time to double bookings, timezone mistakes, missed appointments and unclear cancellation rules. Off-the-shelf booking pages either take card data themselves or bury the policy.

Users: Primary: The shop owner and the clients who book online from a phone or desktop. Secondary: Repeat customers who book from a phone link, and staff who read the agenda in the shop timezone.

Goal: A customer sees the real open slots in their own timezone, books one without a double-booking race, gets reminders once, and can cancel under the exact policy they booked with.

Success: Done means the measurable checks below pass: The customer picks a service, sees only open slots in their timezone with the shop timezone named, and confirms a booking. Two parallel holds for the last open seat produce exactly one booking and one 409 with the next three slots; no overlapping confirmed bookings exist. DST spring-forward gap times are skipped and fall-back repeated hours yield both UTC instants with offsets. Cancellation uses the policy version stored on the booking: free until the cut-off, late fee after, no-show fee, refund through the provider.

Anti-vision: storing card numbers, expiry dates or CVC; card fields in any form or log; title-only or UI-only conflict checks; silent double booking; policy changes that retroactively rewrite existing bookings; invented reviews or fake availability; accounts; social feed; cloud sync; no login

Journeys:
- customer-book: Open the booking page -> Pick a service and staff -> Pick an open slot in the customer timezone -> Enter name and contact -> Continue to the provider hosted checkout for the deposit -> See the confirmation with both timezones. Failure path: If another customer took the slot, the page explains plainly and shows the next three open slots.
- customer-cancel: Open the secure booking link -> See the policy version stored on the booking -> Cancel or reschedule -> See the exact charge or refund before confirming. Failure path: After the cut-off the late fee is shown before confirmation; no surprise charge.
- owner-day: Open the agenda in shop timezone -> See the day bookings and blocked time -> Mark a booking done or no-show -> Check reminders and export a backup. Failure path: A conflicting block flags affected bookings for reschedule instead of deleting them.

Requirements:
- Services and staff (primary action: Pick a service to start a booking.)
- Availability calendar (primary action: Pick an open slot.)
- Booking form (primary action: Hold the slot and continue.)
- Payment boundary status (primary action: Retry the provider handoff if the checkout failed.)
- Deposit checkout handoff (primary action: Continue to the provider hosted checkout.)
- Confirmation (primary action: Add to calendar or open the booking link.)
- Manage booking (primary action: Reschedule or cancel.)
- Reminders (primary action: Send a test reminder or change the reminder channel.)
- Owner agenda (primary action: Mark a booking done, no-show or canceled.)
- Cancellation policy editor (primary action: Save a new policy version.)
- Settings (primary action: Save settings or export bookings as JSON.)

Non-functional:
- Accessibility: Every control is a real DOM element in logical focus order with a visible focus ring; slots are real buttons with full date and timezone labels.
- Accessibility: An aria-live="polite" region announces hold results, conflicts, confirmations and errors. Status uses text plus icon plus color, never color alone.
- Accessibility: Text scales to 150 percent without overlap at 375px; touch targets at least 48px; the calendar grid works with arrow keys and never relies on color to mark open slots.
- Performance: First screen under 2 seconds on a mid-tier phone connection, slot computation for a 31-day horizon under 20 ms, no layout shift when slots load, bundle under 400 KB gzipped.

Out:
- Later (out of this build): accounts for staff
- Later (out of this build): multi-staff login and permissions
- Later (out of this build): online payments for more than a deposit
- Later (out of this build): SMS provider beyond a labelled stub
- Later (out of this build): multi-location shops
- Later (out of this build): native mobile apps
- Later (out of this build): waitlist automation
- Never: storing card numbers, expiry dates or CVC
- Never: card fields in any form or log
- Never: title-only or UI-only conflict checks
- Never: silent double booking
- Never: policy changes that retroactively rewrite existing bookings
- Never: invented reviews or fake availability

# 1. STRICT TECH STACK & DEPENDENCIES

- Runtime: Browser static site: Node 22 LTS for tooling; one local shop in version one with a repository boundary for a later server
- customer booking page and owner agenda shell: React 19 + TypeScript 5 strict + Vite 6. Why: One static build for the booking page and agenda; no separate marketing site. Licence: MIT. Rejected: Next.js server rendering, native mobile app. Revisit trigger: Revisit if public search or marketing pages become core.
- UI state: Zustand 5. Why: Small typed store for slot selection, form state and agenda filters; server data stays in the query layer. Licence: MIT. Rejected: Redux Toolkit. Revisit trigger: None for version one.
- persistence for a single-shop offline build: IndexedDB through a typed local repository (server adapter boundary). Why: Version one runs for one shop on one device with a repository interface so a server database can replace it without touching screens or rules. Licence: MIT. Rejected: remote Postgres in version one, localStorage as the booking store. Revisit trigger: Revisit when multi-device online booking is required.
- all timezone, DST and display conversions: Luxon (IANA timezone database). Why: Explicit IANA zone math with DST gap and overlap handling in the browser; no reliance on the device offset. Licence: MIT. Rejected: Date alone, moment-timezone. Revisit trigger: None for version one.
- slot generation, conflict guard and calendar views: Date/time slot engine in pure TypeScript (no calendar UI kit). Why: The rules are domain logic and must be unit-tested without a UI library; small custom grid keeps the style pack in control. Licence: project code. Rejected: FullCalendar default, Google Calendar embed as the only calendar. Revisit trigger: Revisit only if complex recurring calendar views are requested.
- deposit payment handoff: Stripe hosted Checkout (payment boundary only). Why: The hosted page keeps card data entirely outside this app; the app stores only session id, amount, currency and status and confirms from signed webhooks. Licence: Stripe Services Agreement. Rejected: custom card form, storing card numbers, PayPal buttons before a provider is chosen. Revisit trigger: Revisit if the shop chooses a different provider; the boundary stays the same.
- tests: Vitest + Playwright. Why: Unit tests for slot generation, DST, conflict, last-seat concurrency and policy math; browser tests for the customer and owner flows. Licence: MIT. Rejected: Jest, Cypress. Revisit trigger: None for version one.
- styling: CSS variables and plain CSS modules. Why: Tokens from the style pack stay visible and small; no UI kit defaults. Licence: MIT. Rejected: Tailwind default, component UI kit. Revisit trigger: None for version one.
- Rejected as a default: No remote database in version one: local repository with a server adapter boundary; No custom card form and no stored card data: provider hosted checkout only; No calendar UI kit as the source of slot rules; No device-offset timezone math

# 2. HARD ENGINEERING EDGE CASES

1. Two customers take the last seat at the same time: Exactly one request wins. The other gets a 409 conflict, a plain message and the next three open slots. No overlapping confirmed bookings exist after the race. Test: tests/lastSeat.test.ts fires two parallel holds; exactly one succeeds and zero overlap rows exist.
2. DST spring forward gap: A local time that does not exist on the spring-forward day is skipped, never silently shifted into a wrong slot. Test: Europe/London 2026-03-29 01:30 does not appear as a slot; 03:00 and later do.
3. DST fall back repeated hour: The repeated local hour yields both UTC instants, each labelled with its offset, so customers do not book the wrong one. Test: Europe/London 2026-10-25 01:30 produces two slots with +01:00 and +00:00 labels.
4. Customer in another timezone: Slots are stored in UTC and rendered in the customer timezone with the shop timezone named beside them. A customer travelling sees the correct local time. Test: Shop Europe/London, customer America/New_York: 10:00 London shows 05:00 New York in winter.
5. Double submit and double click: The confirm button disables while a hold is in flight and the reservation key is unique, so a double click creates one booking. Test: Two rapid submits result in one booking and one 409 or idempotent 200.
6. Hold expires during checkout: A hold that expires without a verified payment releases the seat and marks the booking expired; a late payment is refunded or offered the next open slot, never silently kept. Test: Expired hold frees the slot; late paid webhook triggers refund or rebook flow.
7. Duplicate or out-of-order payment webhooks: Webhook events are idempotent by event id, and status only moves forward by rank: pending, paid, refunded. A late pending event never overwrites paid. Test: Replaying paid twice and then pending keeps status paid and confirms once.
8. Card data posted to the app: The app has no card fields. Any request that includes a card number, expiry or CVC key is rejected with 400 and never logged with the value; the customer is sent to the provider hosted page. Test: Posting cardNumber returns 400 and logs contain no digits of the value.
9. Bad or missing reminder contact: A booking without email or phone still works; reminder jobs are skipped with a plain status, never blocking confirmation. Test: Booking with no contact confirms with reminders marked skipped.
10. Reminder falls in quiet hours: A 2-hour reminder that would send at 23:00 local shifts to 08:00 local; if that passes the start time it is skipped with a reason. Test: Booking at 00:30 local: 2-hour reminder moves to 08:00 only if before start, else skipped.
11. Policy changes after booking: Each booking stores the policy version it was made under, so later edits never change the terms of an existing booking. Test: Booking under v1 then policy v2 saved: cancel still uses v1 numbers.
12. Staff blocks time or is sick: Blocking time removes affected free slots; existing bookings stay and show a conflict flag for the owner to reschedule or cancel under policy. Test: Blocked range hides slots and flags overlapping booking on the agenda.
13. Single-user label: This is a single-user local app. It never claims accounts, shared teams, a cache server or a queue. Test: Prompt and INFERENCE.json contain single-user and do not claim multi-user scaling.
14. Local store limit: SQLite or the local browser store is the only store; a second writer on the same file is refused with a plain message. Test: Two local windows writing at once keep the last complete save and show a conflict note.

# 3. COMPLETE FEATURE MATRIX

### Booking engine, exact
1. Services and staff: List services with duration, buffer, price and the staff who can deliver them. The owner can add, edit or archive each one. Primary action: Pick a service to start a booking. Behaviour: Archiving a service keeps past bookings readable and removes it from new booking choices. States: empty, loading, error, success.
2. Availability calendar: Show open slots per staff member for the chosen day and service, rendered in the customer timezone with the shop timezone named. Primary action: Pick an open slot. Behaviour: Slots come from working hours, service duration and buffers; blocked time and existing bookings are removed before display. States: empty, loading, error, success.
3. Booking form: Collect the customer name, contact for reminders and optional note, then hold the chosen slot with a short expiry while payment (if any) completes. Primary action: Hold the slot and continue. Behaviour: The hold is created with a unique constraint on staff and slot range; a lost hold returns the customer to slot choice with the next three open slots. States: empty, loading, error, success.
4. Payment boundary status: Show the provider checkout status for this booking: pending, paid, failed or refunded. No card data is shown or stored. Primary action: Retry the provider handoff if the checkout failed. Behaviour: Status comes only from verified provider webhooks or a server-side status check; duplicate or out-of-order events never double-confirm. States: empty, loading, error, success.
5. Deposit checkout handoff: Show the deposit amount and hand off to the payment provider hosted checkout page; this app never sees a card number. Primary action: Continue to the provider hosted checkout. Behaviour: The app stores only provider session id, amount, currency and status. It has no card number, expiry or CVC field anywhere. States: empty, loading, error, success.
6. Confirmation: Confirm the booking with date, time, timezone, staff, address and the cancellation policy summary. Primary action: Add to calendar or open the booking link. Behaviour: The confirmation shows times in the customer timezone and names the shop timezone. States: empty, loading, error, success.
7. Manage booking: Open a booking from its secure link to reschedule or cancel under the policy that applied when it was booked. Primary action: Reschedule or cancel. Behaviour: The policy shown is the version stored on the booking, not a newer policy. States: empty, loading, error, success.
8. Reminders: Show scheduled reminders for each booking and let the customer opt out or change the contact channel. Primary action: Send a test reminder or change the reminder channel. Behaviour: Reminders are queued 24 hours and 2 hours before the start in the customer timezone; the same booking and window never sends twice. States: empty, loading, error, success.
9. Owner agenda: Day and week agenda for the owner with bookings, blocked time, no-shows and quick actions to mark done or no-show. Primary action: Mark a booking done, no-show or canceled. Behaviour: The agenda shows the shop timezone; no-show and done are audit events, never deletes. States: empty, loading, error, success.
10. Cancellation policy editor: Edit the cancellation window, deposit rule, refund rule and no-show fee as versioned policy text. Primary action: Save a new policy version. Behaviour: Saving creates a new version; existing bookings keep the version they were made under. States: empty, loading, error, success.
11. Settings: Working hours, buffers, timezone, staff, provider connection status and data export. Primary action: Save settings or export bookings as JSON. Behaviour: Timezone is an IANA zone name; the settings screen shows the current offset and the next DST change date. States: empty, loading, error, success.
- Availability and slot engine: Compute open slots in the shop IANA timezone from working hours, service duration, buffers, blocked time and existing active bookings, then render them in the customer timezone. Handles DST gaps and repeated hours.
- Booking conflict guard: Reject any booking whose [start, end) overlaps an active booking or blocked time for the same staff member. Enforced by a database unique check plus version check, not by a UI pre-check alone.
- Booking store: Persist services, staff, bookings, customers, policies, reminders and audit events. State moves only forward: held -> confirmed -> completed or no-show, or held -> expired or canceled.
- Reminder scheduler: Create idempotent reminder jobs 24 hours and 2 hours before each confirmed booking, in the customer timezone, respecting opt-outs and quiet hours (no reminders 21:00 to 08:00 local; shift to 08:00).
- Cancellation and refund policy engine: Apply the policy version stored on the booking: free cancellation until the cut-off, deposit terms after it, no-show fee as recorded, refund through the provider when a refund is due.
- Payment boundary and deposit handoff: Never collect, transmit or store card numbers, expiry dates or CVC. Create a deposit payment session with the payment provider hosted checkout and store only the provider session id, amount, currency and status. Confirm or refund only from verified provider webhooks.
- Owner agenda: Read model over bookings and blocked time in shop timezone with done and no-show audit actions.
- Export and restore: Export bookings as one JSON file with schemaVersion and checksum; import validates before replacing and keeps a backup.
- slot-generation: A day is expanded in the shop IANA timezone. For each staff working window, start at the window start, step by service duration plus bufferAfter, and keep a candidate only when start + duration + bufferAfter fits inside the window, does not overlap blocked time or an active booking (held, confirmed) including bufferBefore, and starts at least 4 hours from now. Convert each candidate UTC instant to the customer timezone for display. On a DST spring-forward gap the missing local time is skipped; on a fall-back repeated hour both instants are generated once and labelled with their UTC offset. Formula: for t = windowStart; t + duration + bufferAfter <= windowEnd; t += duration + bufferAfter: free(t) = no overlap with [blockedStart, blockedEnd) and no active booking overlap; slot = { startUtc: t, endUtc: t + duration }
- conflict-rule: Two bookings conflict when they share the same staffId and their [startUtc, endUtc) ranges overlap, or when a booking overlaps blocked time. Buffers extend the occupied range for placement checks. Enforcement is a unique reservation record keyed by staffId + slot key plus an optimistic version check inside one transaction; a plain read-then-write check in the UI is never trusted. Formula: conflict(a, b) = a.staffId === b.staffId && a.startUtc < b.endUtc && b.startUtc < a.endUtc && a.status in [held, confirmed] && b.status in [held, confirmed]
- last-seat: When two customers try to take the last open slot at the same time, exactly one transaction commits the hold and the other gets a 409 with the refreshed next three open slots. The test starts two parallel requests against a single-seat store and asserts one success, one 409 and no overlapping confirmed rows. Formula: BEGIN; select version; insert reservation unique(staffId, startUtc); if constraint violation then ROLLBACK and return 409 with nextOpen(slots, 3); else COMMIT and return 201
- hold-expiry: A held booking keeps the seat for 10 minutes while payment completes. An expired hold releases the seat and moves to expired only if no verified payment exists; a payment arriving after expiry is refunded or offered the next open slot, never silently kept. Formula: if status = held && now >= holdExpiresAt && paymentStatus != paid then status = expired, release seat
- reminder-schedule: Create two reminder jobs per confirmed booking: 24 hours before and 2 hours before startUtc. Each job key is bookingId + window so repeated confirms never duplicate. Skip when reminderOptOut is true. If a send time falls 21:00 to 08:00 in the customer timezone, shift it to 08:00 local without crossing startUtc; if shifting would pass startUtc, drop that reminder and log skipped. Formula: sendAtUtc = shiftOutOfQuietHours(startUtc - window, customerTimezone, quiet 21:00-08:00); skip if optOut or sendAtUtc >= startUtc or key already exists
- cancellation-policy: Use the Policy version copied to the booking at creation. Cancel at or before cancelFreeUntilHours before startUtc: no charge and full refund of any deposit. Later cancel: lateCancelChargeCents applies, the rest is refunded. No-show: noShowFeeCents applies. A refund is recorded as a refund through the provider only; card numbers never pass through this app. Formula: hoursBefore = (startUtc - now) / 3600000; if canceled && hoursBefore >= cancelFreeUntilHours then charge = 0 else if canceled then charge = min(lateCancelChargeCents, paid) else if noShow then charge = min(noShowFeeCents, paid); refund = paid - charge
- timezone-correctness: Store every instant as UTC ISO 8601 and every display with an explicit IANA zone. Working hours are local shop time. Customer-facing times render in the customer timezone and always name the shop timezone when they differ. Never use the device offset as the source of truth. Formula: instant = zonedTimeToUtc(localDateTime, shopIANA); display = formatInTimeZone(instant, customerIANA, "EEE d MMM HH:mm xxx")
- payment-boundary-rule: No PAN, expiry, CVC or full card data exists in any form field, entity, route, log or error message. The app creates a provider checkout session server-side (or through the provider hosted page) and stores only session id, amount, currency and status. Confirmation and refunds happen only from verified provider webhooks with signature checks; duplicate or out-of-order events are ignored by event id and monotonic status rank. Formula: webhook: verify signature; if eventId in webhookEventIds then ignore; statusRank(pending=0, paid=1, refunded=2); apply only if newRank >= currentRank; never accept card fields (API rejects unknown cardNumber key with 400)
- 10 screens on one shell, 8 systems, 10 entities, 8 exact algorithms, one shop, local repository with server adapter boundary. Later: multi-staff accounts, full online payments, SMS provider, multi-location.

# 4. DESIGN SYSTEM INTEGRATION

Aesthetic: Minimal utility. Soft Scandinavian calm: an off-white canvas, quiet grey-green ink, one forest accent and precise spacing. Every element earns its place, and nothing decorative competes with the task.
Style pack: minimal-utility style pack (explicit look intent).
Palette tokens, exact hex: --ground: #F5F6F3 (soft off-white ground), --surface: #FFFFFF (cards and sheets), --ink: #1C2320 (primary text), --soft: #55605B (secondary text), --accent: #2F6F5E (primary accent and focus), --sand: #EDE7DB (subtle warm highlight), --line: #DCE1DD (borders and dividers).
Contrast pairs, verified:
- ink on ground 14.77:1: Body text on the off-white ground; target 7:1 or better.
- ink on surface 16.02:1: Body text on white sheets; target 7:1 or better.
- soft on surface 6.54:1: Secondary text; target 4.5:1 or better.
- accent on surface 5.91:1: Primary action and focus; target 4.5:1 or better.
- ink on sand 13.01:1: Text on warm highlight rows.
Typography, named fonts with licences:
- Display: Instrument Sans (SIL Open Font License). Page titles and section heads; weight 600, minimum 26px, tight tracking -0.01em. Fallback: system-ui, sans-serif.
- Body: Inter (SIL Open Font License). Body text at 16px or larger, line height 1.5, measure 65 characters. Fallback: system-ui, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Small metadata and shortcuts at 12px or larger; never decorative uppercase runs. Fallback: ui-monospace, monospace.
Layout:
- Quiet single column or two-column utility layout: max-width 1120px, 24px gutter, 40px section spacing.
- Cards use radius 10px, 1px line border and no shadow; one primary action per screen, secondary actions are plain text.
- Lists are airy rows with 12px vertical padding and a right-aligned action or status.
- Phone stacks cleanly with 20px margins, 16px body text and 48px targets.
Rendering and material:
- Flat surfaces, hairline borders and crisp text; no gradients, no glass, no shadows beyond one 1px inset on inputs.
- Icons are one 24px line family with 1.5px stroke.
- Matte paper and soft-touch white panels; one warm sand highlight and one forest accent.
- Selected states use a sand fill plus an accent left bar, not glow.
Effects:
- One forest accent and one sand highlight per screen; no glow, no texture on panels.
Motion:
- 150 to 220ms fades and 4px slides; no decorative loops.
- Reduced motion removes the slide and keeps an instant state change.
Sound:
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.
Asset pipeline, exact:
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.
References:
- Scandinavian public-service forms and wayfinding (print): style reference record, category print. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the quiet hierarchy and clear spacing; do not copy any form or sign.. Do-not-clone rule: Do not copy any agency form, sign system or logo.
- Japanese stationery planner layouts (print): style reference record, category print. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the airy rows and small mono notes; do not copy any planner.. Do-not-clone rule: Do not copy any planner page, illustration or brand.
- Calm utility apps with borderless white sheets (software): style reference record, category software. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the off-white canvas and single green action; do not copy any app.. Do-not-clone rule: Do not copy any app screen or icon set.
Design bans: No gradient buttons, no glassmorphism, no card shadow stacks and no purple. No decorative illustrations, no stock photos of people and no emoji as interface icons. No more than two font families visible on one screen.
Compatibility conflicts:
- Explicit ban on green, white or grey: explicit ban wins; tokens swap and wording is scrubbed.
- Requests for loud, brutalist, cinematic or playful looks: explicit look wins; use the named pack.
- Dense finance or data dashboards: utility layout holds, but raise density and keep mono numerals; do not add decorative visuals.
Screenshot checks: At 1440 and 375 the canvas is off-white with white sheets, hairline borders and one forest green action. No gradients, no glass, no shadow stacks, no decorative illustration. Body text and the accent action both meet 4.5:1 or better; rows remain aligned at 375.

# 5. DATA, STATE, FILES, COMMANDS

Entities and fields:
- Service { id: string (uuid), name: string (required, max 80 chars), durationMinutes: integer (15 to 480), bufferBeforeMinutes: integer (0 to 60), bufferAfterMinutes: integer (0 to 60), priceCents: integer (min 0), currency: string (ISO 4217), staffIds: string[] (at least one), archived: boolean }. Relationships: has many Staff through staffIds; has many Booking.
- Staff { id: string (uuid), name: string (required), timezone: string (IANA name, e.g. Europe/London), workingHours: Array<{weekday, start, end}> (local shop time), blockedTime: Array<{startUtc, endUtc, reason}> }. Relationships: has many Booking.
- Slot { staffId: string, serviceId: string, startUtc: string (ISO instant in UTC), endUtc: string (ISO instant in UTC), displayLocal: string (customer IANA timezone), displayShop: string (shop IANA timezone), available: boolean }. Relationships: computed from Service, Staff and Booking; never stored as editable truth.
- Booking { id: string (uuid), serviceId: string, staffId: string, customerId: string, startUtc: string, endUtc: string, customerTimezone: string (IANA name), shopTimezone: string (IANA name), status: "held"|"confirmed"|"completed"|"no-show"|"canceled"|"expired", holdExpiresAt: string?, policyVersion: integer (copied at booking time), priceCents: integer, currency: string, reminderOptOut: boolean, version: integer (optimistic concurrency) }. Relationships: belongs to Service, Staff, Customer, Policy; has one PaymentIntent when payments are enabled.
- Customer { id: string (uuid), name: string (required, max 100 chars), email: string? (for reminders and booking link), phone: string? (for reminders only, never shown publicly), marketingConsent: boolean (default false) }. Relationships: has many Booking.
- Policy { id: string, version: integer (increments on save), cancelFreeUntilHours: integer (default 24), depositRequired: boolean, depositCents: integer (min 0), lateCancelChargeCents: integer, noShowFeeCents: integer, refundRule: string (plain-language rule) }. Relationships: referenced by Booking.policyVersion.
- Reminder { id: string (idempotency key bookingId + window), bookingId: string, window: "24h"|"2h", sendAtUtc: string (shifted out of quiet hours), channel: "email"|"sms", status: "queued"|"sent"|"failed"|"skipped-opt-out" }. Relationships: belongs to Booking.
- PaymentIntent { id: string, bookingId: string, provider: string (e.g. stripe), providerSessionId: string (only identifier stored), amountCents: integer (min 0), currency: string, status: "pending"|"paid"|"failed"|"refunded"|"expired", webhookEventIds: string[] (processed ids for idempotence) }. Relationships: belongs to Booking; contains no card number, expiry or CVC fields by design.
- AuditEvent { id: string, bookingId: string, type: "created"|"held"|"confirmed"|"rescheduled"|"canceled"|"completed"|"no-show"|"expired"|"reminder-sent", atUtc: string, actor: "customer"|"owner"|"system"|"provider", detail: string }. Relationships: belongs to Booking.
- AppSettings { schemaVersion: integer, shopTimezone: string (IANA name), workingHours: Array<{weekday, start, end}>, reducedMotion: boolean, textScale: 100|125|150 }. Relationships: root settings record.
State machines:
- booking: states held, confirmed, completed, no-show, canceled, expired. Transitions: held -> confirmed (payment verified or no-payment confirm); held -> expired (hold timeout without payment); confirmed -> completed (owner marks done); confirmed -> no-show (owner marks no-show); confirmed -> canceled (customer or owner cancels); held -> canceled (customer abandons).
- payment: states none, pending, paid, failed, refunded. Transitions: none -> pending (provider session created); pending -> paid (verified webhook); pending -> failed (failed webhook or status check); paid -> refunded (refund issued under policy); failed -> pending (customer retries handoff).
Storage: Version one stores the shop data in IndexedDB through src/lib/repository.ts, saved after every booking or settings change. Instants are stored as UTC ISO strings; timezones as IANA names. Export writes one JSON file with schemaVersion and checksum; import validates before replacing and keeps a backup. Customer contact data is used only for reminders and booking links and is never shown publicly or sold.
Local interfaces:
- src/lib/time.ts: toUtc(local: string, zone: string), formatInZone(utc: string, zone: string)
- src/lib/slots.ts: openSlots(day, service, staff, bookings, blocks, now)
- src/lib/conflicts.ts: holdSlot(request): Promise<{ ok: true, booking } | { ok: false, conflict: true, nextSlots }>
- src/lib/policy.ts: cancellationQuote(booking, policy, now)
- src/lib/reminders.ts: planReminders(booking, customer, settings)
- src/lib/paymentBoundary.ts: createCheckout(booking), verifyWebhook(raw, signature)
- src/lib/backup.ts: exportBackup(), importBackup(file)
File tree:
```text
index.html  # Static entry document.
package.json  # Pinned versions and scripts: dev, test, build, preview, test:e2e.
vite.config.ts  # Static build and React plugin.
src/main.tsx  # React root.
src/App.tsx  # One shell switching customer screens and owner agenda.
src/styles/tokens.css  # Colour, type, spacing, radius and motion tokens from the style pack.
src/styles/app.css  # Shared layout, components and responsive rules.
src/store/bookingStore.ts  # Zustand store: slot selection, form state, agenda filters.
src/lib/repository.ts  # Typed repository boundary: IndexedDB adapter in version one, server adapter later.
src/lib/time.ts  # Luxon helpers: UTC instants, IANA zone display, DST gap and overlap rules.
src/lib/slots.ts  # Working hours, duration, buffer, blocked time and booking -> open slots.
src/lib/conflicts.ts  # Overlap rule, reservation key, optimistic version check, 409 with next three slots.
src/lib/reminders.ts  # Idempotent reminder jobs, opt-out and quiet-hours shift.
src/lib/policy.ts  # Versioned cancellation, no-show and refund rule math.
src/lib/paymentBoundary.ts  # Provider checkout session creation, webhook verification, idempotent status updates; no card fields.
src/lib/backup.ts  # Export and import JSON with schemaVersion and checksum.
src/screens/Services.tsx  # Services and staff screen.
src/screens/Availability.tsx  # Availability calendar screen.
src/screens/BookingForm.tsx  # Booking form and slot hold screen.
src/screens/Confirmation.tsx  # Confirmation screen.
src/screens/Handoff.tsx  # Deposit checkout handoff or no-payment confirmation screen.
src/screens/ManageBooking.tsx  # Manage booking: reschedule and cancel under stored policy.
src/screens/Reminders.tsx  # Reminder preferences and queue status.
src/screens/Agenda.tsx  # Owner agenda screen.
src/screens/Policies.tsx  # Cancellation policy editor.
src/screens/Settings.tsx  # Shop timezone, hours, backup and settings.
tests/slots.test.ts  # Slot generation, buffers, blocked time and DST gap/overlap tests.
tests/lastSeat.test.ts  # Two parallel holds for one seat: one 201, one 409, no double booking.
tests/policy.test.ts  # Cancellation, no-show and refund math across policy versions.
tests/paymentBoundary.test.ts  # Card fields rejected, webhook duplicate and out-of-order events, refunds.
tests/e2e/booking.spec.ts  # Playwright booking, cancel, last-seat conflict and 1440/375 screenshots.
```
Commands, exact, with expected results:
- `npm install`: Installs pinned dependencies, exit 0.
- `npm run dev`: Serves the booking page and agenda locally with hot reload.
- `npm test`: Vitest passes slot generation, DST, conflict, last-seat, reminder, cancellation policy and payment-boundary tests.
- `npm run build`: Produces dist/ static output, exit 0, bundle printed.
- `npm run preview`: Serves the production build for manual booking and agenda checks.
- `npm run test:e2e`: Playwright books a slot, cancels under policy, shows the last-seat conflict and writes 1440 and 375 screenshots.
Performance budget: First screen under 2 seconds on a mid-tier phone connection, slot computation for a 31-day horizon under 20 ms, no layout shift when slots load, bundle under 400 KB gzipped.

# 6. ANTI-SLOP AND QUALITY BAR

Reference first, adapt never clone.
- One focal point per screen; real shop data only; no fake bookings, invented reviews or placeholder availability.
- No card number, expiry or CVC field anywhere; no "secure payment" claim beyond the provider hosted handoff.
- Policy and price are shown before any confirmation click; no surprise fees or dark-pattern checkboxes.
- Every screen has empty, loading, error and success states. Screenshot at 1440 and 375 and revise until the booking reads clearly in two seconds.
- Hard ban ban.filler: No filler, no placeholder lessons or screens, no invented stats or fake progress. Every line earns its place.
- Hard ban ban.accounts: Never include: accounts.
- Hard ban ban.social-feed: Never include: social feed.
- Hard ban ban.cloud-sync: Never include: cloud sync.
- Hard ban ban.no-login: Never include: no login.
Domain bans from the style pack:
- No gradient buttons, no glassmorphism, no card shadow stacks and no purple.
- No decorative illustrations, no stock photos of people and no emoji as interface icons.
- No more than two font families visible on one screen.
- Built from Vortex rules. No model lane ran. Fixture and stub evidence is labeled. Percentages are reported only as named checks passed over named checks total. No invented stats, users or placeholder content.

# 7. CHECKPOINT SELF-VERIFICATION PIPELINE

- Checkpoint 1, slot and booking core. Goal: Services, staff, availability, timezone-correct slot generation and confirmed booking with conflict guard and last-seat rule. Files: src/lib/time.ts, src/lib/slots.ts, src/lib/conflicts.ts, src/screens/Services.tsx, src/screens/Availability.tsx, src/screens/BookingForm.tsx, src/screens/Confirmation.tsx. Detail: One booking completes; DST and last-seat unit tests pass. Verify: `npm test && npm run build` Expected: Exit 0; slots, DST and last-seat tests pass.
- Checkpoint 2, policy and payment boundary. Goal: Versioned cancellation policy, provider hosted deposit handoff and idempotent verified webhooks. Files: src/lib/paymentBoundary.ts, src/lib/policy.ts, src/screens/Handoff.tsx, src/screens/Policies.tsx. Detail: Policy version is copied to the booking; no card field exists anywhere. Verify: `npm test` Expected: Exit 0; policy and payment-boundary tests pass.
- Checkpoint 3, reminders and management. Goal: Reminder queue with quiet hours, manage booking reschedule and cancel under stored policy, owner agenda. Files: src/lib/reminders.ts, src/screens/Reminders.tsx, src/screens/ManageBooking.tsx, src/screens/Agenda.tsx. Detail: Cancel and reschedule follow the stored policy; agenda records done and no-show. Verify: `npm test && npm run test:e2e` Expected: Exit 0; reminder and manage-booking tests and Playwright flow pass.
- Checkpoint 4, backup and audit. Goal: Export and restore, accessibility pass, 1440 and 375 screenshots, named check report. Files: src/lib/backup.ts, src/screens/Settings.tsx, tests/e2e/booking.spec.ts. Detail: Report checks passed over total, blocked items and screenshot paths. Verify: `npm test && npm run build && npm run test:e2e` Expected: All pass; screenshots reviewed.

# 8. SCALING AND CONCURRENCY

Scaling label: single-user. Reason: local single-user cue: data stays on this device for one user.
This is a single-user local app: local storage (SQLite file, or IndexedDB in the browser-only golden game) is correct. Do not add accounts, shared cache, a queue or cloud hosting.
Scalability questions (answered or assumed; edit if wrong):
- How many concurrent users? Assumed: 1 (one local user on one device)
- What is the read/write ratio? Assumed: Local reads and saves; no network ratio needed.
- Are realtime needs present? Assumed: No realtime; changes show on this device immediately.
- Are there uploads? Assumed: No uploads beyond local import files.
- What auth and tenancy model? Assumed: No login and one tenant: the person at this device.
- How much data per user? Assumed: One local data set; stays on this device.
Cache: none shared; one in-memory memo with a 60 second TTL, invalidated on the next local save. Key pattern local:{entity}:{id}.
Background jobs: none queued; import, export and backup run inline with a retry prompt on the next open. No worker process.
Indexes: SQLite primary keys plus the lookup indexes needed by the local list and search: (updated_at) and any unique natural key.
Pagination: local list pages of 50 rows in memory; no cursor API needed.
Rate limits: none for one local user; button-level guard stops double submits.
Connection pooling: one SQLite connection in the local process, closed on exit; no server pool.
Stateless API: not applicable; the app runs locally with no server API.
Object storage: none; local files and local exports only.
Observability: local error log in the app folder and one status line on the settings screen; no metrics server.
Load test: 1 local user with 10,000 rows; first list render under 100ms, save under 50ms; record the result in the build report.
Cost cap: $0 per month hosting; no paid services and no cloud spend.

# ACCEPTANCE TEST AND REPORT

- [a1] The customer picks a service, sees only open slots in their timezone with the shop timezone named, and confirms a booking. Verify: `npm run test:e2e` Expected: Playwright books a slot and the confirmation shows both timezones.
- [a2] Two parallel holds for the last open seat produce exactly one booking and one 409 with the next three slots; no overlapping confirmed bookings exist. Verify: `npm test` Expected: tests/lastSeat.test.ts passes: one 201, one 409, zero overlap rows.
- [a3] DST spring-forward gap times are skipped and fall-back repeated hours yield both UTC instants with offsets. Verify: `npm test` Expected: tests/slots.test.ts asserts the London 2026 gap and overlap cases.
- [a4] Cancellation uses the policy version stored on the booking: free until the cut-off, late fee after, no-show fee, refund through the provider. Verify: `npm test` Expected: tests/policy.test.ts passes free, late, no-show and version-change cases.
- [a5] No card number, expiry or CVC field exists in any form, entity, route or log; checkout is a provider hosted handoff; duplicate or out-of-order webhooks never double-confirm. Verify: `npm test` Expected: tests/paymentBoundary.test.ts passes: card key rejected 400 with no value logged; replay keeps paid once.
- [a6] Reminders queue at 24 hours and 2 hours before in the customer timezone, respect opt-out and quiet hours and never duplicate. Verify: `npm test` Expected: tests/reminders.test.ts passes duplicate confirm, opt-out and quiet-hours shift cases.
- [a7] Owner agenda shows day and week bookings in shop timezone and records done and no-show as audit events. Verify: `npm run test:e2e` Expected: Agenda marks one booking done and one no-show; audit events exist for both.
- [a8] Export then import round-trips bookings; a bad checksum leaves data untouched. Verify: `npm test` Expected: Round trip equal; bad file returns plain error and keeps prior data.
- [a9] Keyboard-only booking and cancel flows work; screenshots at 1440 and 375 show no overlap or sideways scroll. Verify: `npm run test:e2e` Expected: Keyboard script completes; screenshots in test-results/shots/ at 1440 x 900 and 375 x 812.
End-to-end journey: the owner sets services, staff, working hours and a 24 hour cancellation policy; a customer books a slot in their own timezone with the shop timezone named, and two parallel attempts for the last seat produce one booking and one 409 with the next three open slots. The customer cancels inside the free window and then after it and sees the exact charge; reminders queue once at 24 hours and 2 hours and respect quiet hours; the owner marks one booking done and one no-show; no card number, expiry or CVC ever appears in the app or its logs.

At the end of each checkpoint, stop and wait for approval before the next checkpoint.
Report named checks passed over total, blocked items, decisions needed, test results and screenshot paths.
Stop at the checkpoint and wait for approval. Never report a percentage without the named checks behind it.
