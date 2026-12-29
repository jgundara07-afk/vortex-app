#!/usr/bin/env node
// Screen scaffold generator. Reads design tokens from TURN-CONTEXT; warns if the design-library contract is missing.
// Usage: node scripts/gen-screen.mjs --name HomeSurface --title "Your builds" --purpose "Show recent local projects" --route "/?screen=home&demo=1" --testid v14-home [--out path]
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, parseArgs, readJson } from './cache-lib.mjs';

const { flags } = parseArgs(process.argv.slice(2));
for (const required of ['name', 'title', 'purpose', 'route', 'testid']) {
  if (!flags[required]) {
    console.error(`Missing --${required} (generic filler screens are rejected; title and purpose must be specific).`);
    process.exit(2);
  }
}
if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(String(flags.title) + String(flags.purpose))) {
  console.error('Emoji is banned in UI copy. Remove emoji from --title/--purpose.');
  process.exit(2);
}
const ctx = readJson(join(ROOT, 'docs', 'context', 'TURN-CONTEXT.json'), {});
const tokens = ctx?.repoMap?.designTokens || {};
const contractPath = join(ROOT, 'src', 'designLibrary', 'aestheticCssContract.ts');
if (!Object.keys(tokens).length || !existsSync(contractPath)) {
  console.warn('WARNING: design-library token contract missing; using CSS custom-property names declared in TURN-CONTEXT only.');
}
const token = (name, fallback) => tokens[name] || fallback;
const name = String(flags.name).replace(/[^A-Za-z0-9]/g, '');
if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) {
  console.error('--name must be PascalCase letters/numbers.');
  process.exit(2);
}
const testid = String(flags.testid).replace(/[^a-z0-9-]/g, '-').toLowerCase();
const title = String(flags.title).replace(/'/g, "\\'");
const purpose = String(flags.purpose).replace(/'/g, "\\'");
const route = String(flags.route).replace(/'/g, "\\'");
const out = `import { useState } from 'react';

/**
 * ${name} — generated scaffold from gen-screen.mjs.
 * Route: ${route}
 * Purpose: ${purpose}
 * Quality gates still apply: no generic filler, design-library tokens only, no emoji, keyboard path, reduced motion.
 * Screenshot hook: 1440x900 first, then 375x812; committed with route row and oracle update.
 */
const TOKENS = {
  surface: '${token('surface', 'var(--s0-surface)')}',
  ink: '${token('ink', 'var(--s0-ink)')}',
  accent: '${token('accent', 'var(--s0-accent)')}',
  border: '${token('border', 'var(--s0-border)')}',
  muted: '${token('muted', 'var(--s0-muted)')}',
  font: '${token('font', 'var(--s0-font)')}',
};

export default function ${name}() {
  const [status, setStatus] = useState('Ready');
  return (
    <section
      data-testid="${testid}"
      data-shot-route="${route}"
      data-shot-viewports="1440x900 375x812"
      aria-label="${title}"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setStatus('Ready');
      }}
      style={{ background: TOKENS.surface, color: TOKENS.ink, border: \`1px solid \${TOKENS.border}\`, fontFamily: TOKENS.font }}
    >
      <h2>{'${title}'}</h2>
      <p>{'${purpose}'}</p>
      <p role="status" aria-live="polite">{status}</p>
      <button type="button" aria-label="${title} primary action" onClick={() => setStatus('Started')}>Start</button>
      <style>{\`@media (prefers-reduced-motion: reduce) { [data-testid="${testid}"] * { animation: none; transition: none; } }\`}</style>
    </section>
  );
}
`;
if (flags.out) {
  writeFileSync(String(flags.out), out);
  console.log(`wrote ${flags.out}`);
} else process.stdout.write(out);
