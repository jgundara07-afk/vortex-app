// Gate 1 slice 2 fixtures. These are fixtures, not live model runs.
// Held-out paraphrases: none of these use the golden answers or the golden wording.
import type { CompileInput } from '../src/compiler/index.ts';

export interface HeldOutFixture {
  id: string;
  label: string;
  input: CompileInput;
  expectedDomain: string;
  expectedShape: string;
  expectedPack: string;
  expectedGeneric: boolean;
  expectRedirect?: boolean;
}

export const MUSIC_ANSWERS = {
  idea: 'a local music library for my vinyl rips',
  who: 'Me, a record collector with a few thousand files',
  features: 'Import folders of FLAC and MP3 files, dedupe by audio content, tag albums, show true quality (no fake lossless), play albums gapless with crossfade, build playlists, read lyrics, export notes to my Obsidian vault and expose a read-only MCP endpoint for local agents.',
  look: 'moss studio, calm green-black',
  success: 'My whole collection imports once, duplicates merge by content, and gapless albums have no gaps.',
  antiVision: 'No fake lossless claims, no title-only dedupe, no filler',
  skill: 'Builder',
  time: 'one day',
  anythingElseSpecific: 'Mini-player always visible; data saved on this device.',
};

// Caller's own neutral style picks (never Galaxy Night/Space Grotesk for these two packs).
export const MUSIC_PICKS = { paletteId: 'moss-studio', fontId: 'archivo' };
export const BOOKING_PICKS = { paletteId: 'paper-ink', fontId: 'archivo' };

export const BOOKING_ANSWERS = {
  idea: 'a booking page for a neighbourhood barber shop',
  who: 'The shop owner and walk-in clients',
  features: 'Book a chair with a barber, see open slots, take a deposit and card payments, send reminder texts, cancel or reschedule, mark no-shows.',
  look: 'warm paper and ink',
  success: 'Two people never get the same chair and every client gets a reminder the day before.',
  antiVision: 'No double bookings, no dark patterns',
  skill: 'Beginner',
  time: 'one day',
  anythingElseSpecific: 'Chairs and staff share one calendar; customers book from a phone.',
};

export const HELD_OUT: HeldOutFixture[] = [
  {
    id: 'heldout-music-vinyl',
    label: 'vinyl rips, audio content dedupe, true quality, gapless, vault and MCP (paraphrase of Galaxy shape)',
    input: { idea: MUSIC_ANSWERS.idea, answers: MUSIC_ANSWERS, picks: MUSIC_PICKS },
    expectedDomain: 'music-library',
    expectedShape: 'player',
    expectedPack: 'music-library',
    expectedGeneric: false,
  },
  {
    id: 'heldout-booking-barber',
    label: 'barber chair booking with deposit, reminders and no-show (paraphrase of Barber shape)',
    input: { idea: BOOKING_ANSWERS.idea, answers: BOOKING_ANSWERS, picks: BOOKING_PICKS },
    expectedDomain: 'booking-service',
    expectedShape: 'workflow',
    expectedPack: 'booking-service',
    expectedGeneric: false,
  },
  {
    id: 'heldout-learning-revise',
    label: 'quiz game for classmates to revise biology in short rounds (learning paraphrase)',
    input: {
      idea: 'a quiz game to help my classmates revise biology in short rounds',
      answers: {
        idea: 'a quiz game to help my classmates revise biology in short rounds',
        who: 'my classmates who leave revision to the last evening',
        features: 'short quiz rounds, kind hints when I get it wrong, points that only go up, share a round with a friend',
        look: 'bright playful, hand-drawn, cheerful',
        success: 'we revise for ten minutes and remember one more idea',
        antiVision: 'no punishment, no losing streaks, no filler',
        skill: 'Beginner',
        time: 'one day',
        anythingElseSpecific: 'cell biology and genetics.',
      },
    },
    expectedDomain: 'learning-game',
    expectedShape: 'game',
    expectedPack: 'learning-game',
    expectedGeneric: false,
  },
  {
    id: 'heldout-generic-reading',
    label: 'reading list and notes tracker (unshipped productivity domain: honest generic path)',
    input: {
      idea: 'an app to track my reading list, notes and finished books',
      answers: {
        idea: 'an app to track my reading list, notes and finished books',
        who: 'me first',
        features: 'add books, mark finished, keep short notes, search by author',
        look: 'calm and clean',
        success: 'I can find any note in two clicks and the list survives a reload',
        antiVision: 'no ads, no filler',
        skill: 'Beginner',
        time: 'one weekend',
        anythingElseSpecific: 'data saved on this device.',
      },
    },
    expectedDomain: 'productivity-tracker',
    expectedShape: 'tracker',
    expectedPack: 'generic-web-app',
    expectedGeneric: true,
  },
  {
    id: 'heldout-generic-ceramics',
    label: 'handmade ceramics shop with cart and pick-up (unshipped commerce domain: honest generic path)',
    input: {
      idea: 'a small shop that sells handmade ceramics with a cart and pick-up',
      answers: {
        idea: 'a small shop that sells handmade ceramics with a cart and pick-up',
        who: 'me first, then local customers',
        features: 'show products, add to cart, choose pick-up day, export orders as JSON',
        look: 'bright playful, warm',
        success: 'ten orders round-trip and the list survives a reload',
        antiVision: 'no ads, no filler',
        skill: 'Builder',
        time: 'one day',
        anythingElseSpecific: 'phone first.',
      },
    },
    expectedDomain: 'commerce-store',
    expectedShape: 'storefront',
    expectedPack: 'generic-web-app',
    expectedGeneric: true,
  },
  {
    id: 'heldout-non-software-cinema',
    label: 'street cinema night (non-software brief: redirect block, not a fake app)',
    input: {
      idea: 'open a neighbourhood cinema night for my street',
      answers: {
        idea: 'open a neighbourhood cinema night for my street',
        who: 'me and three neighbours',
        features: 'pick two films, find a room, print a poster, plan snacks, invite people',
        look: 'handmade, warm',
        success: 'thirty people come and the room is free',
        antiVision: 'no apps',
        skill: 'Beginner',
        time: 'one weekend',
        anythingElseSpecific: '',
      },
    },
    expectedDomain: 'non-software',
    expectedShape: 'non-software',
    expectedPack: 'generic-web-app',
    expectedGeneric: true,
    expectRedirect: true,
  },
];

export const CONFLICT_BAN_PAYMENTS: CompileInput = {
  idea: 'a booking page for a neighbourhood barber shop with no payments',
  answers: {
    idea: 'a booking page for a neighbourhood barber shop with no payments',
    who: 'The shop owner and walk-in clients',
    features: 'Book a chair with a barber, see open slots, send reminder texts, cancel or reschedule, mark no-shows.',
    look: 'warm paper and ink',
    success: 'Two people never get the same chair and no money changes hands in the app.',
    antiVision: 'No payments, no double bookings',
    skill: 'Beginner',
    time: 'one hour',
    anythingElseSpecific: 'Chairs and staff share one calendar.',
  },
};

export const CONFLICT_BAN_PURPLE: CompileInput = {
  idea: 'a pixel art quiz game about space for my class',
  answers: {
    idea: 'a pixel art quiz game about space for my class',
    who: 'my class',
    features: 'short quiz rounds with kind hints',
    look: 'pixel art, Super Nintendo peak',
    success: 'fun and readable in two seconds',
    antiVision: 'no filler, no purple',
    skill: 'Beginner',
    time: 'one day',
    anythingElseSpecific: '',
  },
};

export const CONFLICT_AMBIGUOUS_LOOK: CompileInput = {
  idea: 'a simple todo tracker',
  answers: {
    idea: 'a simple todo tracker',
    who: 'me',
    features: 'tasks and lists',
    look: 'not sure, whatever works',
    success: 'tasks work and survive a reload',
    antiVision: 'no filler',
    skill: 'Beginner',
    time: 'one day',
    anythingElseSpecific: '',
  },
};

export const CONFLICT_SCOPE_TIME: CompileInput = {
  idea: 'a booking page for a neighbourhood barber shop in one hour',
  answers: {
    idea: 'a booking page for a neighbourhood barber shop in one hour',
    who: 'The shop owner and walk-in clients',
    features: 'Book a chair, see open slots, reminders, cancel, no-shows, policies, payments, staff accounts.',
    look: 'warm paper and ink',
    success: 'One booking works end to end.',
    antiVision: 'No double bookings',
    skill: 'Beginner',
    time: 'one hour',
    anythingElseSpecific: '',
  },
};
