import { describe, expect, it } from 'vitest';
import { FONTS, MATERIALS, PALETTES, cardById, defaultPicks, topCardsFor } from '../src/v2/designEngine.ts';
import { assumptionsFor, deltaAskOf, planWording } from '../src/v2/Slice2App.tsx';

const palette = (id: string) => PALETTES.find((item) => item.id === id)!;
const font = (id: string) => FONTS.find((item) => item.id === id)!;
const material = (id: string) => MATERIALS.find((item) => item.id === id)!;

describe('slice 7 dogfood: intent wins over saved taste', () => {
  it('a light paper ask never gets the dark purple default from the saved taste', () => {
    const picks = defaultPicks(
      'a bright paper-and-ink barber booking app for a small local shop',
      'Bright daylight paper, warm white ground, teal stamp, Archivo text. Light mode only, no dark.',
    );
    expect(picks.paletteId).toBe('paper-ink');
    expect(palette(picks.paletteId).accent).toBe('#0F766E');
    expect(picks.paletteId).not.toBe('galaxy-night');
    expect(picks.fontId).toBe('archivo');
    expect(picks.materialId).toBe('paper-ledger');
    expect(cardById(picks.cardId).category).toBe('booking');
    expect(topCardsFor('a barber booking app').top3.some((entry) => entry.card.id === picks.cardId)).toBe(true);
  });

  it('a warm cream ask gets the warm paper palette', () => {
    const picks = defaultPicks('a booking app for a hair salon', 'Warm cream paper, amber accent, Archivo text.');
    expect(picks.paletteId).toBe('warm-ledger');
    expect(material(picks.materialId).id).toBe('paper-ledger');
  });

  it('the same taste profile recommends music for a music ask and booking for a barber ask', () => {
    const music = defaultPicks('a private galaxy music library', 'Dark calm galaxy. Stars behind solid panels, purple accent, Space Grotesk headings.');
    const barber = defaultPicks('a barber booking app for a small local shop', '');
    expect(music.paletteId).toBe('galaxy-night');
    expect(font(music.fontId).id).toBe('space-grotesk');
    expect(cardById(music.cardId).category).toBe('music');
    expect(barber.paletteId).toBe('galaxy-night');
    expect(font(barber.fontId).id).toBe('archivo');
    expect(cardById(barber.cardId).category).toBe('booking');
    expect(barber.cardId).not.toBe(music.cardId);
    expect(barber.materialId).toBe('paper-ledger');
  });

  it('the dark ask still gets dark when the person asks for it, and blue or green cues are followed', () => {
    expect(defaultPicks('a night dashboard for a courier team', 'Dark mode, cyan accent').paletteId).toBe('signal-blue');
    expect(defaultPicks('a dashboard for a garden shop', 'Moss green, calm, light').paletteId).toBe('moss-studio');
    expect(defaultPicks('a barber booking app', 'Dark and calm').paletteId).toBe('galaxy-night');
  });

  it('the delta ask gets delta words and no prompt claims sample content to replace', () => {
    const delta = deltaAskOf('Galaxy Music Library: add lossless file support that shows where each metadata field came from', 'This is a delta on the existing Galaxy Music Library folder.');
    expect(delta).toBe(true);
    expect(deltaAskOf('a barber booking app for a small local shop', '')).toBe(false);
    const parts = { build: 'Galaxy Music Library: add lossless files', features: 'Import lossless files, flag fake lossless files', done: 'A fake lossless file is flagged' };
    const d = planWording(parts, 'No streaming, no ads.', true);
    expect(d.plan).toMatch(/^Add this change to the existing app:/);
    expect(d.steps.join(' ')).toMatch(/Keep the existing content and data/);
    expect(d.steps.join(' ')).not.toMatch(/sample content/i);
    const n = planWording(parts, 'No ads.', false);
    expect(n.plan).toMatch(/^Build the first working screen for /);
    expect(n.steps.join(' ')).not.toMatch(/sample content/i);
    expect(n.plan.endsWith('Never: No streaming, no ads.') || n.plan.endsWith('Never: No ads.')).toBe(true);
  });

  it('does not claim local files from the word local in "a small local shop"', () => {
    const barber = assumptionsFor('a barber booking app for a small local shop', { idea: 'a barber booking app for a small local shop', who: '', features: 'Bookings', look: '', success: '', not: '', skill: 'Beginner', time: 'one weekend', specifics: '' });
    expect(barber.find((row) => row.id === 'data')?.value).toBe('Data is saved on this device to start.');
    const music = assumptionsFor('a private galaxy music library', { idea: 'a private galaxy music library', who: '', features: '', look: '', success: '', not: '', skill: 'Beginner', time: 'one day', specifics: 'Local files only.' });
    expect(music.find((row) => row.id === 'data')?.value).toBe('Files stay on your device. Nothing is sent to a server.');
    const delta = assumptionsFor('Galaxy Music Library: add lossless files', { idea: 'Galaxy Music Library: add lossless files', who: '', features: '', look: '', success: '', not: '', skill: 'Builder', time: 'one weekend', specifics: 'Local files only. Keep the folder.' });
    expect(delta.find((row) => row.id === 'data')?.value).toBe('Files stay on your device. Nothing is sent to a server.');
  });
});
