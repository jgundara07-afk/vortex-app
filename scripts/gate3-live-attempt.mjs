// Gate 3 live attempt: try local Ollama and any env-configured OpenAI-compatible endpoint.
// Local probes only. No key is read from the repo, printed or written. Records the honest result.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWithLane, keyIsSet } from '../src/compiler/index.ts';
import { loadModelLaneSettings } from '../src/compiler/modelLaneNode.ts';
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'compiler-gate3');
mkdirSync(out, { recursive: true });
const SINGLE = {
  idea: 'a private reading tracker for my own books',
  answers: {
    idea: 'a private reading tracker for my own books', who: 'Me, one reader on my own laptop',
    features: 'Add books, log pages read each day, keep notes and quotes, show a finished shelf and reading streak.',
    look: 'minimal utility, paper and ink, calm', success: 'I log a book and three reading sessions, reload and nothing is lost.',
    antiVision: 'No accounts, no streaming, no purple banners, no ads.', skill: 'Beginner', time: 'one day',
    anythingElseSpecific: 'Saved on this device only, no login.',
  },
};
const env = process.env;
const envSettings = loadModelLaneSettings(env);
const candidates = [];
const lines = ['# Gate 3 live attempt', ''];
lines.push(`Environment configuration: VORTEX_MODEL_LANE=${env.VORTEX_MODEL_LANE ? 'set' : 'unset'}; VORTEX_MODEL_PROVIDER=${env.VORTEX_MODEL_PROVIDER ? 'set' : 'unset'}; VORTEX_MODEL_BASE_URL=${env.VORTEX_MODEL_BASE_URL ? 'set' : 'unset'}; OPENAI_BASE_URL=${env.OPENAI_BASE_URL ? 'set' : 'unset'}; OpenAI key present=${keyIsSet(envSettings, env) ? 'yes (value not read or printed)' : 'no'}.`);
lines.push('');
if (envSettings.enabled) candidates.push({ name: 'env-configured endpoint', settings: { ...envSettings, timeoutMs: 1500 } });
// Always try the default local Ollama endpoint when env has no endpoint configured.
if (!envSettings.enabled || envSettings.provider === 'ollama') {
  candidates.push({
    name: 'local Ollama 127.0.0.1:11434',
    settings: { enabled: true, provider: 'ollama', baseUrl: env.VORTEX_MODEL_BASE_URL || 'http://127.0.0.1:11434', model: env.VORTEX_MODEL_NAME || 'llama3.2', apiKeyEnv: 'VORTEX_MODEL_API_KEY', timeoutMs: 1500, source: 'env' },
  });
}
const results = [];
for (const candidate of candidates) {
  const started = Date.now();
  let status = 'unavailable';
  let reason = '';
  try {
    const res = await compileWithLane(SINGLE, { settings: candidate.settings });
    status = res.lane.status;
    reason = res.lane.reason ?? '';
  } catch (error) {
    status = 'unavailable';
    reason = error instanceof Error ? error.message : 'request failed';
  }
  results.push({ endpoint: candidate.name, baseUrl: candidate.settings.baseUrl, model: candidate.settings.model, status, reason, elapsedMs: Date.now() - started });
  lines.push(`- ${candidate.name} (${candidate.settings.baseUrl}, model ${candidate.settings.model}): status=${status}; reason=${reason}; elapsed=${Date.now() - started}ms`);
}
const anyRan = results.some((r) => r.status === 'ran');
lines.push('');
if (anyRan) {
  lines.push('A real endpoint answered. Next: run node scripts/gate3-blind-eval.mjs --live with the same env to complete the blind comparison.');
} else {
  lines.push('Result: BLOCKED, no model endpoint reachable.');
  lines.push('Gate 3 is NOT passed. The lane stays off by default and the deterministic compiler runs alone. The kill decision cannot be made without a real blind model run.');
}
const text = lines.join('\n') + '\n';
writeFileSync(join(out, 'live-attempt.md'), text);
writeFileSync(join(out, 'live-attempt.json'), JSON.stringify({ live: anyRan, blocked: !anyRan, reason: anyRan ? null : 'BLOCKED, no model endpoint reachable', results }, null, 2) + '\n');
console.log(text);
