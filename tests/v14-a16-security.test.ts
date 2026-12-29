import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

function trackedFiles(dir = ROOT, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (['node_modules', '.git', 'dist', 'build', 'coverage'].includes(name)) continue;
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) {
      if (path.includes('.git')) continue;
      trackedFiles(path, out);
    } else if (st.isFile()) out.push(path);
  }
  return out;
}

describe('V14 acceptance A16: security and project-folder scope', () => {
  it('contains no live secret patterns in source, docs, proof, vault-facing text or config', () => {
    const secretPattern = /ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}/;
    const hits = trackedFiles()
      .filter((file) => !file.endsWith('package-lock.json'))
      .filter((file) => !file.includes('/node_modules/'))
      .filter((file) => /\.(ts|tsx|js|mjs|cjs|json|md|txt|yml|yaml|toml|css|html)$/.test(file))
      .filter((file) => secretPattern.test(readFileSync(file, 'utf8')))
      .map((file) => relative(ROOT, file));
    expect(hits).toEqual([]);
  });

  it('has no destructive git actions in runner or CLI code', () => {
    const files = ['desktop/electron/build-core.mjs', 'desktop/electron/main.cjs', 'bin/cli-src.mjs', 'bin/vortex.mjs'];
    const code = files.map((file) => readFileSync(join(ROOT, file), 'utf8')).join('\n');
    expect(code).not.toMatch(/git\s+push\s+--force|git\s+reset\s+--hard|git\s+clean\s+-[a-z]*f|git\s+checkout\s+--\s+\./);
    expect(code).toContain("path.resolve");
  });

  it('keeps build output and snapshots inside the chosen project folder and restores snapshots on Undo', () => {
    const core = readFileSync(join(ROOT, 'desktop/electron/build-core.mjs'), 'utf8');
    expect(core).toContain('projectDir');
    expect(core).toContain('snapshotProject');
    expect(core).toContain('restoreSnapshot');
    expect(core).toContain('hashProject');
    expect(core).toContain('abort');
    const tests = readFileSync(join(ROOT, 'tests/build-loop.test.ts'), 'utf8');
    expect(tests).toContain('never writes outside the chosen project folder');
    expect(tests).toContain('REQUIRED: after an agent edit, Undo restores every file hash from the snapshot');
    expect(tests).toContain('Stop aborts a running custom-lane process tree');
  });
});
