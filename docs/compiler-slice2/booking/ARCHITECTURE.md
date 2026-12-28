# Vortex architecture

File: .vortex/ARCHITECTURE.md

Product: Booking Page For A (working-title)
Domain pack: booking-service — booking-service pack, deterministic, no model lane
Shape: workflow (confidence: high)
Fidelity: Built from Vortex rules. No model lane ran.

## 1. Product thesis and audience
Booking Page For A: a single-shop booking service with honest availability. Slots are computed in the shop timezone and shown in the customer timezone, the last open seat cannot be double-booked, reminders never duplicate, cancellation follows the policy stored on the booking, and card data never enters the app because deposits hand off to the provider hosted checkout. [answer.user]

Primary audience: The shop owner and the clients who book online from a phone or desktop. Secondary: Repeat customers who book from a phone link, and staff who read the agenda in the shop timezone.

## 2. Core loop
1. Owner sets services, staff, hours and policy
2. Customer picks a service and an open slot
3. Customer confirms: the slot is held and the conflict guard decides who wins
4. Deposit is paid on the provider hosted page and confirmed by webhook
5. Reminders go out once and the owner works the agenda



## 3. Scope by timebox
Timebox: one day. Skill: Beginner.

In version one:
- Ten screens on one shell for customer and owner
- Availability from working hours, duration, buffers and blocked time
- UTC storage with IANA timezone display and DST gap/overlap rules
- Conflict guard and last-seat rule with a parallel-request test
- Versioned cancellation and no-show policy copied to each booking
- Idempotent reminders at 24 hours and 2 hours with opt-out and quiet hours
- Payment boundary: provider hosted checkout only, zero card data in the app, verified idempotent webhooks
- Local index with backup and restore

Later:
- accounts for staff
- multi-staff login and permissions
- online payments for more than a deposit
- SMS provider beyond a labelled stub
- multi-location shops
- native mobile apps
- waitlist automation

Never:
- storing card numbers, expiry dates or CVC
- card fields in any form or log
- title-only or UI-only conflict checks
- silent double booking
- policy changes that retroactively rewrite existing bookings
- invented reviews or fake availability

[timebox.primary] [skill.level]

## 4. User journeys
### customer-book
1. Open the booking page
2. Pick a service and staff
3. Pick an open slot in the customer timezone
4. Enter name and contact
5. Continue to the provider hosted checkout for the deposit
6. See the confirmation with both timezones
Failure: If another customer took the slot, the page explains plainly and shows the next three open slots.
### customer-cancel
1. Open the secure booking link
2. See the policy version stored on the booking
3. Cancel or reschedule
4. See the exact charge or refund before confirming
Failure: After the cut-off the late fee is shown before confirmation; no surprise charge.
### owner-day
1. Open the agenda in shop timezone
2. See the day bookings and blocked time
3. Mark a booking done or no-show
4. Check reminders and export a backup
Failure: A conflicting block flags affected bookings for reschedule instead of deleting them.

## 5. Screens
- **Services and staff** (services): List services with duration, buffer, price and the staff who can deliver them. The owner can add, edit or archive each one. Primary action: Pick a service to start a booking.. States: empty, loading, error, success. Archiving a service keeps past bookings readable and removes it from new booking choices. [screen.services]
- **Availability calendar** (availability): Show open slots per staff member for the chosen day and service, rendered in the customer timezone with the shop timezone named. Primary action: Pick an open slot.. States: empty, loading, error, success. Slots come from working hours, service duration and buffers; blocked time and existing bookings are removed before display. [screen.availability]
- **Booking form** (booking): Collect the customer name, contact for reminders and optional note, then hold the chosen slot with a short expiry while payment (if any) completes. Primary action: Hold the slot and continue.. States: empty, loading, error, success. The hold is created with a unique constraint on staff and slot range; a lost hold returns the customer to slot choice with the next three open slots. [screen.booking]
- **Payment boundary status** (payments): Show the provider checkout status for this booking: pending, paid, failed or refunded. No card data is shown or stored. Primary action: Retry the provider handoff if the checkout failed.. States: empty, loading, error, success. Status comes only from verified provider webhooks or a server-side status check; duplicate or out-of-order events never double-confirm. [screen.payments]
- **Deposit checkout handoff** (handoff): Show the deposit amount and hand off to the payment provider hosted checkout page; this app never sees a card number. Primary action: Continue to the provider hosted checkout.. States: empty, loading, error, success. The app stores only provider session id, amount, currency and status. It has no card number, expiry or CVC field anywhere. [screen.handoff]
- **Confirmation** (confirmation): Confirm the booking with date, time, timezone, staff, address and the cancellation policy summary. Primary action: Add to calendar or open the booking link.. States: empty, loading, error, success. The confirmation shows times in the customer timezone and names the shop timezone. [screen.confirmation]
- **Manage booking** (manage): Open a booking from its secure link to reschedule or cancel under the policy that applied when it was booked. Primary action: Reschedule or cancel.. States: empty, loading, error, success. The policy shown is the version stored on the booking, not a newer policy. [screen.manage]
- **Reminders** (reminders): Show scheduled reminders for each booking and let the customer opt out or change the contact channel. Primary action: Send a test reminder or change the reminder channel.. States: empty, loading, error, success. Reminders are queued 24 hours and 2 hours before the start in the customer timezone; the same booking and window never sends twice. [screen.reminders]
- **Owner agenda** (agenda): Day and week agenda for the owner with bookings, blocked time, no-shows and quick actions to mark done or no-show. Primary action: Mark a booking done, no-show or canceled.. States: empty, loading, error, success. The agenda shows the shop timezone; no-show and done are audit events, never deletes. [screen.agenda]
- **Cancellation policy editor** (policies): Edit the cancellation window, deposit rule, refund rule and no-show fee as versioned policy text. Primary action: Save a new policy version.. States: empty, loading, error, success. Saving creates a new version; existing bookings keep the version they were made under. [screen.policies]
- **Settings** (settings): Working hours, buffers, timezone, staff, provider connection status and data export. Primary action: Save settings or export bookings as JSON.. States: empty, loading, error, success. Timezone is an IANA zone name; the settings screen shows the current offset and the next DST change date. [screen.settings]

## 6. Systems and responsibilities
- **Availability and slot engine** (availability-engine): Compute open slots in the shop IANA timezone from working hours, service duration, buffers, blocked time and existing active bookings, then render them in the customer timezone. Handles DST gaps and repeated hours. Inputs: working hours, service duration and buffer, blocked time, existing bookings, IANA timezones. Outputs: open slots with UTC instants and display strings. [system.availability-engine]
- **Booking conflict guard** (conflict-guard): Reject any booking whose [start, end) overlaps an active booking or blocked time for the same staff member. Enforced by a database unique check plus version check, not by a UI pre-check alone. Inputs: requested slot, active bookings, blocked time. Outputs: accepted booking, 409 conflict with next three open slots. [system.conflict-guard]
- **Booking store** (booking-store): Persist services, staff, bookings, customers, policies, reminders and audit events. State moves only forward: held -> confirmed -> completed or no-show, or held -> expired or canceled. Inputs: booking commands. Outputs: saved bookings, audit trail. 
- **Reminder scheduler** (reminder-scheduler): Create idempotent reminder jobs 24 hours and 2 hours before each confirmed booking, in the customer timezone, respecting opt-outs and quiet hours (no reminders 21:00 to 08:00 local; shift to 08:00). Inputs: confirmed booking, customer contact, opt-out flag. Outputs: reminder queue jobs, delivery status. [system.reminder-scheduler]
- **Cancellation and refund policy engine** (cancellation-policy): Apply the policy version stored on the booking: free cancellation until the cut-off, deposit terms after it, no-show fee as recorded, refund through the provider when a refund is due. Inputs: booking, stored policy version, request time. Outputs: cancel decision, refund amount, policy explanation. [system.cancellation-policy]
- **Payment boundary and deposit handoff** (payment-boundary): Never collect, transmit or store card numbers, expiry dates or CVC. Create a deposit payment session with the payment provider hosted checkout and store only the provider session id, amount, currency and status. Confirm or refund only from verified provider webhooks. Inputs: booking hold, deposit amount, provider webhook. Outputs: PaymentIntent status, hosted checkout URL, refund record. [system.payment-boundary]
- **Owner agenda** (admin-agenda): Read model over bookings and blocked time in shop timezone with done and no-show audit actions. Inputs: bookings, blocked time. Outputs: day and week agenda. [system.admin-agenda]
- **Export and restore** (backup-restore): Export bookings as one JSON file with schemaVersion and checksum; import validates before replacing and keeps a backup. Inputs: store data, file. Outputs: backup file, validated data. 

## 7. Entities and fields
- **Service**: id: string (uuid); name: string (required, max 80 chars); durationMinutes: integer (15 to 480); bufferBeforeMinutes: integer (0 to 60); bufferAfterMinutes: integer (0 to 60); priceCents: integer (min 0); currency: string (ISO 4217); staffIds: string[] (at least one); archived: boolean. Relationships: has many Staff through staffIds; has many Booking. 
- **Staff**: id: string (uuid); name: string (required); timezone: string (IANA name, e.g. Europe/London); workingHours: Array<{weekday, start, end}> (local shop time); blockedTime: Array<{startUtc, endUtc, reason}>. Relationships: has many Booking. 
- **Slot**: staffId: string; serviceId: string; startUtc: string (ISO instant in UTC); endUtc: string (ISO instant in UTC); displayLocal: string (customer IANA timezone); displayShop: string (shop IANA timezone); available: boolean. Relationships: computed from Service, Staff and Booking; never stored as editable truth. 
- **Booking**: id: string (uuid); serviceId: string; staffId: string; customerId: string; startUtc: string; endUtc: string; customerTimezone: string (IANA name); shopTimezone: string (IANA name); status: "held"|"confirmed"|"completed"|"no-show"|"canceled"|"expired"; holdExpiresAt: string?; policyVersion: integer (copied at booking time); priceCents: integer; currency: string; reminderOptOut: boolean; version: integer (optimistic concurrency). Relationships: belongs to Service, Staff, Customer, Policy; has one PaymentIntent when payments are enabled. 
- **Customer**: id: string (uuid); name: string (required, max 100 chars); email: string? (for reminders and booking link); phone: string? (for reminders only, never shown publicly); marketingConsent: boolean (default false). Relationships: has many Booking. 
- **Policy**: id: string; version: integer (increments on save); cancelFreeUntilHours: integer (default 24); depositRequired: boolean; depositCents: integer (min 0); lateCancelChargeCents: integer; noShowFeeCents: integer; refundRule: string (plain-language rule). Relationships: referenced by Booking.policyVersion. 
- **Reminder**: id: string (idempotency key bookingId + window); bookingId: string; window: "24h"|"2h"; sendAtUtc: string (shifted out of quiet hours); channel: "email"|"sms"; status: "queued"|"sent"|"failed"|"skipped-opt-out". Relationships: belongs to Booking. 
- **PaymentIntent**: id: string; bookingId: string; provider: string (e.g. stripe); providerSessionId: string (only identifier stored); amountCents: integer (min 0); currency: string; status: "pending"|"paid"|"failed"|"refunded"|"expired"; webhookEventIds: string[] (processed ids for idempotence). Relationships: belongs to Booking; contains no card number, expiry or CVC fields by design. 
- **AuditEvent**: id: string; bookingId: string; type: "created"|"held"|"confirmed"|"rescheduled"|"canceled"|"completed"|"no-show"|"expired"|"reminder-sent"; atUtc: string; actor: "customer"|"owner"|"system"|"provider"; detail: string. Relationships: belongs to Booking. 
- **AppSettings**: schemaVersion: integer; shopTimezone: string (IANA name); workingHours: Array<{weekday, start, end}>; reducedMotion: boolean; textScale: 100|125|150. Relationships: root settings record. 

## 8. State machines
- **booking**: states held, confirmed, completed, no-show, canceled, expired. Transitions: held -> confirmed (payment verified or no-payment confirm); held -> expired (hold timeout without payment); confirmed -> completed (owner marks done); confirmed -> no-show (owner marks no-show); confirmed -> canceled (customer or owner cancels); held -> canceled (customer abandons).
- **payment**: states none, pending, paid, failed, refunded. Transitions: none -> pending (provider session created); pending -> paid (verified webhook); pending -> failed (failed webhook or status check); paid -> refunded (refund issued under policy); failed -> pending (customer retries handoff).

## 9. Algorithms and formulas
- **slot-generation**: A day is expanded in the shop IANA timezone. For each staff working window, start at the window start, step by service duration plus bufferAfter, and keep a candidate only when start + duration + bufferAfter fits inside the window, does not overlap blocked time or an active booking (held, confirmed) including bufferBefore, and starts at least 4 hours from now. Convert each candidate UTC instant to the customer timezone for display. On a DST spring-forward gap the missing local time is skipped; on a fall-back repeated hour both instants are generated once and labelled with their UTC offset. Formula: `for t = windowStart; t + duration + bufferAfter <= windowEnd; t += duration + bufferAfter: free(t) = no overlap with [blockedStart, blockedEnd) and no active booking overlap; slot = { startUtc: t, endUtc: t + duration }`. [algorithm.slot-generation]
- **conflict-rule**: Two bookings conflict when they share the same staffId and their [startUtc, endUtc) ranges overlap, or when a booking overlaps blocked time. Buffers extend the occupied range for placement checks. Enforcement is a unique reservation record keyed by staffId + slot key plus an optimistic version check inside one transaction; a plain read-then-write check in the UI is never trusted. Formula: `conflict(a, b) = a.staffId === b.staffId && a.startUtc < b.endUtc && b.startUtc < a.endUtc && a.status in [held, confirmed] && b.status in [held, confirmed]`. [algorithm.conflict-rule]
- **last-seat**: When two customers try to take the last open slot at the same time, exactly one transaction commits the hold and the other gets a 409 with the refreshed next three open slots. The test starts two parallel requests against a single-seat store and asserts one success, one 409 and no overlapping confirmed rows. Formula: `BEGIN; select version; insert reservation unique(staffId, startUtc); if constraint violation then ROLLBACK and return 409 with nextOpen(slots, 3); else COMMIT and return 201`. [algorithm.last-seat]
- **hold-expiry**: A held booking keeps the seat for 10 minutes while payment completes. An expired hold releases the seat and moves to expired only if no verified payment exists; a payment arriving after expiry is refunded or offered the next open slot, never silently kept. Formula: `if status = held && now >= holdExpiresAt && paymentStatus != paid then status = expired, release seat`. [algorithm.hold-expiry]
- **reminder-schedule**: Create two reminder jobs per confirmed booking: 24 hours before and 2 hours before startUtc. Each job key is bookingId + window so repeated confirms never duplicate. Skip when reminderOptOut is true. If a send time falls 21:00 to 08:00 in the customer timezone, shift it to 08:00 local without crossing startUtc; if shifting would pass startUtc, drop that reminder and log skipped. Formula: `sendAtUtc = shiftOutOfQuietHours(startUtc - window, customerTimezone, quiet 21:00-08:00); skip if optOut or sendAtUtc >= startUtc or key already exists`. [algorithm.reminder-schedule]
- **cancellation-policy**: Use the Policy version copied to the booking at creation. Cancel at or before cancelFreeUntilHours before startUtc: no charge and full refund of any deposit. Later cancel: lateCancelChargeCents applies, the rest is refunded. No-show: noShowFeeCents applies. A refund is recorded as a refund through the provider only; card numbers never pass through this app. Formula: `hoursBefore = (startUtc - now) / 3600000; if canceled && hoursBefore >= cancelFreeUntilHours then charge = 0 else if canceled then charge = min(lateCancelChargeCents, paid) else if noShow then charge = min(noShowFeeCents, paid); refund = paid - charge`. [algorithm.cancellation-policy]
- **timezone-correctness**: Store every instant as UTC ISO 8601 and every display with an explicit IANA zone. Working hours are local shop time. Customer-facing times render in the customer timezone and always name the shop timezone when they differ. Never use the device offset as the source of truth. Formula: `instant = zonedTimeToUtc(localDateTime, shopIANA); display = formatInTimeZone(instant, customerIANA, "EEE d MMM HH:mm xxx")`. [algorithm.timezone-correctness]
- **payment-boundary-rule**: No PAN, expiry, CVC or full card data exists in any form field, entity, route, log or error message. The app creates a provider checkout session server-side (or through the provider hosted page) and stores only session id, amount, currency and status. Confirmation and refunds happen only from verified provider webhooks with signature checks; duplicate or out-of-order events are ignored by event id and monotonic status rank. Formula: `webhook: verify signature; if eventId in webhookEventIds then ignore; statusRank(pending=0, paid=1, refunded=2); apply only if newRank >= currentRank; never accept card fields (API rejects unknown cardNumber key with 400)`. [algorithm.payment-boundary-rule]

## 10. Content model and seed content
One shop's data: services, staff, working hours, blocked time, bookings, customers, versioned policies, reminders, audit events and settings. No server content, no invented reviews.

- No fake bookings ship. Empty state offers one clear action: add your first service and working hours.

Authoring: The owner enters services, staff, working hours and policy in the app; customers create bookings through the booking page.

Correctness: Every booking stores the policy version and both timezones. Every state change writes an audit event. Tests cover the last-seat race, DST and webhook ordering.



## 11. Design translation
Style pack: default-clean — default-clean style pack (labelled default; no explicit style pack matched, following your picks)
Aesthetic: Default clean look from your picks (Paper and Ink). Paper and Ink palette with Archivo + IBM Plex Mono type and solid panels. This is the labelled default style because the look answer did not name a shipped style pack.
Tokens: ground #F7F4EE, surface #FFFFFF, ink #16141C, soft #55505E, accent #0F766E, line #D8D2C6
Type: Display Archivo; Label IBM Plex Mono, monospace; Body system-ui
Layout: Readable single flow at 1440 and 375: max-width 1120px, 24px gutter, 32px page padding on phone. One primary action per screen. Panels use radius 8px and a 1px line border. Spacing scale 4, 8, 12, 16, 24, 32px. Body text at least 16px on phone. Touch targets at least 44px.
Material and motion: Material: solid muted panels with a 1px #D8D2C6 line and radius 8px. No glass blur or generic glow. 200 to 300ms state changes with cubic-bezier(.2,.8,.2,1). Reduced motion removes movement and keeps every state change.
Sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class.
[style.pack] [style.tokens] [style.motion] [style.sound]

## 12. Stack and libraries
Runtime: Browser static site: Node 22 LTS for tooling; one local shop in version one with a repository boundary for a later server
- **customer booking page and owner agenda shell**: React 19 + TypeScript 5 strict + Vite 6. Why: One static build for the booking page and agenda; no separate marketing site. Licence: MIT. Rejected: Next.js server rendering, native mobile app. Revisit: Revisit if public search or marketing pages become core..
- **UI state**: Zustand 5. Why: Small typed store for slot selection, form state and agenda filters; server data stays in the query layer. Licence: MIT. Rejected: Redux Toolkit. Revisit: None for version one..
- **persistence for a single-shop offline build**: IndexedDB through a typed local repository (server adapter boundary). Why: Version one runs for one shop on one device with a repository interface so a server database can replace it without touching screens or rules. Licence: MIT. Rejected: remote Postgres in version one, localStorage as the booking store. Revisit: Revisit when multi-device online booking is required..
- **all timezone, DST and display conversions**: Luxon (IANA timezone database). Why: Explicit IANA zone math with DST gap and overlap handling in the browser; no reliance on the device offset. Licence: MIT. Rejected: Date alone, moment-timezone. Revisit: None for version one..
- **slot generation, conflict guard and calendar views**: Date/time slot engine in pure TypeScript (no calendar UI kit). Why: The rules are domain logic and must be unit-tested without a UI library; small custom grid keeps the style pack in control. Licence: project code. Rejected: FullCalendar default, Google Calendar embed as the only calendar. Revisit: Revisit only if complex recurring calendar views are requested..
- **deposit payment handoff**: Stripe hosted Checkout (payment boundary only). Why: The hosted page keeps card data entirely outside this app; the app stores only session id, amount, currency and status and confirms from signed webhooks. Licence: Stripe Services Agreement. Rejected: custom card form, storing card numbers, PayPal buttons before a provider is chosen. Revisit: Revisit if the shop chooses a different provider; the boundary stays the same..
- **tests**: Vitest + Playwright. Why: Unit tests for slot generation, DST, conflict, last-seat concurrency and policy math; browser tests for the customer and owner flows. Licence: MIT. Rejected: Jest, Cypress. Revisit: None for version one..
- **styling**: CSS variables and plain CSS modules. Why: Tokens from the style pack stay visible and small; no UI kit defaults. Licence: MIT. Rejected: Tailwind default, component UI kit. Revisit: None for version one..
Rejected as defaults: No remote database in version one: local repository with a server adapter boundary; No custom card form and no stored card data: provider hosted checkout only; No calendar UI kit as the source of slot rules; No device-offset timezone math

## 13. File tree and module boundaries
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

## 14. Data storage, migration and privacy
Version one stores the shop data in IndexedDB through src/lib/repository.ts, saved after every booking or settings change. Instants are stored as UTC ISO strings; timezones as IANA names. Export writes one JSON file with schemaVersion and checksum; import validates before replacing and keeps a backup. Customer contact data is used only for reminders and booking links and is never shown publicly or sold.



## 15. Local interfaces
- src/lib/time.ts: toUtc(local: string, zone: string), formatInZone(utc: string, zone: string)
- src/lib/slots.ts: openSlots(day, service, staff, bookings, blocks, now)
- src/lib/conflicts.ts: holdSlot(request): Promise<{ ok: true, booking } | { ok: false, conflict: true, nextSlots }>
- src/lib/policy.ts: cancellationQuote(booking, policy, now)
- src/lib/reminders.ts: planReminders(booking, customer, settings)
- src/lib/paymentBoundary.ts: createCheckout(booking), verifyWebhook(raw, signature)
- src/lib/backup.ts: exportBackup(), importBackup(file)

## 16. Accessibility
- Every control is a real DOM element in logical focus order with a visible focus ring; slots are real buttons with full date and timezone labels.
- An aria-live="polite" region announces hold results, conflicts, confirmations and errors. Status uses text plus icon plus color, never color alone.
- Text scales to 150 percent without overlap at 375px; touch targets at least 48px; the calendar grid works with arrow keys and never relies on color to mark open slots.

## 17. Performance budgets
- First screen under 2 seconds on a mid-tier phone connection, slot computation for a 31-day horizon under 20 ms, no layout shift when slots load, bundle under 400 KB gzipped.

## 18. Edge cases and failure states
1. **Two customers take the last seat at the same time**: Exactly one request wins. The other gets a 409 conflict, a plain message and the next three open slots. No overlapping confirmed bookings exist after the race. Test: tests/lastSeat.test.ts fires two parallel holds; exactly one succeeds and zero overlap rows exist.
2. **DST spring forward gap**: A local time that does not exist on the spring-forward day is skipped, never silently shifted into a wrong slot. Test: Europe/London 2026-03-29 01:30 does not appear as a slot; 03:00 and later do.
3. **DST fall back repeated hour**: The repeated local hour yields both UTC instants, each labelled with its offset, so customers do not book the wrong one. Test: Europe/London 2026-10-25 01:30 produces two slots with +01:00 and +00:00 labels.
4. **Customer in another timezone**: Slots are stored in UTC and rendered in the customer timezone with the shop timezone named beside them. A customer travelling sees the correct local time. Test: Shop Europe/London, customer America/New_York: 10:00 London shows 05:00 New York in winter.
5. **Double submit and double click**: The confirm button disables while a hold is in flight and the reservation key is unique, so a double click creates one booking. Test: Two rapid submits result in one booking and one 409 or idempotent 200.
6. **Hold expires during checkout**: A hold that expires without a verified payment releases the seat and marks the booking expired; a late payment is refunded or offered the next open slot, never silently kept. Test: Expired hold frees the slot; late paid webhook triggers refund or rebook flow.
7. **Duplicate or out-of-order payment webhooks**: Webhook events are idempotent by event id, and status only moves forward by rank: pending, paid, refunded. A late pending event never overwrites paid. Test: Replaying paid twice and then pending keeps status paid and confirms once.
8. **Card data posted to the app**: The app has no card fields. Any request that includes a card number, expiry or CVC key is rejected with 400 and never logged with the value; the customer is sent to the provider hosted page. Test: Posting cardNumber returns 400 and logs contain no digits of the value.
9. **Bad or missing reminder contact**: A booking without email or phone still works; reminder jobs are skipped with a plain status, never blocking confirmation. Test: Booking with no contact confirms with reminders marked skipped.
10. **Reminder falls in quiet hours**: A 2-hour reminder that would send at 23:00 local shifts to 08:00 local; if that passes the start time it is skipped with a reason. Test: Booking at 00:30 local: 2-hour reminder moves to 08:00 only if before start, else skipped.
11. **Policy changes after booking**: Each booking stores the policy version it was made under, so later edits never change the terms of an existing booking. Test: Booking under v1 then policy v2 saved: cancel still uses v1 numbers.
12. **Staff blocks time or is sick**: Blocking time removes affected free slots; existing bookings stay and show a conflict flag for the owner to reschedule or cancel under policy. Test: Blocked range hides slots and flags overlapping booking on the agenda.

## 19. Acceptance tests
- [a1] The customer picks a service, sees only open slots in their timezone with the shop timezone named, and confirms a booking. Command: `npm run test:e2e` Expected: Playwright books a slot and the confirmation shows both timezones.
- [a2] Two parallel holds for the last open seat produce exactly one booking and one 409 with the next three slots; no overlapping confirmed bookings exist. Command: `npm test` Expected: tests/lastSeat.test.ts passes: one 201, one 409, zero overlap rows.
- [a3] DST spring-forward gap times are skipped and fall-back repeated hours yield both UTC instants with offsets. Command: `npm test` Expected: tests/slots.test.ts asserts the London 2026 gap and overlap cases.
- [a4] Cancellation uses the policy version stored on the booking: free until the cut-off, late fee after, no-show fee, refund through the provider. Command: `npm test` Expected: tests/policy.test.ts passes free, late, no-show and version-change cases.
- [a5] No card number, expiry or CVC field exists in any form, entity, route or log; checkout is a provider hosted handoff; duplicate or out-of-order webhooks never double-confirm. Command: `npm test` Expected: tests/paymentBoundary.test.ts passes: card key rejected 400 with no value logged; replay keeps paid once.
- [a6] Reminders queue at 24 hours and 2 hours before in the customer timezone, respect opt-out and quiet hours and never duplicate. Command: `npm test` Expected: tests/reminders.test.ts passes duplicate confirm, opt-out and quiet-hours shift cases.
- [a7] Owner agenda shows day and week bookings in shop timezone and records done and no-show as audit events. Command: `npm run test:e2e` Expected: Agenda marks one booking done and one no-show; audit events exist for both.
- [a8] Export then import round-trips bookings; a bad checksum leaves data untouched. Command: `npm test` Expected: Round trip equal; bad file returns plain error and keeps prior data.
- [a9] Keyboard-only booking and cancel flows work; screenshots at 1440 and 375 show no overlap or sideways scroll. Command: `npm run test:e2e` Expected: Keyboard script completes; screenshots in test-results/shots/ at 1440 x 900 and 375 x 812.

## 20. Build slices
- **Checkpoint 1, slot and booking core**: Services, staff, availability, timezone-correct slot generation and confirmed booking with conflict guard and last-seat rule. Files: src/lib/time.ts, src/lib/slots.ts, src/lib/conflicts.ts, src/screens/Services.tsx, src/screens/Availability.tsx, src/screens/BookingForm.tsx, src/screens/Confirmation.tsx. Detail: One booking completes; DST and last-seat unit tests pass. Verify: `npm test && npm run build`. Expected: Exit 0; slots, DST and last-seat tests pass.
- **Checkpoint 2, policy and payment boundary**: Versioned cancellation policy, provider hosted deposit handoff and idempotent verified webhooks. Files: src/lib/paymentBoundary.ts, src/lib/policy.ts, src/screens/Handoff.tsx, src/screens/Policies.tsx. Detail: Policy version is copied to the booking; no card field exists anywhere. Verify: `npm test`. Expected: Exit 0; policy and payment-boundary tests pass.
- **Checkpoint 3, reminders and management**: Reminder queue with quiet hours, manage booking reschedule and cancel under stored policy, owner agenda. Files: src/lib/reminders.ts, src/screens/Reminders.tsx, src/screens/ManageBooking.tsx, src/screens/Agenda.tsx. Detail: Cancel and reschedule follow the stored policy; agenda records done and no-show. Verify: `npm test && npm run test:e2e`. Expected: Exit 0; reminder and manage-booking tests and Playwright flow pass.
- **Checkpoint 4, backup and audit**: Export and restore, accessibility pass, 1440 and 375 screenshots, named check report. Files: src/lib/backup.ts, src/screens/Settings.tsx, tests/e2e/booking.spec.ts. Detail: Report checks passed over total, blocked items and screenshot paths. Verify: `npm test && npm run build && npm run test:e2e`. Expected: All pass; screenshots reviewed.

## 21. Risks, open questions, editable assumptions
Risks:
- Version one is one shop on one device; a public multi-device deployment needs a server repository adapter and a real database unique constraint.
- SMS reminders need a provider; until then the SMS channel is a labelled stub and email is the default channel.
- The provider webhook secret must be configured outside the repo; missing config blocks payment confirmation with a plain error, never a fake paid state.
- DST rules depend on the IANA database version; Luxon ships a current copy.

Assumptions:
- name.working-title (Working title (editable assumption), default / assumption): Booking Page For A

Conflict resolutions:
- payments-want-vs-safety-legal: Explicit want for card payments versus the payment boundary. Winner safety-legal over explicit-want. Safety and legal boundary wins: this app never takes or stores card numbers, expiry dates or CVC. Deposits hand off to a provider hosted checkout page; the app stores only session id, amount, currency and status.

Clarifying questions from this compile:
- None.

## 22. Anti-slop and domain bans
- One focal point per screen; real shop data only; no fake bookings, invented reviews or placeholder availability.
- No card number, expiry or CVC field anywhere; no "secure payment" claim beyond the provider hosted handoff.
- Policy and price are shown before any confirmation click; no surprise fees or dark-pattern checkboxes.
- Every screen has empty, loading, error and success states. Screenshot at 1440 and 375 and revise until the booking reads clearly in two seconds.
- Style ban: No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy.
- Style ban: No generic SaaS filler blocks, fake metrics or cards with no job.
- Style ban: The default style is labelled as a default, never presented as the user say-so look.

## 23. Inference provenance summary
Decision nodes: 59. Non-echo inference nodes: 57. Assumptions: 1. Bans: 2.
- intent.booking-service [intent] (explicit, high): Booking service intent
- ban.filler [ban] (explicit, high): No filler ban
- ban.double-bookings [ban] (explicit, high): User ban: double bookings
- ban.dark-patterns [ban] (explicit, high): User ban: dark patterns
- platform.browser [constraint] (explicit, high): Platform from the final specifics
- timebox.primary [constraint] (explicit, high): Timebox
- skill.level [constraint] (explicit, high): Builder skill level
- answer.user [intent] (explicit, high): Who it is for
- answer.success [intent] (explicit, high): Success as stated
- name.working-title [assumption] (default / assumption, low): Working title (editable assumption)
- style.pack [design] (default, default-clean:aesthetic, high): Style pack
- style.tokens [design] (default, default-clean:tokens, high): Palette tokens
- style.contrast [design] (default, default-clean:contrast, high): Contrast pairs
- style.typography [design] (default, default-clean:typography, high): Typography roles
- style.layout [design] (default, default-clean:layout, high): Layout and targets
- style.rendering [design] (default, default-clean:rendering, high): Rendering and material
- style.motion [design] (default, default-clean:motion, high): Motion
- style.sound [design] (default, default-clean:sound, high): Sound
- style.bans [design] (default, default-clean:bans, high): Style bans
- system.availability-engine [system] (domain-pack, booking-service:availability, high): Availability and slot engine
- algorithm.slot-generation [algorithm] (domain-pack, booking-service:availability, high): Slot generation rule
- algorithm.timezone-correctness [algorithm] (domain-pack, booking-service:timezone, high): Timezone correctness rule
- system.conflict-guard [system] (domain-pack, booking-service:conflict, high): Booking conflict guard
- algorithm.conflict-rule [algorithm] (domain-pack, booking-service:conflict, high): Conflict rule
- algorithm.last-seat [algorithm] (domain-pack, booking-service:last-seat, high): Last-seat concurrency rule
- algorithm.hold-expiry [algorithm] (domain-pack, booking-service:last-seat, high): Hold expiry rule
- system.reminder-scheduler [system] (domain-pack, booking-service:reminders, high): Reminder scheduler
- algorithm.reminder-schedule [algorithm] (domain-pack, booking-service:reminders, high): Reminder schedule rule
- system.cancellation-policy [system] (domain-pack, booking-service:cancellation, high): Cancellation policy engine
- algorithm.cancellation-policy [algorithm] (domain-pack, booking-service:cancellation, high): Cancellation and refund rule
- system.payment-boundary [system] (domain-pack, booking-service:payment-boundary, high): Payment boundary and deposit handoff
- algorithm.payment-boundary-rule [algorithm] (domain-pack, booking-service:payment-boundary, high): Payment boundary rule
- system.admin-agenda [system] (domain-pack, booking-service:agenda, high): Owner agenda
- constraint.no-card-data [constraint] (domain-pack, booking-service:payment-boundary, high): No card data in the app
- constraint.timebox-scope [constraint] (domain-pack, booking-service:scope, high): Timebox scope (one day)
- screen.services [screen] (domain-pack, booking-service:screens, high): Screen: Services and staff
- screen.availability [screen] (domain-pack, booking-service:screens, high): Screen: Availability calendar
- screen.booking [screen] (domain-pack, booking-service:screens, high): Screen: Booking form
- screen.payments [screen] (domain-pack, booking-service:screens, high): Screen: Payment boundary status
- screen.handoff [screen] (domain-pack, booking-service:screens, high): Screen: Deposit checkout handoff
- screen.confirmation [screen] (domain-pack, booking-service:screens, high): Screen: Confirmation
- screen.manage [screen] (domain-pack, booking-service:screens, high): Screen: Manage booking
- screen.reminders [screen] (domain-pack, booking-service:screens, high): Screen: Reminders
- screen.agenda [screen] (domain-pack, booking-service:screens, high): Screen: Owner agenda
- screen.policies [screen] (domain-pack, booking-service:screens, high): Screen: Cancellation policy editor
- screen.settings [screen] (domain-pack, booking-service:screens, high): Screen: Settings
- edge.last-seat-race [requirement] (domain-pack, booking-service:edge-cases, high): Edge case: Two customers take the last seat at the same time
- edge.dst-spring-forward [requirement] (domain-pack, booking-service:edge-cases, high): Edge case: DST spring forward gap
- edge.dst-fall-back [requirement] (domain-pack, booking-service:edge-cases, high): Edge case: DST fall back repeated hour
- edge.customer-timezone [requirement] (domain-pack, booking-service:edge-cases, high): Edge case: Customer in another timezone
- edge.double-submit [requirement] (domain-pack, booking-service:edge-cases, high): Edge case: Double submit and double click
- edge.hold-expiry [requirement] (domain-pack, booking-service:edge-cases, high): Edge case: Hold expires during checkout
- edge.duplicate-webhook [requirement] (domain-pack, booking-service:edge-cases, high): Edge case: Duplicate or out-of-order payment webhooks
- edge.card-data-attempt [requirement] (domain-pack, booking-service:edge-cases, high): Edge case: Card data posted to the app
- edge.reminder-bad-contact [requirement] (domain-pack, booking-service:edge-cases, high): Edge case: Bad or missing reminder contact
- edge.quiet-hours [requirement] (domain-pack, booking-service:edge-cases, high): Edge case: Reminder falls in quiet hours
- edge.policy-change [requirement] (domain-pack, booking-service:edge-cases, high): Edge case: Policy changes after booking
- edge.staff-block [requirement] (domain-pack, booking-service:edge-cases, high): Edge case: Staff blocks time or is sick
- conflict.payments-want-vs-safety-legal [constraint] (domain-pack, conflict:safety-legal>explicit-want, high): Conflict: Explicit want for card payments versus the payment boundary
