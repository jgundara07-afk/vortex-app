// Slice 6 golden briefs and held-out messy brief, including Jatin's tattoo studio Pro brief.
import type { CompileInput } from '../compiler/types.ts';

function brief(idea: string, answers: Record<string, string>, extra: Partial<CompileInput> = {}): CompileInput {
  return { idea, answers: { ...answers, idea, build: idea }, ...extra };
}

export const JATIN_TATTOO_BRIEF = 'Booking app for a tattoo studio: one artist, two chairs, no online payment, single user, Pro level.';

export function goldenBriefs(): Array<{ id: string; title: string; input: CompileInput; expect: string[] }> {
  return [
    {
      id: 'learning-game',
      title: 'Pixel learning game',
      expect: ['pixel', 'quest', 'children', 'no account', 'progress'],
      input: brief('A pixel-art learning game for children who practise times tables on a quest map.', {
        who: 'Children aged 7 to 10 practising times tables at home',
        features: 'A quest map of five-question rounds, a star score, a hint button and a simple progress list.',
        look: 'pixel 16-bit, bright and friendly, chunky buttons, no clutter',
        success: 'A child finishes one five-question quest and sees which tables need practice.',
        antiVision: 'No neon overload, no loot boxes, no timed pressure, no account wall.',
        skill: 'Beginner',
        time: 'one day',
        name: 'Times Table Quest',
        anythingElseSpecific: 'Single player; progress stays on the device.',
      }),
    },
    {
      id: 'galaxy-red-black-beige',
      title: 'Galaxy red-black-beige music library and player',
      expect: ['red', 'black', 'beige', 'music', 'player'],
      input: brief('A red, black and beige music library and player for a small record label.', {
        who: 'Label staff and invited listeners browsing a private catalogue',
        features: 'Album grid, track list, one persistent player bar, search by artist and a saved queue.',
        look: 'red, black and beige, bold record-sleeve covers, crisp sans type, confident and graphic',
        success: 'A listener finds an album, plays a track and keeps a queue without losing the current song.',
        antiVision: 'No purple gradients, no neon glow, no auto-playing sound, no crowded dashboard.',
        skill: 'Intermediate',
        time: 'two days',
        name: 'Galaxy Pressings',
        anythingElseSpecific: 'Use the three colours red, black and beige as the main palette.',
      }, { stylePackId: 'red-black-beige' }),
    },
    {
      id: 'barber-booking',
      title: 'Barber booking',
      expect: ['booking', 'barber', 'slot', 'single'],
      input: brief('A calm booking app for a barber shop with open times.', {
        who: 'People booking beard trims at one barber shop',
        features: 'Pick a service, see open times and book a slot.',
        look: 'calm, warm paper, no neon',
        success: 'A booking takes under a minute.',
        antiVision: 'No neon, no clutter.',
        skill: 'Beginner',
        time: 'one day',
        name: 'Chair & Comb',
        anythingElseSpecific: 'Single barber, one chair.',
      }),
    },
    {
      id: 'avalanche-outreach',
      title: 'Avalanche outreach',
      expect: ['avalanche', 'outreach', 'snow', 'request'],
      input: brief('An outreach site for an avalanche snow-removal crew that books driveway clearings.', {
        who: 'Neighbours on a steep street who need snow cleared after a storm',
        features: 'Explain the service, show a simple driveway request form, list storm-season hours and a phone link.',
        look: 'high-contrast ink, glacier white, one safety orange accent, no gloss',
        success: 'A neighbour sends a clearing request with an address and preferred day.',
        antiVision: 'No glossy corporate stock photos, no neon, no hidden fees.',
        skill: 'Intermediate',
        time: 'one day',
        name: 'Avalanche Clearing',
        anythingElseSpecific: 'Local crew; call or request form only; no online payment.',
      }, { stylePackId: 'avalanche-ink' }),
    },
    {
      id: 'held-out-messy',
      title: 'Held-out messy brief',
      expect: ['merch', 'page', 'photo', 'payment'],
      input: brief("make me a thing for my band's weird merch drop, like a page, maybe with photos and a list, not sure, maybe dark but also clean??", {
        who: 'Fans who follow our band on social media',
        features: 'Show four merch items, a photo, sizes and a short note that orders happen by email for now.',
        look: 'dark but clean, handmade, a bit loud, readable on a phone',
        success: 'A fan sees the four items, picks a size and knows how to order by email.',
        antiVision: 'No online checkout yet, no autoplay video, no tiny unreadable text.',
        skill: 'Beginner',
        time: 'a few hours',
        name: 'Weird Drop',
        anythingElseSpecific: 'We will answer emails ourselves; no payment integration.',
      }),
    },
    {
      id: 'jatin-tattoo-studio',
      title: "Jatin's tattoo studio booking app",
      expect: ['tattoo', 'one artist', 'two chairs', 'no online payment', 'single user', 'Pro'],
      input: brief(JATIN_TATTOO_BRIEF, {
        who: 'One tattoo artist running two chairs as a single user',
        features: 'Show two chairs and open time slots, record a booking with client name, contact and deposit note, mark a chair busy, and show a daily list. No online payment.',
        look: 'calm studio, bold black ink, warm bone paper, one muted red accent, clear type',
        success: 'The artist records a booking into either chair and sees the day at a glance without any online payment step.',
        antiVision: 'No online payment, no client accounts, no multi-artist marketplace, no neon, no cluttered dashboard.',
        skill: 'Pro',
        time: 'two days',
        name: 'Ink & Chair',
        anythingElseSpecific: 'Single user; one artist; two chairs; no online payment; Pro level.',
      }),
    },
  ];
}
