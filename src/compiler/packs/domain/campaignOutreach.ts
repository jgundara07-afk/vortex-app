// campaign-outreach domain pack, version 1. A campaign desk for individual cold outreach:
// campaign board, next-action queue, sourced prospect research, exact-draft approval,
// follow-up planning with stop rules, local import/export and site/person dedupe.
// Source: vault notes (Avalanche Positioning, Writer Skill, Four Agent Framework, Winter 2027
// GTM Outreach Pilot, Cold Outreach Engine, Winter GTM strategy). The gtm-outreach folder was
// NOT reachable in this environment; its file names and flow come from the user's description
// and every detail tied to it is labelled an assumption in the architecture.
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
  StateMachineSpec,
  SystemSpec,
} from '../../types.ts';
import { node, titleCase, type NodeDraft, type PackContext } from './common.ts';

export const PACK_ID = 'campaign-outreach';
export const PACK_VERSION = 1;

const STATES = ['empty', 'loading', 'error', 'success'];

export function campaignScreens(): ScreenSpec[] {
  return [
    {
      id: 'campaign-board',
      name: 'Campaign board',
      purpose: 'Show every outreach campaign on one board with status columns and a detail panel. Each campaign card shows its goal, audience, offer, target count, replies and the next due action.',
      primaryAction: 'Select a campaign or move it to its next status.',
      states: STATES,
      behavior: 'Campaigns are isolated by organisation, sending account, approved claims and exclusions. Status filtering and campaign select work with the keyboard; no invented metrics appear.',
    },
    {
      id: 'next-action-queue',
      name: 'Next-action queue',
      purpose: 'List the next human action across all campaigns in due order: research a prospect, review a draft, send an approved note, log an outcome, or plan a follow-up.',
      primaryAction: 'Check off the next action or open the prospect it belongs to.',
      states: STATES,
      behavior: 'Checking an action writes a dated audit entry and computes the next action. No message is ever sent from this screen; a send action only copies the approved text or opens the chosen mail tool for the person to send.',
    },
    {
      id: 'campaign-detail',
      name: 'Campaign detail and plan',
      purpose: 'Show one campaign: goal, one ask, offer, proof points, voice profile, approved claims, exclusions, sending account and sequence steps.',
      primaryAction: 'Edit the campaign plan or add a researched prospect.',
      states: STATES,
      behavior: 'Editing a campaign plan never rewrites approved drafts silently; drafts whose campaign claims changed get marked for re-review.',
    },
    {
      id: 'prospect-research',
      name: 'Prospect and research brief',
      purpose: 'Keep one company and person record with sourced facts, source links and dates, unknowns, contact route confidence, duplicate warning and a bounded deliverable idea.',
      primaryAction: 'Save a sourced research brief or mark a missing fact as unknown.',
      states: STATES,
      behavior: 'Every personalization detail needs a source link or an explicit unknown. A duplicate site or duplicate person opens a warning instead of adding a second queue row.',
    },
    {
      id: 'draft-approval',
      name: 'Draft review and approval',
      purpose: 'Show the exact draft, its voice profile, recipient context, word count, one ask, anti-slop warnings and the approve action.',
      primaryAction: 'Approve the exact text for the send queue or send it back for changes.',
      states: STATES,
      behavior: 'Approval stores a hash of the exact text. Editing after approval clears approval; a draft without a current approval cannot enter the send queue.',
    },
    {
      id: 'follow-up-planner',
      name: 'Follow-up planner',
      purpose: 'Plan and show due follow-ups by campaign with the next touch date, touch count, stop conditions and reply status.',
      primaryAction: 'Schedule, mark sent, or close a follow-up.',
      states: STATES,
      behavior: 'Follow-up cadence is 4 to 5 business days, with at most 3 touches per prospect. A reply, opt-out, bounce or suppression stops every later touch.',
    },
    {
      id: 'import-outbox',
      name: 'Import lists and drafts',
      purpose: 'Import local company rows, research files and hand-edited drafts, preview duplicate site and duplicate person skips, then write the queue as CSV and Markdown.',
      primaryAction: 'Preview the deduped queue and write queue.csv and queue.md.',
      states: STATES,
      behavior: 'A duplicate site/domain or duplicate person is skipped and listed with the reason; it is never silently merged. A hand-edited outbox draft wins over a generated draft and is labelled so.',
    },
    {
      id: 'replies-outcomes',
      name: 'Replies and outcomes',
      purpose: 'Record replies, bounces, opt-outs, meetings and opportunities against a prospect and campaign, and keep the suppression list.',
      primaryAction: 'Log a reply or outcome and stop follow-ups where required.',
      states: STATES,
      behavior: 'No reply is never shown as a rejection. An opt-out or hard bounce adds a suppression entry immediately and blocks every queued send or follow-up for that address, domain or person.',
    },
  ];
}

export function campaignEntities(): EntitySpec[] {
  const f = (name: string, type: string, ...rules: string[]) => ({ name, type, rules });
  return [
    {
      name: 'Campaign',
      fields: [
        f('id', 'string', 'unique'),
        f('name', 'string', 'required, max 100 chars'),
        f('goal', 'string', 'required'),
        f('offer', 'string', 'one clear ask'),
        f('audience', 'string', 'required'),
        f('status', '"draft"|"researching"|"ready_for_review"|"active"|"follow_up_due"|"paused"|"done"'),
        f('voiceProfile', '"formal"|"cold"|"peer"|"follow_up"'),
        f('organisation', 'string', 'campaign isolation boundary'),
        f('sendingAccount', 'string', 'manual send identity'),
        f('approvedClaims', 'string[]', 'only claims with a source or user confirmation'),
        f('exclusions', 'string[]', 'topics and companies never mentioned'),
        f('createdAt', 'string', 'ISO timestamp'),
        f('updatedAt', 'string', 'ISO timestamp'),
      ],
      relationships: ['has many Prospect', 'has many Draft', 'has many NextAction'],
    },
    {
      name: 'Prospect',
      fields: [
        f('id', 'string', 'unique'),
        f('campaignId', 'string', 'required, foreign key Campaign'),
        f('companyName', 'string', 'required'),
        f('site', 'string', 'normalized domain key'),
        f('personName', 'string', 'required'),
        f('personKey', 'string', 'normalized person key: verified email or name plus company'),
        f('email', 'string?', 'only when verified from an official source'),
        f('role', 'string', 'target person role'),
        f('routeConfidence', '"high"|"medium"|"low"|"none"'),
        f('researchBriefId', 'string?', 'foreign key ResearchBrief'),
        f('status', '"new"|"researching"|"ready"|"queued"|"sent"|"replied"|"follow_up_due"|"closed"|"suppressed"'),
        f('duplicateOf', 'string?', 'prospect id when a duplicate site or person was matched'),
        f('lastTouchAt', 'string?', 'ISO timestamp'),
        f('nextActionAt', 'string?', 'ISO timestamp'),
      ],
      relationships: ['belongs to Campaign', 'has one ResearchBrief', 'has many Draft', 'has many FollowUp'],
    },
    {
      name: 'ResearchBrief',
      fields: [
        f('id', 'string', 'unique'),
        f('prospectId', 'string', 'required, one brief per prospect'),
        f('slug', 'string', 'lowercase filename stem for research/<slug>.json'),
        f('sources', 'Array<{url: string, retrievedAt: string, quote: string}>', 'every non-unknown fact cites one'),
        f('verifiedFacts', 'string[]', 'quoted or paraphrased from a source'),
        f('unknowns', 'string[]', 'missing facts stay visible, never guessed'),
        f('hook', 'string', 'one relevant observation with a source'),
        f('fitReason', 'string', 'why this person and campaign match'),
        f('deliverableIdea', 'string?', 'small bounded artifact when the campaign offers one'),
        f('updatedAt', 'string', 'ISO timestamp'),
      ],
      relationships: ['belongs to Prospect', 'cites Source records'],
    },
    {
      name: 'Draft',
      fields: [
        f('id', 'string', 'unique'),
        f('prospectId', 'string', 'required'),
        f('campaignId', 'string', 'required'),
        f('voiceProfile', '"formal"|"cold"|"peer"|"follow_up"'),
        f('text', 'string', 'the exact message body'),
        f('wordCount', 'integer', 'cold target 90 to 130 words unless profile says longer'),
        f('oneAsk', 'string', 'one clear ask'),
        f('status', '"generated"|"edited"|"approved"|"sent"|"rejected"'),
        f('approvedTextHash', 'string?', 'SHA-256 of exact approved text and subject'),
        f('editedInOutbox', 'boolean', 'hand-edited draft from state/outbox.json'),
        f('updatedAt', 'string', 'ISO timestamp'),
      ],
      relationships: ['belongs to Prospect', 'belongs to Campaign', 'has many FollowUp touch references'],
    },
    {
      name: 'NextAction',
      fields: [
        f('id', 'string', 'unique'),
        f('campaignId', 'string', 'required'),
        f('prospectId', 'string?', 'required except campaign-level actions'),
        f('kind', '"research"|"review_draft"|"send"|"follow_up"|"log_outcome"|"update_brief"'),
        f('title', 'string', 'required, plain words'),
        f('dueAt', 'string', 'ISO timestamp'),
        f('status', '"open"|"done"|"skipped"|"blocked"'),
        f('blockedReason', 'string?', 'required when status is blocked'),
        f('createdAt', 'string', 'ISO timestamp'),
        f('completedAt', 'string?', 'ISO timestamp'),
      ],
      relationships: ['belongs to Campaign', 'belongs to Prospect', 'supports one Draft or FollowUp'],
    },
    {
      name: 'FollowUp',
      fields: [
        f('id', 'string', 'unique'),
        f('prospectId', 'string', 'required'),
        f('campaignId', 'string', 'required'),
        f('touchNumber', '1|2|3', 'never above 3'),
        f('dueAt', 'string', '4 to 5 business days after the prior touch'),
        f('status', '"scheduled"|"due"|"sent"|"stopped"'),
        f('stopReason', '"reply"|"opt_out"|"bounce"|"suppressed"|"max_touches"|"closed"|null'),
      ],
      relationships: ['belongs to Prospect', 'belongs to Campaign'],
    },
    {
      name: 'Outcome',
      fields: [
        f('id', 'string', 'unique'),
        f('prospectId', 'string', 'required'),
        f('campaignId', 'string', 'required'),
        f('kind', '"reply"|"bounce"|"opt_out"|"meeting"|"opportunity"|"not_now"|"no_response"'),
        f('note', 'string', 'factual note, no inferred sentiment'),
        f('occurredAt', 'string', 'ISO timestamp'),
        f('sourceQuote', 'string?', 'optional exact reply excerpt'),
      ],
      relationships: ['belongs to Prospect', 'belongs to Campaign', 'may create Suppression'],
    },
    {
      name: 'Suppression',
      fields: [
        f('id', 'string', 'unique'),
        f('kind', '"email"|"domain"|"person"|"site"'),
        f('valueNormalized', 'string', 'lowercase trimmed key used by the queue gate'),
        f('reason', '"opt_out"|"hard_bounce"|"manual"'),
        f('createdAt', 'string', 'ISO timestamp'),
      ],
      relationships: ['blocks Prospect, Draft send actions and FollowUp actions'],
    },
  ];
}

export function campaignSystems(): SystemSpec[] {
  return [
    {
      id: 'dedupe-guard',
      name: 'Site and person dedupe guard',
      responsibility: 'Normalize company site domains and person keys, check every import and manual add against existing prospects, skip exact duplicates and return the reason. Never silently merge two different people or companies.',
      inputs: ['import rows', 'existing Prospect list'],
      outputs: ['accepted prospects', 'skipped duplicate rows with reason'],
    },
    {
      id: 'queue-builder',
      name: 'Import and queue builder',
      responsibility: 'Read local companies.csv, research/<slug>.json and state/outbox.json, attach sourced research, let hand-edited outbox drafts win, then write deterministic out/queue.csv and out/queue.md.',
      inputs: ['companies.csv', 'research/<slug>.json', 'state/outbox.json'],
      outputs: ['queue.csv', 'queue.md', 'skip report'],
    },
    {
      id: 'approval-gate',
      name: 'Exact-draft approval gate',
      responsibility: 'Hash the exact subject and body on approval; block the send queue when the hash is missing or stale; clear approval when the text changes. Sending stays a manual human action.',
      inputs: ['Draft', 'approval click'],
      outputs: ['approvedTextHash', 'send-queue eligibility', 'audit entry'],
    },
    {
      id: 'follow-up-planner',
      name: 'Follow-up and suppression planner',
      responsibility: 'Create the next follow-up 4 to 5 business days after a touch, cap at 3 touches, and stop every later action when a reply, opt-out, bounce or suppression hits.',
      inputs: ['touch log', 'Outcome', 'Suppression'],
      outputs: ['NextAction with due date', 'FollowUp status', 'stopped follow-ups'],
    },
    {
      id: 'outcome-tracker',
      name: 'Outcome and reply tracker',
      responsibility: 'Record replies, bounces, opt-outs, meetings, opportunities and not-now outcomes against the prospect and campaign; no reply stays unknown. Update suppression and campaign totals from recorded events only.',
      inputs: ['Outcome entry', 'current campaign status'],
      outputs: ['updated Prospect status', 'campaign totals', 'suppression entries'],
    },
  ];
}

export function campaignAlgorithms(): ArchitectureGraph['algorithms'] {
  return [
    {
      id: 'dedupe-key',
      rule: 'Normalize a site key by lowercasing the host, removing scheme, leading www and trailing slash or path. Normalize a person key by verified lowercase email when present, else lowercase trimmed person name plus company site key. Skip a row when either key already exists in the same campaign or in the suppression list; list the skip reason instead of merging silently.',
      formula: 'siteKey = host(stripScheme(lower(site))).replace(/^www\\./, ""); personKey = verifiedEmail ? lower(email) : lower(name) + "@" + siteKey; skip if siteKey in existingSites || personKey in existingPersons || suppressed(siteKey, personKey)',
    },
    {
      id: 'outbox-override',
      rule: 'When state/outbox.json contains a hand-edited draft for a prospect slug or person key, it wins over the generated draft. Mark editedInOutbox true and clear any old approval hash because the text changed.',
      formula: 'if outbox[key] exists: draft.text = outbox[key].text; draft.editedInOutbox = true; draft.approvedTextHash = null; draft.status = "edited"',
    },
    {
      id: 'follow-up-cadence',
      rule: 'Schedule the first follow-up 4 business days after a sent draft, later touches 5 business days apart, at most 3 touches total. Stop all follow-ups when the prospect replied, opted out, bounced, is suppressed or closed.',
      formula: 'nextDue = addBusinessDays(lastTouchAt, touchNumber === 1 ? 4 : 5); if touchNumber >= 3 || hasStop(prospect) then status = stopped; stopReason = reply|opt_out|bounce|suppressed|max_touches|closed',
    },
    {
      id: 'approval-hash',
      rule: 'Approval is valid only when SHA-256 of the exact subject, line break and body equals approvedTextHash. Editing the draft clears the hash and blocks queueing. The send action never fires automatically.',
      formula: 'approved = approvedTextHash === sha256(subject + "\\n" + body); queueAllowed = approved && !suppressed(prospect) && researchBrief.unknowns has no unsourced personalization; edit => approvedTextHash = null',
    },
  ];
}

export function campaignStateMachines(): StateMachineSpec[] {
  return [
    {
      id: 'campaign-prospect',
      states: ['draft', 'researching', 'ready_for_review', 'active', 'follow_up_due', 'replied', 'closed', 'paused', 'suppressed'],
      transitions: [
        'draft -> researching (first prospect added)',
        'researching -> ready_for_review (sourced brief and draft ready)',
        'ready_for_review -> active (draft approved and marked sent by a human)',
        'active -> follow_up_due (follow-up due date reached with no stop condition)',
        'active -> replied (reply logged)',
        'follow_up_due -> replied (reply logged)',
        'follow_up_due -> active (follow-up marked sent under the touch cap)',
        'paused -> active (person resumes)',
        'any -> closed (person closes or max touches reached)',
        'any -> suppressed (opt-out, hard bounce or suppression entry)',
      ],
    },
    {
      id: 'draft-followup',
      states: ['generated', 'edited', 'approved', 'sent', 'rejected', 'stopped'],
      transitions: [
        'generated -> edited (human edits text or outbox draft overrides)',
        'edited -> approved (exact text hash stored)',
        'approved -> edited (any edit clears approval hash)',
        'approved -> sent (human marks sent manually)',
        'approved -> rejected (human rejects)',
        'sent -> stopped (reply, opt-out, bounce, suppression or touch cap)',
      ],
    },
  ];
}

export function campaignScreensAndScope(ctx: PackContext, idea: string): { architecture: ArchitectureGraph; draftNodes: DecisionNode[] } {
  const displayName = ctx.workingTitle || titleCase(idea.split(/\s+/).slice(0, 4).join(' '));
  const screens = campaignScreens();
  const entities = campaignEntities();
  const systems = campaignSystems();
  const algorithms = campaignAlgorithms();
  const stateMachines = campaignStateMachines();

  const stackChoices: StackChoice[] = [
    { name: 'React 19 + TypeScript 5 strict + Vite 6', job: 'local campaign desk shell and static build', why: 'One static browser prototype with no backend, accounts or external trackers.', licence: 'MIT', rejected: ['Next.js server rendering', 'hosted CRM backend', 'native mobile app'], revisit: 'Revisit only if a team server or email provider is explicitly requested.' },
    { name: 'Zustand 5', job: 'UI and local data state', why: 'Small typed store for campaigns, queue, drafts and filters; all writes go through pure helpers.', licence: 'MIT', rejected: ['Redux Toolkit'], revisit: 'None for version one.' },
    { name: 'IndexedDB through a typed wrapper; JSON and CSV import/export for portable files', job: 'persistence and folder handoff', why: 'Saves locally without an account and still reads or writes the queue files the person already uses.', licence: 'MIT', rejected: ['remote database', 'cloud sync', 'automatic email sending'], revisit: 'Revisit if the person asks for a shared team workspace.' },
    { name: 'Vitest + Playwright', job: 'tests', why: 'Unit tests for dedupe, approval hash, follow-up cadence and browser flows at 1440 and 375.', licence: 'MIT', rejected: ['Jest', 'Cypress'], revisit: 'None for version one.' },
    { name: 'CSS variables and plain CSS modules', job: 'styling', why: 'The style pack tokens stay visible; solid blocks and clear boundaries need no UI kit.', licence: 'MIT', rejected: ['Tailwind default', 'UI kit'], revisit: 'None for version one.' },
  ];

  const commands = [
    { command: 'npm install', expected: 'Installs pinned dependencies, exit 0.' },
    { command: 'npm run typecheck', expected: 'TypeScript strict check passes with no errors.' },
    { command: 'npm test', expected: 'Vitest passes dedupe, approval, follow-up, import/export and layout checks.' },
    { command: 'npm run build', expected: 'Produces dist/ static output, exit 0, bundle printed.' },
    { command: 'node scripts/check-queue.mjs', expected: 'Prints PASS and the queue, skip and suppression counts for the sample folder.' },
  ];

  const files: FileSpec[] = [
    { path: 'index.html', responsibility: 'Static entry document.' },
    { path: 'package.json', responsibility: 'Pinned versions and scripts: dev, test, build, preview, typecheck.' },
    { path: 'vite.config.ts', responsibility: 'Static build and React plugin.' },
    { path: 'src/main.tsx', responsibility: 'React root.' },
    { path: 'src/App.tsx', responsibility: 'One shell switching the eight campaign screens.' },
    { path: 'src/styles/tokens.css', responsibility: 'Colour, type, spacing, border and motion tokens.' },
    { path: 'src/styles/app.css', responsibility: 'Shared layout, solid blocks and responsive rules.' },
    { path: 'src/store/campaignStore.ts', responsibility: 'Zustand store: campaigns, prospects, drafts, actions, outcomes and suppression.' },
    { path: 'src/lib/data.ts', responsibility: 'IndexedDB wrapper, schema version, JSON backup/restore and recovery.' },
    { path: 'src/lib/dedupe.ts', responsibility: 'Site key and person key normalization, duplicate detection and skip reasons.' },
    { path: 'src/lib/gtmImport.ts', responsibility: 'Parse local companies.csv, research/<slug>.json and state/outbox.json with validation.' },
    { path: 'src/lib/queueExport.ts', responsibility: 'Write deterministic queue.csv and queue.md plus the skip report.' },
    { path: 'src/lib/approval.ts', responsibility: 'Hash exact approved draft text, clear approval on edits, check send-queue eligibility.' },
    { path: 'src/lib/followUp.ts', responsibility: 'Cadence dates, touch cap and stop conditions for reply, opt-out, bounce and suppression.' },
    { path: 'src/screens/CampaignBoard.tsx', responsibility: 'Campaign board with status columns and detail panel.' },
    { path: 'src/screens/NextActionQueue.tsx', responsibility: 'Ordered next-action queue with check-off and next-step planning.' },
    { path: 'src/screens/CampaignDetail.tsx', responsibility: 'Campaign goal, offer, voice profile, approved claims and exclusions.' },
    { path: 'src/screens/ProspectResearch.tsx', responsibility: 'Company/person record and sourced research brief.' },
    { path: 'src/screens/DraftApproval.tsx', responsibility: 'Exact draft view, anti-slop hints, approval hash and send queue gate.' },
    { path: 'src/screens/FollowUpPlanner.tsx', responsibility: 'Due follow-ups, touch counts and stop rules.' },
    { path: 'src/screens/ImportOutbox.tsx', responsibility: 'Import local files, preview skips and export queue.csv and queue.md.' },
    { path: 'src/screens/RepliesOutcomes.tsx', responsibility: 'Log replies and outcomes; manage suppression list.' },
    { path: 'scripts/check-queue.mjs', responsibility: 'Node check for dedupe, approval hash, follow-up stop rule and queue export.' },
    { path: 'tests/queue.test.ts', responsibility: 'Unit tests for dedupe, cadence, approval hash and export.' },
    { path: 'tests/e2e/app.spec.ts', responsibility: 'Playwright flows and 1440/375 screenshots.' },
  ];

  const edgeCases: EdgeCaseSpec[] = [
    { id: 'duplicate-site', title: 'Duplicate company site in import', detail: 'Two rows share one normalized domain; the second row is skipped with reason duplicate site and is listed in the skip report, never merged into the first person.', test: 'Import with two rows for the same host yields one prospect and one duplicate-site skip.' },
    { id: 'duplicate-person', title: 'Duplicate person across rows or campaigns', detail: 'A verified email or normalized name plus company matches an existing person key; the second row is skipped with reason duplicate person and the existing history stays intact.', test: 'Import two rows with the same verified email yields one prospect and one duplicate-person skip.' },
    { id: 'outbox-override', title: 'Hand-edited outbox draft', detail: 'state/outbox.json holds an edited draft for a prospect; it wins over the generated draft, is marked hand-edited and clears any earlier approval hash.', test: 'Outbox text appears in queue output and approvedTextHash is empty until re-approved.' },
    { id: 'missing-research', title: 'Missing or empty research file', detail: 'A company row without research/<slug>.json stays in the queue as needing research; unknowns stay visible and no personalization is invented.', test: 'Row without research file gets an update_brief action and empty verified facts.' },
    { id: 'reply-after-followup', title: 'Reply arrives after a follow-up was queued', detail: 'Logging a reply marks every scheduled follow-up for that prospect stopped with reason reply and removes future follow-up actions from the queue.', test: 'Queued follow-up stops and no later follow-up action appears after reply.' },
    { id: 'third-touch', title: 'Third touch reached', detail: 'After touch 3 is sent, no touch 4 is created; the prospect closes with reason max_touches unless a reply or outcome is logged.', test: 'Sending touch 3 leaves zero scheduled follow-ups and stopReason max_touches.' },
    { id: 'suppression-hit', title: 'Suppressed address, domain or person', detail: 'Before queueing a send or follow-up, check email, domain, person and site suppression keys; a hit blocks the action and shows the suppression reason.', test: 'Suppressed email blocks queueing and marks the prospect suppressed.' },
    { id: 'malformed-import', title: 'Malformed CSV, JSON or outbox file', detail: 'Invalid files are rejected with a plain row or field error; prior data stays untouched and no partial silent import occurs.', test: 'Broken research JSON shows an error and leaves the current queue unchanged.' },
  ];

  const acceptance: AcceptanceSpec[] = [
    { id: 'a1', check: 'Campaign board lists campaigns by status and selecting a campaign opens its detail panel.', command: 'npm test', expected: 'Board renders seven status groups and select updates the detail panel.', automated: true, nodes: ['screen.campaign-board', 'screen.campaign-detail'] },
    { id: 'a2', check: 'Checking off the first next action marks it done, writes a timestamp and produces the next due action.', command: 'npm test', expected: 'Action status becomes done and a new or updated next action is visible.', automated: true, nodes: ['screen.next-action-queue', 'algorithm.follow-up-cadence'] },
    { id: 'a3', check: 'Importing two rows with the same site skips the second with a duplicate-site reason and never merges records.', command: 'node scripts/check-queue.mjs', expected: 'Output includes duplicate-site skip and exactly one kept prospect.', automated: true, nodes: ['system.dedupe-guard', 'algorithm.dedupe-key'] },
    { id: 'a4', check: 'Importing two rows with the same verified person key skips the second with a duplicate-person reason.', command: 'node scripts/check-queue.mjs', expected: 'Output includes duplicate-person skip and keeps the first prospect history.', automated: true, nodes: ['system.dedupe-guard', 'algorithm.dedupe-key'] },
    { id: 'a5', check: 'A hand-edited draft in state/outbox.json wins over the generated draft and is marked hand-edited with no approval hash.', command: 'node scripts/check-queue.mjs', expected: 'queue.md contains the outbox text and editedInOutbox true; hash is empty.', automated: true, nodes: ['algorithm.outbox-override', 'screen.import-outbox'] },
    { id: 'a6', check: 'Approving an exact draft stores its hash; editing one character clears approval and blocks the send queue.', command: 'npm test', expected: 'Approved draft queues; after edit queueAllowed is false until re-approved.', automated: true, nodes: ['system.approval-gate', 'algorithm.approval-hash'] },
    { id: 'a7', check: 'A sent draft schedules a follow-up 4 business days later, the second 5 business days later, and caps the sequence at 3 touches.', command: 'npm test', expected: 'Follow-up dates match business-day rule and no fourth touch is created.', automated: true, nodes: ['system.follow-up-planner', 'algorithm.follow-up-cadence'] },
    { id: 'a8', check: 'Logging a reply, opt-out, bounce or suppression stops every scheduled follow-up for that prospect immediately.', command: 'npm test', expected: 'All future follow-ups are stopped with the matching stop reason.', automated: true, nodes: ['system.follow-up-planner', 'edge.reply-after-followup'] },
    { id: 'a9', check: 'A company row without a research file gets a research action and shows unknown facts instead of invented personalization.', command: 'npm test', expected: 'Missing-research row has empty verified facts and an update-brief action.', automated: true, nodes: ['edge.missing-research', 'screen.prospect-research'] },
    { id: 'a10', check: 'The static production build succeeds and the main flows work at 1440px and 375px with keyboard navigation.', command: 'npm run build', expected: 'Build exits 0 and Playwright checks pass at both widths.', automated: true, nodes: ['screen.import-outbox', 'screen.replies-outcomes'] },
  ];

  const checkpoints: CheckpointSpec[] = [
    { id: 'cp1', name: 'Data model and rules', goal: 'Define typed campaigns, prospects, briefs, drafts, next actions, follow-ups, outcomes and suppression.', files: ['src/lib/dedupe.ts', 'src/lib/approval.ts', 'src/lib/followUp.ts'], detail: 'Pure rule functions first; every rule testable without UI.', verify: 'npm test', expected: 'Rule unit tests pass.' },
    { id: 'cp2', name: 'Local store and import', goal: 'Load, validate and save local data; import companies.csv, research JSON and outbox JSON.', files: ['src/store/campaignStore.ts', 'src/lib/data.ts', 'src/lib/gtmImport.ts'], detail: 'Bad files show plain errors and leave data intact.', verify: 'npm test', expected: 'Import and persistence tests pass.' },
    { id: 'cp3', name: 'Campaign board and detail', goal: 'Build the campaign board with status groups and detail panel.', files: ['src/screens/CampaignBoard.tsx', 'src/screens/CampaignDetail.tsx'], detail: 'Campaign selection and status filter work with keyboard.', verify: 'npm run build', expected: 'Static build succeeds.' },
    { id: 'cp4', name: 'Queue, research and draft approval', goal: 'Build next-action queue, research brief and exact-draft approval screens.', files: ['src/screens/NextActionQueue.tsx', 'src/screens/ProspectResearch.tsx', 'src/screens/DraftApproval.tsx'], detail: 'Send queue only accepts approved current hashes and unsuppressed prospects.', verify: 'npm test', expected: 'Approval and queue tests pass.' },
    { id: 'cp5', name: 'Follow-ups, outcomes and queue export', goal: 'Build follow-up planner, replies/outcomes, suppression and queue.csv/queue.md export.', files: ['src/screens/FollowUpPlanner.tsx', 'src/screens/RepliesOutcomes.tsx', 'src/lib/queueExport.ts'], detail: 'Stop rules and outbox override work end to end.', verify: 'node scripts/check-queue.mjs', expected: 'Check prints PASS with queue, skip and suppression counts.' },
    { id: 'cp6', name: 'Responsive and accessibility pass', goal: 'Check both widths, keyboard order, focus rings and reduced motion.', files: ['src/styles/app.css', 'tests/e2e/app.spec.ts'], detail: 'No overlap at 375px; all controls reachable by keyboard.', verify: 'npm run build', expected: 'Build succeeds and screenshot checks pass.' },
  ];

  const journeys: JourneySpec[] = [
    { id: 'campaign-run', steps: ['Create a campaign with one ask and a voice profile', 'Add a prospect with a sourced research brief', 'Write or import a draft and clear anti-slop checks', 'Approve exact text, then mark it sent manually', 'Check off the follow-up due after 4 business days', 'Log the reply and close or update the campaign'], failure: 'If a draft was edited after approval, the send step stays blocked until the exact text is approved again.' },
    { id: 'import-run', steps: ['Import companies.csv, research files and outbox.json from a local folder', 'Review duplicate site and duplicate person skips', 'Confirm hand-edited outbox drafts win', 'Write out/queue.csv and out/queue.md', 'Approve drafts and work the next-action queue'], failure: 'A malformed file or duplicate row stops that row with a plain reason; it never wipes existing data or merges people.' },
    { id: 'reply-stop', steps: ['A sent prospect receives a reply', 'Log the reply in Replies and outcomes', 'Every scheduled follow-up for that prospect stops', 'Update campaign status when all due actions are done'], failure: 'If a reply arrives after queueing, the stock follow-up action is cancelled before any send.' },
  ];

  const scope = {
    v1: [
      'Campaign board with status groups and campaign detail panel',
      'Next-action queue with human check-off and due dates',
      'Prospect research brief with source URLs, dates and unknowns',
      'Exact-draft approval gate with text hash and clear-on-edit rule',
      'Follow-up planner with 4 to 5 business day cadence and 3 touch cap',
      'Stop rules for reply, opt-out, bounce and suppression',
      'Local import of companies.csv, research/<slug>.json and state/outbox.json',
      'Duplicate site and duplicate person skip report, never silent merge',
      'Export of out/queue.csv and out/queue.md',
      'Replies, outcomes and suppression list',
      'Local-only storage with JSON export and import',
    ],
    later: [
      'Optional email provider connection after explicit approval',
      'Shared team workspace with roles and audit log',
      'Calendar integration for follow-up reminders',
      'Voice sample learning loop from approved finals',
    ],
    never: [
      'Automatic sending without a human approving the exact text',
      'Bulk volume cannon features such as 200k monthly sends or side domains',
      'Invented personalization, metrics, replies or case studies',
      'Silent merge of duplicate companies or people',
      'Sending to suppressed or opted-out contacts',
      'Unscraped private contact data or guessed email addresses',
    ],
  };

  const architecture: ArchitectureGraph = {
    productName: displayName,
    titleProvenance: 'working-title',
    titleSlug: displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    thesis: `${displayName}: a local campaign desk that keeps sourced outreach research, human-approved drafts, next actions and follow-ups in one place so nothing is forgotten and no message is sent without a deliberate human decision.`,
    problem: 'Individual outreach scatters across documents, spreadsheets and inbox drafts; good prospects lose their follow-up, bulk tools reward volume, and it is easy to send a stale draft that was edited after approval.',
    usersPrimary: 'One person running their own cold outreach: a student, founder or creator working from their own contacts and laptop. Jatin is user zero, by name only, with no invented private data.',
    usersSecondary: 'No team workspace in version one. Later, a small team could share campaigns with roles, but only if the brief asks for shared access.',
    corePromise: 'Open one board, see the next human action, approve the exact words, and never lose a follow-up or send to a duplicate or suppressed person.',
    coreLoop: [
      'Set one campaign goal, one ask and a voice profile',
      'Add a prospect only with sourced facts or explicit unknowns',
      'Approve the exact draft text for the send queue',
      'Mark the message sent manually and schedule the next follow-up',
      'Log the reply or outcome and stop or advance the campaign',
    ],
    scope,
    journeys,
    screens,
    systems,
    entities,
    stateMachines,
    algorithms,
    content: {
      model: 'One local workspace document holds campaigns, prospects, briefs, drafts, actions, follow-ups, outcomes and suppression entries. No external database or email provider is connected in version one.',
      seed: ['No fake prospects, replies, meetings or customer counts ship. Empty states explain the first action and import previews use files the person supplies.'],
      authoring: 'The person creates campaigns and imports local CSV/JSON files; sample fixtures in tests are labelled test fixtures only. Approval records the exact text hash.',
      correctness: 'Every prospect fact cites a source URL and date or is marked unknown. Counts on the board come from stored records only; no invented conversion rates or reply rates are shown.',
    },
    stack: {
      runtime: 'Browser static site: React 19, TypeScript 5 strict, Vite 6, no backend and no automatic email sending. Optional local JSON/CSV files bridge to the person\'s own folder.',
      choices: stackChoices,
      commands,
      rejected: ['Next.js server rendering for version one', 'hosted CRM backend', 'automatic email sending', 'cloud account requirement', 'UI kit default'],
    },
    files,
    dataStorage: 'Save after every meaningful action to IndexedDB through src/lib/data.ts. Import companies.csv, research/<slug>.json and state/outbox.json from local files; export out/queue.csv and out/queue.md plus a full JSON backup. Invalid imports keep the prior data untouched and show plain row errors. This is local-only: no accounts, no cloud sync and no automatic sending.',
    interfaces: [
      'src/lib/dedupe.ts: normalizeSiteKey(site), normalizePersonKey(person), findDuplicate(prospect, existing), suppressed(prospect, suppression)',
      'src/lib/gtmImport.ts: parseCompaniesCsv(text), parseResearchJson(text), parseOutboxJson(text), buildQueue(input)',
      'src/lib/approval.ts: draftTextHash(subject, body), approveDraft(draft), clearApproval(draft), canQueue(draft, prospect, suppression)',
      'src/lib/followUp.ts: nextFollowUpDate(lastTouchAt, touchNumber), stopFollowUps(prospectId, reason), applyOutcome(outcome)',
      'src/lib/queueExport.ts: toQueueCsv(queue), toQueueMarkdown(queue, skips)',
    ],
    accessibility: [
      'Every action is a real DOM control in logical focus order with a visible focus ring; status is shown with text and icon, never colour alone.',
      'An aria-live="polite" region announces approval changes, duplicate skips, queue exports and stop-rule changes.',
      'At 375px the campaign board stacks into one status list and tables scroll or become cards without overlap; touch targets are at least 44px and text scales to 150 percent.',
    ],
    performance: ['First screen under 2 seconds on a mid-tier phone connection, queue build for 500 prospects under 100ms locally, no layout shift when a check-off updates the list, bundle under 450 KB gzipped.'],
    edgeCases,
    acceptance,
    buildSlices: checkpoints,
    risks: [
      'The gtm-outreach folder was not reachable in this environment, so real CSV columns, research JSON fields and outbox.json shape may differ from the labelled assumptions. Verify real files before importing.',
      'Person identity is only as reliable as the verified email or name plus company; two people with the same name at one company can collide and need a manual review action.',
      'A human can still send an edited or wrong message outside the app; the approval gate protects the queue, not the person\'s mail client.',
      'Local browser storage can be cleared; JSON backup is required before clearing site data.',
    ],
    assumptions: [
      'The gtm-outreach folder was not reachable in this environment. The file names companies.csv, research/<slug>.json, state/outbox.json, out/queue.csv, out/queue.md and the run.py flow come from the user\'s description and are labelled assumptions; verify real columns and schemas before importing.',
      'Contact email is queued only when verified from a company-controlled or official source; a missing address stays blank and blocks send.',
      'Version one stores all data locally on this device and never sends email itself; the send step is a manual check-off with copy or an open mail link.',
      'Follow-up cadence defaults to 4 business days for the first touch and 5 for later touches, capped at 3 touches; editable in campaign settings.',
    ],
    antiSlop: [
      'One focal point per screen; real campaign data only; no fake prospects, invented reply rates, fake meetings or placeholder pipeline values.',
      'No automatic sending, no invented personalization, no template that ignores the recipient context, and no claim of deliverability results without measured data.',
      'Every screen has empty, loading, error and success states. Screenshot at 1440 and 375 and revise until the campaign board and next-action queue read clearly in two seconds.',
    ],
    roles: ['frontend engineer', 'campaign operations designer', 'accessible web engineer', 'QA engineer for import and dedupe rules'],
    scopeCap: [`8 screens on one shell, ${systems.length} systems, ${entities.length} entities, ${algorithms.length} exact algorithms, ${stateMachines.length} state machines, local-only data and iterative human-approved queue. Later: optional provider connection, shared team workspace, calendar reminders.`],
  };

  const draftNodes: NodeDraft[] = [
    { id: 'system.campaign.dedupe-guard', kind: 'system', label: 'Site and person dedupe guard', value: 'Normalize site host and person key; skip duplicate site or duplicate person with a visible reason; never merge silently.', source: 'domain-pack', packRule: 'campaign-outreach:dedupe', affects: ['screen.import-outbox', 'tests'], echo: false },
    { id: 'system.campaign.queue-builder', kind: 'system', label: 'Import and queue builder', value: 'Read local companies.csv, research/<slug>.json and state/outbox.json; attach sourced facts; write out/queue.csv and out/queue.md with a skip report.', source: 'domain-pack', packRule: 'campaign-outreach:queue-builder', affects: ['screen.import-outbox', 'data'], echo: false },
    { id: 'system.campaign.approval-gate', kind: 'system', label: 'Exact-draft approval gate', value: 'Hash exact subject and body on approval; stale or missing hash blocks send queue; edit clears approval; sending stays manual.', source: 'domain-pack', packRule: 'campaign-outreach:approval', affects: ['screen.draft-approval', 'tests'], echo: false },
    { id: 'system.campaign.follow-up-planner', kind: 'system', label: 'Follow-up and suppression planner', value: 'Plan first follow-up after 4 business days, later ones after 5, cap at 3 touches; stop on reply, opt-out, bounce or suppression.', source: 'domain-pack', packRule: 'campaign-outreach:follow-ups', affects: ['screen.follow-up-planner', 'tests'], echo: false },
    { id: 'system.campaign.outcome-tracker', kind: 'system', label: 'Outcome and reply tracker', value: 'Record replies, bounces, opt-outs, meetings, opportunities and not-now outcomes; update suppression and totals from recorded events only.', source: 'domain-pack', packRule: 'campaign-outreach:outcomes', affects: ['screen.replies-outcomes', 'data'], echo: false },
    { id: 'algorithm.campaign.dedupe-key', kind: 'algorithm', label: 'Dedupe key rule', value: 'siteKey strips scheme and www and lowercases host; personKey uses verified email else name plus company; skip duplicates with reason and never merge silently.', source: 'domain-pack', packRule: 'campaign-outreach:dedupe', affects: ['tests', 'acceptance'], echo: false },
    { id: 'algorithm.campaign.outbox-override', kind: 'algorithm', label: 'Outbox override rule', value: 'A hand-edited outbox draft wins over the generated draft, sets editedInOutbox and clears any approval hash until re-approved.', source: 'domain-pack', packRule: 'campaign-outreach:queue-builder', affects: ['screen.import-outbox', 'tests'], echo: false },
    { id: 'algorithm.campaign.follow-up-cadence', kind: 'algorithm', label: 'Follow-up cadence and stop rule', value: 'First touch 4 business days after send, later touches 5 business days apart, max 3; reply, opt-out, bounce, suppression or closed stops all future touches.', source: 'domain-pack', packRule: 'campaign-outreach:follow-ups', affects: ['tests', 'acceptance'], echo: false },
    { id: 'algorithm.campaign.approval-hash', kind: 'algorithm', label: 'Approval hash rule', value: 'Approval valid only when SHA-256 of subject newline body equals approvedTextHash; editing clears hash; queue gate also checks suppression and sourced personalization.', source: 'domain-pack', packRule: 'campaign-outreach:approval', affects: ['tests', 'acceptance'], echo: false },
    { id: 'constraint.campaign.no-auto-send', kind: 'constraint', label: 'No automatic sending', value: 'The app never sends email automatically; a human marks an approved draft sent or opens the chosen mail tool.', source: 'domain-pack', packRule: 'campaign-outreach:no-auto-send', affects: ['scope', 'anti-slop', 'tests'], echo: false },
    { id: 'constraint.campaign.sourced-personalization', kind: 'constraint', label: 'Sourced personalization only', value: 'Every recipient fact cites a source URL and date or stays unknown; no invented personal details, guessed addresses or fake familiarity.', source: 'domain-pack', packRule: 'campaign-outreach:sourcing', affects: ['screen.prospect-research', 'anti-slop'], echo: false },
    { id: 'constraint.campaign.campaign-isolation', kind: 'constraint', label: 'Campaign isolation', value: 'Campaigns keep separate organisation, sending account, approved claims, exclusions and voice profile so one campaign never leaks into another.', source: 'domain-pack', packRule: 'campaign-outreach:isolation', affects: ['screen.campaign-detail', 'data'], echo: false },
    { id: 'constraint.campaign.local-only', kind: 'constraint', label: 'Local-only version one', value: 'Data stays on this device in IndexedDB with JSON backup; no accounts, no cloud sync and no external trackers.', source: 'domain-pack', packRule: 'campaign-outreach:local-only', affects: ['stack', 'scope'], echo: false },
    { id: 'entity.campaign.campaign', kind: 'entity', label: 'Campaign entity', value: 'Campaign { id, name, goal, offer, audience, status, voiceProfile, organisation, sendingAccount, approvedClaims, exclusions, createdAt, updatedAt }.', source: 'domain-pack', packRule: 'campaign-outreach:entities', affects: ['screen.campaign-board'], echo: false },
    { id: 'entity.campaign.prospect', kind: 'entity', label: 'Prospect entity', value: 'Prospect { id, campaignId, companyName, site, personName, personKey, email, role, routeConfidence, researchBriefId, status, duplicateOf, lastTouchAt, nextActionAt }.', source: 'domain-pack', packRule: 'campaign-outreach:entities', affects: ['screen.prospect-research'], echo: false },
    { id: 'entity.campaign.research', kind: 'entity', label: 'ResearchBrief entity', value: 'ResearchBrief { id, prospectId, slug, sources, verifiedFacts, unknowns, hook, fitReason, deliverableIdea, updatedAt }.', source: 'domain-pack', packRule: 'campaign-outreach:entities', affects: ['screen.prospect-research'], echo: false },
    { id: 'entity.campaign.draft', kind: 'entity', label: 'Draft entity', value: 'Draft { id, prospectId, campaignId, voiceProfile, text, wordCount, oneAsk, status, approvedTextHash, editedInOutbox, updatedAt }.', source: 'domain-pack', packRule: 'campaign-outreach:entities', affects: ['screen.draft-approval'], echo: false },
    { id: 'entity.campaign.next-action', kind: 'entity', label: 'NextAction entity', value: 'NextAction { id, campaignId, prospectId, kind, title, dueAt, status, blockedReason, createdAt, completedAt }.', source: 'domain-pack', packRule: 'campaign-outreach:entities', affects: ['screen.next-action-queue'], echo: false },
    { id: 'entity.campaign.follow-up', kind: 'entity', label: 'FollowUp entity', value: 'FollowUp { id, prospectId, campaignId, touchNumber, dueAt, status, stopReason }.', source: 'domain-pack', packRule: 'campaign-outreach:entities', affects: ['screen.follow-up-planner'], echo: false },
    { id: 'entity.campaign.outcome', kind: 'entity', label: 'Outcome entity', value: 'Outcome { id, prospectId, campaignId, kind, note, occurredAt, sourceQuote }.', source: 'domain-pack', packRule: 'campaign-outreach:entities', affects: ['screen.replies-outcomes'], echo: false },
    { id: 'entity.campaign.suppression', kind: 'entity', label: 'Suppression entity', value: 'Suppression { id, kind, valueNormalized, reason, createdAt } blocks queueing and follow-ups for a matching email, domain, person or site.', source: 'domain-pack', packRule: 'campaign-outreach:entities', affects: ['screen.replies-outcomes', 'tests'], echo: false },
    ...screens.map<NodeDraft>((screen) => ({ id: `screen.${screen.id}`, kind: 'screen' as const, label: `Screen: ${screen.name}`, value: `${screen.purpose} Primary action: ${screen.primaryAction} States: ${screen.states.join(', ')}.`, source: 'domain-pack' as const, packRule: 'campaign-outreach:screens', affects: ['screens', 'acceptance'], echo: false })),
    ...edgeCases.map<NodeDraft>((edge, index) => ({ id: `edge.${edge.id}`, kind: 'requirement' as const, label: `Edge case: ${edge.title}`, value: `${edge.detail} Test: ${edge.test}`, source: 'domain-pack' as const, packRule: `campaign-outreach:edge-${index + 1}`, affects: ['acceptance', 'tests'], echo: false })),
    { id: 'checkpoint.campaign.sequence', kind: 'requirement', label: 'Six campaign build checkpoints with verify commands', value: checkpoints.map((cp) => `${cp.name}: ${cp.verify}`).join(' | '), source: 'domain-pack', packRule: 'campaign-outreach:checkpoints', affects: ['checkpoints'], echo: false },
    { id: 'assumption.campaign.gtm-folder', kind: 'assumption', label: 'gtm-outreach folder shape is unverified', value: 'The gtm-outreach folder was not reachable in this environment. File names companies.csv, research/<slug>.json, state/outbox.json, out/queue.csv, out/queue.md and the run.py flow come from the user description and stay labelled assumptions until real files are checked.', source: 'default', packRule: 'campaign-outreach:gtm-import', confidence: 'low', affects: ['scope', 'assumptions', 'screen.import-outbox'], status: 'assumption', echo: false },
    { id: 'assumption.campaign.voice-profile', kind: 'assumption', label: 'Voice profile default', value: 'Default voice profile is cold for strangers and formal for established contacts, with the Writer Skill rules as guardrails; editable per campaign and recipient.', source: 'default', packRule: 'campaign-outreach:voice', confidence: 'low', affects: ['screen.draft-approval', 'assumptions'], status: 'assumption', echo: false },
  ];

  return { architecture, draftNodes: draftNodes.map((draft) => node(draft)) };
}
