// Next pass / L-10 and L-12: every aesthetic and material preview points at a real texture asset.
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildSlice2Options } from '../src/designLibrary/slice2.ts';
import AestheticPreview from '../src/v2/AestheticPreview.tsx';
import { AESTHETIC_TEXTURES, MATERIAL_TEXTURES, TEXTURE_URLS, aestheticTexture, materialTexture, textureVars } from '../src/v2/previewTextures.ts';

const root = join(import.meta.dirname, '..');
const options = buildSlice2Options();
const aesthetics = options.filter((option) => option.category === 'aesthetics');
const materials = options.filter((option) => option.category === 'materials');

describe('L-10 aesthetics: all 50 previews show a real texture', () => {
  it('covers all 50 aesthetics one to one and every texture file ships', () => {
    expect(aesthetics).toHaveLength(50);
    expect(Object.keys(AESTHETIC_TEXTURES).sort()).toEqual(aesthetics.map((o) => o.id).sort());
    const hashes = new Set<string>();
    for (const [key, url] of Object.entries(TEXTURE_URLS)) {
      const file = join(root, 'public', url);
      expect(existsSync(file), `${key} -> ${url}`).toBe(true);
      expect(statSync(file).size, `${key} not an empty placeholder`).toBeGreaterThan(2000);
      expect(readFileSync(file).subarray(1, 4).toString('ascii'), `${key} is a PNG`).toBe('PNG');
      hashes.add(createHash('sha1').update(readFileSync(file)).digest('hex'));
    }
    expect(hashes.size).toBe(8);
  });

  it('renders the texture overlay class, data-texture and background URL on every aesthetic preview', () => {
    for (const option of aesthetics) {
      const html = renderToStaticMarkup(createElement(AestheticPreview, { option }));
      const tex = aestheticTexture(option.id)!;
      expect(tex, option.id).not.toBeNull();
      expect(html, option.id).toContain('preview-tex');
      expect(html, option.id).toContain(`data-texture="${tex.key}"`);
      expect(html, option.id).toContain(`--pv-tex:url(${TEXTURE_URLS[tex.key]})`);
      expect(existsSync(join(root, 'public', TEXTURE_URLS[tex.key])), option.id).toBe(true);
    }
  });
});

describe('L-12 materials: all 40 previews show the named material texture', () => {
  it('covers all 40 materials and name-as-material cases show their own texture', () => {
    expect(materials).toHaveLength(40);
    expect(Object.keys(MATERIAL_TEXTURES).sort()).toEqual(materials.map((o) => o.id).sort());
    expect(materialTexture('materials:paper-grain')?.key).toBe('paper-grain');
    expect(materialTexture('materials:brushed-metal')?.key).toBe('brushed-metal');
    expect(materialTexture('materials:dot-halftone')?.key).toBe('halftone');
    expect(materialTexture('materials:scanline-crt')?.key).toBe('scanlines');
    expect(materialTexture('materials:linen-weave')?.key).toBe('fabric');
    expect(materialTexture('materials:concrete-panel')?.key).toBe('stone');
    expect(materialTexture('materials:terrazzo-stone')?.key).toBe('stone');
    expect(materialTexture('materials:corrugated-card')?.key).toBe('paper-grain');
  });

  it('gives every material a texture layer with an existing asset and no grey fallback', () => {
    for (const option of materials) {
      const tex = materialTexture(option.id);
      expect(tex, option.id).not.toBeNull();
      const vars = textureVars(tex) as Record<string, string>;
      expect(vars['--pv-tex']).toMatch(/^url\(textures\/[a-z-]+\.png\)$/);
      expect(existsSync(join(root, 'public', vars['--pv-tex'].slice(4, -1))), option.id).toBe(true);
      expect(Number(vars['--pv-tex-opacity'])).toBeGreaterThan(0);
    }
  });

  it('wires the material card to the texture overlay and drops the old flat bar', () => {
    const panel = readFileSync(join(root, 'src/v2/DesignLibraryPanel.tsx'), 'utf8');
    expect(panel).toContain('materialTexture(option.id)');
    expect(panel).toContain('preview-tex');
    expect(panel).not.toMatch(/className="dl-material"\s+style=\{materialStyle\(option\)\}/);
    const css = readFileSync(join(root, 'src/v2/redesign.css'), 'utf8');
    expect(css).toContain('.preview-tex::after');
    expect(css).toContain('background-image: var(--pv-tex)');
  });
});
