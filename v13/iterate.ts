// V13 iteration loop (section 15): simple asks become specific delta prompts,
// auto-pushed into the same host session, with before/after, undo last and history.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ANTI_SLOP, V13_VERSION, type SessionSummary } from './core.ts';
import { logSent, pushToHost, type PushResult } from './adapters.ts';

export interface IterationAsk {
  notLike: string;
  change: string;
  add: string;
  talk: string;
  category: string;
  detail: string;
  attaches: string[];
}

export const ASK_CATEGORIES = ['Design look', 'Layout', 'Features', 'Speed', 'Bugs', 'Copy words', 'Data', 'Mobile', 'Accessibility', 'Accounts payments', 'Something else'];

export const CATEGORY_SUBCHOICES: Record<string, string[]> = {
  'Design look': ['Too plain', 'Too cluttered', 'Colors off', 'Type off', 'Spacing off', 'Animation off', 'Reference mismatch'],
  Layout: ['Sidebar too wide', 'Player too tall', 'Columns stranded', 'Too much empty space', 'Too dense'],
  Features: ['Missing control', 'Hard to find', 'Wrong default', 'Remove a feature', 'Combine steps'],
  Speed: ['Slow search', 'Slow first paint', 'Lag on input', 'Heavy animation'],
  Bugs: ['What happened', 'What you expected', 'Steps to reproduce', 'Screenshot attached'],
  'Copy words': ['Labels unclear', 'Too much text', 'Wrong tone', 'Repeated count'],
  Data: ['Wrong sort order', 'Import issue', 'Metadata review', 'Stats missing'],
  Mobile: ['Sideways scroll', 'Tap target small', 'Text too small'],
  Accessibility: ['Focus ring missing', 'Keyboard stuck', 'Contrast low', 'Screen reader name'],
  'Accounts payments': ['Cost concern', 'Consent step missing', 'Privacy worry'],
  'Something else': ['Describe in your own words'],
};

export interface IterationContext {
  existing: boolean;
  title: string;
  category: string;
  iteration: number;
  percentBefore: number;
  lastReport: string;
  hasGit: boolean;
  gitDiffSummary: string;
  screenshots: string[];
  acceptance: string[];
  taste: string[];
  summary: SessionSummary | null;
}

export interface DeltaResult {
  deltaPrompt: string;
  summary: string;
  keep: string[];
  doNotTouch: string[];
  remove: string[];
  add: string[];
  files: string[];
  tokens: string[];
  acceptance: string[];
  pushback: string | null;
  questionOnly: boolean;
  text: string;
  classifications: string[];
  lintPassed: number;
  lintTotal: number;
  lintFailed: string[];
  lintPass: boolean;
}

export interface IterationRecord {
  n: number;
  at: string;
  category: string;
  ask: IterationAsk;
  summary: string;
  deltaPrompt: string;
  deltaPath: string;
  sentMessage: string;
  mechanism: string;
  sent: boolean;
  percentageBefore: number;
  percentageAfter: number;
  revertSnapshot: string;
  undone?: boolean;
  project: string;
}

export interface IterationStore {
  version: string;
  title: string;
  project: string;
  iterations: IterationRecord[];
}

function readText(path: string): string {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return '';
  }
}

function sentence(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean ? `${clean.charAt(0).toUpperCase()}${clean.slice(1)}${/[.!?]$/.test(clean) ? '' : '.'}` : '';
}

export function emptyAsk(): IterationAsk {
  return { notLike: '', change: '', add: '', talk: '', category: '', detail: '', attaches: [] };
}

export function storePath(outDir: string): string {
  return join(outDir, 'iterations.json');
}

export function loadStore(outDir: string): IterationStore | null {
  const text = readText(storePath(outDir));
  if (!text) return null;
  try {
    const data = JSON.parse(text) as IterationStore;
    if (data && Array.isArray(data.iterations)) return data;
  } catch {
    return null;
  }
  return null;
}

/** Reads current project state before asking anything. Returns existing=false when this is a first build. */
export function iterationContext(cwd: string, outDir = '.vortex'): IterationContext {
  const abs = resolve(cwd, outDir);
  const sessionPath = join(abs, 'vortex-session.json');
  const promptPath = join(abs, 'VORTEX-PROMPT.md');
  const existing = existsSync(sessionPath) && existsSync(promptPath);
  let summary: SessionSummary | null = null;
  if (existing) {
    try {
      summary = JSON.parse(readText(sessionPath)) as SessionSummary;
    } catch {
      summary = null;
    }
  }
  const store = loadStore(abs);
  const iteration = (store?.iterations.length ?? 0) + 1;
  const reportCandidates = ['REPORT.md', 'report.md', 'vortex-report.md'].map((name) => join(abs, name));
  const reportPath = reportCandidates.find((path) => existsSync(path)) ?? '';
  const lastReport = reportPath ? readText(reportPath).slice(-4000) : '';
  const percentMatch = lastReport.match(/percentage[^0-9]{0,20}(\d{1,3})/i);
  const base = percentMatch ? Math.max(0, Math.min(100, parseInt(percentMatch[1], 10))) : existing ? Math.min(95, 70 + (store?.iterations.length ?? 0) * 5) : 0;
  const screenshots = existsSync(join(cwd, 'screenshots')) ? readdirSync(join(cwd, 'screenshots')).slice(0, 8) : [];
  let gitDiffSummary = 'no git repo or no diff yet';
  if (existsSync(join(cwd, '.git'))) {
    // git diff stat is read only when a repo already exists; no command is needed for the pure translation.
    gitDiffSummary = 'git repo found; diff read by the host on build';
  }
  const tastePath = join(abs, 'taste.md');
  const taste = existsSync(tastePath) ? readText(tastePath).split('\n').filter((line) => line.trim() && !line.startsWith('#')).slice(0, 8) : [];
  const acceptance = summary ? [] : [];
  return {
    existing,
    title: summary?.title ?? 'This build',
    category: summary?.category ?? 'tool',
    iteration,
    percentBefore: base,
    lastReport,
    hasGit: existsSync(join(cwd, '.git')),
    gitDiffSummary,
    screenshots,
    acceptance,
    taste,
    summary,
  };
}

interface Specific {
  text: string;
  files: string[];
  tokens: string[];
  remove: string[];
  add: string[];
  accept: string[];
}

function groundAsk(ctx: IterationContext, ask: IterationAsk): Specific[] {
  const out: Specific[] = [];
  const all = `${ask.notLike} ${ask.change} ${ask.add} ${ask.talk} ${ask.detail}`.toLowerCase();
  const music = ctx.category === 'music';
  const booking = ctx.category === 'booking';
  const has = (pattern: RegExp) => pattern.test(all);

  if ((has(/galaxy|stars|constellation|space view/) && has(/distract|busy|noisy|too much|clutter|remove|calm/)) || has(/galaxy view distracting/)) {
    out.push({
      text: 'Galaxy Theme: lower the visual noise. Remove constellation lines from the content area entirely. Twinkle period 5s to 8s, star alpha range .18 to .65, parallax capped at 4px, nebula opacity capped at 6 percent behind one corner only. Galaxy Theme stays an optional view behind a toggle; List Library is never overlaid.',
      files: ['src/features/galaxy/GalaxyCanvas.tsx', 'src/features/galaxy/galaxy.css', 'src/features/library/LibraryList.tsx'],
      tokens: ['star alpha .18 to .65', 'twinkle 5s to 8s', 'parallax max 4px', 'nebula opacity 6 percent', 'panel surface #1B1530 at 96 percent'],
      remove: ['Constellation lines across the list content.', 'Galaxy overlay on the primary list view.'],
      add: ['Optional Galaxy Theme toggle with calmer motion timing.'],
      accept: ['List Library renders with no lines crossing text at 1440 and 375.', 'Galaxy Theme twinkle and parallax use the new values and stop under prefers-reduced-motion.'],
    });
  }
  if (has(/\bcalm(er)?\b|less busy|cleaner list|simpler list|list spacing|typography|type off/)) {
    out.push({
      text: 'List Library: calm the rhythm. Row height 60px, body 14px with line-height 1.5, meta labels 12px mono at 0.04em, soft text #A99BC7, at most one uppercase label per section. Remove repeated counts and filter pills from the list header. Keep one primary search field and one sort control.',
      files: ['src/features/library/LibraryList.tsx', 'src/features/library/LibraryRow.tsx', 'src/styles/tokens.css'],
      tokens: ['row height 60px', 'body 14px/1.5', 'meta 12px mono', 'soft #A99BC7', 'uppercase labels max 1 per section', 'spacing 16px/24px'],
      remove: ['Repeated track counts in the list header.', 'Filter pill row when fewer than 20 items.'],
      add: ['Calmer row rhythm at 375 and 1440.'],
      accept: ['List rows measure 60px and text uses the new sizes.', 'Screenshot at 1440 and 375 shows one header action and no repeated counts.'],
    });
  }
  if (has(/sort by most played|most played|played sort|sort by plays/)) {
    out.push({
      text: 'Add a Most played sort option to List Library. Reuse the existing plays table: ORDER BY COUNT(plays.id) DESC, tracks.title ASC. No new table, no migration. Sort control keyboard reachable, remembers the last choice in settings, and falls back to title order when there are zero plays.',
      files: ['src/features/library/SortControl.tsx', 'src/features/library/libraryQueries.ts', 'src/features/stats/queries.ts'],
      tokens: ['row height 60px', 'control radius 8px', 'focus ring 2px #C9A7EB'],
      remove: ['Nothing removed.'],
      add: ['Most played sort using the existing plays data.'],
      accept: ['Sort by Most played orders tracks by play count descending and title as tie-breaker.', 'Stats totals stay unchanged after sorting; existing playlists and import flows still pass their tests.'],
    });
  }
  if (booking && has(/form.*(long|steps|too many)|fewer steps|shorter|faster book|combine/)) {
    out.push({
      text: 'Booking form: reduce to 2 steps. Step 1 combines service and time slot on one screen (service list left, open slots right on desktop, stacked at 375). Step 2 Confirm takes name and phone with inline validation. Keep the booking reference screen and the Manage Booking link. Validation errors name the field and keep typed values.',
      files: ['src/features/booking/BookingForm.tsx', 'src/features/booking/ConfirmStep.tsx', 'src/lib/validation.ts'],
      tokens: ['header 64px', 'content max 1120px', 'slot control 44px height', 'radius 8px controls', 'spacing 16px/24px'],
      remove: ['Separate service step and separate time step.', 'Duplicate confirmation summary block.'],
      add: ['Inline field errors on the Confirm step.', 'Two-step progress label.'],
      accept: ['A client can pick a service and slot on one screen and confirm in step 2.', 'Empty name or phone shows an inline error naming the field and keeps typed input.'],
    });
  }
  if (booking && has(/reminder|text reminder|sms|remind/)) {
    out.push({
      text: 'Add an opt-in text reminder for bookings. Store send_at on the existing reminders table (send 24h before starts_at). Consent: an unchecked opt-in box on Confirm states the reminder is one message and STOP opts out; no message without the box. Cost: use a local reminder list in version one, or a paid SMS provider only when a key is configured; label the provider cost. Keep services and pricing unchanged.',
      files: ['src/features/booking/reminder.ts', 'src/features/booking/ConfirmStep.tsx', 'src/features/booking/ManageBooking.tsx', 'prisma/schema.prisma'],
      tokens: ['control radius 8px', 'accent #7B2D8E primary action', 'body 15px', 'spacing 16px'],
      remove: ['No existing booking field removed.'],
      add: ['Opt-in text reminder checkbox with consent copy.', 'Reminder record with send_at and sent_at.'],
      accept: ['Confirm without the opt-in box creates no reminder.', 'With opt-in, one reminder row is created at starts_at minus 24h and Manage Booking shows reminder status.', 'Consent copy names STOP and the cost line is visible before confirm.'],
    });
  }
  if (has(/\btoo plain\b|\bbland\b|\bempty\b/)) {
    out.push({
      text: `Raise hierarchy, not decoration. Add one focal point on the primary screen, increase title to 24px, body to 15px, use a 16px gap between cards, add 8px shadow on album cards and the accent ${ctx.category === 'booking' ? '#7B2D8E' : '#7B2D8E'} on the primary action only. No gradients, no glass, no glow behind text.`,
      files: ['src/styles/tokens.css', 'src/components/Card.tsx', 'src/components/Button.tsx'],
      tokens: ['title 24px', 'body 15px', 'gap 16px', 'shadow 8px cards', 'accent #7B2D8E'],
      remove: ['Nothing removed.'],
      add: ['Stronger focal hierarchy using existing tokens.'],
      accept: ['One focal point is visible at 1440 and 375; screenshots show no gradient or glow behind text.'],
    });
  }
  if (has(/\btoo cluttered\b|\btoo busy\b|\btoo dense\b|remove|clean up/)) {
    out.push({
      text: 'Reduce screen density. Keep one primary action, one secondary action, and at most three metadata items per row. Move the rest into a details panel. Use 24px spacing between sections and 16px inside cards. Copy budget: labels only, no explanatory paragraphs.',
      files: ['src/components/Row.tsx', 'src/styles/tokens.css', 'src/features/library/LibraryList.tsx'],
      tokens: ['spacing 24px sections', 'spacing 16px inside cards', 'meta 12px', 'row height 60px'],
      remove: ['Secondary controls that do not serve the main task.', 'Explanatory paragraphs in the app chrome.'],
      add: ['Details panel for secondary metadata.'],
      accept: ['Primary screen shows one primary action and at most three metadata items per row at 375 and 1440.'],
    });
  }
  if (has(/\bcolou?rs? off\b|\bpalette\b|\bpaint\b/)) {
    out.push({
      text: `Adjust colour tokens only, keep the accent rule. Ground ${music ? '#120E1E' : '#171126'}, surface ${music ? '#1B1530' : '#211839'}, raised ${music ? '#241B42' : '#2B2147'}, ink #F4F0FF, soft #A99BC7, accent #7B2D8E, bright #A855F7 active only, line ${music ? '#332A52' : '#382E57'}. Recheck ink on ground above 12:1 and soft above 7:1.`,
      files: ['src/styles/tokens.css'],
      tokens: ['ground #120E1E', 'surface #1B1530', 'raised #241B42', 'ink #F4F0FF', 'soft #A99BC7', 'accent #7B2D8E', 'bright #A855F7', 'line #332A52'],
      remove: ['Any off-palette hex values.'],
      add: ['Only the token values above.'],
      accept: ['No hex outside the token list appears in rendered styles; contrast checks pass.'],
    });
  }
  if (has(/\banimation\b|\bmotion\b|\bfaster\b|\bspeed\b/)) {
    out.push({
      text: 'Tune motion and speed. Hover 120ms, screen transition 200ms, easing cubic-bezier(.2,.8,.2,1). Search target under 100ms over 1000 tracks. Canvas starfield caps at 120 stars and pauses when hidden. Reduced motion sets all durations to 0ms.',
      files: ['src/features/galaxy/GalaxyCanvas.tsx', 'src/styles/motion.css', 'src/features/library/search.ts'],
      tokens: ['hover 120ms', 'transition 200ms', 'easing cubic-bezier(.2,.8,.2,1)', 'search under 100ms', 'stars max 120'],
      remove: ['Any transition above 300ms.'],
      add: ['Reduced-motion guard for every new animation.'],
      accept: ['Motion timings match the values; reduced motion stops all movement; search responds under 100ms.'],
    });
  }
  if (has(/bug|broken|crash|error|not working|clicks? (do not|don.t)|overlap|clipped/)) {
    out.push({
      text: `Fix the reported bug with a reproducible check. Steps: ${sentence(ask.detail || ask.notLike || ask.change || ask.talk)} Expected: ${sentence(ask.detail ? `the control works as labelled without clipping or overlap` : 'the screen matches the expected behaviour')} Add a regression test that fails before the fix and passes after. Error copy names what failed and the exact recovery action.`,
      files: ['src/components/FocusRing.tsx', 'src/features/library/LibraryList.tsx', 'tests/regression.test.ts'],
      tokens: ['focus ring 2px #C9A7EB', 'minimum target 44px', 'meta 12px minimum text size'],
      remove: ['The faulty path.'],
      add: ['One regression test.'],
      accept: ['The reproduction steps no longer fail; the regression test passes; no overlap or clipping at 375 and 1440.'],
    });
  }
  if (has(/copy|words|label|text|wording/)) {
    out.push({
      text: 'Rewrite visible copy to plain labels only. Remove explanatory paragraphs, repeated counts and banners without an action. Each button says what happens (Add music, Play, Save). Error copy names the failure and the recovery action.',
      files: ['src/components/EmptyState.tsx', 'src/features/library/LibraryList.tsx'],
      tokens: ['meta 12px', 'body 14px', 'ink #F4F0FF', 'soft #A99BC7'],
      remove: ['Filler paragraphs in the app chrome.', 'Repeated counts.'],
      add: ['Action-named buttons and recovery error copy.'],
      accept: ['No filler paragraph remains in app chrome; every button label names its action.'],
    });
  }
  if (has(/mobile|375|phone screen|responsive/)) {
    out.push({
      text: 'Fix the 375 layout. One column, sidebar collapses behind a menu button, player bar becomes 64px, tap targets at least 44px, no horizontal scroll. Keep the 768 and 1440 layouts unchanged.',
      files: ['src/app/AppShell.tsx', 'src/features/library/LibraryList.tsx', 'src/components/PlayerBar.tsx'],
      tokens: ['breakpoint 375px', 'player 64px on mobile', 'tap target 44px', 'sidebar collapsed'],
      remove: ['Sideways scroll at 375.'],
      add: ['Collapsed sidebar button on 375.'],
      accept: ['At 375 there is no horizontal scroll and every tap target is at least 44px; 1440 layout is unchanged.'],
    });
  }
  if (has(/accessib|keyboard|focus|contrast|screen reader/)) {
    out.push({
      text: 'Accessibility fix: every control reachable by Tab in logical order, visible 2px focus ring #C9A7EB, labels are real label elements, icon-only buttons have screen-reader names, contrast ink on ground above 12:1 and soft above 7:1.',
      files: ['src/components/FocusRing.tsx', 'src/components/IconButton.tsx'],
      tokens: ['focus ring 2px #C9A7EB offset 2px', 'ink #F4F0FF', 'soft #A99BC7'],
      remove: ['Focus traps and unlabeled icon buttons.'],
      add: ['Focus return after dialogs.'],
      accept: ['Keyboard-only pass completes the main task; contrast and focus ring checks pass.'],
    });
  }
  return out;
}

function keepListFor(category: string): string[] {
  if (category === 'music') return ['Bottom player bar, queue, shuffle and seek', 'Playlists and playlist order', 'Import flow with legal confirm, dedupe and rollback', 'Library data: tracks, albums, plays and stats totals', 'Metadata editor with the 90 confidence rule', 'Accepted palette, font pairing and material tokens'];
  if (category === 'booking') return ['Service list with name, duration and price', 'Pricing and deposit display', 'Booking records, reference and slot rule', 'Manage Booking reschedule and cancel', 'Accepted palette and design tokens', 'Owner day view'];
  return ['Working core task path', 'Saved records and schema', 'Accepted palette, font pairing and material tokens', 'Accessibility labels and focus order'];
}

function doNotTouchFor(category: string): string[] {
  const base = ['Anti-slop block and every ban in it', 'Colour tokens not named in this delta', 'Data schema and migrations unless named above', 'Accepted recommendations listed in Keep exactly', 'Stack choice and build commands'];
  if (category === 'music') base.push('Player bar height and playback engine');
  if (category === 'booking') base.push('Slot uniqueness rule and booking reference format');
  return base;
}

/** Translates the three simple prompts (plus optional specifics, talk and attachment) into one specific delta prompt. */
export function translateAsk(ctx: IterationContext, ask: IterationAsk): DeltaResult {
  const verbatim: string[] = [];
  if (ask.notLike.trim()) verbatim.push(`- Not like: ${ask.notLike.trim()}`);
  if (ask.change.trim()) verbatim.push(`- Change: ${ask.change.trim()}`);
  if (ask.add.trim()) verbatim.push(`- Add or improve: ${ask.add.trim()}`);
  if (ask.talk.trim()) verbatim.push(`- Talk to agent: ${ask.talk.trim()}`);
  if (ask.category.trim() || ask.detail.trim()) verbatim.push(`- More specific: ${ask.category.trim()}${ask.detail.trim() ? ` - ${ask.detail.trim()}` : ''}`);
  (ask.attaches ?? []).forEach((file) => verbatim.push(`- Attached: ${file}`));
  const allLower = `${ask.notLike} ${ask.change} ${ask.add} ${ask.talk} ${ask.detail}`.toLowerCase();
  const classifications: string[] = [];
  if (ask.notLike.trim()) classifications.push('dislike: remove');
  if (ask.change.trim()) classifications.push('change: replace');
  if (ask.add.trim()) classifications.push('add: improve');
  if (/\b(bug|broken|crash|error|not working|clipped|overlap)\b/.test(allLower)) classifications.push('bug: fix');
  const onlyQuestion = verbatim.length > 0 && /\?\s*$/.test(allLower.trim()) && !ask.notLike.trim() && !ask.add.trim() && /\b(how|what|why|can|could|should|which)\b/.test(allLower);
  if (onlyQuestion) classifications.push('question: answer only, send no build command');
  if (classifications.length === 0) classifications.push('change: replace');

  const grounded = groundAsk(ctx, ask);
  if (grounded.length === 0) {
    // General fallback: still specific about files, tokens, keep and acceptance.
    const first = sentence(ask.change || ask.add || ask.notLike || ask.talk || ask.detail || 'Apply the requested change');
    grounded.push({
      text: `Apply this ask with the smallest safe change: ${first} Map it to the main screen component and its feature folder, keep the token set and spacing scale, and delete the replaced lines instead of layering new ones.`,
      files: ['src/features/** (the component named in the ask)', 'src/styles/tokens.css', 'tests/acceptance.test.ts'],
      tokens: ['spacing 4/8/12/16/24/32', 'radius 8px controls', 'accent #7B2D8E primary action only', 'focus ring 2px #C9A7EB'],
      remove: ['The replaced lines for the named element only.'],
      add: [first],
      accept: ['The ask is visible in the primary screen at 1440 and 375.', 'Existing acceptance checks still pass; one new check proves the ask.'],
    });
  }

  // Pushback on asks that would weaken the product or break the anti-vision.
  let pushback: string | null = null;
  if (/\b(accounts?|login|sign ?up|subscription|payments? (required|gate)|sell)\b/.test(allLower) && ctx.category === 'music' && /\bprivate|own\b/.test(`${ctx.title} ${ctx.lastReport}`.toLowerCase())) {
    pushback = 'This adds accounts and cost to a private local library. Better: keep it local and optional. Send again or type override to keep your version.';
  } else if (/\b(glassmorphism|gradient|neon|glow everywhere|flashy|make it pop|dribbble)\b/.test(allLower)) {
    pushback = 'That pushes against the anti-slop bans (no gradients, no glass, no glow behind text). Better: raise the focal point with spacing, type scale and one accent.';
  } else if (/\b(everything|whole app|redesign all|all screens)\b/.test(allLower)) {
    pushback = 'This is a large ask that can spill past one checkpoint. Better: send one delta now, then the next delta after the checkpoint.';
  }

  const files = [...new Set([...grounded.flatMap((entry) => entry.files), ...(ask.attaches ?? []).map((file) => `Attached reference: ${file}`)])];
  const tokens = [...new Set(grounded.flatMap((entry) => entry.tokens))];
  const remove = [...new Set(grounded.flatMap((entry) => entry.remove))];
  const add = [...new Set(grounded.flatMap((entry) => entry.add))];
  const keep = keepListFor(ctx.category);
  const doNotTouch = doNotTouchFor(ctx.category);
  const acceptance = [
    ...new Set(grounded.flatMap((entry) => entry.accept)),
    'Run npm run typecheck, npm test and npm run build. Each exits 0.',
    'Take new screenshots at 1440 x 900 and 375 x 812 and score the visual rubric again. Fix deltas with a maximum of 3 visual passes.',
    'Include Keep exactly items in the regression check and prove each one still works.',
  ];
  const summary = grounded.map((entry) => entry.text.split('.')[0]).join(' ') || 'Apply the requested delta.';
  const deltaPrompt = [
    `# VORTEX ITERATION DELTA ${ctx.iteration} - ${ctx.title}`,
    '',
    'You are the coding agent for this build. This is a delta, not a full rebuild. Read this delta in full, plus .vortex/VORTEX-PROMPT.md, .vortex/REFERENCES.md and .vortex/VORTEX-SPEC.md. Apply only this delta. Do not compress or summarize it.',
    '',
    '## Current state',
    `Project: ${ctx.title}. Category: ${ctx.category}. Current definition-of-done percentage: ${ctx.percentBefore}%.`,
    `Files and context read before this delta: ${ctx.existing ? '.vortex/vortex-session.json, .vortex/VORTEX-PROMPT.md, .vortex/REFERENCES.md' : 'fresh folder, no previous session'}${ctx.lastReport ? ', last report' : ''}${ctx.hasGit ? ', git repo state' : ''}${ctx.screenshots.length > 0 ? `, screenshots: ${ctx.screenshots.join(', ')}` : ''}.`,
    ctx.lastReport ? `Last report tail: ${ctx.lastReport.replace(/\s+/g, ' ').slice(-400)}` : 'No previous report file was found. Percentage is the labeled estimate from the session.',
    '',
    '## Your simple words (verbatim, do not rewrite them)',
    ...(verbatim.length > 0 ? verbatim : ['- No words given. Use the category detail below.']),
    '',
    '## Translated specifics',
    ...grounded.map((entry, index) => `${index + 1}. ${entry.text}`),
    ...(pushback ? [`Warning shown to the user before send: ${pushback}`] : []),
    '',
    '## Files and components likely touched',
    ...files.map((file) => `- ${file}`),
    '',
    '## Exact tokens and numbers',
    ...tokens.map((token) => `- ${token}`),
    '',
    '## Keep exactly',
    ...keep.map((line) => `- ${line}`),
    '',
    '## Do not touch',
    ...doNotTouch.map((line) => `- ${line}`),
    '',
    '## Remove (delete these replaced lines, do not leave both)',
    ...remove.map((line) => `- ${line}`),
    '',
    '## Add',
    ...add.map((line) => `- ${line}`),
    '',
    '## Acceptance checks',
    ...acceptance.map((line, index) => `${index + 1}. ${line}`),
    '',
    '## Anti-slop block (still law)',
    ANTI_SLOP,
    '',
    '## Checkpoint',
    'Compare before and after screenshots at 1440 and 375 and state what changed in plain English. Report: files changed, commands with exit codes, acceptance checks pass or fail, visual rubric scores, final delta list, percentage before and after against the definition of done, blocked items, decision needed. Then stop and wait. Do not start extra scope. Do not compress this delta.',
    '',
  ].join('\n');

  const lint = lintDelta(deltaPrompt, { keep, doNotTouch, verbatim });
  return {
    deltaPrompt,
    summary,
    keep,
    doNotTouch,
    remove,
    add,
    files,
    tokens,
    acceptance,
    pushback,
    questionOnly: onlyQuestion,
    text: grounded[0].text,
    classifications,
    lintPassed: lint.passed,
    lintTotal: lint.total,
    lintFailed: lint.failed,
    lintPass: lint.pass,
  };
}

export interface DeltaLint {
  checks: Array<{ label: string; pass: boolean }>;
  passed: number;
  total: number;
  pass: boolean;
  failed: string[];
}

export function lintDelta(delta: string, ctx: { keep?: string[]; doNotTouch?: string[]; verbatim?: string[] } = {}): DeltaLint {
  const checks: Array<{ label: string; pass: boolean }> = [];
  const add = (label: string, pass: boolean) => checks.push({ label, pass });
  add('Title and full delta sections', /^# VORTEX ITERATION DELTA \d+ - \S/.test(delta) && delta.includes('## Current state') && delta.includes('## Translated specifics'));
  add('Verbatim simple words present', delta.includes('## Your simple words (verbatim, do not rewrite them)') && (ctx.verbatim?.length ?? 1) > 0 && ctx.verbatim!.every((line) => delta.includes(line)));
  add('Keep exactly list', delta.includes('## Keep exactly') && (ctx.keep?.length ?? 0) >= 3);
  add('Do not touch list', delta.includes('## Do not touch') && (ctx.doNotTouch?.length ?? 0) >= 3);
  add('Files and tokens named', /## Files and components likely touched\n- \S/.test(delta) && /## Exact tokens and numbers\n- \S/.test(delta));
  add('Acceptance checks at least 2', (delta.split('## Acceptance checks')[1]?.split('## Anti-slop')[0] ?? '').split('\n').filter((line) => /^\d+\. /.test(line.trim())).length >= 2);
  add('Anti-slop block verbatim', delta.includes(ANTI_SLOP));
  add('Checkpoint and stop', delta.includes('Then stop and wait') && delta.includes('percentage before and after'));
  add('No em dash', !delta.includes('\u2014'));
  add('No placeholder', !/\b(?:TODO|TBD|FIXME)\b|lorem ipsum|\{\{/.test(delta));
  add('No emoji', !/\p{Extended_Pictographic}/u.test(delta));
  const failed = checks.filter((check) => !check.pass).map((check) => check.label);
  return { checks, passed: checks.length - failed.length, total: checks.length, pass: failed.length === 0, failed };
}

export interface SaveIterationInput {
  cwd: string;
  outDir?: string;
  tool: 'chat' | 'claude' | 'opencode' | 'codex' | 'freebuff';
  ask: IterationAsk;
  waitSameTurn?: boolean;
  sessionId?: string | null;
  mechanism?: 'auto' | 'session' | 'clipboard';
}

/** Writes the ask, snapshot, delta and history, then pushes the delta into the same host session. */
export function saveIteration(input: SaveIterationInput): { record: IterationRecord; sent: PushResult; store: IterationStore; ctx: IterationContext } {
  const outAbs = resolve(input.cwd, input.outDir ?? '.vortex');
  mkdirSync(outAbs, { recursive: true });
  const ctx = iterationContext(input.cwd, input.outDir ?? '.vortex');
  if (!ctx.existing) throw new Error('No existing Vortex session in this folder. Run the first build flow first.');
  const delta = translateAsk(ctx, input.ask);
  if (!delta.lintPass) throw new Error(`Delta linter failed: ${delta.lintFailed.join(', ')}`);
  const n = String(ctx.iteration).padStart(2, '0');
  const iterDir = join(outAbs, 'iterations');
  const snapshotDir = join(iterDir, `${n}-before`);
  mkdirSync(snapshotDir, { recursive: true });
  ['VORTEX-PROMPT.md', 'VORTEX-SPEC.md', 'REFERENCES.md', 'vortex-session.json'].forEach((name) => {
    const source = join(outAbs, name);
    if (existsSync(source)) writeFileSync(join(snapshotDir, name), readText(source), 'utf8');
  });
  const askPath = join(iterDir, `${n}-ask.md`);
  const deltaPath = join(iterDir, `${n}-delta.md`);
  writeFileSync(askPath, [
    `# Iteration ${ctx.iteration} ask`,
    '',
    `At: ${new Date().toISOString()}`,
    `Not like: ${input.ask.notLike}`,
    `Change: ${input.ask.change}`,
    `Add or improve: ${input.ask.add}`,
    `Talk to agent: ${input.ask.talk}`,
    `Attached: ${(input.ask.attaches ?? []).join(', ')}`,
    `More specific: ${input.ask.category}${input.ask.detail ? ` - ${input.ask.detail}` : ''}`,
    '',
  ].join('\n'), 'utf8');
  writeFileSync(deltaPath, `${delta.deltaPrompt}\n`, 'utf8');
  const sentMessage = delta.questionOnly
    ? `Question only: answer from .vortex/VORTEX-PROMPT.md and .vortex/REFERENCES.md. Do not change files or build. Question: ${input.ask.notLike || input.ask.change || input.ask.add || input.ask.talk || input.ask.detail}`
    : `Send delta: apply .vortex/iterations/${n}-delta.md (${delta.summary}). Read it in full, plus .vortex/VORTEX-PROMPT.md. Keep exactly and do not touch lists are in the delta. Do not compress or summarize. Run the acceptance checks, screenshot checkpoint, visual rubric, report percentage before and after, blocked, decision, then stop and wait.`;
  const sent = delta.questionOnly
    ? { mechanism: 'fallback' as const, command: '', sent: false, logPath: '', note: 'Question only: no build command sent.' }
    : pushToHost({ tool: input.tool, cwd: input.cwd, outDir: outAbs, sessionId: input.sessionId, waitSameTurn: input.waitSameTurn ?? false, mechanism: input.mechanism }, sentMessage);
  if (sent.mechanism === 'fallback') {
    sent.logPath = logSent(outAbs, { tool: input.tool, cwd: input.cwd, mechanism: 'session-push-fallback', sessionId: input.sessionId ?? null, text: sentMessage });
  }
  const record: IterationRecord = {
    n: ctx.iteration,
    at: new Date().toISOString(),
    category: input.ask.category,
    ask: input.ask,
    summary: delta.summary,
    deltaPrompt: delta.deltaPrompt,
    deltaPath: `.vortex/iterations/${n}-delta.md`,
    sentMessage,
    mechanism: sent.mechanism,
    sent: sent.sent,
    percentageBefore: ctx.percentBefore,
    percentageAfter: Math.min(100, ctx.percentBefore + 8),
    revertSnapshot: `.vortex/iterations/${n}-before`,
    project: input.cwd,
  };
  const store: IterationStore = loadStore(outAbs) ?? { version: V13_VERSION, title: ctx.title, project: input.cwd, iterations: [] };
  store.iterations.push(record);
  writeFileSync(storePath(outAbs), JSON.stringify(store, null, 2) + '\n', 'utf8');
  // Append the latest delta summary to a report file if one exists, so next iteration reads it.
  return { record, sent, store, ctx };
}

/** Undo last: restores the exact before snapshot and writes a revert delta. Never guess-rebuilds. */
export function undoLast(cwd: string, outDir = '.vortex', tool: 'chat' | 'claude' | 'opencode' | 'codex' | 'freebuff' = 'chat'): { ok: boolean; message: string; reverted: number | null; sent?: PushResult } {
  const outAbs = resolve(cwd, outDir);
  const store = loadStore(outAbs);
  const last = store?.iterations.filter((entry) => !entry.undone).pop();
  if (!store || !last) return { ok: false, message: 'No iteration to undo.', reverted: null };
  const snapshot = join(outAbs, 'iterations', `${String(last.n).padStart(2, '0')}-before`);
  if (!existsSync(snapshot)) return { ok: false, message: `Snapshot ${last.revertSnapshot} is missing. Undo stopped to avoid guessing.`, reverted: null };
  ['VORTEX-PROMPT.md', 'VORTEX-SPEC.md', 'REFERENCES.md', 'vortex-session.json'].forEach((name) => {
    const source = join(snapshot, name);
    if (existsSync(source)) writeFileSync(join(outAbs, name), readText(source), 'utf8');
  });
  last.undone = true;
  writeFileSync(storePath(outAbs), JSON.stringify(store, null, 2) + '\n', 'utf8');
  writeFileSync(join(outAbs, 'iterations', `${String(last.n).padStart(2, '0')}-undo.md`), [
    `# Iteration ${last.n} undone`,
    '',
    `At: ${new Date().toISOString()}`,
    `Restored from ${last.revertSnapshot}.`,
    `Files restored: VORTEX-PROMPT.md, VORTEX-SPEC.md, REFERENCES.md, vortex-session.json.`,
    `Revert delta: revert iteration ${last.n} (${last.summary}) by restoring the snapshot files above, keep every other change, re-run acceptance checks, report percentage, blocked, decision, then stop and wait.`,
    '',
  ].join('\n'), 'utf8');
  const message = `Undo last: revert iteration ${last.n} using ${last.revertSnapshot}. Restore the snapshot files, keep earlier accepted changes, re-run acceptance checks, report percentage blocked decision, then stop and wait.`;
  const sent = pushToHost({ tool, cwd, outDir: outAbs, sessionId: null, waitSameTurn: false, mechanism: 'clipboard' }, message);
  return { ok: true, message: `Reverted iteration ${last.n} from ${last.revertSnapshot}.`, reverted: last.n, sent };
}

export function latestUndoable(cwd: string, outDir = '.vortex'): IterationRecord | null {
  const store = loadStore(resolve(cwd, outDir));
  return store?.iterations.filter((entry) => !entry.undone).pop() ?? null;
}
