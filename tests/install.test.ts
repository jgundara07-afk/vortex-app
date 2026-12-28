import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = process.cwd();
const CLI = join(ROOT, 'bin', 'vortex.mjs');

function tempDir(prefix: string): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

function runCli(args: string[], env: Record<string, string>, cwd: string) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...env },
    timeout: 30000,
  });
}

describe('Gate 6 turn 2: install path and Windows installer config', () => {
  it('keeps a real package entry with a small runtime allowlist and a prebuilt JS CLI', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
      name: string;
      version: string;
      private: boolean;
      bin: Record<string, string>;
      files: string[];
      scripts: Record<string, string>;
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    expect(pkg.name).toBe('vortex');
    expect(pkg.version).toBe('14.0.0');
    expect(pkg.private).toBe(true);
    expect(pkg.bin.vortex).toBe('./bin/vortex.mjs');
    expect(pkg.files).toEqual(expect.arrayContaining(['bin', 'src', 'dist', 'desktop', 'src-tauri', 'scripts/postinstall.mjs', 'scripts/build-cli.mjs']));
    expect(pkg.files).not.toContain('docs');
    expect(pkg.scripts.postinstall).toBe('node scripts/postinstall.mjs');
    expect(pkg.scripts.build).toContain('node scripts/build-cli.mjs');
    expect(pkg.scripts['desktop:dist:win']).toContain('electron-builder --win nsis');
    // The Electron runtime is needed by the selected release shell, so it ships as a production dependency.
    expect(pkg.dependencies.electron).toBeTruthy();
    expect(pkg.devDependencies.electron).toBeUndefined();

    const entry = readFileSync(CLI, 'utf8');
    expect(entry).toContain("dist', 'cli', 'vortex.mjs'");
    expect(entry).toContain("bin', 'cli-src.mjs'");
    expect(existsSync(join(ROOT, 'dist', 'cli', 'vortex.mjs'))).toBe(true);
    expect(existsSync(join(ROOT, 'bin', 'cli-src.mjs'))).toBe(true);

    const packed = spawnSync('npm', ['pack', '--dry-run', '--json'], { cwd: ROOT, encoding: 'utf8', timeout: 30000 });
    expect(packed.status, packed.stderr).toBe(0);
    const info = (JSON.parse(packed.stdout) as Array<{ files: Array<{ path: string }>; size: number }>)[0];
    const paths = info.files.map((file) => file.path);
    for (const need of ['bin/vortex.mjs', 'bin/cli-src.mjs', 'src/v13/core.ts', 'dist/index.html', 'dist/cli/vortex.mjs', 'desktop/electron/main.cjs', 'scripts/postinstall.mjs', 'scripts/build-cli.mjs']) {
      expect(paths, need).toContain(need);
    }
    expect(paths.some((path) => path.startsWith('docs/shots'))).toBe(false);
    expect(paths.some((path) => path.startsWith('docs/screenshots'))).toBe(false);
    expect(info.size).toBeLessThan(20 * 1024 * 1024);
  });

  it('postinstall skips the build when the dev toolchain is absent', () => {
    const dir = tempDir('vortex-postinstall-');
    spawnSync('mkdir', ['-p', join(dir, 'scripts')]);
    copyFileSync(join(ROOT, 'scripts', 'postinstall.mjs'), join(dir, 'scripts', 'postinstall.mjs'));
    const result = spawnSync(process.execPath, [join(dir, 'scripts', 'postinstall.mjs')], { cwd: dir, encoding: 'utf8', timeout: 15000 });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('using the prebuilt dist/');
  });

  it('runs the shipped CLI entry for version and packs', () => {
    const dir = tempDir('vortex-cli-entry-');
    const version = runCli(['--version'], {}, dir);
    expect(version.status, version.stderr).toBe(0);
    expect(version.stdout.trim()).toBe('14.0.0');
    const packs = runCli(['packs', '--json'], {}, dir);
    expect(packs.status, packs.stderr).toBe(0);
    const data = JSON.parse(packs.stdout) as { laneLabel: string; domainPacks: Array<{ id: string }>; stylePacks: Array<{ id: string }> };
    expect(data.laneLabel).toBe('Built from Vortex rules. No model lane ran.');
    expect(data.domainPacks.some((p) => p.id === 'campaign-outreach')).toBe(true);
    expect(data.stylePacks.some((p) => p.id === 'avalanche-ink')).toBe(true);
  });

  it('install --all writes the four launcher shims in a temp home, is idempotent, and doctor reports them', () => {
    const home = tempDir('vortex-install-home-');
    const project = tempDir('vortex-install-project-');
    const env = { HOME: home, USERPROFILE: home };

    const before = runCli(['doctor', '--json'], env, project);
    expect(before.status, before.stderr).toBe(0);
    const beforeRows = JSON.parse(before.stdout) as Array<{ name: string; status: string }>;
    for (const name of ['OpenCode shortcut', 'Claude Code shortcut', 'Codex shortcut', 'Freebuff shortcut']) {
      expect(beforeRows.find((row) => row.name === name)?.status, name).toBe('NOT SET UP');
    }

    const first = runCli(['install', '--all'], env, project);
    expect(first.status, first.stderr).toBe(0);
    expect(first.stdout).toContain('OpenCode');
    expect(first.stdout).toContain('Claude Code');
    expect(first.stdout).toContain('Codex');
    expect(first.stdout).toContain('Freebuff');
    const opencode = join(home, '.config', 'opencode', 'commands', 'vortex.md');
    const claude = join(home, '.claude', 'skills', 'vortex', 'SKILL.md');
    const agents = join(home, '.agents', 'skills', 'vortex', 'SKILL.md');
    for (const file of [opencode, claude, agents]) {
      expect(existsSync(file), file).toBe(true);
      expect(readFileSync(file, 'utf8')).toContain('vortex launch --tool');
    }
    // Codex and Freebuff share one merged skill file, so --all writes three files for four adapters.
    expect(first.stdout.match(/^wrote\s+/gm) ?? []).toHaveLength(3);

    const second = runCli(['install', '--all'], env, project);
    expect(second.status, second.stderr).toBe(0);
    expect(second.stdout.match(/^unchanged\s+/gm) ?? []).toHaveLength(3);
    expect(second.stdout).not.toMatch(/^wrote\s+/m);

    // A differing existing file is skipped without --yes and backed up with --yes.
    writeFileSync(claude, `${readFileSync(claude, 'utf8')}\n# local edit\n`, 'utf8');
    const skipped = runCli(['install', '--all'], env, project);
    expect(skipped.status).toBe(0);
    expect(skipped.stdout).toMatch(/^skipped\s+/m);
    expect(skipped.stdout).toContain('existing file differs');
    const forced = runCli(['install', '--all', '--yes'], env, project);
    expect(forced.status, forced.stderr).toBe(0);
    expect(forced.stdout).toMatch(/^backup\s+/m);
    expect(readFileSync(claude, 'utf8')).not.toContain('# local edit');

    const after = runCli(['doctor', '--json'], env, project);
    expect(after.status, after.stderr).toBe(0);
    const afterRows = JSON.parse(after.stdout) as Array<{ name: string; status: string; detail: string }>;
    for (const name of ['OpenCode shortcut', 'Claude Code shortcut', 'Codex shortcut', 'Freebuff shortcut']) {
      expect(afterRows.find((row) => row.name === name)?.status, name).toBe('OK');
    }
    expect(afterRows.find((row) => row.name === 'Terminal command')?.status).toBe('NOT SET UP');
    expect(afterRows.find((row) => row.name === 'Reference library')?.status).toBe('OK');
  });

  it('ships a Windows NSIS Electron config, an alternate Tauri NSIS config, and a shell decision record', () => {
    const builder = readFileSync(join(ROOT, 'desktop', 'electron', 'electron-builder.yml'), 'utf8');
    for (const line of [
      'appId: com.vortex.desktop',
      'productName: Vortex',
      'dist/**/*',
      'desktop/electron/**/*',
      'desktop/electron/main.cjs',
      'target: nsis',
      'arch:',
      '- x64',
      'oneClick: false',
      'perMachine: false',
      'allowToChangeInstallationDirectory: true',
      'shortcutName: Vortex',
      'Vortex-Setup-${version}.${ext}',
    ]) {
      expect(builder, line).toContain(line);
    }
    expect(builder).toContain('asar: true');
    expect(builder).toContain('src-tauri/icons/icon.ico');

    const conf = JSON.parse(readFileSync(join(ROOT, 'src-tauri', 'tauri.conf.json'), 'utf8')) as {
      bundle: { windows: { webviewInstallMode: { type: string }; nsis: { installMode: string; shortcutName: string } } };
    };
    expect(conf.bundle.windows.webviewInstallMode.type).toBe('embedBootstrapper');
    expect(conf.bundle.windows.nsis.installMode).toBe('currentUser');
    expect(conf.bundle.windows.nsis.shortcutName).toBe('Vortex');

    const decision = readFileSync(join(ROOT, 'docs', 'SHELL-DECISION.md'), 'utf8');
    for (const term of ['electron', 'tauri', 'intel arc 140v', '8 gb ram', 'node 24', 'cost', 'risk', 'what would change the decision', 'feature parity', 'nsis']) {
      expect(decision.toLowerCase(), term).toContain(term);
    }
    expect(decision).toContain('Keep the **Electron fallback window as the Windows release shell for now**');
    expect(decision).toContain('unproven');
  });
});
