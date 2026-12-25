import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  applySkillOptEvent,
  emptySkillOpt,
  normalizeSkillOpt,
  type SkillOptEvent,
  type SkillOptState,
} from './skillopt.ts';

/** The local file is always under .vortex/ in the project folder. */
export function skillOptFilePath(root = process.cwd()): string {
  return resolve(root, '.vortex', 'skillopt.json');
}

export function loadSkillOpt(file = skillOptFilePath()): SkillOptState {
  try {
    const text = readFileSync(file, 'utf8');
    return normalizeSkillOpt(JSON.parse(text) as unknown);
  } catch {
    return emptySkillOpt();
  }
}

export function saveSkillOpt(state: SkillOptState, file = skillOptFilePath()): SkillOptState {
  const next = normalizeSkillOpt(state);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  return next;
}

export function recordSkillOptEvent(event: SkillOptEvent, file = skillOptFilePath()): SkillOptState {
  return saveSkillOpt(applySkillOptEvent(loadSkillOpt(file), event), file);
}

export function resetSkillOpt(file = skillOptFilePath()): SkillOptState {
  return saveSkillOpt(emptySkillOpt(), file);
}
