# VORTEX ITERATION DELTA 1 - Barber Booking App

You are the coding agent for this build. This is a delta, not a full rebuild. Read this delta in full, plus .vortex/VORTEX-PROMPT.md, .vortex/REFERENCES.md and .vortex/VORTEX-SPEC.md. Apply only this delta. Do not compress or summarize it.

## Current state
Project: Barber Booking App. Category: booking. Current definition-of-done percentage: 70%.
Files and context read before this delta: .vortex/vortex-session.json, .vortex/VORTEX-PROMPT.md, .vortex/REFERENCES.md.
No previous report file was found. Percentage is the labeled estimate from the session.

## Your simple words (verbatim, do not rewrite them)
- Not like: the booking form is too long
- Change: make it fewer steps
- Add or improve: add a text reminder

## Translated specifics
1. Booking form: reduce to 2 steps. Step 1 combines service and time slot on one screen (service list left, open slots right on desktop, stacked at 375). Step 2 Confirm takes name and phone with inline validation. Keep the booking reference screen and the Manage Booking link. Validation errors name the field and keep typed values.
2. Add an opt-in text reminder for bookings. Store send_at on the existing reminders table (send 24h before starts_at). Consent: an unchecked opt-in box on Confirm states the reminder is one message and STOP opts out; no message without the box. Cost: use a local reminder list in version one, or a paid SMS provider only when a key is configured; label the provider cost. Keep services and pricing unchanged.
3. Rewrite visible copy to plain labels only. Remove explanatory paragraphs, repeated counts and banners without an action. Each button says what happens (Add music, Play, Save). Error copy names the failure and the recovery action.

## Files and components likely touched
- src/features/booking/BookingForm.tsx
- src/features/booking/ConfirmStep.tsx
- src/lib/validation.ts
- src/features/booking/reminder.ts
- src/features/booking/ManageBooking.tsx
- prisma/schema.prisma
- src/components/EmptyState.tsx
- src/features/library/LibraryList.tsx

## Exact tokens and numbers
- header 64px
- content max 1120px
- slot control 44px height
- radius 8px controls
- spacing 16px/24px
- control radius 8px
- accent #7B2D8E primary action
- body 15px
- spacing 16px
- meta 12px
- body 14px
- ink #F4F0FF
- soft #A99BC7

## Keep exactly
- Service list with name, duration and price
- Pricing and deposit display
- Booking records, reference and slot rule
- Manage Booking reschedule and cancel
- Accepted palette and design tokens
- Owner day view

## Do not touch
- Anti-slop block and every ban in it
- Colour tokens not named in this delta
- Data schema and migrations unless named above
- Accepted recommendations listed in Keep exactly
- Stack choice and build commands
- Slot uniqueness rule and booking reference format

## Remove (delete these replaced lines, do not leave both)
- Separate service step and separate time step.
- Duplicate confirmation summary block.
- No existing booking field removed.
- Filler paragraphs in the app chrome.
- Repeated counts.

## Add
- Inline field errors on the Confirm step.
- Two-step progress label.
- Opt-in text reminder checkbox with consent copy.
- Reminder record with send_at and sent_at.
- Action-named buttons and recovery error copy.

## Acceptance checks
1. A client can pick a service and slot on one screen and confirm in step 2.
2. Empty name or phone shows an inline error naming the field and keeps typed input.
3. Confirm without the opt-in box creates no reminder.
4. With opt-in, one reminder row is created at starts_at minus 24h and Manage Booking shows reminder status.
5. Consent copy names STOP and the cost line is visible before confirm.
6. No filler paragraph remains in app chrome; every button label names its action.
7. Run npm run typecheck, npm test and npm run build. Each exits 0.
8. Take new screenshots at 1440 x 900 and 375 x 812 and score the visual rubric again. Fix deltas with a maximum of 3 visual passes.
9. Include Keep exactly items in the regression check and prove each one still works.

## Anti-slop block (still law)
Reference first, named source, adapt not clone identity or logos. Tokens are law: exact hex, type, radius, spacing. One focal point per screen, one accent, hierarchy before decoration. Real content and real data, no placeholders, no invented facts, stats, authors, or users. Plain labels, no technical jargon in front, no dot-separated clutter text, no tiny clutter labels, no ghost attractor copy, no Challenge or What I Built headings. No generic purple-blue gradients, no glassmorphism everywhere, no glow that hurts readability, no emoji icons, no default SaaS cards, no dense settings wall. Every screen has empty, loading, error, success states. Motion has intent, timings, reduced-motion behavior. Mobile 375, tablet 768, desktop 1440, keyboard and accessibility required. Screenshot at 375 and 1440, delta review maximum 3 passes. Acceptance commands and tests required. Loop-end checkpoint, report percentage, blocked, decision needed, then stop and wait.

## Checkpoint
Compare before and after screenshots at 1440 and 375 and state what changed in plain English. Report: files changed, commands with exit codes, acceptance checks pass or fail, visual rubric scores, final delta list, percentage before and after against the definition of done, blocked items, decision needed. Then stop and wait. Do not start extra scope. Do not compress this delta.

