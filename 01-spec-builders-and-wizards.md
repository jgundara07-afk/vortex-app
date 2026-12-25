# 01 — Guided spec builders and onboarding wizards

Checked 2026-12-23. Notes only; no vendor assets copied.

---

## GitHub Spec Kit

- **Source:** https://github.github.com/spec-kit/quickstart.html
- **What it is:** A spec-driven workflow for coding agents. Commands run in order: constitution, specify, clarify, plan, tasks. `/speckit-specify` writes the feature spec from a natural-language description, focused on the what and the why, not the tech stack. `/speckit-clarify` asks targeted questions about anything underspecified and folds the answers back into the spec before planning.
- **What we took:**
  - One clarify pass that finds gaps before any build work starts.
  - "What and why, not tech" as the rule for every wizard question.
  - Gaps go back into the same spec; they are not a separate document.
- **What we rejected:**
  - Slash commands and developer terms. Our user has no coding background.
  - A command-line first flow.
- **Used in Vortex:** The plain-English wizard questions (no stack questions) and the Checks helper, which tests the plan against the answers and sends one gap back to the Screens helper before the spec is marked done.

---

## Typeform onboarding and question screens

- **Source:** https://screenrove.com/typeform/flows , https://screenrove.com/blog/typeform-onboarding-flow
- **What it is:** Typeform's setup and question screens show one question per screen with large question text, answer choices as cards, a thin progress bar and a three-stage header.
- **What we took:**
  - One decision per screen.
  - Choices as large clickable cards or rows, not tiny controls.
  - A thin progress rule at the top of the screen.
- **What we rejected:**
  - Lettered A/B/C quiz styling.
  - Playful cheerleading tone.
- **Used in Vortex:** The Design reference step (four clickable cards with mini previews) and the Must-haves, Never and House rules steps (selectable rows). The progress rule sits under the top bar on every screen.

---

## Linear onboarding

- **Source:** https://useronboarding.academy/onboarding-teardowns/linear , https://gosu.team/ux-inspiration/linear-onboarding
- **What it is:** A short setup flow with progress dots. Each setup screen can be skipped. The teardown notes that "Continue looks like text" is a weak affordance, and that Linear teaches the Cmd+K command menu during onboarding.
- **What we took:**
  - Visible step progress.
  - One short benefit line per screen instead of a paragraph.
  - The primary action must look like a button, not a text link.
- **What we rejected:**
  - Keyboard-shortcut lessons inside setup.
  - Skip on every step. Our answers are needed to write the spec.
  - A dark near-black base.
- **Used in Vortex:** The top bar ("Step 3 of 9" plus progress rule), the single helper line under each question, and a solid primary button on every wizard step. The base look is the Tyrian purple field, not near-black.

---

## Government of Alberta Design System — Question page

- **Source:** https://design.alberta.ca/examples/question-page/
- **What it is:** A design-system pattern for multi-step forms. The default variant asks one question at a time: lead with a clear plain-language question in a large label size, add help text when the question could be ambiguous, pair a primary action button with a back link, show "Question X of Y" progress, and keep the section title subdued.
- **What we took:**
  - The question is the biggest text on the screen.
  - Helper text only where it helps.
  - A labelled count ("Step X of Y").
  - One primary button plus a back link.
  - A subdued section label above the question.
- **What we rejected:**
  - Multi-field grouped government forms.
- **Used in Vortex:** The wizard layout for all nine steps: mono step label, large serif question, one helper line, answer area, Back link and one primary button. The step rail repeats the step names.

---

## Screenrove onboarding research

- **Source:** https://screenrove.com/blog/onboarding-flow-best-practices
- **What it is:** A survey of onboarding progress patterns: time and step estimates up front (Postman shows "1 min" and "2 steps"), labelled counts ("Step 1 of 8"), unlabelled bars and dots, and adaptive progress. It notes that "Step 1 of 8" is honest but can announce a long road, and that adaptive progress (Deepnote drops a step after one answer) changes the count mid-flow.
- **What we took:**
  - A labelled step count.
  - No time promise we cannot measure.
  - A fixed step count that does not change while the user answers.
- **What we rejected:**
  - Unlabelled bars and dots.
  - Adaptive progress that changes mid-flow.
- **Used in Vortex:** The wizard always shows nine fixed steps ("Step 1 of 9" to "Step 9 of 9") and never shows a minutes estimate. The loop screen shows a percent that only moves forward.

---

## Working Backwards PR/FAQ

- **Source:** https://workingbackwards.com/resources/working-backwards-pr-faq
- **What it is:** A planning method that starts from a press release written from the customer's view, plus an FAQ, to force specificity about the problem and the proposed solution.
- **What we took:**
  - "Done looks like" is written as an outcome a customer could see.
  - Plain, FAQ-style sentences instead of internal shorthand.
- **What we rejected:**
  - Corporate memo format.
  - Internal jargon.
- **Used in Vortex:** The "Done looks like" step and the matching checklist item written by the Checks helper.
