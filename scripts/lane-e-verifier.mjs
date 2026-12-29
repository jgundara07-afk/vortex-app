#!/usr/bin/env node
// Lane E: independent verifier for the live-verdict redesign. It is blind to builder claims:
// it reads shipped files and manifest data, and fails when a listed regression is present.
// Run: node scripts/lane-e-verifier.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export function loadFiles(root = ROOT) {
  const read = (rel) => readFileSync(join(root, rel), 'utf8');
  return {
    manifest: JSON.parse(read('docs/design-library/count-manifest.json')),
    tiers: JSON.parse(read('docs/lane-a/reference-tiers.json')),
    generated: read('src/designLibrary/referenceReal.generated.ts'),
    tiersTs: read('src/designLibrary/referenceTiers.ts'),
    slice3Refs: read('src/designLibrary/slice3References.ts'),
    designEngine: read('src/v2/designEngine.ts'),
    v14Questions: read('src/v14/v14Questions.ts'),
    buildFlow: read('src/v2/BuildFlow.tsx'),
    studio: read('src/v2/DirectionStudioPanel.tsx'),
    designFlow: read('src/designFlow/DesignFlow.tsx'),
    designFlowData: read('src/designFlow/data.ts'),
    designFlowColors: read('src/designFlow/ColorStudio.tsx'),
    designFlowMotions: read('src/designFlow/motions.ts'),
    slice2App: read('src/v2/Slice2App.tsx'),
    libraryPanel: read('src/v2/DesignLibraryPanel.tsx'),
    customTemplates: read('src/v2/customTemplates.ts'),
    texturesOnDisk: readdirSync(join(root, 'public/textures')).filter((name) => name.endsWith('.png')).sort(),
    imageDims: readReferenceDims(root),
  };
}

export function imageDimensions(buffer) {
  if (buffer.length > 24 && buffer[0] === 0x89 && buffer[1] === 0x50) return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 8 < buffer.length) {
      if (buffer[offset] !== 0xff) { offset += 1; continue; }
      const marker = buffer[offset + 1];
      const length = buffer.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
      }
      offset += 2 + length;
    }
  }
  return null;
}

function readReferenceDims(root) {
  const dims = {};
  for (const folder of ['references-real', 'library']) {
    try {
      for (const name of readdirSync(join(root, 'public', folder))) {
        if (!name.endsWith('.jpg')) continue;
        const parsed = imageDimensions(readFileSync(join(root, 'public', folder, name)));
        if (parsed) dims[`/${folder}/${name}`] = parsed;
      }
    } catch { /* missing folder fails E-06 through missing dims */ }
  }
  return dims;
}

function parseGeneratedArray(source, name) {
  const start = source.indexOf(`export const ${name}`);
  if (start < 0) return [];
  const open = source.indexOf('= [', start) + 2;
  let depth = 0;
  let end = -1;
  for (let i = open; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === '[') depth += 1;
    else if (ch === ']') { depth -= 1; if (depth === 0) { end = i; break; } }
  }
  if (end < 0) return [];
  try { return JSON.parse(source.slice(open, end + 1)); } catch { return []; }
}

function questionIds(designEngine) {
  const match = designEngine.match(/export const QUESTION_IDS = \[([^\]]*)\]/);
  if (!match) return [];
  return [...match[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
}

export function runVerifier(files) {
  const rows = [];
  const row = (id, title, pass, detail) => rows.push({ id, title, pass: Boolean(pass), detail });
  const refsCategory = files.manifest.categories?.find((category) => category.id === 'references');
  const breakdown = refsCategory?.currentBreakdown ?? {};
  const records = parseGeneratedArray(files.generated, 'REAL_REFERENCES');
  const textures = parseGeneratedArray(files.generated, 'TEXTURE_ASSETS');
  const exportableRecords = records.filter((record) => record.tier === 'exportable' && record.exportable === true);
  const inspirationRecords = records.filter((record) => record.tier === 'inspiration-only' && record.exportable === false);
  const dimsOf = (record) => files.imageDims?.[record.image] ?? null;
  const thumbDimsOf = (record) => files.imageDims?.[record.thumb] ?? null;
  const standardInspiration = inspirationRecords.filter((record) => (dimsOf(record)?.width ?? 0) >= 1200);

  // E-01 procedural previews are never counted as references anywhere.
  {
    const buildBody = files.slice3Refs.slice(files.slice3Refs.indexOf('export function buildReferenceRecords'), files.slice3Refs.indexOf('export function buildReferenceOptions'));
    const usesProcedural = /REFERENCE_RECORDS/.test(buildBody);
    const manifestClean = breakdown.proceduralNotCounted > 0
      && breakdown.imageBacked === breakdown.exportable + breakdown.inspirationOnly
      && refsCategory.qualityGated === breakdown.imageBacked
      && refsCategory.current === (breakdown.textFixtures ?? 0) + breakdown.imageBacked
      && files.manifest.summary.completionModePass === false;
    const ok = !usesProcedural && manifestClean && files.tiers.proceduralNotCountedAsReference === true;
    row('E-01', 'No procedural grey-bar record is counted as a reference in the UI, manifest or report', ok,
      `buildReferenceRecords uses procedural archive: ${usesProcedural}; manifest references image-backed ${breakdown.imageBacked} = exportable ${breakdown.exportable} + inspiration-only ${breakdown.inspirationOnly}; procedural excluded ${breakdown.proceduralNotCounted}`);
  }

  // E-05 exportable, inspiration-only and user keep separate denominators and are never merged.
  {
    const d = files.tiers.denominators;
    const separate = d.exportable === exportableRecords.length
      && d.inspirationOnlyStandard === standardInspiration.length
      && d.inspirationOnlyBelowStandard === inspirationRecords.length - standardInspiration.length
      && d.exportable !== d.inspirationOnlyStandard + d.inspirationOnlyBelowStandard
      && breakdown.exportable === d.exportable
      && breakdown.inspirationOnly === d.inspirationOnlyStandard
      && breakdown.inspirationOnlyBelowStandard === d.inspirationOnlyBelowStandard
      && typeof d.user === 'number';
    const merged = /exportable\s*\+\s*inspirationOnly\s*\)\s*as\s+(total|references)/.test(files.tiersTs);
    row('E-05', 'Exportable, inspiration-only and user references keep separate denominators, never merged', separate && !merged,
      `exportable ${d.exportable}, inspiration-only standard ${d.inspirationOnlyStandard}, below standard ${d.inspirationOnlyBelowStandard}, user ${d.user}`);
  }

  // E-06 image standards: full view >= 1200px wide, thumb >= 480px, licence and source on each record.
  {
    const min = files.tiers.minimumImageStandard ?? {};
    const standardOk = (min.fullWidthPx ?? 0) >= 1200 && (min.thumbWidthPx ?? 0) >= 480;
    const bad = records.filter((record) => {
      const standard = record.tier === 'exportable' || (dimsOf(record)?.width ?? 0) >= 1200;
      const licenceOk = typeof record.licence === 'string' && record.licence.trim().length > 2;
      const sourceOk = typeof record.sourceUrl === 'string' && /^https?:\/\//.test(record.sourceUrl) && typeof record.sourceName === 'string' && record.sourceName.trim().length > 2;
      if (!licenceOk || !sourceOk) return true;
      const full = dimsOf(record);
      const thumb = thumbDimsOf(record);
      if (!full || !thumb) return true;
      if (standard && (full.width < 1200 || thumb.width < 480)) return true;
      if (record.tier === 'exportable' && record.exportable !== true) return true;
      return false;
    });
    // Below-standard records must stay out of the standard denominator and be reported separately.
    const hijacked = inspirationRecords.filter((record) => (dimsOf(record)?.width ?? 0) < 1200);
    const denominatorHonest = (files.tiers.denominators.inspirationOnlyStandard ?? 0) === standardInspiration.length
      && (files.tiers.denominators.inspirationOnlyBelowStandard ?? -1) === hijacked.length
      && (files.tiers.denominators.exportable ?? 0) === exportableRecords.length;
    row('E-06', 'Real reference images meet 1200px full and 480px thumb on disk, with licence and source per record', standardOk && bad.length === 0 && denominatorHonest,
      `standard full>=${min.fullWidthPx}, thumb>=${min.thumbWidthPx}; failing records ${bad.map((r) => r.id).join(', ') || 'none'}; below-standard listed separately ${hijacked.length}; denominators honest ${denominatorHonest}`);
  }

  // E-07 real texture assets with licences on disk and in the manifest.
  {
    const needed = ['paper-grain', 'brushed-metal', 'pixel-tiles', 'halftone', 'scanlines', 'fabric', 'stone'];
    const slugs = textures.map((texture) => texture.slug);
    const missing = needed.filter((slug) => !slugs.includes(slug));
    const noLicence = textures.filter((texture) => typeof texture.licence !== 'string' || texture.licence.trim().length < 4);
    const missingDisk = textures.filter((texture) => !files.texturesOnDisk.includes(`${texture.slug}.png`));
    row('E-07', 'Real tileable textures exist with licences (7 named kinds)', missing.length === 0 && noLicence.length === 0 && missingDisk.length === 0 && textures.length >= 7,
      `textures ${textures.length}; missing kinds ${missing.join(', ') || 'none'}; missing licence ${noLicence.length}; not on disk ${missingDisk.length}`);
  }

  // E-04 exact ten-question order: idea, who, features, look, success, not, skill, time, name, specifics.
  {
    const expected = ['idea', 'who', 'features', 'look', 'success', 'not', 'skill', 'time', 'name', 'specifics'];
    const ids = questionIds(files.designEngine);
    const orderOk = JSON.stringify(ids) === JSON.stringify(expected);
    const v14Uses = files.v14Questions.includes('V14_QUESTION_IDS = QUESTION_IDS');
    const specificsLast = files.v14Questions.indexOf('Anything else specific to add?') > files.v14Questions.indexOf('What would you like the name to be?');
    const answerIndex = files.slice2App.indexOf('v14-answer-other');
    const detailsIndex = files.slice2App.indexOf('<V14SpecificsDetails');
    const specificsOk = answerIndex > 0 && detailsIndex > answerIndex;
    row('E-04', 'Ten questions in exact order: name is Q9, specifics is Q10 and last', orderOk && v14Uses && specificsLast && specificsOk,
      `ids ${ids.join(',')}; specifics open box before collapsed sections: ${specificsOk}`);
  }

  // E-02 provider cards visible to everyone, not behind Pro.
  {
    const cardsAt = files.buildFlow.indexOf('data-testid="provider-cards"');
    const proAt = files.buildFlow.indexOf('{pro && (');
    const names = ['Codex', 'Claude Code', 'OpenCode', 'Freebuff'].every((name) => files.buildFlow.includes(`'${name}'`));
    const rowsForAll = ['provider-installed', 'provider-signin-state', 'provider-signin', '<dt>Model</dt>', '<dt>Cost</dt>', '<dt>Privacy</dt>'].every((needle) => files.buildFlow.includes(needle));
    const ok = cardsAt > 0 && proAt > cardsAt && names && rowsForAll;
    row('E-02', 'Provider cards are visible to everyone with installed, sign-in, model, cost and privacy', ok,
      `cards before first Pro block: ${cardsAt > 0 && proAt > cardsAt}`);
  }

  // E-03 folder step real, no placeholder, build button names provider and folder.
  {
    const noPlaceholder = !files.buildFlow.includes('Your project folder');
    const hasStep = ['folder-step', 'folder-path', 'folder-choose', 'folder-create', 'folder-status', 'folder-slug', 'build-disabled-reason', 'New folder name'].every((needle) => files.buildFlow.includes(needle));
    const label = files.buildFlow.includes('Build with ${provider.name} in');
    row('E-03', 'Folder step shows full path, picker, create folder and checks; build button names provider and folder', noPlaceholder && hasStep && label,
      `placeholder present: ${!noPlaceholder}; folder controls: ${hasStep}; named build label: ${label}`);
  }

  // E-08 design flow screen: real-image worlds first, one primary action, motion, five colors, preview, no slop.
  {
    const flow = files.designFlow;
    const colorsUi = files.designFlowColors ?? '';
    const heroStart = flow.indexOf('data-testid="recommended-set"');
    const heroSlice = heroStart >= 0 ? flow.slice(heroStart, flow.indexOf('data-testid="set-parts"')) : '';
    const primaryLabel = /data-testid="accept-all" data-use-set="true" onClick=\{applyPatch\}>Use this set</.test(heroSlice);
    const topStart = flow.indexOf('className="df-top"');
    const topEnd = flow.indexOf('className="df-layout"');
    const topSlice = topStart >= 0 && topEnd > topStart ? flow.slice(topStart, topEnd) : '';
    const headerPrimaryCount = (topSlice.match(/df-btn--primary/g) ?? []).length;
    const forbidden = ['quality-gated', '/679', 'INFERENCE.json', 'direction-score', 'weighted-influences', 'oracle', 'DesignGraph', 'fixture'];
    const slop = forbidden.filter((word) => flow.includes(word) || colorsUi.includes(word));
    // The five-color selector is shared with the design library and lives in ColorStudio.tsx.
    const controls = ['recommended-set', 'set-name', 'set-why', 'accept-all', 'change-one-part', 'see-other-sets', 'path-scratch', 'aesthetic-card', 'aesthetic-card-image', 'aesthetic-lightbox', 'motion-selector', 'fine-tune', 'design-preview', 'design-undo'].every((needle) => flow.includes(`data-testid="${needle}"`)) && colorsUi.includes('data-testid="five-color-selector"');
    const realImages = flow.includes('data-testid="aesthetic-card-image"') && files.designFlowData.includes('REAL_REFERENCES') && !files.designFlowData.includes('/references/');
    const seeAll = flow.includes('data-testid="open-library"') && files.slice2App.includes('<DesignFlow');
    const ok = slop.length === 0 && controls && primaryLabel && headerPrimaryCount === 0 && realImages && seeAll;
    row('E-08', 'Design flow: one recommended set first with Use this set primary, motion, five colors, live preview, See all, no slop', ok,
      `slop words: ${slop.join(', ') || 'none'}; Use this set primary in recommended set ${primaryLabel}; header primary buttons ${headerPrimaryCount}; controls ${controls}; real images ${realImages}; wired ${seeAll}`);
  }

  // E-09 custom palette and aesthetic templates live under Yours, never in canonical counts.
  {
    const templates = files.customTemplates;
    const lifecycle = ['savePaletteTemplate', 'renamePaletteTemplate', 'duplicatePaletteTemplate', 'deletePaletteTemplate', 'exportPaletteTemplateTokens', 'loadPaletteTemplates'].every((name) => templates.includes(`export function ${name}`));
    const ownKeys = templates.includes("vortex.paletteTemplates.v1") && templates.includes("vortex.aestheticTemplates.v1");
    const yours = files.studio.includes('data-testid="custom-palette-maker"') && files.studio.includes('>Yours<') && files.studio.includes('not counted in the 50 starting styles');
    row('E-09', 'Custom palettes and aesthetics have full template lifecycle, labelled Yours and never in canonical counts', lifecycle && ownKeys && yours,
      `palette lifecycle: ${lifecycle}; own storage keys: ${ownKeys}; Yours UI: ${yours}`);
  }

  // E-10 build graph nodes only from real events, percent from named checks, provenance word per node.
  {
    const src = files.buildFlow;
    const eventAt = src.indexOf("event.type === 'started' || event.type === 'progress'");
    const setNodesAt = src.indexOf('setNodes((prev)');
    const hasEmpty = src.includes('data-testid="build-graph-empty"');
    const hasPercent = src.includes('data-testid="node-percent"') && src.includes('named checks');
    const hasProvenance = src.includes('data-testid="node-provenance"') && src.includes('provenance: {node.provenance}');
    const fake = /fake subagent|fake tokens|subagent/i.test(src);
    const ok = eventAt > 0 && setNodesAt > eventAt && hasEmpty && hasPercent && hasProvenance && !fake;
    row('E-10', 'Build graph nodes come only from real events, percent from named checks, provenance word per node', ok,
      `empty state ${hasEmpty}; checks percent ${hasPercent}; provenance ${hasProvenance}; fake claims ${fake}`);
  }

  return rows;
}

export function verifierSummary(rows) {
  const failed = rows.filter((row) => !row.pass);
  return { total: rows.length, passed: rows.length - failed.length, failed: failed.map((row) => row.id), pass: failed.length === 0 };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const rows = runVerifier(loadFiles());
  for (const row of rows) console.log(`${row.pass ? 'PASS' : 'FAIL'} ${row.id} ${row.title} :: ${row.detail}`);
  const summary = verifierSummary(rows);
  console.log(`Lane E verifier: ${summary.passed}/${summary.total} rows pass${summary.pass ? '' : `; failing: ${summary.failed.join(', ')}`}`);
  process.exit(summary.pass ? 0 : 1);
}
