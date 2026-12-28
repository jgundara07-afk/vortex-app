// Node-only model-lane settings loader: env first, then an optional home-directory settings file.
// A settings file inside the repo is ignored, so no key or provider config is ever read from the repo.
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import type { ModelLaneSettings } from './modelLane.ts';

function isInsideRepo(path: string, cwd: string): boolean {
  const rel = relative(resolve(cwd), resolve(path));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

/** Read env first, then an optional settings file in the user's home folder. A file inside the repo is ignored. */
export function loadModelLaneSettings(
  env: Record<string, string | undefined> = process.env,
  options: { homeDir?: string; cwd?: string; settingsPath?: string } = {},
): ModelLaneSettings {
  const cwd = options.cwd ?? process.cwd();
  const home = options.homeDir ?? env.HOME ?? homedir();
  const defaultPath = join(home, '.vortex', 'model-lane.json');
  const settingsPath = options.settingsPath ?? defaultPath;
  let file: Record<string, unknown> = {};
  if (settingsPath && !isInsideRepo(settingsPath, cwd) && existsSync(settingsPath)) {
    try {
      const parsed = JSON.parse(readFileSync(settingsPath, 'utf8'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) file = parsed as Record<string, unknown>;
    } catch {
      file = {};
    }
  }
  const rawProvider = env.VORTEX_MODEL_PROVIDER ?? file.provider;
  const provider: ModelLaneSettings['provider'] =
    rawProvider === 'openai-compatible' || rawProvider === 'openai' || rawProvider === 'ollama' ? (rawProvider === 'openai' ? 'openai-compatible' : rawProvider) : 'off';
  const enabledRaw = env.VORTEX_MODEL_LANE ?? (file.enabled === true ? 'on' : undefined);
  const enabled = enabledRaw === 'on' || enabledRaw === '1' || enabledRaw === 'true';
  const baseUrl = String(env.VORTEX_MODEL_BASE_URL ?? env.OPENAI_BASE_URL ?? file.baseUrl ?? (provider === 'ollama' ? 'http://127.0.0.1:11434' : '')).replace(/\/+$/, '');
  const model = String(env.VORTEX_MODEL_NAME ?? env.OPENAI_MODEL ?? file.model ?? (provider === 'ollama' ? 'llama3.2' : ''));
  const apiKeyEnv = String(file.apiKeyEnv ?? (provider === 'openai-compatible' ? 'OPENAI_API_KEY' : 'VORTEX_MODEL_API_KEY'));
  const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined);
  const timeoutMs = num(Number(env.VORTEX_MODEL_TIMEOUT_MS ?? file.timeoutMs)) ?? 8000;
  const fromEnv = Boolean(env.VORTEX_MODEL_LANE || env.VORTEX_MODEL_PROVIDER || env.VORTEX_MODEL_BASE_URL || file === undefined);
  const hasFile = settingsPath && !isInsideRepo(settingsPath, cwd) && existsSync(settingsPath);
  return {
    enabled,
    provider,
    baseUrl,
    model,
    apiKeyEnv,
    timeoutMs: Math.min(Math.max(timeoutMs, 500), 60000),
    inputUsdPer1k: num(file.inputUsdPer1k),
    outputUsdPer1k: num(file.outputUsdPer1k),
    source: fromEnv && (env.VORTEX_MODEL_LANE || env.VORTEX_MODEL_PROVIDER || env.VORTEX_MODEL_BASE_URL) ? 'env' : hasFile ? 'settings-file' : 'default',
  };
}


export { keyIsSet } from './modelLane.ts';
