// Multi-user scaling (Jatin's vault note 09-VAULT SYSTEM/Multi-User-Scaling.md, commit 0383f1dc).
// Generated from the domain pack plus explicit user words. Single-user apps stay local and
// carry the single-user label; multi-user briefs carry the multi-user label and server specs.
// Neither label can leak into the other direction (see lint gate scaling-label).
import type { ArchitectureGraph, EdgeCaseSpec, ScalingPlan } from './types.ts';

const MULTI_USER_CUES = /\b(multi[- ]?user|multiplayer|multiple (?:users|people|teams|staff|tenants|organi[sz]ations)|users? (?:sign|log)s? (?:up|in)|sign[- ]?in|log[- ]?in|login|accounts?|team (?:accounts?|workspaces?)|tenants?|concurrent|real[- ]?time|collaborat\w*|live updates?|(?:1000|1,000|500|hundreds?|thousands?) (?:of )?(?:users|people) (?:at once|open|online|sign)|leaderboard|shared (?:workspace|board|inbox|document)|upload (?:files?|images?|pdfs?|videos?)|staff accounts|clients? (?:sign|log) in)\b/i;

const LOCAL_CUES = /\b(local(?:ly)?|on my (?:device|computer|laptop|machine)|offline|no server|no cloud|single[- ]?user|just me|only me|data saved on this device|this device)\b/i;

export function isMultiUserBrief(text: string): { multi: boolean; reason: string } {
  // Negated clauses such as "no accounts", "no login" or "no cloud sync" are not multi-user cues.
  const cleaned = text
    .replace(/\b(?:no|without|never|not?)\s+(?:[a-z-]+\s+){0,2}(?:accounts?|logins?|sign[- ]?ins?|cloud|servers?|sync|social|sharing|collaboration|uploads?)\b/gi, ' ')
    .replace(/\bno cloud sync\b/gi, ' ');
  const cue = MULTI_USER_CUES.exec(cleaned);
  if (cue) return { multi: true, reason: `explicit multi-user cue: "${cue[0]}"` };
  if (LOCAL_CUES.test(cleaned)) return { multi: false, reason: 'local single-user cue: data stays on this device for one user' };
  return { multi: false, reason: 'no accounts, shared access, realtime or uploads cue; default local single-user app' };
}

interface DomainScaling {
  assumptions: { concurrent: string; ratio: string; realtime: string; uploads: string; auth: string; data: string };
  cacheKey: string;
  cacheTtl: string;
  invalidation: string;
  queue: string;
  jobRetry: string;
  idempotency: string;
  indexList: string[];
  pagination: string[];
  rateLimits: string[];
  pool: string;
  objectStorage: string;
  observability: string[];
  loadTests: string[];
  costCaps: string[];
  edges: EdgeCaseSpec[];
}

const DOMAIN_SCALING: Record<string, DomainScaling> = {
  'learning-game': {
    assumptions: { concurrent: 'Assume 50 concurrent players at peak if shared; 1 for a solo local game.', ratio: 'Assume 20 reads per write: players read questions and progress far more often than they submit answers.', realtime: 'No realtime needed for solo play; leaderboard refreshes on request if shared.', uploads: 'No file uploads; content packs are JSON reviewed in the repo.', auth: 'No accounts for the local game; shared mode needs student and teacher roles with tenant isolation per class.', data: 'About 200 KB per player: progress, mastery, rewards and settings.' },
    cacheKey: 'leaderboard:{classId}:{quizId}:top50', cacheTtl: '60 seconds, invalidated on an accepted answer that changes the top 50.', invalidation: 'Delete the leaderboard key after a submission commits; never wait for TTL.',
    queue: 'answer-submissions queue for validated attempts and content-pack exports.', jobRetry: '3 retries with exponential backoff 1s, 4s, 16s; after that park the job and show a retry message.', idempotency: 'idempotencyKey attempt:{playerId}:{questionId}:{clientAttemptId} stored for 24 hours so a double submit counts once.',
    indexList: ['attempts(player_id, created_at)', 'attempts(quiz_id, score DESC)', 'progress(player_id, concept_id) unique'],
    pagination: ['Cursor pagination on attempts by (created_at, id), limit 50; no OFFSET on large tables.'],
    rateLimits: ['Answer submits: 60 per minute per player; reads: 300 per minute per player; login: 10 per minute per IP.'],
    pool: 'Connection pool: max 10 connections per API instance, 5s acquire timeout, release in finally.',
    objectStorage: 'Object storage: none for game content; if audio or images are added later use an S3-compatible bucket with signed URLs and 25 MB per file.',
    observability: ['Structured logs with request id, player id hash and route; no answer text in logs.', 'Metrics: request p95, error rate, queue depth, cache hit rate, DB connections in use.', 'Alerts: error rate above 2 percent for 5 minutes, queue depth above 100, p95 above 1s.'],
    loadTests: ['Load test at 10, 100 and 1000 users: at 1000 users p95 reads under 300ms, writes under 500ms, error rate under 1 percent.', 'Run the 1000-user test before launch and record slow requests and failures.'],
    costCaps: ['Cost cap: $25 per month at 1000 daily players; alert at 80 percent, stop non-essential jobs at 100 percent.'],
    edges: [
      { id: 'scale-double-submit', title: 'Scaling: double-submitted attempt', detail: 'Two identical submits arrive together; the idempotency key lets one count and returns the first result to both.', test: 'Two concurrent submits with one idempotency key create one attempt.' },
      { id: 'scale-cache-stale', title: 'Scaling: stale leaderboard cache', detail: 'A committed answer invalidates the leaderboard key; the next read recomputes within 60 seconds at most.', test: 'Submit then read leaderboard shows the new score immediately.' },
    ],
  },
  'booking-service': {
    assumptions: { concurrent: 'Assume 100 concurrent visitors at opening time, 1 writer per staff member.', ratio: 'Assume 50 reads per write: many visitors browse slots, few complete a booking.', realtime: 'No websockets; slot reads use short cache plus optimistic UI and server recheck.', uploads: 'No customer uploads; staff avatars are not in scope.', auth: 'Owner and staff sign in with email magic link; customers book from a link or with a verified email; tenant isolation by shopId on every query.', data: 'About 5 MB per shop per year: bookings, customers, policies and audit events.' },
    cacheKey: 'slots:{shopId}:{staffId}:{dateISO}', cacheTtl: '30 seconds, hard invalidated on booking, cancel, reschedule, hold expiry or policy change.', invalidation: 'Delete the slot key and queued reminder keys in the same transaction as the booking change.',
    queue: 'reminders queue for 24h and 2h messages and hold-expiry jobs.', jobRetry: '5 retries with exponential backoff 1s, 2s, 8s, 32s, 128s; dead-letter after that and flag the booking for manual follow-up.', idempotency: 'idempotencyKey reminder:{bookingId}:{offset} and hold:{bookingId} prevent duplicate messages and double release.',
    indexList: ['booking(staff_id, start_utc) unique where status in (held, confirmed)', 'booking(customer_id, start_utc)', 'slot_hold(expires_at)', 'payment_intent(provider_session_id) unique'],
    pagination: ['Owner agenda pages by (start_utc, id) cursor, limit 50; customer history by (created_at, id), limit 20.'],
    rateLimits: ['Booking creates: 10 per minute per IP and 5 per minute per phone hash; reads: 120 per minute per IP; reminders never triggered by client calls.'],
    pool: 'Connection pool: max 10 connections per API instance; slot transactions keep a 2s lock timeout and always release in finally.',
    objectStorage: 'Object storage: none required; optional shop logo under 1 MB uses an S3-compatible bucket with signed URLs.',
    observability: ['Structured logs with shopId, booking id, route and latency; no full customer phone in logs.', 'Metrics: booking 409 rate, hold-expiry job lag, reminder delivery rate, p95 slot read and booking write.', 'Alerts: 409 rate above 10 percent, queue lag above 60s, p95 above 500ms.'],
    loadTests: ['Load test 10, 100 and 1000 concurrent visitors on the same slot: exactly one 201 and all others 409, p95 read under 250ms, error rate under 1 percent.'],
    costCaps: ['Cost cap: $30 per month for one shop; alert at 80 percent; disable non-essential analytics at 100 percent.'],
    edges: [
      { id: 'scale-last-seat', title: 'Scaling: 1000 visitors grab the last seat', detail: 'Unique partial index on (staff_id, start_utc) plus a row lock lets one booking win; every other request gets a fast 409 and a next-slot list.', test: '100 parallel booking requests yield one 201 and 99 409 responses.' },
      { id: 'scale-reminder-twice', title: 'Scaling: duplicate reminder after worker retry', detail: 'The reminder idempotency key returns the earlier send result so a retried worker never sends two texts.', test: 'Replaying a reminder job once sends one message.' },
    ],
  },
  'music-library': {
    assumptions: { concurrent: 'Assume 20 concurrent listeners per shared library; 1 for a local library on this device.', ratio: 'Assume 100 reads per write: playback and browsing dominate imports.', realtime: 'No realtime for solo playback; library sync poll every 60s if shared.', uploads: 'Yes: audio files and cover art upload up to 100 MB per track.', auth: 'Shared libraries use email sign-in with one owner and invited listeners; every query filters by libraryId.', data: 'About 40 MB per user plus audio objects: metadata, playlists, play counts and lyrics.' },
    cacheKey: 'library:{userId}:page:{cursor}', cacheTtl: '20 seconds, invalidated on import, track edit or playlist change.', invalidation: 'Delete library pages for the user and purge track metadata keys after a committed import batch.',
    queue: 'ingest-audio and scan-quality queue for uploads and fingerprint dedupe.', jobRetry: '4 retries with backoff 2s, 8s, 32s, 128s; after that mark the track failed and keep the original file.', idempotency: 'idempotencyKey import:{userId}:{batchId}:{fingerprint} and job:{uploadId} so retries never duplicate a track.',
    indexList: ['track(user_id, content_hash) unique', 'upload(user_id, created_at DESC)', 'playlist(user_id, updated_at DESC)'],
    pagination: ['Tracks by (title_key, id) cursor, limit 50; play history by (played_at, id), limit 50.'],
    rateLimits: ['Uploads: 20 per hour per user; reads: 300 per minute per user; auth: 10 per minute per IP.'],
    pool: 'Connection pool: max 10 connections per API instance; stream uploads to object storage instead of holding DB transactions open.',
    objectStorage: 'Object storage: S3-compatible bucket for audio and cover art, signed upload and download URLs, 100 MB cap per audio file, SHA-256 stored with each object.',
    observability: ['Structured logs with libraryId, track id and route; never log signed URLs or file paths.', 'Metrics: upload failure rate, queue lag, cache hit rate, p95 list and stream start.', 'Alerts: queue depth above 50, upload failures above 5 percent, p95 above 700ms.'],
    loadTests: ['Load test 10, 100 and 1000 concurrent listeners: list reads p95 under 250ms, first byte of stream under 800ms, error rate under 1 percent.'],
    costCaps: ['Cost cap: $40 per month at 1000 users; object storage growth alert at 80 percent; stop transcoding beyond cap.'],
    edges: [
      { id: 'scale-import-retry', title: 'Scaling: retried import duplicates a track', detail: 'The fingerprint idempotency key returns the existing track instead of inserting a second row.', test: 'Replaying the same import job twice leaves one track.' },
      { id: 'scale-stream-slow', title: 'Scaling: slow stream under load', detail: 'Signed URL redirects keep API workers free; if p95 first byte passes 800ms the load test fails and the cache TTL is reviewed.', test: '1000-user load test records first-byte p95 under 800ms.' },
    ],
  },
  'campaign-outreach': {
    assumptions: { concurrent: 'Assume 1 local user on one device for version one; a shared team workspace would assume 25 concurrent users.', ratio: 'Assume 20 reads per write: the board and queue are opened far more often than a status changes.', realtime: 'No realtime needed for one person; a shared team workspace would poll every 15 seconds.', uploads: 'Local CSV and JSON files are read from disk; no shared uploads in version one.', auth: 'No accounts in version one; a shared workspace would use email magic-link sign-in with workspaceId isolation.', data: 'About 2 MB per campaign per month: prospects, research notes, drafts, outcomes and audit actions.' },
    cacheKey: 'campaign:{workspaceId}:board:{cursor}', cacheTtl: '15 seconds, invalidated on campaign, prospect, draft or next-action change.', invalidation: 'Delete board and queue keys after the write commits; never wait for TTL.',
    queue: 'queue-export jobs for large imports and follow-up due checks; version one runs them locally on demand.', jobRetry: '3 retries with exponential backoff 1s, 4s, 16s; after that mark the export failed with a plain retry action.', idempotency: 'idempotencyKey import:{workspaceId}:{fileHash} and send-log:{draftId}:{clientActionId} stored 24 hours so a double click logs one send.',
    indexList: ['prospects(workspace_id, campaign_id, site_key)', 'prospects(workspace_id, person_key)', 'next_actions(workspace_id, status, due_at)', 'suppression(workspace_id, kind, value_normalized) unique'],
    pagination: ['Keyset pagination on prospects by (updated_at, id), limit 50; queue view reads due actions in due order without OFFSET.'],
    rateLimits: ['Local imports: 10 per minute per user; export: 20 per hour per user; a shared workspace would cap writes at 60 per minute per user and login at 10 per minute per IP.'],
    pool: 'Connection pool: max 10 connections per API instance, 5s acquire timeout, release in finally.',
    objectStorage: 'Object storage: none in version one; imported files stay local and exports download locally. A shared workspace would use signed URLs with a 10 MB file cap for CSV or JSON.',
    observability: ['Structured logs without contact details or draft text; only ids, counts and route names.', 'Metrics: queue build time, import skip counts, approval failures, follow-up due count and export failures.', 'Alerts: export error rate above 2 percent for 5 minutes or queue build p95 above 1s.'],
    loadTests: ['Load test at 10, 100 and 1000 users only for a shared workspace: board reads p95 under 300ms, writes under 500ms, error rate under 1 percent. Single-user version is a local browser test.'],
    costCaps: ['Cost cap: $0 hosting for local-only version one; a shared workspace cap is $25 per month at 1000 active users, alert at 80 percent.'],
    edges: [
      { id: 'scale-import-double', title: 'Scaling: double import click', detail: 'The import idempotency key and file hash keep one import result; duplicate site and duplicate person rows are still listed once in the skip report.', test: 'Two import clicks on the same folder produce one queue and identical skip counts.' },
      { id: 'scale-send-double', title: 'Scaling: double send log', detail: 'The send-log idempotency key records one sent event for a draft, so two clicks never create two follow-ups or two sent rows.', test: 'Double click on mark sent creates one send log and one follow-up.' },
    ],
  },
  generic: {
    assumptions: { concurrent: 'Assume 100 concurrent users at peak for the shared workspace; 1 for the local tool.', ratio: 'Assume 20 reads per write: users browse lists and open items far more than they save.', realtime: 'Live updates are optional; poll every 15s unless the brief asks for realtime collaboration.', uploads: 'Assume uploads are on: images and PDF files up to 25 MB go to object storage.', auth: 'Email magic-link sign-in with one personal workspace per user and team workspaces with role-checked membership; tenant isolation by workspaceId on every query.', data: 'About 20 MB of metadata per user per year plus uploaded objects.' },
    cacheKey: 'items:{workspaceId}:page:{cursor}', cacheTtl: '15 seconds, invalidated on item create, update or delete.', invalidation: 'Delete workspace page keys and item keys after the write commits; never hold a stale list past TTL.',
    queue: 'uploads queue for image resize, PDF text extraction and notification fan-out.', jobRetry: '5 retries with exponential backoff 1s, 4s, 16s, 64s, 256s; dead-letter with a visible failed status.', idempotency: 'idempotencyKey upload:{uploadId} and job:{jobId} stored 24 hours so retries do not create duplicate items or files.',
    indexList: ['items(workspace_id, updated_at DESC, id)', 'uploads(user_id, created_at DESC)', 'workspace_member(workspace_id, user_id) unique'],
    pagination: ['Keyset pagination by (updated_at, id), limit 50; search results use the same cursor, never OFFSET beyond 100.'],
    rateLimits: ['Writes: 60 per minute per user; uploads: 20 per hour per user; reads: 300 per minute per user; login: 10 per minute per IP.'],
    pool: 'Connection pool: max 10 connections per API instance, 5s acquire timeout, transactions released in finally.',
    objectStorage: 'Object storage: S3-compatible bucket for uploads with signed URLs, 25 MB limit per file, content-type allowlist and virus scan job before serving.',
    observability: ['Structured logs with request id, workspaceId and route; no file content in logs.', 'Metrics: request p95, error rate, queue depth, upload failures, cache hit rate, DB pool saturation.', 'Alerts: error rate above 2 percent for 5 minutes, queue depth above 200, pool saturation above 80 percent.'],
    loadTests: ['Load test at 10, 100 and 1000 concurrent users: default reads p95 under 300ms, writes under 500ms, upload job start under 2s, error rate under 1 percent.'],
    costCaps: ['Cost cap: $50 per month at 1000 active users; alert at 80 percent, pause non-essential jobs at 100 percent.'],
    edges: [
      { id: 'scale-upload-retry', title: 'Scaling: upload retried or double-clicked', detail: 'The upload idempotency key returns the existing upload and one stored object; a second POST never duplicates the file.', test: 'Double POST with one idempotency key creates one upload row and one object.' },
      { id: 'scale-list-slow', title: 'Scaling: list query slow at 1000 users', detail: 'Keyset pagination plus the (workspace_id, updated_at, id) index keeps list p95 under 300ms; the load test fails if it does not.', test: '1000-user load test records list p95 under 300ms.' },
      { id: 'scale-tenant-leak', title: 'Scaling: cross-tenant read', detail: 'Every query filters by workspaceId from the session, never from the request body; a missing membership returns 404 not 403 with data.', test: 'User A cannot read a workspace or item id owned by workspace B.' },
    ],
  },
};

function domainScaling(domainPack: string): DomainScaling {
  return DOMAIN_SCALING[domainPack] ?? DOMAIN_SCALING.generic;
}

export function buildScalingPlan(input: { text: string; domainPack: string; shape: string }): ScalingPlan {
  const { text, domainPack, shape } = input;
  if (shape === 'non-software') {
    return {
      label: 'single-user',
      reason: 'non-software redirect: no server, cache, queue or database is planned',
      asks: [{ id: 'concurrent', question: 'How many concurrent users?', assumed: 'None: this is not a software build.' }],
      cache: ['Scaling: not applicable to a non-software redirect. No cache, queue or server is planned.'],
      jobs: ['Scaling: no background jobs; real-world steps are listed in the redirect block.'],
      indexes: ['Scaling: no database indexes.'],
      pagination: ['Scaling: no pagination.'],
      rateLimits: ['Scaling: no API rate limits.'],
      pooling: 'Scaling: no connection pool.',
      statelessApi: 'Scaling: no API.',
      objectStorage: 'Scaling: no object storage.',
      observability: ['Scaling: no server metrics; track the plan in one plain checklist.'],
      loadTests: ['Scaling: no load test.'],
      costCaps: ['Cost cap: $0 software hosting; the real-world budget is listed in the redirect block.'],
      edgeCases: [],
    };
  }
  const detected = isMultiUserBrief(text);
  const domain = domainScaling(domainPack);
  if (!detected.multi) {
    const plan: ScalingPlan = {
      label: 'single-user',
      reason: detected.reason,
      asks: [
        { id: 'concurrent', question: 'How many concurrent users?', assumed: '1 (one local user on one device)' },
        { id: 'ratio', question: 'What is the read/write ratio?', assumed: 'Local reads and saves; no network ratio needed.' },
        { id: 'realtime', question: 'Are realtime needs present?', assumed: 'No realtime; changes show on this device immediately.' },
        { id: 'uploads', question: 'Are there uploads?', assumed: domainPack === 'music-library' ? 'Local audio files only; no shared upload queue.' : 'No uploads beyond local import files.' },
        { id: 'auth', question: 'What auth and tenancy model?', assumed: 'No login and one tenant: the person at this device.' },
        { id: 'data', question: 'How much data per user?', assumed: 'One local data set; stays on this device.' },
      ],
      cache: ['Cache: none shared; one in-memory memo with a 60 second TTL, invalidated on the next local save. Key pattern local:{entity}:{id}.'],
      jobs: ['Background jobs: none queued; import, export and backup run inline with a retry prompt on the next open. No worker process.'],
      indexes: ['Indexes: SQLite primary keys plus the lookup indexes needed by the local list and search: (updated_at) and any unique natural key.'],
      pagination: ['Pagination: local list pages of 50 rows in memory; no cursor API needed.'],
      rateLimits: ['Rate limits: none for one local user; button-level guard stops double submits.'],
      pooling: 'Connection pooling: one SQLite connection in the local process, closed on exit; no server pool.',
      statelessApi: 'Stateless API: not applicable; the app runs locally with no server API.',
      objectStorage: 'Object storage: none; local files and local exports only.',
      observability: ['Observability: local error log in the app folder and one status line on the settings screen; no metrics server.'],
      loadTests: ['Load test: 1 local user with 10,000 rows; first list render under 100ms, save under 50ms; record the result in the build report.'],
      costCaps: ['Cost cap: $0 per month hosting; no paid services and no cloud spend.'],
      edgeCases: [
        { id: 'scale-single-user-label', title: 'Single-user label', detail: 'This is a single-user local app. It never claims accounts, shared teams, a cache server or a queue.', test: 'Prompt and INFERENCE.json contain single-user and do not claim multi-user scaling.' },
        { id: 'scale-local-store', title: 'Local store limit', detail: 'SQLite or the local browser store is the only store; a second writer on the same file is refused with a plain message.', test: 'Two local windows writing at once keep the last complete save and show a conflict note.' },
      ],
    };
    return plan;
  }
  const a = domain.assumptions;
  const plan: ScalingPlan = {
    label: 'multi-user',
    reason: detected.reason,
    asks: [
      { id: 'concurrent', question: 'How many concurrent users?', assumed: a.concurrent },
      { id: 'ratio', question: 'What is the read/write ratio?', assumed: a.ratio },
      { id: 'realtime', question: 'What realtime needs exist?', assumed: a.realtime },
      { id: 'uploads', question: 'What uploads are needed?', assumed: a.uploads },
      { id: 'auth', question: 'What auth and tenancy model?', assumed: a.auth },
      { id: 'data', question: 'How much data per user?', assumed: a.data },
    ],
    cache: [`Cache: Redis cache key ${domain.cacheKey}, TTL ${domain.cacheTtl}`, `Cache invalidation: ${domain.invalidation}`],
    jobs: [`Background queue: ${domain.queue}`, `Job retries: ${domain.jobRetry}`, `Job idempotency: ${domain.idempotency}`],
    indexes: domain.indexList.map((x) => `Index: ${x}`),
    pagination: domain.pagination.map((x) => `Pagination: ${x}`),
    rateLimits: domain.rateLimits.map((x) => `Rate limit: ${x}`),
    pooling: `Connection pooling: ${domain.pool}`,
    statelessApi: 'Stateless API: every Node API instance keeps no session or upload state; sessions live in signed cookies or tokens, uploads go to object storage, and any instance can serve any request behind the load balancer.',
    objectStorage: `Object storage: ${domain.objectStorage}`,
    observability: domain.observability.map((x) => `Observability: ${x}`),
    loadTests: domain.loadTests.map((x) => `Load test: ${x}`),
    costCaps: domain.costCaps.map((x) => `Cost cap: ${x}`),
    edgeCases: domain.edges,
  };
  return plan;
}

export function scalingPromptLines(plan: ScalingPlan): string[] {
  const lines: string[] = [
    `Scaling label: ${plan.label}. Reason: ${plan.reason}.`,
    plan.label === 'multi-user'
      ? 'This is a multi-user app: PostgreSQL for shared data, Redis for cache and queue, auth with tenant isolation, stateless API behind a load balancer. Local-only storage is replaced by this section.'
      : 'This is a single-user local app: local storage (SQLite file, or IndexedDB in the browser-only golden game) is correct. Do not add accounts, shared cache, a queue or cloud hosting.',
    'Scalability questions (answered or assumed; edit if wrong):',
    ...plan.asks.map((a) => `- ${a.question} Assumed: ${a.assumed}`),
    ...plan.cache,
    ...plan.jobs,
    ...plan.indexes,
    ...plan.pagination,
    ...plan.rateLimits,
    plan.pooling,
    plan.statelessApi,
    plan.objectStorage,
    ...plan.observability,
    ...plan.loadTests,
    ...plan.costCaps,
  ];
  return lines;
}

/** Apply the scaling decision to the architecture: stack override for multi-user, plus scaling edge cases. */
export function applyScalingToArchitecture(arch: ArchitectureGraph, plan: ScalingPlan, domainPack: string): ArchitectureGraph {
  if (plan.label === 'multi-user') {
    const serverChoice = {
      name: 'Stateless Node 22 API + PostgreSQL 16 + Redis 7 (cache and queue) + S3-compatible object storage',
      job: 'Multi-user server, shared database, cache, queue and uploads',
      why: `${plan.reason}. PostgreSQL handles concurrent writes and tenant isolation; Redis serves cache keys with TTL and runs the background queue; object storage keeps uploads out of the API; every instance is stateless behind a load balancer.`,
      licence: 'Node MIT; PostgreSQL License; Redis RSALv2/SSPLv1 or Valkey BSD; S3 SDK Apache-2.0',
      rejected: ['Browser-only IndexedDB for shared data', 'Embedded file databases for concurrent network writers', 'In-process cache or queue on one instance', 'Session state stored in API memory'],
      revisit: 'Re-evaluate Redis licence or move to Valkey if hosting terms change; revisit sharding only after load tests exceed the stated cost cap.',
    };
    const runtime = `Multi-user service: stateless Node 22 LTS API + PostgreSQL 16 + Redis 7 (cache and queue) + S3-compatible object storage; React + Vite client; auth with tenant isolation by ${domainPack === 'booking-service' ? 'shopId' : domainPack === 'learning-game' ? 'classId' : 'workspaceId'}.`;
    const dataStorage = plan.label === 'multi-user'
      ? `PostgreSQL 16 is the source of truth for shared data, with tenant isolation on every query. Redis holds cache keys with TTL and invalidation, and runs the background queue with retries and idempotency keys. Uploads live in S3-compatible object storage with signed URLs. See the Scaling and concurrency section for keys, indexes, pagination, limits, pooling, observability, load tests and cost caps.`
      : arch.dataStorage;
    const localChoice = /IndexedDB|localStorage|local-first|on this device|browser-only/i;
    return {
      ...arch,
      stack: {
        ...arch.stack,
        runtime,
        choices: [...arch.stack.choices.filter((c) => !localChoice.test(`${c.name} ${c.why} ${c.job}`)), serverChoice],
        rejected: [...arch.stack.rejected.filter((r) => !localChoice.test(r)), 'Single-process in-memory store for shared data', 'Browser-local storage for shared records'],
      },
      systems: arch.systems.map((s) => s.id === 'data-store' ? { ...s, responsibility: 'Read, validate and write shared data in PostgreSQL through the API with tenant isolation on every query; commit, then delete the affected Redis cache keys.' } : s),
      files: arch.files.map((f) => /data\.ts|store|repository/i.test(f.path) && localChoice.test(f.responsibility) ? { ...f, responsibility: 'PostgreSQL repository through the server API, schema version, export/import and recovery.' } : f),
      dataStorage: arch.screens.length ? dataStorage : arch.dataStorage,
      edgeCases: [...arch.edgeCases, ...plan.edgeCases],
    };
  }
  return {
    ...arch,
    edgeCases: [...arch.edgeCases, ...plan.edgeCases],
  };
}

/** Rewrite local-only pack nodes when the brief is multi-user, so no node claims local storage. */
export function applyScalingToNodes<T extends { id: string; label: string; value: string }>(nodes: T[], plan: ScalingPlan): T[] {
  if (plan.label !== 'multi-user') return nodes;
  const rewrite = (text: string) => text
    .replace(/IndexedDB/g, 'PostgreSQL')
    .replace(/on this device/gi, 'in the shared PostgreSQL database')
    .replace(/local save/gi, 'shared server save')
    .replace(/local-first/gi, 'multi-user')
    .replace(/local document/gi, 'shared workspace record')
    .replace(/browser-local/gi, 'server-side');
  return nodes.map((n) => {
    if (n.id === 'constraint.local-first') {
      return { ...n, label: 'Multi-user shared data', value: 'Version one saves to PostgreSQL through the stateless API with tenant isolation; Redis caches reads and runs the queue. Accounts are required for shared records.' };
    }
    if (n.id === 'constraint.timebox-scope') {
      return { ...n, value: rewrite(n.value) };
    }
    if (/IndexedDB|on this device|local-first|local document/i.test(n.value) || /IndexedDB|on this device/i.test(n.label)) {
      return { ...n, label: rewrite(n.label), value: rewrite(n.value) };
    }
    return n;
  });
}
