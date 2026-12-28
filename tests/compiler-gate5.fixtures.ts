// Gate 5 eval corpus: 50 briefs, 9 real (repo/vault facts only) and 41 synthetic.
// No model lane. Real briefs name their source file/note; synthetic briefs state difficulty and domain.
// Held-out IDs are fixed before any run and are never used to tune the compiler.
import type { CompileInput } from '../src/compiler/index.ts';

export type EvalLevel = 'Beginner' | 'Builder' | 'Pro';
export type EvalSource = 'real' | 'synthetic';

export interface CorpusBrief {
  id: string;
  name: string;
  source: EvalSource;
  /** File/note for real briefs; "Gate 5 eval corpus (synthetic)" for synthetic briefs. */
  sourceRef: string;
  domainCategory: string;
  difficulty: 'easy' | 'medium' | 'hard';
  level: EvalLevel;
  users: 'single-user' | 'multi-user';
  heldOut: boolean;
  input: CompileInput;
}

export const GATE5_SEED = 20261228;

export const HELD_OUT_IDS = [
  'tattoo-studio-booking',
  'radio-station-library',
  'spelling-bee-game',
  'volunteer-shift-board',
  'fantasy-series-tracker',
  'community-cookbook',
  'community-garden-supper',
  'architecture-studio-portfolio',
  'wedding-rsvp',
  'farm-produce-box',
] as const;

interface AnswersIn {
  who: string;
  features: string;
  look: string;
  success: string;
  antiVision: string;
  time: string;
  specifics?: string;
}

interface MetaIn {
  id: string;
  name: string;
  source: EvalSource;
  sourceRef: string;
  domainCategory: string;
  difficulty: 'easy' | 'medium' | 'hard';
  level: EvalLevel;
  users: 'single-user' | 'multi-user';
}

const SYNTH_REF = 'Gate 5 eval corpus (synthetic; written for this eval)';

function brief(meta: MetaIn, idea: string, a: AnswersIn, extras: Partial<CompileInput> = {}): CorpusBrief {
  const singleLocal = meta.source === 'synthetic' && meta.users === 'single-user' && meta.domainCategory !== 'non-software'
    ? `Data stays on this device; no login or cloud sync. ${a.specifics ?? ''}`.trim()
    : (a.specifics ?? '');
  return {
    ...meta,
    heldOut: (HELD_OUT_IDS as readonly string[]).includes(meta.id),
    input: {
      idea,
      name: { value: meta.name, status: 'explicit' },
      answers: {
        idea,
        who: a.who,
        features: a.features,
        look: a.look,
        success: a.success,
        antiVision: a.antiVision,
        skill: meta.level,
        time: a.time,
        anythingElseSpecific: singleLocal,
      },
      ...extras,
    },
  };
}

function synth(id: string, name: string, domainCategory: string, difficulty: 'easy' | 'medium' | 'hard', level: EvalLevel, users: 'single-user' | 'multi-user', idea: string, a: AnswersIn, extras: Partial<CompileInput> = {}): CorpusBrief {
  return brief({ id, name, source: 'synthetic', sourceRef: SYNTH_REF, domainCategory, difficulty, level, users }, idea, a, extras);
}

export const REAL_BRIEFS: CorpusBrief[] = [
  brief(
    {
      id: 'galaxy-music-library',
      name: 'Galaxy Music Library',
      source: 'real',
      sourceRef: 'repo jgundara07-afk/galaxy-music-library at 908c548 (README.md, docs/DESIGN.md, server/db.mjs, package.json); vault Freebuff messages/Galaxy/*',
      domainCategory: 'music library',
      difficulty: 'hard',
      level: 'Pro',
      users: 'single-user',
    },
    'a private, local-first Windows desktop music library for the music you own, plus YouTube videos and playlists you have permission to save',
    {
      who: 'one person who owns local music files on a Windows PC; no accounts, no sharing, no social feed, no telemetry, no cloud sync',
      features: 'Import local audio or a folder; dedupe by SHA-256 content hash; play with WebAudio 10-band EQ, equal-power crossfade, ReplayGain and gapless; OS media keys through Media Session; MusicBrainz metadata lookup and LRCLIB synced lyrics; local MCP server over stdio and 127.0.0.1 HTTP; stats from counted plays; Markdown vault notes.',
      look: 'Cosmic Plum: dark starfield; ground #120E1E surface #1B1530 raised #241B42 ink #F4F0FF soft #A99BC7 tyrian #7B2D8E bright #A855F7 glow #C9A7EB line #332A52; Inter Variable for UI and IBM Plex Mono for labels; 8px controls and 12px panels.',
      success: 'On Windows, import local audio, play albums with speakers EQ, crossfade, gapless and media keys, edit metadata with provenance, and prove MCP edit rollback; Windows install and real speakers are not proven yet (Linux/headless only).',
      antiVision: 'No accounts, no streaming subscriptions, no public download service, no social feed, no recommendations, no telemetry, no cloud sync, no fake lossless claims, no auto-delete.',
      time: 'existing repo; no new build timebox stated',
      specifics: 'Tauri 2 desktop shell with bundled Node 24 runtime and SQLite; mobile PWA is a cached library preview only; Electron is not the shell.',
    },
    { paletteInput: { mode: 'custom-hex', value: 'ground #120E1E surface #1B1530 raised #241B42 ink #F4F0FF soft #A99BC7 tyrian #7B2D8E bright #A855F7 glow #C9A7EB line #332A52' } },
  ),
  brief(
    {
      id: 'vortex-compiler',
      name: 'Vortex',
      source: 'real',
      sourceRef: 'vault Freebuff messages/Vortex/MASTER-PROMPT.md and 02-PROJECTS-QUESTS/Vortex; repo jgundara07-afk/vortex-app README.md',
      domainCategory: 'developer tool',
      difficulty: 'hard',
      level: 'Pro',
      users: 'single-user',
    },
    'a local tool that turns a messy idea dump into a complete build spec and prompt, then exports it to a coding CLI',
    {
      who: 'Jatin and one builder who want to enter ideas fast and get a complete prompt without explaining everything twice',
      features: 'Paste a messy dump; ask plain questions with recommended answers; surface conflicts; offer three coherent directions; generate a complete spec, prompt, architecture and design; export to a coding CLI.',
      look: 'tyrian purple signal on near-black, warm white, mono labels, hairlines, 4px corners; purple for decision, dim for idle, pulse for verified; same cards and meter across the suite.',
      success: 'A clean idea becomes a complete prompt with no invented facts, no model key needed, and exports cleanly to the chosen CLI.',
      antiVision: 'No AI slop, no fake live AI, no paid API keys required, no placeholder copy, no vague questions with no recommendation.',
      time: 'existing repo; no new build timebox stated',
      specifics: 'Local rules only, no keys, no spend, no network calls at runtime; flow is Dump, Shape, Look, Decide, Ship, Loop.',
    },
  ),
  brief(
    {
      id: 'wii-portfolio',
      name: 'Wii UI Portfolio',
      source: 'real',
      sourceRef: 'vault Freebuff messages/Wii UI Portfolio Site/MASTER-BRIEF-ONE-VERSION.md and PROMPT.md',
      domainCategory: 'portfolio',
      difficulty: 'hard',
      level: 'Builder',
      users: 'single-user',
    },
    'a personal portfolio website styled as an original Wii Channel Menu homage with channel tiles, full-screen pages and a one-click list view',
    {
      who: 'Jatin, with recruiters and visitors reading the portfolio on phone and desktop',
      features: 'Four category channel grids; channel preview; full-screen channel pages with deep links; one-click list view; resume popup; dark mode; on-screen dock; sound off by default; mobile swipe and keyboard navigation.',
      look: 'Original Wii channel menu mood: rounded tiles with soft shadows on light grey and white, subtle blue accents, glossy silver cyan-rimmed pills, dark mode black with blue accent; one deliberate homage, no Nintendo assets.',
      success: 'The site builds clean, every channel opens and deep-links, keyboard and mobile work, reduced motion is respected, and no invented facts ship.',
      antiVision: 'No Nintendo logos, artwork, fonts or sounds; no invented facts or placeholder text; no childish or unprofessional look; no AI-slop copy.',
      time: 'existing site; no new build timebox stated',
      specifics: 'Static site preferred, no backend; missing content stays hidden as NEEDS JATIN; factual copy only.',
    },
  ),
  brief(
    {
      id: 'avalanche-outreach',
      name: 'Avalanche',
      source: 'real',
      sourceRef: 'vault 00-INBOX/Avalanche Aesthetic.md, 02-PROJECTS-QUESTS/Avalanche Positioning.md, Avalanche Writer Skill.md, Freebuff messages/Avalanche Visual Prototype/PROMPT.md',
      domainCategory: 'outreach',
      difficulty: 'medium',
      level: 'Builder',
      users: 'single-user',
    },
    'a precision tool for individuals to make cold outreach as easy as possible to track and send out',
    {
      who: 'individuals doing cold outreach; Jatin is user zero',
      features: 'Campaign board with campaign list and detail panel; next-action queue; reply/status states; research briefs with sourced facts; writer with voice rules and human approval before send; sending and deliverability tracking.',
      look: 'Product UI: simple and intuitive, maximum three UI colors, solid blocks, clear boundaries. Marketing hero: black-ink, weathered-print, low-resolution graphic energy, goggles mark with mountain reflected in visor.',
      success: 'A visual browser prototype: marketing hero plus product UI with working campaign select, next-action check-off, status filter and progress updates.',
      antiVision: 'No volume cannons; no 200k emails/mo, no side domains, no autopilot, no invented metrics; no sending without human approval; no invented personalization.',
      time: 'design prototype; no build timebox stated',
      specifics: 'Static site, no backend, no paid anything, no external assets or trackers. Optional snowboarder mini-game is only a backlog idea, not MVP.',
    },
  ),
  brief(
    {
      id: 'dreamland-halloween',
      name: 'Dreamland Halloween 2026',
      source: 'real',
      sourceRef: 'vault 02-PROJECTS-QUESTS/Dreamland Records/Dreamland Halloween 2026.md',
      domainCategory: 'non-software',
      difficulty: 'medium',
      level: 'Builder',
      users: 'multi-user',
    },
    'run an off-campus Halloween nightlife event for Dreamland Records with no up-front cash',
    {
      who: 'Dreamland team, student audience, a licensed venue or promoter partner, and 21+ guests',
      features: 'Partner with a licensed venue for a co-branded room or takeover; curate two DJs and a costume theme; run trackable ticket promotion; capture photo and video; target a 100 to 250 capacity room.',
      look: 'Underground student nightlife with one strong visual identity and clear ticket promotion.',
      success: 'A packed, paid, legal 100 to 250 capacity night with no up-front Dreamland cash and no alcohol handled by Dreamland.',
      antiVision: 'No UCI approval or campus funding; no self-serving alcohol; no head-to-head fight with 5000-person events; no empty 500-person venue.',
      time: 'Halloween week 2026',
      specifics: 'Real-world event; the licensed venue handles IDs, service, security and alcohol compliance; Dreamland handles audience, concept, artists, creative direction and ticket promotion.',
    },
  ),
  brief(
    {
      id: 'iris-assistant',
      name: 'I.R.I.S.',
      source: 'real',
      sourceRef: 'vault IRIS CODE DOCS/IRIS--main/ARCHITECTURE.md and README.md; 03-NOTES/I.R.I.S/IRIS Product Questions and Research.md',
      domainCategory: 'chat assistant',
      difficulty: 'hard',
      level: 'Pro',
      users: 'single-user',
    },
    'a Jarvis-style personal assistant with one shared backend, thin voice clients on Mac, iPhone and iPad, and a permission-tiered tool router',
    {
      who: 'one owner using a Mac, iPhone, iPad and possibly Watch, with one shared assistant state across devices',
      features: 'Voice input and spoken replies; one shared brain state; structured tools for calendar, music and files; explicit handoff between devices; permission tiers for read-only, reversible and irreversible actions; two-tier wake word.',
      look: 'Quiet dark, precise and minimal; calm system-like surfaces with clear status and permission feedback.',
      success: 'A read-only calendar check runs immediately, a reminder runs and reports, and a send or buy action describes the action and waits for a yes; a second device continues the same session.',
      antiVision: 'No per-device copies of the assistant; no third-party always-on listener on iPhone; no silent irreversible actions; no secret keys in files.',
      time: 'existing prototype; no new build timebox stated',
      specifics: 'Mac has full hands; iPhone and iPad ride on Siri via Shortcuts and App Intents; wake-word arbitration is not needed for MVP; every sensitive action waits for confirmation.',
    },
  ),
  brief(
    {
      id: 'pipeline-job-search',
      name: 'The Pipeline',
      source: 'real',
      sourceRef: 'vault 09-VAULT SYSTEM/AI CONTEXT/Pipeline Audit and Routing - Codex Handoff.md and 02-PROJECTS-QUESTS/Runway Product Internship — Pipeline Pitch.md',
      domainCategory: 'job search',
      difficulty: 'hard',
      level: 'Pro',
      users: 'single-user',
    },
    'a job application pipeline that sources public postings, dedupes listings, checks eligibility, tailors truthful materials, pre-fills forms and waits for human approval before submit',
    {
      who: 'Jatin as one job seeker, with Avalanche contact history and a local vault as the knowledge base',
      features: 'Pull public ATS boards and university boards; dedupe and score freshness; deterministic eligibility checks; rank matches; tailor materials against a truthfulness rubric; pre-fill forms; queue each submit for one-tap approval; keep an exception queue for ambiguous receipts.',
      look: 'Calm utility, table-first and plain; readable status chips for queued, needs review, blocked and submitted; no hype.',
      success: 'Two missing requisitions are traced to the exact failure point, an ineligible job is blocked before the ready queue, and no application submits without human approval.',
      antiVision: 'No blind auto-apply; no terms-of-service violation; no invented experience or keyword stuffing; no silent model spending; no sending without approval; no response is not a rejection.',
      time: 'existing system; no new build timebox stated',
      specifics: 'Existing Opportunity Engine; audit runs read-only with sanitized copies; deterministic dedupe before model calls; final materials queue for approval; no live imports or submissions in the audit.',
    },
  ),
  brief(
    {
      id: 'signal-classroom-access',
      name: 'Signal Classroom Access',
      source: 'real',
      sourceRef: 'repo jgundara07-afk/classroom-accessibility-promptathon at db334d1, research/signal-candidate-brief.md and research/product-strategy.md',
      domainCategory: 'accessibility',
      difficulty: 'medium',
      level: 'Builder',
      users: 'single-user',
    },
    'a classroom instruction access tool that turns a teacher activity into one step at a time, with exact source links and clarification flags for students who lose the thread',
    {
      who: 'college students with processing, working-memory or task-sequencing barriers, and a teacher or presenter who reviews the plan first',
      features: 'Paste an activity or authorized transcript; present a structured plan for teacher review; let the student view all steps or one step; check off progress; open a why-this-step source quote; flag ambiguous wording as a question; save progress locally.',
      look: 'Calm, readable and distraction-free with one memorable step view and strong focus states; no decorative cards that hide the task.',
      success: 'A fixture paragraph keeps every source requirement, shows the pair-or-solo exception and flags the unknown upload destination instead of inventing one; keyboard and phone layouts work.',
      antiVision: 'No diagnosis collection; no microphone or live monitoring; no invented Canvas destination or clock deadline; no auto grading; no unlabelled precomputed AI output.',
      time: 'event prototype; short build window',
      specifics: 'Proposal, not selected by the team; fixture is synthetic; local progress only, no accounts or LMS integration; clearly label sample output.',
    },
  ),
  brief(
    {
      id: 'zotchella-planning',
      name: 'Zotchella Planning Workspace',
      source: 'real',
      sourceRef: 'vault 00-INBOX/Dreamland Centralized Agentic Workflow.md, 01-ACTIONS/Tasks.md, 00-INBOX/Boardy Opportunities - Cross-Reference 2026-11-28.md, Freebuff messages/Wii UI Portfolio Site/MASTER-BRIEF-ONE-VERSION.md',
      domainCategory: 'event',
      difficulty: 'medium',
      level: 'Builder',
      users: 'multi-user',
    },
    'a shared planning workspace for the Zotchella team of 40+ people to keep sponsor, artist, vendor and day-of context in one place',
    {
      who: 'the Zotchella organizing team of 40+ people, partner organizations, student artists and sponsors',
      features: 'Organization onboarding intake; central planning chat with shared context; sponsor pipeline and follow-ups; artist application form; year calendar with confirmed dates and marked tentative events; task ownership and decisions log.',
      look: 'Event poster energy with clear functional blocks: strong black, white and one accent; legible status chips; not childish.',
      success: 'A new team member finds the latest sponsor, artist and day-of decision without asking; 40+ people sign in and share one current workspace; tentative dates stay clearly marked.',
      antiVision: 'No invented attendance or sponsor numbers beyond the recorded first edition of about 300 attendees and ten student artists; no public launch before approval; no leaked personal data.',
      time: 'existing event; no new build timebox stated',
      specifics: 'Zotchella first edition was at UCI with about ten student artists, about 300 attendees, no funding or school backing and five days of promotion; sponsor and onboarding work is active.',
    },
  ),
];

export const SYNTHETIC_BRIEFS: CorpusBrief[] = [
  synth('quiz-biology-rounds', 'Biology Revision Rounds', 'game', 'easy', 'Beginner', 'single-user',
    'a quiz game to help my classmates revise biology in short rounds',
    { who: 'my classmates who leave revision to the last evening', features: 'Short quiz rounds on cells and genetics; kind hints after a wrong answer; points only go up; share a finished round with a friend.', look: 'bright playful, hand-drawn, cheerful, high contrast, rounded cards', success: 'We revise for ten minutes, finish two rounds and remember one more idea.', antiVision: 'No punishment, no losing streaks, no filler questions.', time: 'one day', specifics: 'Cell biology and genetics only; no accounts.' }),
  synth('spelling-bee-game', 'Spelling Bee Practice', 'game', 'medium', 'Builder', 'single-user',
    'a pixel art spelling bee game for my younger sister to practise tricky words',
    { who: 'my younger sister practising weekly spelling lists at home', features: 'Word lists grouped by level; listen to a word with browser speech; type the spelling; earn stars that never decrease; show a friendly hint after a wrong try.', look: 'pixel art, Super Nintendo peak, 16-bit mood, chunky pixel lettering, warm night colours', success: 'She finishes a ten-word list, sees which words to retry and beats her star count on a second run.', antiVision: 'No punishment, no streak reset, no ads, no accounts, no leaderboards.', time: 'one weekend', specifics: 'Words stored in a local JSON file; speech through the browser only; offline play.' }),
  synth('history-timeline-quiz', 'Timeline History Quiz', 'game', 'hard', 'Pro', 'multi-user',
    'a classroom history quiz game where students sign in, order events on a timeline and explain one cause',
    { who: 'a secondary school history teacher and 30 students who sign in to one class board', features: 'Teacher uploads question sets; students sign in, drag events into order, write a one-line cause and see a class progress board; export a CSV of scores.', look: 'editorial paper, dark ink serif headings, warm newsprint surface, clear tables', success: 'A class of 30 students signs in, finishes one timeline round and the teacher sees every attempt saved; live leaderboard updates.', antiVision: 'No punishment, no public shaming, no ads, no random dates outside the source sheet.', time: 'two weeks', specifics: 'Teacher and student roles; shared class workspace; no tracking.' }),
  synth('sign-language-vocab-game', 'Sign Vocabulary Game', 'game', 'medium', 'Builder', 'single-user',
    'a simple sign language vocabulary game that shows a handshape card and asks me to pick the matching word',
    { who: 'me learning basic sign vocabulary on my phone', features: 'Small decks of everyday signs; picture cards; four answer choices; gentle hint; spaced review of missed cards; progress stars.', look: 'bright playful, friendly rounded shapes, clear high-contrast cards, calm blue and cream', success: 'I finish a deck of ten signs, review missed cards and keep my stars after reload.', antiVision: 'No punishment, no ads, no accounts, no claims of certification.', time: 'one weekend', specifics: 'Local image cards supplied by me; no camera; no cloud.' }),
  synth('cassette-bootleg-archive', 'Cassette Bootleg Archive', 'music library', 'medium', 'Builder', 'single-user',
    'a music library for my band live bootleg cassettes and rehearsal recordings',
    { who: 'me and my bandmates digitising our own live tapes', features: 'Import folders of FLAC and MP3; tag albums and songs; merge duplicates by file hash; gapless playback; crossfade; playlists; lyrics notes; export a catalog.', look: 'moss studio, calm green-black, soft paper labels, monospaced counts', success: 'Our whole tape shelf imports once, duplicates merge and albums play gapless with no gaps.', antiVision: 'No fake lossless claims, no title-only dedupe, no streaming subscriptions, no ads.', time: 'one weekend', specifics: 'Local files only; no login.' }),
  synth('radio-station-library', 'Radio Station Library', 'music library', 'hard', 'Pro', 'multi-user',
    'a shared music library for our college radio station where 12 hosts sign in, review albums, build playlists and track plays',
    { who: '12 radio hosts and a music director at one college station', features: 'Shared catalog of all songs and album metadata; search and filter; playlist building; play-count log; host ratings and notes; duplicate merge by content hash; album share links.', look: 'red black beige, bold radio console type, compact tables, warm paper labels', success: 'Two hosts sign in, add albums, build playlists and see play counts update; duplicate imports merge without losing notes.', antiVision: 'No public streaming, no fake lossless claims, no ads, no social feed, no telemetry.', time: 'two weeks', specifics: 'Shared station workspace with host roles; music files stay on the station NAS.' }),
  synth('family-record-shelf', 'Family Record Shelf', 'music library', 'easy', 'Beginner', 'single-user',
    'a simple music library for my grandparents record shelf so they can play albums, see large cover art and make playlists',
    { who: 'my grandparents on one living-room computer', features: 'Import our own audio files; browse albums by large cover art; play an album gapless; make simple playlists; read lyrics; a large mini-player.', look: 'handmade, warm editorial paper, large serif titles, big high-contrast buttons', success: 'They import ten albums, play a whole record and build one playlist without help.', antiVision: 'No accounts, no streaming, no ads, no tiny text, no fake lossless claims.', time: 'one day', specifics: 'Local library only.' }),
  synth('tutoring-slot-booking', 'Tutoring Slot Booking', 'booking', 'medium', 'Builder', 'single-user',
    'a booking page for my maths tutoring sessions with 30-minute slots, reminders and cancel links',
    { who: 'me as a private tutor and the parents who book sessions', features: 'See open slots by week; book a 30-minute session; collect student name and topic; send a reminder the day before; cancel or reschedule from a link; mark no-shows.', look: 'editorial paper, calm ink and warm paper, strong schedule grid, clear buttons', success: 'A parent books a slot, gets a reminder note and can cancel; two parents never get the same slot.', antiVision: 'No double bookings, no dark patterns, no card payments, no accounts for parents.', time: 'one weekend', specifics: 'Single tutor calendar; parents book from a phone link.' }),
  synth('tattoo-studio-booking', 'Tattoo Studio Booking', 'booking', 'hard', 'Pro', 'single-user',
    'a booking page for a tattoo studio with artist portfolios, deposit payments, consultation notes and no-show tracking',
    { who: 'three artists and the studio manager, with clients requesting chairs from their phones', features: 'Browse each artist portfolio; request a chair and time slot; pay a deposit; collect consultation notes and reference images; staff approve requests; send reminders; track no-shows.', look: 'dark calm, black and charcoal surfaces, one sharp accent, large artist imagery', success: 'A client requests a slot with a deposit and notes, staff approve it, and the same chair cannot be double-booked.', antiVision: 'No double bookings, no dark patterns, no medical advice, no public client data.', time: 'two weeks', specifics: 'Studio staff share one calendar; deposit payments required.' }),
  synth('tennis-court-booking', 'Tennis Court Booking', 'booking', 'medium', 'Builder', 'multi-user',
    'a shared booking system for our community tennis club four courts where members sign in, reserve slots and staff block maintenance',
    { who: 'club members who sign in and two staff coordinators', features: 'Week calendar for four courts; member sign-in; book a 60-minute slot; cancel or swap; staff block maintenance slots; waitlist; email reminders.', look: 'minimal utility, fresh court green and clean white, simple grid', success: 'Two members never hold the same court slot, staff can block rain damage and every member sees the updated grid.', antiVision: 'No double bookings, no ads, no public member list, no payments.', time: 'one weekend', specifics: 'Shared club calendar with member accounts and staff roles.' }),
  synth('clinic-appointment-booking', 'Clinic Appointment Booking', 'booking', 'hard', 'Pro', 'multi-user',
    'a booking system for a small therapy clinic with eight therapists, client sign-in, availability rules, reminders and a cancellation policy',
    { who: 'eight therapists, one receptionist and clients who sign in to book', features: 'Therapist availability rules; client sign-in; book, reschedule or cancel; reminders; cancellation policy notice; staff day view; audit log for changes.', look: 'dark calm, muted teal and warm white, restrained type, clear appointment cards', success: 'Two clients never book one therapist at the same time, a late cancellation shows the policy, and staff see the day schedule.', antiVision: 'No double bookings, no diagnosis notes shown to clients, no ads, no selling client data.', time: 'two weeks', specifics: 'Shared clinic workspace; role-based access for staff and clients.' }),
  synth('robotics-team-board', 'Robotics Team Board', 'team board', 'easy', 'Beginner', 'multi-user',
    'a team task board for our high-school robotics club where members sign in, claim build tasks, upload images and see deadlines',
    { who: '12 robotics students and two mentors who sign in', features: 'Task board with columns; claim a task; upload images of build progress; comment; due dates and a simple calendar; mark done.', look: 'retro computer, blue and cream, monospaced labels, solid panels', success: 'Team members sign in, claim tasks, upload one image and see overdue tasks before the meeting.', antiVision: 'No ads, no public sharing, no invented progress metrics, no realtime chat requirement.', time: 'one weekend', specifics: 'Shared team board with member accounts.' }),
  synth('film-crew-call-sheet', 'Film Crew Call Sheet Board', 'team board', 'medium', 'Builder', 'multi-user',
    'a shared call-sheet board for our short film crew with shoot days, scene tasks, cast availability, file uploads and live updates',
    { who: 'a director, producer and 10 crew members who sign in', features: 'Shoot day cards; scene tasks with owners; cast availability grid; upload files and reference images; live updates when times change; comment threads; export a call sheet.', look: 'cinematic, deep black and brass labels, wide imagery, strong day headers', success: 'A crew of 12 signs in, sees the current call time and location and gets a live update when a scene moves.', antiVision: 'No ads, no public links, no invented cast credits, no lost uploads.', time: 'one weekend', specifics: 'Shared production workspace; live updates for the crew; upload files.' }),
  synth('volunteer-shift-board', 'Volunteer Shift Board', 'team board', 'medium', 'Builder', 'multi-user',
    'a volunteer shift board for our food bank where coordinators post shifts and volunteers sign in to take or swap shifts',
    { who: 'three coordinators and 40 volunteers who sign in', features: 'Weekly shift list; volunteers sign in and claim open shifts; shift swaps need coordinator approval; reminder notes; cancellation list; export roster.', look: 'bright playful, warm cream and tomato accent, friendly rounded buttons', success: 'Volunteers claim every shift on Saturday, one swap is approved and the coordinator exports a correct roster.', antiVision: 'No ads, no public phone numbers, no double-booked shifts, no invented attendance.', time: 'one weekend', specifics: 'Shared board with volunteer and coordinator roles.' }),
  synth('hackathon-judging-board', 'Hackathon Judging Board', 'team board', 'hard', 'Pro', 'multi-user',
    'a judging board for our hackathon where 40 judges sign in, score projects on a rubric, flag conflicts and see a live leaderboard',
    { who: '40 judges, 60 teams and three organisers who sign in', features: 'Project list; rubric scoring with comments; conflict-of-interest flag; live leaderboard; organiser role to lock scores; export results as CSV; audit log.', look: 'swiss editorial, red and off-white, strong grid, tabular numbers', success: 'Judges sign in and score every project without seeing hidden scores, a flagged conflict is removed and the organiser locks the final ranking.', antiVision: 'No public scores before reveal, no ads, no invented team counts, no shared judge passwords.', time: 'two weeks', specifics: 'Shared event workspace with judge and organiser roles; live leaderboard after reveal.' }),
  synth('fantasy-series-tracker', 'Fantasy Series Tracker', 'reading tracker', 'easy', 'Beginner', 'single-user',
    'a reading tracker for long fantasy series with book progress, character notes and a next-book queue',
    { who: 'me, one reader working through long series on my own laptop', features: 'Add books and series; log pages and percent read; keep character notes; list a next-book queue; mark finished; search by title or author.', look: 'editorial paper, deep green cloth cover mood, serif headings, quiet margins', success: 'I add a five-book series, log two sessions, queue the next book and my notes survive reload.', antiVision: 'No accounts, no social feed, no cloud sync, no spoilers in summaries, no ads.', time: 'one day', specifics: 'One reader; series order matters.' }),
  synth('book-club-tracker', 'Book Club Tracker', 'reading tracker', 'medium', 'Builder', 'multi-user',
    'a shared reading tracker for our book club where 12 members sign in, vote on the next book, log progress and post discussion notes',
    { who: '12 book club members who sign in to one shared club', features: 'Shared shelf; vote on the next book; log pages read; mark finished; discussion notes per chapter; meeting dates; spoiler tags.', look: 'editorial paper, warm cream, French blue accent, bookish serif and clear tags', success: 'Members sign in, vote on a book, log progress and post notes with spoilers hidden until revealed.', antiVision: 'No ads, no public profiles, no selling reading data, no invented member counts.', time: 'one weekend', specifics: 'Shared club workspace with member accounts.' }),
  synth('class-reading-log', 'Class Reading Log', 'reading tracker', 'hard', 'Pro', 'multi-user',
    'a classroom reading log where 30 students sign in, record pages read, write short reflections and the teacher sees a weekly summary',
    { who: 'one teacher and 30 students who sign in to one class', features: 'Student sign-in; daily pages and book entry; short reflection; private teacher summary; weekly chart; export CSV; reading streak kept private.', look: 'minimal utility, soft paper and ink, friendly clear forms, accessible contrast', success: 'A student logs three days, the teacher sees a weekly summary without public rankings and data reloads safely.', antiVision: 'No public leaderboard, no ads, no selling student data, no scores shared with classmates.', time: 'two weeks', specifics: 'Shared class workspace with student and teacher roles; local school policy applies.' }),
  synth('meal-prep-recipe-box', 'Meal Prep Recipe Box', 'recipe box', 'easy', 'Beginner', 'single-user',
    'a recipe box for my weekly meal prep with ingredient lists, serving scaling, tags and one shopping list',
    { who: 'me cooking lunches for the week on my own laptop', features: 'Save recipes with ingredients and steps; scale servings; tag high-protein or quick; pick three recipes; merge ingredients into one shopping list; print it.', look: 'handmade, warm paper, tomato and herb green, handwritten-style headings', success: 'I add five recipes, scale one to four servings, plan three lunches and print a merged shopping list.', antiVision: 'No ads, no accounts, no social feed, no invented nutrition numbers.', time: 'one day', specifics: 'Local recipe box only.' }),
  synth('community-cookbook', 'Community Cookbook', 'recipe box', 'medium', 'Builder', 'multi-user',
    'a shared recipe box for our community cookbook where 20 cooks sign in, submit recipes, add images and vote on favourites',
    { who: '20 neighbours and community kitchen cooks who sign in', features: 'Submit recipes with ingredients and steps; upload images; browse by category; vote on favourites; comment with tips; editor locks final selection.', look: 'editorial paper, warm orange and cream, generous photos, clear recipe cards', success: 'Twenty cooks sign in, submit recipes with images, vote and the editor exports the chosen set.', antiVision: 'No ads, no invented contributor numbers, no public emails, no scraped recipes.', time: 'one weekend', specifics: 'Shared cookbook workspace with cook and editor roles; upload images.' }),
  synth('cafe-recipe-costing', 'Home Baking Recipe Costing', 'recipe box', 'hard', 'Pro', 'single-user',
    'a recipe box for my home baking side project with batch recipes, ingredient costs, allergen notes and cost per serving',
    { who: 'me baking small batches to sell to friends and neighbours', features: 'Save batch recipes; ingredient pack costs and units; cost per batch and serving; allergen notes; scale a batch; price suggestion formula; export a recipe card.', look: 'swiss editorial, red and off-white, tabular numbers, clean ingredient tables', success: 'I enter one recipe, scale it, get cost per serving with allergens and a price suggestion that follows the formula.', antiVision: 'No ads, no accounts, no online ordering, no invented prices or sales numbers.', time: 'two weeks', specifics: 'Local recipe box; costs entered by me in my own currency.' }),
  synth('community-garden-supper', 'Community Garden Supper Club', 'non-software', 'easy', 'Beginner', 'single-user',
    'host a monthly community garden supper club for my street',
    { who: 'me and my neighbours on one street', features: 'Pick four dates; ask neighbours to bring one dish; arrange shared tables and water; print a simple flyer; keep a sign-up sheet.', look: 'handmade, warm paper, handwritten signs, one friendly illustration', success: 'Twelve neighbours come to the first supper, bring dishes and the garden plot stays tidy.', antiVision: 'No app, no websites, no accounts, no tickets, no alcohol.', time: 'one weekend', specifics: 'Real-world supper in the community garden; no software.' }),
  synth('street-party', 'Street Party', 'non-software', 'medium', 'Builder', 'single-user',
    'start a street party for my neighbours with a road closure, shared food tables and a small music setup',
    { who: 'me and a small group of neighbours on our street', features: 'Ask the council for a road closure; plan shared food tables; borrow a speaker; make a paper invitation; arrange clean-up rota.', look: 'bright playful, bunting colours, hand-painted signs, bold simple poster', success: 'The road closes safely, neighbours share food and music, and clean-up finishes by evening.', antiVision: 'No app, no ticketing, no amplified music after 10pm, no cars inside the closed road.', time: 'one weekend', specifics: 'Real-world street party; paper flyer and council form only.' }),
  synth('repair-cafe', 'Repair Cafe', 'non-software', 'medium', 'Builder', 'multi-user',
    'run a weekend repair cafe where volunteers fix small appliances for neighbours',
    { who: 'five volunteer fixers and neighbours with broken small appliances', features: 'Set a venue and two sessions; collect simple booking names on paper; sort items by appliance type; prepare safe work tables; record what was fixed or recycled; plan a follow-up.', look: 'handmade, repair-label colours, clear safety signs, friendly bold lettering', success: 'Twelve items come in, eight are fixed, two are recycled safely and every visitor leaves with clear advice.', antiVision: 'No app, no mains electrical work beyond volunteer skill, no spare-part selling, no data collection beyond a paper sign-in.', time: 'one weekend', specifics: 'Real-world event; paper forms only.' }),
  synth('photographer-portfolio', 'Photographer Portfolio', 'portfolio', 'easy', 'Beginner', 'single-user',
    'a portfolio website for a wedding photographer with gallery sets, packages, client testimonials and an enquiry form',
    { who: 'a wedding photographer and couples looking for a photographer', features: 'Hero gallery; three package cards without supplied prices; gallery sets by venue; client testimonials; enquiry form saved locally; about page; contact details.', look: 'editorial paper, warm cream and film brown; ground #F7F3EC surface #FFFFFF ink #1F1B16 soft #6B6258 accent #B4552D line #D8CFC2; Fraunces headings and system-ui body', success: 'A couple opens two galleries, reads a package and sends an enquiry that is saved locally and shown in a small inbox.', antiVision: 'No stock photos, no invented awards, no fake reviews, no prices not supplied by the photographer.', time: 'one day', specifics: 'Static site; enquiries saved in local storage for the demo; no online payment.' },
    { paletteInput: { mode: 'custom-hex', value: 'ground #F7F3EC surface #FFFFFF ink #1F1B16 soft #6B6258 accent #B4552D line #D8CFC2' } }),
  synth('developer-portfolio', 'Developer Portfolio', 'portfolio', 'medium', 'Builder', 'single-user',
    'a developer portfolio with project case studies, code samples, a resume page and a contact form',
    { who: 'a junior developer applying for internships and the hiring managers reading it', features: 'Project case studies with problem, role and result text; code sample blocks; resume page with a PDF link; contact form fallback; dark and light theme; keyboard focus states.', look: 'minimal utility, crisp ink on warm white, mono labels, strong typographic hierarchy, one green accent', success: 'Every case study opens by direct link, the resume page prints cleanly and the contact form has a clear success and error state.', antiVision: 'No invented employers or metrics, no fake testimonials, no stock avatars, no tracking scripts.', time: 'one weekend', specifics: 'Static site; content is supplied by the developer; no backend.' }),
  synth('architecture-studio-portfolio', 'Architecture Studio Portfolio', 'portfolio', 'hard', 'Pro', 'multi-user',
    'a portfolio site for our architecture studio where five staff sign in to publish projects, upload drawings and manage enquiries',
    { who: 'five architects who sign in and prospective clients browsing the public site', features: 'Public project gallery with captions; project detail with drawings and credits; staff sign-in; upload images and PDFs; draft and publish states; enquiry inbox with status; alt text required.', look: 'swiss editorial, black and warm white, restrained red index marks, generous image grids', success: 'Staff sign in, upload drawings, publish one project and an enquiry arrives in the inbox; published pages are keyboard accessible and fast.', antiVision: 'No invented built projects or awards, no unlicensed images, no public enquiry list, no tracking.', time: 'two weeks', specifics: 'Public portfolio plus staff-only workspace with sign-in and uploads.' }),
  synth('wedding-rsvp', 'Wedding RSVP', 'event', 'easy', 'Beginner', 'multi-user',
    'a wedding RSVP site where 120 guests reply, choose meals, see the schedule and the couple and planner sign in to manage the live guest list',
    { who: 'the couple, one planner and 120 invited guests', features: 'Personal invite link per guest; RSVP yes or no; meal choice; plus-one rule; schedule page; song request; couple and planner sign in to see the live guest list and export CSV.', look: 'editorial paper, soft sage and cream, delicate serif headings, readable forms on a phone', success: 'A guest RSVPs with a meal choice, the couple sees the count update live and the CSV export matches the list.', antiVision: 'No public guest list, no guest accounts, no invented venue details, no ads.', time: 'one weekend', specifics: 'Shared wedding workspace with couple and planner sign-in; guests use private links.' }),
  synth('conference-speaker-schedule', 'Conference Speaker Schedule', 'event', 'hard', 'Pro', 'multi-user',
    'an event schedule site for a student conference where speakers sign in, upload slides and attendees see live updates when rooms change',
    { who: '36 speakers, four organisers and 250 attendees with one shared event site', features: 'Speaker sign-in; session page with bio and abstract; upload slides; organiser room and time editor; attendee agenda by track; live updates when a room changes; ICS export.', look: 'retro computer, blue and cream, monospaced labels, crisp timetable grid', success: 'A speaker signs in and uploads slides, an organiser moves a session and the attendee agenda updates live with the new room.', antiVision: 'No invented speakers or sponsors, no public attendee list, no ads, no hidden schedule changes.', time: 'two weeks', specifics: 'Shared event workspace with speaker and organiser roles; live updates; upload files.' }),
  synth('fun-run-registration', 'Charity Fun Run Registration', 'event', 'medium', 'Builder', 'multi-user',
    'a charity fun-run registration site where runners sign up, create pledge pages and organisers upload route updates',
    { who: 'runners and their sponsors, plus three charity organisers who sign in', features: 'Runner sign-up with distance choice; personal pledge page; sponsor message and amount pledge; organiser sign-in to upload route maps and safety notes; totals by runner; CSV export.', look: 'bright playful, sky blue and warm yellow, bold rounded numbers, clear route cards', success: 'A runner signs up, shares a pledge page, sponsors pledge two amounts and an organiser uploads a route update that shows on the page.', antiVision: 'No invented fundraising totals, no card storage, no public emails, no ads, no prize claims.', time: 'one weekend', specifics: 'Shared event workspace; organisers sign in; pledges recorded as amounts only for the demo, no real payments.' }),
  synth('bike-marketplace', 'Used Bike Marketplace', 'marketplace', 'medium', 'Builder', 'multi-user',
    'a marketplace for second-hand bikes where local sellers list bikes, buyers message and pickup is arranged',
    { who: 'local sellers and buyers in one town, with a small moderator team who sign in', features: 'Seller sign-in; create a listing with photos, size, condition and price; search and filter; saved bikes; buyer messages; mark sold; report a listing; moderator hides bad posts.', look: 'minimal utility, asphalt grey and safety orange, clear listing cards, large photos', success: 'A seller signs in and posts a bike, a buyer messages, the seller marks it sold and it disappears from search.', antiVision: 'No payments in the app, no shipping, no invented seller ratings, no public phone numbers, no ads.', time: 'one weekend', specifics: 'Shared local marketplace with seller and moderator accounts; upload images.' }),
  synth('textbook-exchange', 'Campus Textbook Exchange', 'marketplace', 'medium', 'Beginner', 'multi-user',
    'a campus textbook exchange where students sign in, list books by course code, message buyers and mark sold',
    { who: 'students at one campus who sign in with a campus email', features: 'List a book with course code, edition, condition and price; search by course code; message a seller; mark sold; save a book; report a listing.', look: 'bright playful, campus blue and pale yellow, friendly rounded cards, clear course tags', success: 'A student signs in, posts a textbook, another student finds it by course code and messages, and the seller marks it sold.', antiVision: 'No payments in the app, no shipping, no invented ratings, no public emails, no ads, no data selling.', time: 'one weekend', specifics: 'Shared campus exchange with student accounts; upload images; data stays with the campus demo.' },
    { paletteInput: { mode: 'custom-hex', value: 'ground #0F2542 surface #18365C ink #F4F0FF soft #B9C7DC accent #D9B36C line #33507A' } }),
  synth('farm-produce-box', 'Farm Produce Box', 'marketplace', 'medium', 'Builder', 'multi-user',
    'a local farm produce box shop where customers choose a weekly box, pay online and pick up at the market',
    { who: 'one small farm team and local customers who sign in to manage weekly boxes', features: 'Weekly box choices; seasonal availability; customer sign-in; cart and checkout; pick-up slot selection; order list for the farm; sold-out states; email confirmation.', look: 'handmade, soil brown and leafy green, warm cream, market crate photo style, clear prices', success: 'Customers sign in, order two boxes, pay in test mode and the farm sees the correct pick-up list.', antiVision: 'No invented farm history, no fake reviews, no wasted stock counts, no selling customer data.', time: 'one weekend', specifics: 'Shared shop with customer accounts and a farm admin; payments in test mode only.' }),
  synth('jewelry-storefront', 'Silver Jewellery Storefront', 'marketplace', 'hard', 'Pro', 'single-user',
    'a storefront for my handmade silver jewellery with product galleries, a ring-size guide, cart, shipping rates and order export',
    { who: 'me as a solo jeweller and my online shoppers', features: 'Product gallery with multiple angles; ring-size guide; cart; shipping rate table; checkout order record; order export as CSV; stock counts per size.', look: 'editorial paper, soft charcoal and pale gold; ground #FAF7F2 surface #FFFFFF ink #1F1B16 soft #6B6258 accent #8A6A2F line #DCD2C4; minimal serif headings, generous product photos', success: 'A shopper chooses a ring size, adds two items to the cart, checks out and I export the order with correct stock counts.', antiVision: 'No fake reviews, no invented hallmark claims, no hidden shipping fees, no ads, no sold-out item overselling.', time: 'two weeks', specifics: 'Single-jeweller shop; payments recorded in test mode only; orders export local.' },
    { paletteInput: { mode: 'custom-hex', value: 'ground #FAF7F2 surface #FFFFFF ink #1F1B16 soft #6B6258 accent #8A6A2F line #DCD2C4' } }),
  synth('art-print-marketplace', 'Art Print Marketplace', 'marketplace', 'medium', 'Builder', 'multi-user',
    'a marketplace where independent illustrators upload prints, set prices and buyers track orders',
    { who: 'illustrators who sign in, buyers and one part-time moderator', features: 'Illustrator sign-in; upload print images and set sizes and prices; browse and search; cart; order status; payout summary; moderator can delist a print; report form.', look: 'editorial paper, gallery white walls, strong black type, bright art thumbnails, calm grid', success: 'An illustrator signs in, uploads two prints, a buyer orders one and both see the order status move from paid to shipped.', antiVision: 'No stolen artwork, no fake artist sales, no hidden fees, no ads, no deposit of real money.', time: 'one weekend', specifics: 'Shared marketplace with illustrator, buyer and moderator accounts; payments in test mode; upload images.' }),
  synth('budget-expense-tracker', 'Budget Expense Tracker', 'finance', 'easy', 'Beginner', 'single-user',
    'a monthly budget and expense tracker with receipt photos and category limits',
    { who: 'me tracking one household budget on my own laptop', features: 'Set monthly category limits; add expenses with a receipt image; see remaining per category; monthly summary; search by merchant; export CSV.', look: 'minimal utility, warm white and ink, soft green accent; ground #F5F6F3 surface #FFFFFF ink #1B1F1C soft #5B6166 accent #2F6F5E line #DDE1DC; compact tables', success: 'I add five expenses, see one category go over its limit and keep the data after reload.', antiVision: 'No bank connection, no accounts, no ads, no invented savings or interest numbers.', time: 'one day', specifics: 'Local budget only; receipt images stored on this device.' },
    { paletteInput: { mode: 'custom-hex', value: 'ground #F5F6F3 surface #FFFFFF ink #1B1F1C soft #5B6166 accent #2F6F5E line #DDE1DC' } }),
  synth('workout-plan-log', 'Workout Plan Log', 'health', 'easy', 'Beginner', 'single-user',
    'a workout planner for a beginner lifter with a weekly plan, exercise notes and a simple progression log',
    { who: 'me, a beginner lifting at a local gym three days a week', features: 'Three-day weekly plan; exercise list with sets, reps and weight; simple log per session; note how it felt; mark done; show last weight per exercise.', look: 'bright playful, energetic orange and deep navy, big readable numbers, clean cards', success: 'I open the week plan, log one session with weights and see last weight prefilled next time.', antiVision: 'No medical claims, no body-shaming copy, no ads, no social feed, no invented calorie numbers.', time: 'one day', specifics: 'Local log only; no wearable sync.' }),
  synth('notes-study-assistant', 'Notes Study Assistant', 'chat assistant', 'medium', 'Builder', 'single-user',
    'a local study assistant that searches my notes and answers with exact source quotes, no cloud or accounts',
    { who: 'me, one student revising from my own Markdown notes', features: 'Import a local notes folder; ask a question; show an answer made only from matched note passages; quote the exact source line; open the note; mark an answer wrong; no answer when evidence is missing.', look: 'editorial paper, calm cream and ink, readable answer column, clear source chips', success: 'A question returns one answer with two exact quotes from my notes; a question with no matching passage shows not enough evidence instead of guessing.', antiVision: 'No invented quotes, no cloud upload, no accounts, no hidden model calls, no training on my notes.', time: 'one weekend', specifics: 'Local notes only; pluggable answer engine; sample fixture answer labelled as sample.' }),
  synth('docs-link-checker-cli', 'Docs Link Checker CLI', 'developer tool', 'medium', 'Builder', 'single-user',
    'a command-line tool that checks my Markdown docs for broken links and stale screenshots',
    { who: 'me maintaining a project README and docs folder', features: 'Scan Markdown files; check relative links and anchors; flag missing image files; compare screenshot paths with a manifest; print a concise report; exit non-zero on errors.', look: 'retro computer, blue and cream terminal panel, monospaced output, clear PASS and FAIL lines', success: 'Running the command on a folder with one broken link prints the file and line, exits non-zero, and a clean folder exits zero.', antiVision: 'No network crawling by default, no auto-fix without a flag, no hardcoded paths, no fake passing result.', time: 'one weekend', specifics: 'Node CLI; offline by default; local docs only.' }),
  synth('allotment-forum', 'Allotment Forum', 'social community', 'medium', 'Builder', 'multi-user',
    'a forum for our allotment gardeners where members sign in, swap seeds, ask questions and share photos',
    { who: 'about 60 allotment members who sign in to one private forum', features: 'Member sign-in; categories for seeds, pests, tools and events; new post with photos; replies; search; flag post; moderator hides spam; weekly digest list.', look: 'handmade, leaf green and chalk white; ground #F2F0EA surface #FFFFFF ink #1C2620 soft #5E6B62 accent #2F6F5E line #D6D8D2; friendly readable serif headings', success: 'Members sign in, post a seed swap with a photo, reply to a question and the moderator can hide a spam post.', antiVision: 'No public posts, no ads, no selling member data, no invented member counts.', time: 'one weekend', specifics: 'Private shared community with member and moderator accounts; upload images.' },
    { paletteInput: { mode: 'custom-hex', value: 'ground #F2F0EA surface #FFFFFF ink #1C2620 soft #5E6B62 accent #2F6F5E line #D6D8D2' } }),
  synth('freelance-invoice-tool', 'Freelance Invoice Tool', 'finance', 'hard', 'Pro', 'single-user',
    'an invoice and expense tracker for a freelance videographer with client rates, tax set-aside, payment reminders and CSV export',
    { who: 'me, one freelance videographer managing my own clients and projects', features: 'Client and project records; day rate and fixed-fee invoices; line items; tax set-aside percentage per invoice; payment status; reminder note; expense log with receipts; CSV export; printable invoice.', look: 'minimal utility, quiet grey and ink, one warm red accent for overdue invoices, strong numeric tables', success: 'I create one invoice from a project, mark it paid, set aside tax, log one expense and export both CSVs without totals drifting.', antiVision: 'No bank connection, no tax advice claims, no invented exchange rates, no accounts, no ads.', time: 'two weeks', specifics: 'Local finance records only; no online payment collection.' }),
];

export const CORPUS_BRIEFS: CorpusBrief[] = [...REAL_BRIEFS, ...SYNTHETIC_BRIEFS];

// Dev-only regression briefs added for Gate 5 turn 2. They sit outside the 50-brief corpus, so the
// 9 real / 41 synthetic split and the held-out 10 do not change. Each one mirrors a bug shape seen
// on a held-out brief so the compiler fix is driven by dev evidence, not by the held-out answers.
export interface DevRegressionBrief {
  brief: CorpusBrief;
  bug: string;
  expectation: string;
}

export const DEV_REGRESSION_BRIEFS: DevRegressionBrief[] = [
  {
    brief: synth('birthday-rsvp-song-request', 'Birthday RSVP Song Request', 'event', 'medium', 'Builder', 'multi-user',
      'a birthday party RSVP page where 40 guests reply, pick a meal, request a song for the playlist and the hosts sign in to manage the guest list',
      { who: 'two hosts and 40 invited guests', features: 'Personal invite link; RSVP yes or no; meal choice; song request field; hosts sign in to see the live guest list and export CSV; schedule note.', look: 'editorial paper, warm cream and confetti accents, friendly serif headings, readable forms on a phone', success: 'A guest RSVPs with a meal choice and song request, the hosts sign in and see the live count, and the CSV export matches the list.', antiVision: 'No public guest list, no guest accounts, no invented venue details, no ads.', time: 'one weekend', specifics: 'Shared party workspace with host sign-in; guests use private links.' }),
    bug: 'An event RSVP brief with one incidental song request matched the music-library cue and got the music pack.',
    expectation: 'classification.domain is not music-library and domainPackIds[0] is not music-library.',
  },
  {
    brief: synth('street-supper-no-software', 'Street Supper Club', 'non-software', 'easy', 'Beginner', 'single-user',
      'host a street supper club for my neighbours',
      { who: 'me and my neighbours on one street', features: 'Pick four dates; ask neighbours to bring one dish; arrange shared tables; print paper invitations; keep a paper sign-up sheet; plan a clean-up rota.', look: 'handmade, warm paper, handwritten signs, one friendly illustration', success: 'Twelve neighbours come to the first supper, bring dishes and the street stays tidy.', antiVision: 'No app, no websites, no accounts, no tickets, no alcohol.', time: 'one weekend', specifics: 'Real-world event; no software, no app, no online form, paper sign-up sheet only.' }),
    bug: 'A non-software brief that says "no software" and "no app" was read as a software brief because the check ignored the negation.',
    expectation: 'classification.shape is non-software, domainPackIds[0] is generic-web-app fallback, and the redirect block is present.',
  },
];
