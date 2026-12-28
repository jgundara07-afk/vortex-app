import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { inferLocal } from './src/v2/infer.ts';
import { callFreeLane, readFreeLaneConfig } from './src/v2/freeLane.ts';
import { searchGithubReferences } from './src/v2/supplement.ts';
import { callEditModel } from './src/v2/editAdapter.ts';
import { callRunModel } from './src/v2/runAdapter.ts';
import { isSkillOptEvent } from './src/v2/skillopt.ts';
import { loadSkillOpt, recordSkillOptEvent, resetSkillOpt } from './src/v2/skilloptStore.ts';
import { TASTE_LIMIT, tasteToday } from './src/v2/taste.ts';
import { addTaste, loadTaste, removeTaste } from './src/v2/tasteStore.ts';
import { clearTeam, importTeamFromFile, loadTeam, previewTeamFromFile, writeTeamExport } from './src/v2/teamStore.ts';
import { clearInstalledPacks, listMarketplace, recordInstalledPack, uninstallPack } from './src/v2/marketplaceStore.ts';
import { HISTORY_FOLDER, parseHistoryProject } from './src/v2/localHistory.ts';
import { listHistoryProjects, saveHistoryProject } from './src/v2/historyStore.ts';

interface ReqLike {
  method?: string;
  url?: string;
  on: (event: string, listener: (chunk: { toString: () => string }) => void) => void;
}

interface ResLike {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (body?: string) => void;
}

interface NextLike {
  (): void;
}

const supplementCache = new Map<string, { at: number; cards: unknown[] }>();

/**
 * Free lane endpoints:
 * POST /api/infer reads an optional free or local model from env.
 * POST /api/supplement searches public GitHub repos when the local library has no strong fit.
 * With no env / no network the browser keeps the local library and local rules result.
 * Keys stay on the server and are never returned to the browser.
 */
function freeLanePlugin(): Plugin {
  const handle = (req: ReqLike, res: ResLike, next: NextLike) => {
    const path = (req.url ?? '').split('?')[0];
    if (
      path !== '/api/infer' &&
      path !== '/api/supplement' &&
      path !== '/api/edit' &&
      path !== '/api/run' &&
      path !== '/api/skillopt' &&
      path !== '/api/taste' &&
      path !== '/api/team' &&
      path !== '/api/marketplace' &&
      path !== '/api/history'
    ) {
      next();
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    if (path === '/api/skillopt' && req.method === 'GET') {
      res.end(JSON.stringify({ ok: true, state: loadSkillOpt() }));
      return;
    }
    if (path === '/api/taste' && req.method === 'GET') {
      const taste = loadTaste();
      res.end(JSON.stringify({ ok: true, taste, full: taste.lines.length >= TASTE_LIMIT, limit: TASTE_LIMIT }));
      return;
    }
    if (path === '/api/team' && req.method === 'GET') {
      res.end(JSON.stringify({ ok: true, team: loadTeam() }));
      return;
    }
    if (path === '/api/marketplace' && req.method === 'GET') {
      try {
        res.end(JSON.stringify({ ok: true, ...listMarketplace() }));
      } catch (error) {
        res.statusCode = 500;
        res.end(JSON.stringify({ ok: false, reason: error instanceof Error ? error.message : 'Could not read the marketplace folder.' }));
      }
      return;
    }
    if (path === '/api/history' && req.method === 'GET') {
      try {
        res.end(JSON.stringify({ ok: true, folder: HISTORY_FOLDER, projects: listHistoryProjects(process.cwd()) }));
      } catch (error) {
        res.statusCode = 500;
        res.end(JSON.stringify({ ok: false, reason: error instanceof Error ? error.message : 'Could not read the local history folder.' }));
      }
      return;
    }
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ ok: false, reason: 'POST only' }));
      return;
    }
    let body = '';
    let tooBig = false;
    req.on('data', (chunk) => {
      body += chunk.toString();
      if (body.length > (path === '/api/history' ? 1600000 : 120000)) tooBig = true;
    });
    req.on('end', () => {
      void (async () => {
        if (tooBig) {
          res.statusCode = 413;
          res.end(JSON.stringify({ ok: false, reason: 'too big' }));
          return;
        }
        let raw = '';
        let parsedBody: {
          raw?: unknown;
          instruction?: unknown;
          session?: unknown;
          brief?: unknown;
          action?: unknown;
          event?: unknown;
          text?: unknown;
          index?: unknown;
          content?: unknown;
          author?: unknown;
          date?: unknown;
          stackDefaults?: unknown;
          referenceCards?: unknown;
          hardRules?: unknown;
          packId?: unknown;
          fallbackName?: unknown;
          file?: unknown;
          source?: unknown;
          id?: unknown;
          project?: unknown;
        } = {};
        try {
          parsedBody = JSON.parse(body || '{}') as typeof parsedBody;
          if (typeof parsedBody.raw === 'string') raw = parsedBody.raw.slice(0, 20000);
        } catch {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, reason: 'bad json' }));
          return;
        }
        if (path === '/api/history') {
          const payload = parsedBody.project && typeof parsedBody.project === 'object' ? JSON.stringify(parsedBody.project) : body;
          const parsed = parseHistoryProject(payload, 'file');
          if (!parsed.ok) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, reason: parsed.error }));
            return;
          }
          const saved = saveHistoryProject(process.cwd(), parsed.project);
          if (!saved.ok) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, reason: saved.error || 'Could not save the local history entry.' }));
            return;
          }
          res.end(JSON.stringify({ ok: true, project: saved.project }));
          return;
        }
        if (path === '/api/marketplace') {
          if (parsedBody.action === 'record') {
            const content = typeof parsedBody.content === 'string' ? parsedBody.content.slice(0, 100000) : '';
            const authorOverride = typeof parsedBody.author === 'string' ? parsedBody.author.slice(0, 80) : '';
            const fallbackName = typeof parsedBody.fallbackName === 'string' ? parsedBody.fallbackName.slice(0, 80) : '';
            const file = typeof parsedBody.file === 'string' ? parsedBody.file.slice(0, 120) : undefined;
            const id = typeof parsedBody.id === 'string' ? parsedBody.id.slice(0, 80) : undefined;
            const source = parsedBody.source === 'file' ? 'file' : 'seed';
            const result = recordInstalledPack({ content, fallbackName, source, file, id, authorOverride });
            if (!result.ok) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, reason: result.line }));
              return;
            }
            res.end(JSON.stringify({ ok: true, pack: result.pack, installed: result.installed }));
            return;
          }
          if (parsedBody.action === 'uninstall') {
            const packId = typeof parsedBody.packId === 'string' ? parsedBody.packId.slice(0, 80) : '';
            const result = uninstallPack(packId);
            if (!result.ok) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, reason: result.line }));
              return;
            }
            res.end(JSON.stringify({ ok: true, team: result.team, installed: result.installed }));
            return;
          }
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, reason: 'bad marketplace action' }));
          return;
        }
        if (path === '/api/team') {
          if (parsedBody.action === 'remove') {
            clearInstalledPacks();
            res.end(JSON.stringify({ ok: true, team: clearTeam() }));
            return;
          }
          if (parsedBody.action === 'preview' || parsedBody.action === 'import') {
            const content = typeof parsedBody.content === 'string' ? parsedBody.content.slice(0, 100000) : '';
            const author = typeof parsedBody.author === 'string' ? parsedBody.author.slice(0, 80) : '';
            const current = loadTeam();
            if (parsedBody.action === 'preview') {
              const result = previewTeamFromFile(current, content, author);
              if (!result.ok) {
                // Preview errors stay plain UI lines, with no failed-network console noise.
                res.end(JSON.stringify({ ok: false, reason: result.reason }));
                return;
              }
              res.end(JSON.stringify({ ok: true, preview: result.preview }));
              return;
            }
            if (content.trim().length === 0) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, reason: 'Choose a vortex-team.json file first.' }));
              return;
            }
            const result = importTeamFromFile(current, content, author);
            if (!result.ok) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, reason: result.reason }));
              return;
            }
            res.end(JSON.stringify({ ok: true, team: result.team, events: result.events, authorMissing: result.authorMissing, warnings: result.warnings }));
            return;
          }
          if (parsedBody.action === 'export') {
            const author = typeof parsedBody.author === 'string' ? parsedBody.author : '';
            if (author.trim().length === 0) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, reason: 'Add an author name to share.' }));
              return;
            }
            try {
              const stackDefaults = Array.isArray(parsedBody.stackDefaults) ? (parsedBody.stackDefaults as Array<{ name: string; stackId: string }>) : [];
              const referenceCards = Array.isArray(parsedBody.referenceCards) ? (parsedBody.referenceCards as Array<{ id: string; name?: string }>) : [];
              const hardRules = Array.isArray(parsedBody.hardRules) ? (parsedBody.hardRules as Array<{ id?: string; text: string }>) : [];
              const exported = writeTeamExport({
                author,
                date: typeof parsedBody.date === 'string' ? parsedBody.date : undefined,
                stackDefaults,
                referenceCards,
                hardRules,
              });
              res.end(JSON.stringify({ ok: true, file: exported.file, bytes: exported.bytes, payload: exported.payload }));
            } catch (error) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, reason: error instanceof Error ? error.message : 'Could not write the share file.' }));
            }
            return;
          }
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, reason: 'bad team action' }));
          return;
        }
        if (path === '/api/taste') {
          if (parsedBody.action === 'add') {
            const text = typeof parsedBody.text === 'string' ? parsedBody.text.slice(0, 220) : '';
            const result = addTaste(text, `you told me on ${tasteToday()}`);
            if (result.reason === 'empty') {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, reason: 'empty taste line', added: false, taste: result.profile, full: result.full, limit: TASTE_LIMIT }));
              return;
            }
            res.end(JSON.stringify({ ok: true, added: result.added, reason: result.reason, taste: result.profile, full: result.full, limit: TASTE_LIMIT }));
            return;
          }
          if (parsedBody.action === 'remove') {
            const index = typeof parsedBody.index === 'number' ? parsedBody.index : -1;
            const result = removeTaste(index);
            res.end(JSON.stringify({ ok: true, removed: result.removed, taste: result.profile, full: result.profile.lines.length >= TASTE_LIMIT, limit: TASTE_LIMIT }));
            return;
          }
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, reason: 'bad taste action' }));
          return;
        }
        if (path === '/api/skillopt') {
          if (parsedBody.action === 'reset') {
            res.end(JSON.stringify({ ok: true, state: resetSkillOpt() }));
            return;
          }
          if (parsedBody.action !== 'record' || !isSkillOptEvent(parsedBody.event)) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, reason: 'bad skillopt event' }));
            return;
          }
          res.end(JSON.stringify({ ok: true, state: recordSkillOptEvent(parsedBody.event) }));
          return;
        }
        if (path === '/api/edit') {
          const instruction = typeof parsedBody.instruction === 'string' ? parsedBody.instruction.slice(0, 800) : '';
          const snapshot = parsedBody.session && typeof parsedBody.session === 'object' ? (parsedBody.session as Record<string, unknown>) : {};
          const config = readFreeLaneConfig(process.env);
          if (!config) {
            res.end(JSON.stringify({ ok: false, source: 'local', reason: 'no model configured' }));
            return;
          }
          if (instruction.trim().length < 2) {
            res.end(JSON.stringify({ ok: false, source: 'local', reason: 'empty edit' }));
            return;
          }
          const reply = await callEditModel(instruction, snapshot, config);
          res.end(JSON.stringify(reply));
          return;
        }
        if (path === '/api/run') {
          const config = readFreeLaneConfig(process.env);
          if (!config) {
            res.end(JSON.stringify({ ok: false, source: 'local', reason: 'no model configured' }));
            return;
          }
          const brief = parsedBody.brief && typeof parsedBody.brief === 'object' ? (parsedBody.brief as Record<string, unknown>) : {};
          const reply = await callRunModel(raw, brief, config);
          res.end(JSON.stringify(reply));
          return;
        }
        if (path === '/api/supplement') {
          if (process.env.VORTEX_SUPPLEMENT === 'off') {
            res.end(JSON.stringify({ ok: false, reason: 'supplement off' }));
            return;
          }
          const key = raw.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 200);
          const hit = supplementCache.get(key);
          if (hit && Date.now() - hit.at < 10 * 60 * 1000) {
            res.end(JSON.stringify({ ok: true, cards: hit.cards, cached: true }));
            return;
          }
          try {
            const cards = await searchGithubReferences(raw);
            if (cards.length > 0) supplementCache.set(key, { at: Date.now(), cards });
            res.end(JSON.stringify({ ok: cards.length > 0, cards, reason: cards.length ? undefined : 'no repo found' }));
          } catch (error) {
            const reason = error instanceof Error ? error.message.slice(0, 80) : 'supplement offline';
            res.end(JSON.stringify({ ok: false, cards: [], reason }));
          }
          return;
        }
        const local = inferLocal(raw);
        const config = readFreeLaneConfig(process.env);
        if (!config) {
          res.end(JSON.stringify({ ok: false, source: 'local', reason: 'no model configured' }));
          return;
        }
        const call = await callFreeLane(raw, local, config);
        if (!call.ok) {
          res.end(JSON.stringify({ ok: false, source: 'local', model: config.label, reason: call.reason }));
          return;
        }
        const result = call.result;
        res.end(
          JSON.stringify({
            ok: true,
            source: 'model',
            model: call.model ?? config.label,
            payload: {
              brief: result.brief,
              functions: result.functions,
              nonGoals: result.nonGoals,
              look: result.look,
              stackId: result.stackId,
            },
          }),
        );
      })();
    });
  };
  return {
    name: 'vortex-free-lane',
    configureServer(server) {
      server.middlewares.use(handle);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handle);
    },
  };
}

// Extra hostnames for the preview proxy come from the process env (never committed).
const extraHosts = (process.env.VORTEX_ALLOWED_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean);
const allowedHosts = extraHosts.length > 0 ? extraHosts : undefined;

export default defineConfig({
  plugins: [react(), freeLanePlugin()],
  server: { host: '0.0.0.0', port: 3000, allowedHosts },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts },
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        legacy: 'legacy.html',
      },
    },
  },
});
