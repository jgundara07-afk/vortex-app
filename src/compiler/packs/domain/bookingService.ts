// booking-service domain pack, version 1. Booking outranks commerce: a barber or salon
// brief with deposits still gets the booking pack, never a storefront pack.
// Covers availability and slot model, conflict rules, reminders, cancellation policy,
// the payment boundary (never take or store card data) and last-seat concurrency.
import type {
  AcceptanceSpec,
  ArchitectureGraph,
  CheckpointSpec,
  DecisionNode,
  EdgeCaseSpec,
  EntitySpec,
  FileSpec,
  JourneySpec,
  ScreenSpec,
  StackChoice,
  SystemSpec,
} from '../../types.ts';
import { evidenceFor, node, titleCase, type NodeDraft, type PackContext } from './common.ts';

export const PACK_ID = 'booking-service';
export const PACK_VERSION = 1;

const STATES = ['empty', 'loading', 'error', 'success'];

export function bookingScreens(paymentsOff: boolean): ScreenSpec[] {
  const pay = paymentsOff
    ? { id: 'handoff', name: 'Booking confirmation handoff', purpose: 'Finish the booking with no payment step at all because payments are banned for this project.', primaryAction: 'Confirm the booking without payment.', states: STATES, behavior: 'No payment fields, no card data, no payment provider call exists in this mode.' }
    : { id: 'handoff', name: 'Deposit checkout handoff', purpose: 'Show the deposit amount and hand off to the payment provider hosted checkout page; this app never sees a card number.', primaryAction: 'Continue to the provider hosted checkout.', states: STATES, behavior: 'The app stores only provider session id, amount, currency and status. It has no card number, expiry or CVC field anywhere.' };
  return [
    { id: 'services', name: 'Services and staff', purpose: 'List services with duration, buffer, price and the staff who can deliver them. The owner can add, edit or archive each one.', primaryAction: 'Pick a service to start a booking.', states: STATES, behavior: 'Archiving a service keeps past bookings readable and removes it from new booking choices.' },
    { id: 'availability', name: 'Availability calendar', purpose: 'Show open slots per staff member for the chosen day and service, rendered in the customer timezone with the shop timezone named.', primaryAction: 'Pick an open slot.', states: STATES, behavior: 'Slots come from working hours, service duration and buffers; blocked time and existing bookings are removed before display.' },
    { id: 'booking', name: 'Booking form', purpose: 'Collect the customer name, contact for reminders and optional note, then hold the chosen slot with a short expiry while payment (if any) completes.', primaryAction: 'Hold the slot and continue.', states: STATES, behavior: 'The hold is created with a unique constraint on staff and slot range; a lost hold returns the customer to slot choice with the next three open slots.' },
    ...(paymentsOff
      ? [pay]
      : [
          { id: 'payments', name: 'Payment boundary status', purpose: 'Show the provider checkout status for this booking: pending, paid, failed or refunded. No card data is shown or stored.', primaryAction: 'Retry the provider handoff if the checkout failed.', states: STATES, behavior: 'Status comes only from verified provider webhooks or a server-side status check; duplicate or out-of-order events never double-confirm.' },
          pay,
        ]),
    { id: 'confirmation', name: 'Confirmation', purpose: 'Confirm the booking with date, time, timezone, staff, address and the cancellation policy summary.', primaryAction: 'Add to calendar or open the booking link.', states: STATES, behavior: 'The confirmation shows times in the customer timezone and names the shop timezone.' },
    { id: 'manage', name: 'Manage booking', purpose: 'Open a booking from its secure link to reschedule or cancel under the policy that applied when it was booked.', primaryAction: 'Reschedule or cancel.', states: STATES, behavior: 'The policy shown is the version stored on the booking, not a newer policy.' },
    { id: 'reminders', name: 'Reminders', purpose: 'Show scheduled reminders for each booking and let the customer opt out or change the contact channel.', primaryAction: 'Send a test reminder or change the reminder channel.', states: STATES, behavior: 'Reminders are queued 24 hours and 2 hours before the start in the customer timezone; the same booking and window never sends twice.' },
    { id: 'agenda', name: 'Owner agenda', purpose: 'Day and week agenda for the owner with bookings, blocked time, no-shows and quick actions to mark done or no-show.', primaryAction: 'Mark a booking done, no-show or canceled.', states: STATES, behavior: 'The agenda shows the shop timezone; no-show and done are audit events, never deletes.' },
    { id: 'policies', name: 'Cancellation policy editor', purpose: 'Edit the cancellation window, deposit rule, refund rule and no-show fee as versioned policy text.', primaryAction: 'Save a new policy version.', states: STATES, behavior: 'Saving creates a new version; existing bookings keep the version they were made under.' },
    { id: 'settings', name: 'Settings', purpose: 'Working hours, buffers, timezone, staff, provider connection status and data export.', primaryAction: 'Save settings or export bookings as JSON.', states: STATES, behavior: 'Timezone is an IANA zone name; the settings screen shows the current offset and the next DST change date.' },
  ];
}

export function bookingSystems(paymentsOff: boolean): SystemSpec[] {
  const paymentSystem: SystemSpec = paymentsOff
    ? { id: 'payment-boundary', name: 'Payment boundary (disabled by explicit ban)', responsibility: 'Payments are explicitly banned for this project, so no payment provider, checkout page or card field exists. The booking flow records price for information only and takes no money.', inputs: ['service price', 'explicit payment ban'], outputs: ['no payment records', 'ban audit note'] }
    : { id: 'payment-boundary', name: 'Payment boundary and deposit handoff', responsibility: 'Never collect, transmit or store card numbers, expiry dates or CVC. Create a deposit payment session with the payment provider hosted checkout and store only the provider session id, amount, currency and status. Confirm or refund only from verified provider webhooks.', inputs: ['booking hold', 'deposit amount', 'provider webhook'], outputs: ['PaymentIntent status', 'hosted checkout URL', 'refund record'] };
  return [
    { id: 'availability-engine', name: 'Availability and slot engine', responsibility: 'Compute open slots in the shop IANA timezone from working hours, service duration, buffers, blocked time and existing active bookings, then render them in the customer timezone. Handles DST gaps and repeated hours.', inputs: ['working hours', 'service duration and buffer', 'blocked time', 'existing bookings', 'IANA timezones'], outputs: ['open slots with UTC instants and display strings'] },
    { id: 'conflict-guard', name: 'Booking conflict guard', responsibility: 'Reject any booking whose [start, end) overlaps an active booking or blocked time for the same staff member. Enforced by a database unique check plus version check, not by a UI pre-check alone.', inputs: ['requested slot', 'active bookings', 'blocked time'], outputs: ['accepted booking', '409 conflict with next three open slots'] },
    { id: 'booking-store', name: 'Booking store', responsibility: 'Persist services, staff, bookings, customers, policies, reminders and audit events. State moves only forward: held -> confirmed -> completed or no-show, or held -> expired or canceled.', inputs: ['booking commands'], outputs: ['saved bookings', 'audit trail'] },
    { id: 'reminder-scheduler', name: 'Reminder scheduler', responsibility: 'Create idempotent reminder jobs 24 hours and 2 hours before each confirmed booking, in the customer timezone, respecting opt-outs and quiet hours (no reminders 21:00 to 08:00 local; shift to 08:00).', inputs: ['confirmed booking', 'customer contact', 'opt-out flag'], outputs: ['reminder queue jobs', 'delivery status'] },
    { id: 'cancellation-policy', name: 'Cancellation and refund policy engine', responsibility: 'Apply the policy version stored on the booking: free cancellation until the cut-off, deposit terms after it, no-show fee as recorded, refund through the provider when a refund is due.', inputs: ['booking', 'stored policy version', 'request time'], outputs: ['cancel decision', 'refund amount', 'policy explanation'] },
    paymentSystem,
    { id: 'admin-agenda', name: 'Owner agenda', responsibility: 'Read model over bookings and blocked time in shop timezone with done and no-show audit actions.', inputs: ['bookings', 'blocked time'], outputs: ['day and week agenda'] },
    { id: 'backup-restore', name: 'Export and restore', responsibility: 'Export bookings as one JSON file with schemaVersion and checksum; import validates before replacing and keeps a backup.', inputs: ['store data', 'file'], outputs: ['backup file', 'validated data'] },
  ];
}

export function bookingEntities(paymentsOff: boolean): EntitySpec[] {
  const f = (name: string, type: string, ...rules: string[]) => ({ name, type, rules });
  const base: EntitySpec[] = [
    { name: 'Service', fields: [f('id', 'string', 'uuid'), f('name', 'string', 'required, max 80 chars'), f('durationMinutes', 'integer', '15 to 480'), f('bufferBeforeMinutes', 'integer', '0 to 60'), f('bufferAfterMinutes', 'integer', '0 to 60'), f('priceCents', 'integer', 'min 0'), f('currency', 'string', 'ISO 4217'), f('staffIds', 'string[]', 'at least one'), f('archived', 'boolean')], relationships: ['has many Staff through staffIds', 'has many Booking'] },
    { name: 'Staff', fields: [f('id', 'string', 'uuid'), f('name', 'string', 'required'), f('timezone', 'string', 'IANA name, e.g. Europe/London'), f('workingHours', 'Array<{weekday, start, end}>', 'local shop time'), f('blockedTime', 'Array<{startUtc, endUtc, reason}>')], relationships: ['has many Booking'] },
    { name: 'Slot', fields: [f('staffId', 'string'), f('serviceId', 'string'), f('startUtc', 'string', 'ISO instant in UTC'), f('endUtc', 'string', 'ISO instant in UTC'), f('displayLocal', 'string', 'customer IANA timezone'), f('displayShop', 'string', 'shop IANA timezone'), f('available', 'boolean')], relationships: ['computed from Service, Staff and Booking; never stored as editable truth'] },
    { name: 'Booking', fields: [f('id', 'string', 'uuid'), f('serviceId', 'string'), f('staffId', 'string'), f('customerId', 'string'), f('startUtc', 'string'), f('endUtc', 'string'), f('customerTimezone', 'string', 'IANA name'), f('shopTimezone', 'string', 'IANA name'), f('status', '"held"|"confirmed"|"completed"|"no-show"|"canceled"|"expired"'), f('holdExpiresAt', 'string?'), f('policyVersion', 'integer', 'copied at booking time'), f('priceCents', 'integer'), f('currency', 'string'), f('reminderOptOut', 'boolean'), f('version', 'integer', 'optimistic concurrency')], relationships: ['belongs to Service, Staff, Customer, Policy', 'has one PaymentIntent when payments are enabled'] },
    { name: 'Customer', fields: [f('id', 'string', 'uuid'), f('name', 'string', 'required, max 100 chars'), f('email', 'string?', 'for reminders and booking link'), f('phone', 'string?', 'for reminders only, never shown publicly'), f('marketingConsent', 'boolean', 'default false')], relationships: ['has many Booking'] },
    { name: 'Policy', fields: [f('id', 'string'), f('version', 'integer', 'increments on save'), f('cancelFreeUntilHours', 'integer', 'default 24'), f('depositRequired', 'boolean'), f('depositCents', 'integer', 'min 0'), f('lateCancelChargeCents', 'integer'), f('noShowFeeCents', 'integer'), f('refundRule', 'string', 'plain-language rule')], relationships: ['referenced by Booking.policyVersion'] },
    { name: 'Reminder', fields: [f('id', 'string', 'idempotency key bookingId + window'), f('bookingId', 'string'), f('window', '"24h"|"2h"'), f('sendAtUtc', 'string', 'shifted out of quiet hours'), f('channel', '"email"|"sms"'), f('status', '"queued"|"sent"|"failed"|"skipped-opt-out"')], relationships: ['belongs to Booking'] },
    { name: 'AuditEvent', fields: [f('id', 'string'), f('bookingId', 'string'), f('type', '"created"|"held"|"confirmed"|"rescheduled"|"canceled"|"completed"|"no-show"|"expired"|"reminder-sent"'), f('atUtc', 'string'), f('actor', '"customer"|"owner"|"system"|"provider"'), f('detail', 'string')], relationships: ['belongs to Booking'] },
    { name: 'AppSettings', fields: [f('schemaVersion', 'integer'), f('shopTimezone', 'string', 'IANA name'), f('workingHours', 'Array<{weekday, start, end}>'), f('reducedMotion', 'boolean'), f('textScale', '100|125|150')], relationships: ['root settings record'] },
  ];
  if (!paymentsOff) {
    base.splice(7, 0, { name: 'PaymentIntent', fields: [f('id', 'string'), f('bookingId', 'string'), f('provider', 'string', 'e.g. stripe'), f('providerSessionId', 'string', 'only identifier stored'), f('amountCents', 'integer', 'min 0'), f('currency', 'string'), f('status', '"pending"|"paid"|"failed"|"refunded"|"expired"'), f('webhookEventIds', 'string[]', 'processed ids for idempotence')], relationships: ['belongs to Booking', 'contains no card number, expiry or CVC fields by design'] });
  }
  return base;
}

export function bookingAlgorithms(paymentsOff: boolean): ArchitectureGraph['algorithms'] {
  const base: ArchitectureGraph['algorithms'] = [
    { id: 'slot-generation', rule: 'A day is expanded in the shop IANA timezone. For each staff working window, start at the window start, step by service duration plus bufferAfter, and keep a candidate only when start + duration + bufferAfter fits inside the window, does not overlap blocked time or an active booking (held, confirmed) including bufferBefore, and starts at least 4 hours from now. Convert each candidate UTC instant to the customer timezone for display. On a DST spring-forward gap the missing local time is skipped; on a fall-back repeated hour both instants are generated once and labelled with their UTC offset.', formula: 'for t = windowStart; t + duration + bufferAfter <= windowEnd; t += duration + bufferAfter: free(t) = no overlap with [blockedStart, blockedEnd) and no active booking overlap; slot = { startUtc: t, endUtc: t + duration }' },
    { id: 'conflict-rule', rule: 'Two bookings conflict when they share the same staffId and their [startUtc, endUtc) ranges overlap, or when a booking overlaps blocked time. Buffers extend the occupied range for placement checks. Enforcement is a unique reservation record keyed by staffId + slot key plus an optimistic version check inside one transaction; a plain read-then-write check in the UI is never trusted.', formula: 'conflict(a, b) = a.staffId === b.staffId && a.startUtc < b.endUtc && b.startUtc < a.endUtc && a.status in [held, confirmed] && b.status in [held, confirmed]' },
    { id: 'last-seat', rule: 'When two customers try to take the last open slot at the same time, exactly one transaction commits the hold and the other gets a 409 with the refreshed next three open slots. The test starts two parallel requests against a single-seat store and asserts one success, one 409 and no overlapping confirmed rows.', formula: 'BEGIN; select version; insert reservation unique(staffId, startUtc); if constraint violation then ROLLBACK and return 409 with nextOpen(slots, 3); else COMMIT and return 201' },
    { id: 'hold-expiry', rule: 'A held booking keeps the seat for 10 minutes while payment completes. An expired hold releases the seat and moves to expired only if no verified payment exists; a payment arriving after expiry is refunded or offered the next open slot, never silently kept.', formula: 'if status = held && now >= holdExpiresAt && paymentStatus != paid then status = expired, release seat' },
    { id: 'reminder-schedule', rule: 'Create two reminder jobs per confirmed booking: 24 hours before and 2 hours before startUtc. Each job key is bookingId + window so repeated confirms never duplicate. Skip when reminderOptOut is true. If a send time falls 21:00 to 08:00 in the customer timezone, shift it to 08:00 local without crossing startUtc; if shifting would pass startUtc, drop that reminder and log skipped.', formula: 'sendAtUtc = shiftOutOfQuietHours(startUtc - window, customerTimezone, quiet 21:00-08:00); skip if optOut or sendAtUtc >= startUtc or key already exists' },
    { id: 'cancellation-policy', rule: 'Use the Policy version copied to the booking at creation. Cancel at or before cancelFreeUntilHours before startUtc: no charge and full refund of any deposit. Later cancel: lateCancelChargeCents applies, the rest is refunded. No-show: noShowFeeCents applies. A refund is recorded as a refund through the provider only; card numbers never pass through this app.', formula: 'hoursBefore = (startUtc - now) / 3600000; if canceled && hoursBefore >= cancelFreeUntilHours then charge = 0 else if canceled then charge = min(lateCancelChargeCents, paid) else if noShow then charge = min(noShowFeeCents, paid); refund = paid - charge' },
    { id: 'timezone-correctness', rule: 'Store every instant as UTC ISO 8601 and every display with an explicit IANA zone. Working hours are local shop time. Customer-facing times render in the customer timezone and always name the shop timezone when they differ. Never use the device offset as the source of truth.', formula: 'instant = zonedTimeToUtc(localDateTime, shopIANA); display = formatInTimeZone(instant, customerIANA, "EEE d MMM HH:mm xxx")' },
    { id: 'payment-boundary-rule', rule: paymentsOff ? 'Payments are banned for this project: no provider integration, no checkout screen, no card field and no payment intent entity exist. Service price is shown for information only.' : 'No PAN, expiry, CVC or full card data exists in any form field, entity, route, log or error message. The app creates a provider checkout session server-side (or through the provider hosted page) and stores only session id, amount, currency and status. Confirmation and refunds happen only from verified provider webhooks with signature checks; duplicate or out-of-order events are ignored by event id and monotonic status rank.', formula: 'webhook: verify signature; if eventId in webhookEventIds then ignore; statusRank(pending=0, paid=1, refunded=2); apply only if newRank >= currentRank; never accept card fields (API rejects unknown cardNumber key with 400)' },
  ];
  return base;
}

export function bookingScreensAndScope(ctx: PackContext, idea: string): { architecture: ArchitectureGraph; draftNodes: DecisionNode[] } {
  const paymentsOff = Boolean(ctx.banPayments);
  const screens = bookingScreens(paymentsOff);
  const systems = bookingSystems(paymentsOff);
  const entities = bookingEntities(paymentsOff);
  const algorithms = bookingAlgorithms(paymentsOff);
  const short = Boolean(ctx.shortTimebox);
  const displayName = ctx.workingTitle || titleCase(idea.split(/\s+/).slice(0, 4).join(' '));

  const stackChoices: StackChoice[] = [
    { name: 'React 19 + TypeScript 5 strict + Vite 6', job: 'customer booking page and owner agenda shell', why: 'One static build for the booking page and agenda; no separate marketing site.', licence: 'MIT', rejected: ['Next.js server rendering', 'native mobile app'], revisit: 'Revisit if public search or marketing pages become core.' },
    { name: 'Zustand 5', job: 'UI state', why: 'Small typed store for slot selection, form state and agenda filters; server data stays in the query layer.', licence: 'MIT', rejected: ['Redux Toolkit'], revisit: 'None for version one.' },
    { name: 'IndexedDB through a typed local repository (server adapter boundary)', job: 'persistence for a single-shop offline build', why: 'Version one runs for one shop on one device with a repository interface so a server database can replace it without touching screens or rules.', licence: 'MIT', rejected: ['remote Postgres in version one', 'localStorage as the booking store'], revisit: 'Revisit when multi-device online booking is required.' },
    { name: 'Luxon (IANA timezone database)', job: 'all timezone, DST and display conversions', why: 'Explicit IANA zone math with DST gap and overlap handling in the browser; no reliance on the device offset.', licence: 'MIT', rejected: ['Date alone', 'moment-timezone'], revisit: 'None for version one.' },
    { name: 'Date/time slot engine in pure TypeScript (no calendar UI kit)', job: 'slot generation, conflict guard and calendar views', why: 'The rules are domain logic and must be unit-tested without a UI library; small custom grid keeps the style pack in control.', licence: 'project code', rejected: ['FullCalendar default', 'Google Calendar embed as the only calendar'], revisit: 'Revisit only if complex recurring calendar views are requested.' },
    { name: paymentsOff ? 'No payment provider (payments banned)' : 'Stripe hosted Checkout (payment boundary only)', job: paymentsOff ? 'not applicable' : 'deposit payment handoff', why: paymentsOff ? 'An explicit ban on payments outranks the domain pack, so no provider, no checkout page and no card field exists.' : 'The hosted page keeps card data entirely outside this app; the app stores only session id, amount, currency and status and confirms from signed webhooks.', licence: 'Stripe Services Agreement', rejected: ['custom card form', 'storing card numbers', 'PayPal buttons before a provider is chosen'], revisit: paymentsOff ? 'Only if the explicit ban is removed.' : 'Revisit if the shop chooses a different provider; the boundary stays the same.' },
    { name: 'Vitest + Playwright', job: 'tests', why: 'Unit tests for slot generation, DST, conflict, last-seat concurrency and policy math; browser tests for the customer and owner flows.', licence: 'MIT', rejected: ['Jest', 'Cypress'], revisit: 'None for version one.' },
    { name: 'CSS variables and plain CSS modules', job: 'styling', why: 'Tokens from the style pack stay visible and small; no UI kit defaults.', licence: 'MIT', rejected: ['Tailwind default', 'component UI kit'], revisit: 'None for version one.' },
  ];

  const commands = [
    { command: 'npm install', expected: 'Installs pinned dependencies, exit 0.' },
    { command: 'npm run dev', expected: 'Serves the booking page and agenda locally with hot reload.' },
    { command: 'npm test', expected: 'Vitest passes slot generation, DST, conflict, last-seat, reminder, cancellation policy and payment-boundary tests.' },
    { command: 'npm run build', expected: 'Produces dist/ static output, exit 0, bundle printed.' },
    { command: 'npm run preview', expected: 'Serves the production build for manual booking and agenda checks.' },
    { command: 'npm run test:e2e', expected: 'Playwright books a slot, cancels under policy, shows the last-seat conflict and writes 1440 and 375 screenshots.' },
  ];

  const files: FileSpec[] = [
    { path: 'index.html', responsibility: 'Static entry document.' },
    { path: 'package.json', responsibility: 'Pinned versions and scripts: dev, test, build, preview, test:e2e.' },
    { path: 'vite.config.ts', responsibility: 'Static build and React plugin.' },
    { path: 'src/main.tsx', responsibility: 'React root.' },
    { path: 'src/App.tsx', responsibility: 'One shell switching customer screens and owner agenda.' },
    { path: 'src/styles/tokens.css', responsibility: 'Colour, type, spacing, radius and motion tokens from the style pack.' },
    { path: 'src/styles/app.css', responsibility: 'Shared layout, components and responsive rules.' },
    { path: 'src/store/bookingStore.ts', responsibility: 'Zustand store: slot selection, form state, agenda filters.' },
    { path: 'src/lib/repository.ts', responsibility: 'Typed repository boundary: IndexedDB adapter in version one, server adapter later.' },
    { path: 'src/lib/time.ts', responsibility: 'Luxon helpers: UTC instants, IANA zone display, DST gap and overlap rules.' },
    { path: 'src/lib/slots.ts', responsibility: 'Working hours, duration, buffer, blocked time and booking -> open slots.' },
    { path: 'src/lib/conflicts.ts', responsibility: 'Overlap rule, reservation key, optimistic version check, 409 with next three slots.' },
    { path: 'src/lib/reminders.ts', responsibility: 'Idempotent reminder jobs, opt-out and quiet-hours shift.' },
    { path: 'src/lib/policy.ts', responsibility: 'Versioned cancellation, no-show and refund rule math.' },
    { path: paymentsOff ? 'src/lib/payments.ts' : 'src/lib/paymentBoundary.ts', responsibility: paymentsOff ? 'Explicit ban guard: rejects any payment attempt and documents the ban.' : 'Provider checkout session creation, webhook verification, idempotent status updates; no card fields.' },
    { path: 'src/lib/backup.ts', responsibility: 'Export and import JSON with schemaVersion and checksum.' },
    { path: 'src/screens/Services.tsx', responsibility: 'Services and staff screen.' },
    { path: 'src/screens/Availability.tsx', responsibility: 'Availability calendar screen.' },
    { path: 'src/screens/BookingForm.tsx', responsibility: 'Booking form and slot hold screen.' },
    { path: 'src/screens/Confirmation.tsx', responsibility: 'Confirmation screen.' },
    { path: 'src/screens/Handoff.tsx', responsibility: 'Deposit checkout handoff or no-payment confirmation screen.' },
    { path: 'src/screens/ManageBooking.tsx', responsibility: 'Manage booking: reschedule and cancel under stored policy.' },
    { path: 'src/screens/Reminders.tsx', responsibility: 'Reminder preferences and queue status.' },
    { path: 'src/screens/Agenda.tsx', responsibility: 'Owner agenda screen.' },
    { path: 'src/screens/Policies.tsx', responsibility: 'Cancellation policy editor.' },
    { path: 'src/screens/Settings.tsx', responsibility: 'Shop timezone, hours, backup and settings.' },
    { path: 'tests/slots.test.ts', responsibility: 'Slot generation, buffers, blocked time and DST gap/overlap tests.' },
    { path: 'tests/lastSeat.test.ts', responsibility: 'Two parallel holds for one seat: one 201, one 409, no double booking.' },
    { path: 'tests/policy.test.ts', responsibility: 'Cancellation, no-show and refund math across policy versions.' },
    { path: 'tests/paymentBoundary.test.ts', responsibility: 'Card fields rejected, webhook duplicate and out-of-order events, refunds.' },
    { path: 'tests/e2e/booking.spec.ts', responsibility: 'Playwright booking, cancel, last-seat conflict and 1440/375 screenshots.' },
  ];

  const edgeCases: EdgeCaseSpec[] = [
    { id: 'last-seat-race', title: 'Two customers take the last seat at the same time', detail: 'Exactly one request wins. The other gets a 409 conflict, a plain message and the next three open slots. No overlapping confirmed bookings exist after the race.', test: 'tests/lastSeat.test.ts fires two parallel holds; exactly one succeeds and zero overlap rows exist.' },
    { id: 'dst-spring-forward', title: 'DST spring forward gap', detail: 'A local time that does not exist on the spring-forward day is skipped, never silently shifted into a wrong slot.', test: 'Europe/London 2026-03-29 01:30 does not appear as a slot; 03:00 and later do.' },
    { id: 'dst-fall-back', title: 'DST fall back repeated hour', detail: 'The repeated local hour yields both UTC instants, each labelled with its offset, so customers do not book the wrong one.', test: 'Europe/London 2026-10-25 01:30 produces two slots with +01:00 and +00:00 labels.' },
    { id: 'customer-timezone', title: 'Customer in another timezone', detail: 'Slots are stored in UTC and rendered in the customer timezone with the shop timezone named beside them. A customer travelling sees the correct local time.', test: 'Shop Europe/London, customer America/New_York: 10:00 London shows 05:00 New York in winter.' },
    { id: 'double-submit', title: 'Double submit and double click', detail: 'The confirm button disables while a hold is in flight and the reservation key is unique, so a double click creates one booking.', test: 'Two rapid submits result in one booking and one 409 or idempotent 200.' },
    { id: 'hold-expiry', title: 'Hold expires during checkout', detail: 'A hold that expires without a verified payment releases the seat and marks the booking expired; a late payment is refunded or offered the next open slot, never silently kept.', test: 'Expired hold frees the slot; late paid webhook triggers refund or rebook flow.' },
    { id: 'duplicate-webhook', title: 'Duplicate or out-of-order payment webhooks', detail: 'Webhook events are idempotent by event id, and status only moves forward by rank: pending, paid, refunded. A late pending event never overwrites paid.', test: 'Replaying paid twice and then pending keeps status paid and confirms once.' },
    { id: 'card-data-attempt', title: 'Card data posted to the app', detail: 'The app has no card fields. Any request that includes a card number, expiry or CVC key is rejected with 400 and never logged with the value; the customer is sent to the provider hosted page.', test: 'Posting cardNumber returns 400 and logs contain no digits of the value.' },
    { id: 'reminder-bad-contact', title: 'Bad or missing reminder contact', detail: 'A booking without email or phone still works; reminder jobs are skipped with a plain status, never blocking confirmation.', test: 'Booking with no contact confirms with reminders marked skipped.' },
    { id: 'quiet-hours', title: 'Reminder falls in quiet hours', detail: 'A 2-hour reminder that would send at 23:00 local shifts to 08:00 local; if that passes the start time it is skipped with a reason.', test: 'Booking at 00:30 local: 2-hour reminder moves to 08:00 only if before start, else skipped.' },
    { id: 'policy-change', title: 'Policy changes after booking', detail: 'Each booking stores the policy version it was made under, so later edits never change the terms of an existing booking.', test: 'Booking under v1 then policy v2 saved: cancel still uses v1 numbers.' },
    { id: 'staff-block', title: 'Staff blocks time or is sick', detail: 'Blocking time removes affected free slots; existing bookings stay and show a conflict flag for the owner to reschedule or cancel under policy.', test: 'Blocked range hides slots and flags overlapping booking on the agenda.' },
  ];

  const acceptance: AcceptanceSpec[] = [
    { id: 'a1', check: 'The customer picks a service, sees only open slots in their timezone with the shop timezone named, and confirms a booking.', command: 'npm run test:e2e', expected: 'Playwright books a slot and the confirmation shows both timezones.', automated: true, nodes: ['system.availability-engine', 'screen.availability', 'screen.confirmation'] },
    { id: 'a2', check: 'Two parallel holds for the last open seat produce exactly one booking and one 409 with the next three slots; no overlapping confirmed bookings exist.', command: 'npm test', expected: 'tests/lastSeat.test.ts passes: one 201, one 409, zero overlap rows.', automated: true, nodes: ['algorithm.last-seat', 'system.conflict-guard'] },
    { id: 'a3', check: 'DST spring-forward gap times are skipped and fall-back repeated hours yield both UTC instants with offsets.', command: 'npm test', expected: 'tests/slots.test.ts asserts the London 2026 gap and overlap cases.', automated: true, nodes: ['algorithm.slot-generation', 'algorithm.timezone-correctness'] },
    { id: 'a4', check: 'Cancellation uses the policy version stored on the booking: free until the cut-off, late fee after, no-show fee, refund through the provider.', command: 'npm test', expected: 'tests/policy.test.ts passes free, late, no-show and version-change cases.', automated: true, nodes: ['algorithm.cancellation-policy', 'system.cancellation-policy'] },
    { id: 'a5', check: paymentsOff ? 'Payments are banned: no payment screen, no provider call, no card field and price is information only.' : 'No card number, expiry or CVC field exists in any form, entity, route or log; checkout is a provider hosted handoff; duplicate or out-of-order webhooks never double-confirm.', command: 'npm test', expected: 'tests/paymentBoundary.test.ts passes: card key rejected 400 with no value logged; replay keeps paid once.', automated: true, nodes: paymentsOff ? ['system.payment-boundary', 'constraint.ban-payments'] : ['algorithm.payment-boundary-rule', 'system.payment-boundary'] },
    { id: 'a6', check: 'Reminders queue at 24 hours and 2 hours before in the customer timezone, respect opt-out and quiet hours and never duplicate.', command: 'npm test', expected: 'tests/reminders.test.ts passes duplicate confirm, opt-out and quiet-hours shift cases.', automated: true, nodes: ['algorithm.reminder-schedule', 'system.reminder-scheduler'] },
    { id: 'a7', check: 'Owner agenda shows day and week bookings in shop timezone and records done and no-show as audit events.', command: 'npm run test:e2e', expected: 'Agenda marks one booking done and one no-show; audit events exist for both.', automated: true, nodes: ['screen.agenda', 'system.admin-agenda'] },
    { id: 'a8', check: 'Export then import round-trips bookings; a bad checksum leaves data untouched.', command: 'npm test', expected: 'Round trip equal; bad file returns plain error and keeps prior data.', automated: true, nodes: ['system.backup-restore'] },
    { id: 'a9', check: 'Keyboard-only booking and cancel flows work; screenshots at 1440 and 375 show no overlap or sideways scroll.', command: 'npm run test:e2e', expected: 'Keyboard script completes; screenshots in test-results/shots/ at 1440 x 900 and 375 x 812.', automated: true, nodes: ['design.layout'] },
  ];

  const checkpoints: CheckpointSpec[] = short
    ? [
        { id: 'cp1', name: 'Checkpoint 1, slot and booking core', goal: 'Services, staff, availability, timezone-correct slot generation and confirmed booking with conflict guard.', files: ['src/lib/time.ts', 'src/lib/slots.ts', 'src/lib/conflicts.ts', 'src/screens/Availability.tsx', 'src/screens/BookingForm.tsx'], detail: 'One booking completes; DST and last-seat unit tests pass.', verify: 'npm test && npm run build', expected: 'Exit 0; slots, DST and last-seat tests pass.' },
        { id: 'cp2', name: 'Checkpoint 2, policy and payment boundary', goal: paymentsOff ? 'Cancellation policy versions and the payments-ban guard.' : 'Cancellation policy versions and provider hosted deposit handoff with verified webhooks.', files: [paymentsOff ? 'src/lib/payments.ts' : 'src/lib/paymentBoundary.ts', 'src/lib/policy.ts', 'src/screens/Handoff.tsx'], detail: 'Policy version is copied to the booking; no card field exists anywhere.', verify: 'npm test', expected: 'Exit 0; policy and payment-boundary tests pass.' },
        { id: 'cp3', name: 'Checkpoint 3, reminders and audit', goal: 'Reminders with quiet hours, owner agenda, 1440 and 375 screenshots.', files: ['src/lib/reminders.ts', 'src/screens/Agenda.tsx', 'tests/e2e/booking.spec.ts'], detail: 'Report named checks passed over total and screenshot paths.', verify: 'npm test && npm run build && npm run test:e2e', expected: 'All pass; screenshots reviewed.' },
      ]
    : [
        { id: 'cp1', name: 'Checkpoint 1, slot and booking core', goal: 'Services, staff, availability, timezone-correct slot generation and confirmed booking with conflict guard and last-seat rule.', files: ['src/lib/time.ts', 'src/lib/slots.ts', 'src/lib/conflicts.ts', 'src/screens/Services.tsx', 'src/screens/Availability.tsx', 'src/screens/BookingForm.tsx', 'src/screens/Confirmation.tsx'], detail: 'One booking completes; DST and last-seat unit tests pass.', verify: 'npm test && npm run build', expected: 'Exit 0; slots, DST and last-seat tests pass.' },
        { id: 'cp2', name: 'Checkpoint 2, policy and payment boundary', goal: paymentsOff ? 'Versioned cancellation policy and the payments-ban guard with no payment surface.' : 'Versioned cancellation policy, provider hosted deposit handoff and idempotent verified webhooks.', files: [paymentsOff ? 'src/lib/payments.ts' : 'src/lib/paymentBoundary.ts', 'src/lib/policy.ts', 'src/screens/Handoff.tsx', 'src/screens/Policies.tsx'], detail: 'Policy version is copied to the booking; no card field exists anywhere.', verify: 'npm test', expected: 'Exit 0; policy and payment-boundary tests pass.' },
        { id: 'cp3', name: 'Checkpoint 3, reminders and management', goal: 'Reminder queue with quiet hours, manage booking reschedule and cancel under stored policy, owner agenda.', files: ['src/lib/reminders.ts', 'src/screens/Reminders.tsx', 'src/screens/ManageBooking.tsx', 'src/screens/Agenda.tsx'], detail: 'Cancel and reschedule follow the stored policy; agenda records done and no-show.', verify: 'npm test && npm run test:e2e', expected: 'Exit 0; reminder and manage-booking tests and Playwright flow pass.' },
        { id: 'cp4', name: 'Checkpoint 4, backup and audit', goal: 'Export and restore, accessibility pass, 1440 and 375 screenshots, named check report.', files: ['src/lib/backup.ts', 'src/screens/Settings.tsx', 'tests/e2e/booking.spec.ts'], detail: 'Report checks passed over total, blocked items and screenshot paths.', verify: 'npm test && npm run build && npm run test:e2e', expected: 'All pass; screenshots reviewed.' },
      ];

  const journeys: JourneySpec[] = [
    { id: 'customer-book', steps: ['Open the booking page', 'Pick a service and staff', 'Pick an open slot in the customer timezone', 'Enter name and contact', paymentsOff ? 'Confirm with no payment step' : 'Continue to the provider hosted checkout for the deposit', 'See the confirmation with both timezones'], failure: 'If another customer took the slot, the page explains plainly and shows the next three open slots.' },
    { id: 'customer-cancel', steps: ['Open the secure booking link', 'See the policy version stored on the booking', 'Cancel or reschedule', 'See the exact charge or refund before confirming'], failure: 'After the cut-off the late fee is shown before confirmation; no surprise charge.' },
    { id: 'owner-day', steps: ['Open the agenda in shop timezone', 'See the day bookings and blocked time', 'Mark a booking done or no-show', 'Check reminders and export a backup'], failure: 'A conflicting block flags affected bookings for reschedule instead of deleting them.' },
  ];

  const architecture: ArchitectureGraph = {
    productName: displayName,
    titleProvenance: 'working-title',
    titleSlug: ctx.workingTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    thesis: `${displayName}: a single-shop booking service with honest availability. Slots are computed in the shop timezone and shown in the customer timezone, the last open seat cannot be double-booked, reminders never duplicate, cancellation follows the policy stored on the booking, and ${paymentsOff ? 'payments are disabled by explicit ban so no payment surface exists' : 'card data never enters the app because deposits hand off to the provider hosted checkout'}.`,
    problem: 'Small shops lose time to double bookings, timezone mistakes, missed appointments and unclear cancellation rules. Off-the-shelf booking pages either take card data themselves or bury the policy.',
    usersPrimary: 'The shop owner and the clients who book online from a phone or desktop.',
    usersSecondary: 'Repeat customers who book from a phone link, and staff who read the agenda in the shop timezone.',
    corePromise: 'A customer sees the real open slots in their own timezone, books one without a double-booking race, gets reminders once, and can cancel under the exact policy they booked with.',
    coreLoop: ['Owner sets services, staff, hours and policy', 'Customer picks a service and an open slot', 'Customer confirms: the slot is held and the conflict guard decides who wins', paymentsOff ? 'Booking is confirmed with no payment step' : 'Deposit is paid on the provider hosted page and confirmed by webhook', 'Reminders go out once and the owner works the agenda'],
    scope: {
      v1: ['Ten screens on one shell for customer and owner', 'Availability from working hours, duration, buffers and blocked time', 'UTC storage with IANA timezone display and DST gap/overlap rules', 'Conflict guard and last-seat rule with a parallel-request test', 'Versioned cancellation and no-show policy copied to each booking', 'Idempotent reminders at 24 hours and 2 hours with opt-out and quiet hours',       paymentsOff ? 'Explicit ban: no payments, no provider, no checkout and no card fields' : 'Payment boundary: provider hosted checkout only, zero card data in the app, verified idempotent webhooks', 'Local index with backup and restore'],
      later: ['accounts for staff', 'multi-staff login and permissions', 'online payments for more than a deposit', 'SMS provider beyond a labelled stub', 'multi-location shops', 'native mobile apps', 'waitlist automation'],
      never: ['storing card numbers, expiry dates or CVC', paymentsOff ? 'any payment step, since payments are explicitly banned' : 'card fields in any form or log', 'title-only or UI-only conflict checks', 'silent double booking', 'policy changes that retroactively rewrite existing bookings', 'invented reviews or fake availability'],
    },
    journeys,
    screens: short ? screens.slice(0, 7) : screens,
    systems,
    entities,
    stateMachines: [
      { id: 'booking', states: ['held', 'confirmed', 'completed', 'no-show', 'canceled', 'expired'], transitions: ['held -> confirmed (payment verified or no-payment confirm)', 'held -> expired (hold timeout without payment)', 'confirmed -> completed (owner marks done)', 'confirmed -> no-show (owner marks no-show)', 'confirmed -> canceled (customer or owner cancels)', 'held -> canceled (customer abandons)'] },
      { id: 'payment', states: ['none', 'pending', 'paid', 'failed', 'refunded'], transitions: ['none -> pending (provider session created)', 'pending -> paid (verified webhook)', 'pending -> failed (failed webhook or status check)', 'paid -> refunded (refund issued under policy)', 'failed -> pending (customer retries handoff)'] },
    ],
    algorithms,
    content: {
      model: 'One shop\'s data: services, staff, working hours, blocked time, bookings, customers, versioned policies, reminders, audit events and settings. No server content, no invented reviews.',
      seed: ['No fake bookings ship. Empty state offers one clear action: add your first service and working hours.'],
      authoring: 'The owner enters services, staff, working hours and policy in the app; customers create bookings through the booking page.',
      correctness: 'Every booking stores the policy version and both timezones. Every state change writes an audit event. Tests cover the last-seat race, DST and webhook ordering.',
    },
    stack: { runtime: 'Browser static site: Node 22 LTS for tooling; one local shop in version one with a repository boundary for a later server', choices: stackChoices, commands, rejected: ['No remote database in version one: local repository with a server adapter boundary', paymentsOff ? 'No payment provider because payments are banned' : 'No custom card form and no stored card data: provider hosted checkout only', 'No calendar UI kit as the source of slot rules', 'No device-offset timezone math'] },
    files,
    dataStorage: 'Version one stores the shop data in IndexedDB through src/lib/repository.ts, saved after every booking or settings change. Instants are stored as UTC ISO strings; timezones as IANA names. Export writes one JSON file with schemaVersion and checksum; import validates before replacing and keeps a backup. Customer contact data is used only for reminders and booking links and is never shown publicly or sold.',
    interfaces: ['src/lib/time.ts: toUtc(local: string, zone: string), formatInZone(utc: string, zone: string)', 'src/lib/slots.ts: openSlots(day, service, staff, bookings, blocks, now)', 'src/lib/conflicts.ts: holdSlot(request): Promise<{ ok: true, booking } | { ok: false, conflict: true, nextSlots }>', 'src/lib/policy.ts: cancellationQuote(booking, policy, now)', 'src/lib/reminders.ts: planReminders(booking, customer, settings)', paymentsOff ? 'src/lib/payments.ts: assertPaymentsBanned(request)' : 'src/lib/paymentBoundary.ts: createCheckout(booking), verifyWebhook(raw, signature)', 'src/lib/backup.ts: exportBackup(), importBackup(file)'],
    accessibility: ['Every control is a real DOM element in logical focus order with a visible focus ring; slots are real buttons with full date and timezone labels.', 'An aria-live="polite" region announces hold results, conflicts, confirmations and errors. Status uses text plus icon plus color, never color alone.', 'Text scales to 150 percent without overlap at 375px; touch targets at least 48px; the calendar grid works with arrow keys and never relies on color to mark open slots.'],
    performance: ['First screen under 2 seconds on a mid-tier phone connection, slot computation for a 31-day horizon under 20 ms, no layout shift when slots load, bundle under 400 KB gzipped.'],
    edgeCases,
    acceptance,
    buildSlices: checkpoints,
    risks: ['Version one is one shop on one device; a public multi-device deployment needs a server repository adapter and a real database unique constraint.', 'SMS reminders need a provider; until then the SMS channel is a labelled stub and email is the default channel.', paymentsOff ? 'Payments are disabled by an explicit ban; enabling them later needs a new decision and a fresh policy review.' : 'The provider webhook secret must be configured outside the repo; missing config blocks payment confirmation with a plain error, never a fake paid state.', 'DST rules depend on the IANA database version; Luxon ships a current copy.'],
    assumptions: ['Single shop, single owner in version one, editable in readback.', 'Default policy: free cancellation until 24 hours before start, then the late fee applies; editable in the Policies screen.', 'Reminders: email 24 hours and 2 hours before, quiet hours 21:00 to 08:00 shifted to 08:00; editable.', paymentsOff ? 'Explicit ban on payments: no payment provider, checkout page or card field exists.' : 'Payment provider default: Stripe hosted Checkout for deposits; card data never enters the app.'],
    antiSlop: ['One focal point per screen; real shop data only; no fake bookings, invented reviews or placeholder availability.', 'No card number, expiry or CVC field anywhere; no "secure payment" claim beyond the provider hosted handoff.', 'Policy and price are shown before any confirmation click; no surprise fees or dark-pattern checkboxes.', 'Every screen has empty, loading, error and success states. Screenshot at 1440 and 375 and revise until the booking reads clearly in two seconds.'],
    roles: ['booking product designer', 'frontend engineer', 'timezone and scheduling engineer', 'accessible web engineer'],
    scopeCap: [`${short ? '7' : '10'} screens on one shell, ${systems.length} systems, ${entities.length} entities, ${algorithms.length} exact algorithms, one shop, local repository with server adapter boundary. Later: multi-staff accounts, full online payments, SMS provider, multi-location.${short ? ' Short timebox variant: manage booking and policies screens are trimmed; the core policy math stays.' : ''}`],
  };

  const draftNodes: NodeDraft[] = [
    { id: 'system.availability-engine', kind: 'system', label: 'Availability and slot engine', value: 'Slots from working hours, duration, buffers, blocked time and active bookings, in shop IANA timezone and shown in customer timezone; DST gap skipped and overlap doubled with offsets.', source: 'domain-pack', packRule: 'booking-service:availability', affects: ['screens.availability', 'entities.slot'], echo: false },
    { id: 'algorithm.slot-generation', kind: 'algorithm', label: 'Slot generation rule', value: 'Step by duration plus bufferAfter inside each working window; remove blocked and active booking overlaps including bufferBefore; at least 4 hours from now; UTC instants with zone display.', source: 'domain-pack', packRule: 'booking-service:availability', affects: ['tests', 'acceptance'], echo: false },
    { id: 'algorithm.timezone-correctness', kind: 'algorithm', label: 'Timezone correctness rule', value: 'Store UTC ISO instants and IANA zone names; working hours are shop local; display in customer zone and name the shop zone; never trust the device offset.', source: 'domain-pack', packRule: 'booking-service:timezone', affects: ['tests', 'screens.confirmation'], echo: false },
    { id: 'system.conflict-guard', kind: 'system', label: 'Booking conflict guard', value: 'Overlap rule per staff member with reservation unique key and optimistic version check inside one transaction; UI pre-check is never trusted.', source: 'domain-pack', packRule: 'booking-service:conflict', affects: ['screens.booking', 'tests'], echo: false },
    { id: 'algorithm.conflict-rule', kind: 'algorithm', label: 'Conflict rule', value: 'Conflict when same staff and [startUtc, endUtc) ranges overlap with an active booking or blocked time; buffers extend occupied range.', source: 'domain-pack', packRule: 'booking-service:conflict', affects: ['tests', 'acceptance'], echo: false },
    { id: 'algorithm.last-seat', kind: 'algorithm', label: 'Last-seat concurrency rule', value: 'Parallel holds: exactly one commits; the other gets 409 with the next three open slots; no overlapping confirmed rows.', source: 'domain-pack', packRule: 'booking-service:last-seat', affects: ['tests', 'acceptance'], echo: false },
    { id: 'algorithm.hold-expiry', kind: 'algorithm', label: 'Hold expiry rule', value: 'Ten-minute hold; expired hold releases the seat only when no verified payment exists; late payment is refunded or offered the next slot.', source: 'domain-pack', packRule: 'booking-service:last-seat', affects: ['edge.hold-expiry'], echo: false },
    { id: 'system.reminder-scheduler', kind: 'system', label: 'Reminder scheduler', value: 'Two idempotent reminders per confirmed booking at 24 hours and 2 hours before in customer timezone; opt-out respected; quiet hours 21:00 to 08:00 shift to 08:00 or skip.', source: 'domain-pack', packRule: 'booking-service:reminders', affects: ['screens.reminders', 'tests'], echo: false },
    { id: 'algorithm.reminder-schedule', kind: 'algorithm', label: 'Reminder schedule rule', value: 'Key bookingId + window; shift quiet-hours sends to 08:00 local; skip if opt-out or shifted time passes start; never duplicate on repeated confirm.', source: 'domain-pack', packRule: 'booking-service:reminders', affects: ['tests', 'acceptance'], echo: false },
    { id: 'system.cancellation-policy', kind: 'system', label: 'Cancellation policy engine', value: 'Policy version copied to each booking; free cancellation until cut-off, late fee after, no-show fee, refund via provider when due.', source: 'domain-pack', packRule: 'booking-service:cancellation', affects: ['screens.manage', 'screens.policies'], echo: false },
    { id: 'algorithm.cancellation-policy', kind: 'algorithm', label: 'Cancellation and refund rule', value: 'hoursBefore = (startUtc - now)/3600000; free at or before cut-off; else late fee; no-show fee; refund = paid - charge.', source: 'domain-pack', packRule: 'booking-service:cancellation', affects: ['tests', 'acceptance'], echo: false },
    { id: 'system.payment-boundary', kind: 'system', label: paymentsOff ? 'Payment boundary (disabled by explicit ban)' : 'Payment boundary and deposit handoff', value: paymentsOff ? 'Explicit ban on payments outranks the domain pack: no provider, no checkout page, no card field; price is information only.' : 'Never collect, transmit or store card numbers, expiry or CVC; provider hosted checkout; store only session id, amount, currency, status; confirmed and refunded only from verified idempotent webhooks.', source: 'domain-pack', packRule: 'booking-service:payment-boundary', affects: ['screens.handoff', 'entities.payment-intent'], echo: false },
    { id: 'algorithm.payment-boundary-rule', kind: 'algorithm', label: 'Payment boundary rule', value: paymentsOff ? 'No payment code path exists; any payment attempt is rejected and documented as banned.' : 'No card fields anywhere; checkout session stored by id only; webhook signature verified, eventId deduped, status rank pending < paid < refunded; cardNumber key rejected with 400 and never logged.', source: 'domain-pack', packRule: 'booking-service:payment-boundary', affects: ['tests', 'acceptance'], echo: false },
    { id: 'system.admin-agenda', kind: 'system', label: 'Owner agenda', value: 'Day and week view in shop timezone; done and no-show are audit events, never deletes.', source: 'domain-pack', packRule: 'booking-service:agenda', affects: ['screens.agenda'], echo: false },
    { id: 'constraint.no-card-data', kind: 'constraint', label: 'No card data in the app', value: paymentsOff ? 'Payments are banned, so no card data or payment surface exists.' : 'Card data never enters the app; the provider hosted page collects it; the app stores only a session id and status.', source: 'domain-pack', packRule: 'booking-service:payment-boundary', affects: ['anti-slop', 'tests'], echo: false },
    { id: 'constraint.timebox-scope', kind: 'constraint', label: `Timebox scope (${ctx.timebox})`, value: ctx.shortTimebox ? 'Short timebox: 7 screens, core slot, conflict, policy and payment-boundary rules; manage-booking and policy editor trimmed.' : 'Full pilot scope: 10 screens, 8 algorithms, reminders, policy versions, owner agenda.', source: 'domain-pack', packRule: 'booking-service:scope', evidence: evidenceFor(ctx.signals, 'timebox:'), affects: ['scope', 'checkpoints'], echo: false },
    ...screens.map<NodeDraft>((screen) => ({ id: `screen.${screen.id}`, kind: 'screen' as const, label: `Screen: ${screen.name}`, value: `${screen.purpose} Primary action: ${screen.primaryAction} States: ${screen.states.join(', ')}.`, source: 'domain-pack' as const, packRule: 'booking-service:screens', affects: ['screens', 'acceptance'], echo: false })),
    ...edgeCases.map<NodeDraft>((edge) => ({ id: `edge.${edge.id}`, kind: 'requirement' as const, label: `Edge case: ${edge.title}`, value: `${edge.detail} Test: ${edge.test}`, source: 'domain-pack' as const, packRule: 'booking-service:edge-cases', affects: ['acceptance', 'tests'], echo: false })),
  ];

  return {
    architecture,
    draftNodes: draftNodes.map((draft) => node(draft)),
  };
}
