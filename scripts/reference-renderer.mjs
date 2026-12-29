// Shared archetype-first procedural preview renderer for the 200 Slice 3 references.
// Every archetype has a fixed recognizable skeleton; palette, type feel and material vary per system.
// Pure pixel output, deterministic, no network, no model lane.

import { REFERENCE_ARCHETYPE_REQUIREMENTS, requiredReferenceElements } from '../src/designLibrary/referenceArchetypeRequirements.ts';

export const ARCHETYPE_REQUIREMENTS = REFERENCE_ARCHETYPE_REQUIREMENTS;

export function archetypeElements(archetype) {
  return requiredReferenceElements(archetype);
}

function rgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) return [128, 128, 128];
  return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
}

export function renderReferencePixels(width, height, palette, system, archetype, index, subjectIndex, variant) {
  const pixels = Buffer.alloc(width * height * 3);
  const colors = [palette.bg, palette.ink, palette.soft, palette.accent, palette.line].map(rgb);
  const [bg, ink, soft, accent, line] = colors;
  const scale = width / 360;
  const fillRect = (x0, y0, w, h, color) => {
    const xa = Math.max(0, Math.floor(x0 * scale)); const ya = Math.max(0, Math.floor(y0 * scale));
    const xb = Math.min(width, Math.floor((x0 + w) * scale)); const yb = Math.min(height, Math.floor((y0 + h) * scale));
    for (let y = ya; y < yb; y += 1) for (let x = xa; x < xb; x += 1) {
      const i = (y * width + x) * 3;
      pixels[i] = color[0]; pixels[i + 1] = color[1]; pixels[i + 2] = color[2];
    }
  };
  const panel = (x, y, w, h, fill = soft, stroke = line, border = 1) => {
    fillRect(x, y, w, h, stroke);
    fillRect(x + border, y + border, w - border * 2, h - border * 2, fill);
  };
  const lineRow = (x, y, w, h = 4, color = ink) => fillRect(x, y, w, h, color);
  const circle = (cx, cy, r, color) => {
    for (let y = Math.max(0, Math.floor((cy - r) * scale)); y < Math.min(height, Math.ceil((cy + r) * scale)); y += 1) {
      for (let x = Math.max(0, Math.floor((cx - r) * scale)); x < Math.min(width, Math.ceil((cx + r) * scale)); x += 1) {
        const dx = x / scale - cx; const dy = y / scale - cy;
        if (dx * dx + dy * dy <= r * r) {
          const i = (y * width + x) * 3;
          pixels[i] = color[0]; pixels[i + 1] = color[1]; pixels[i + 2] = color[2];
        }
      }
    }
  };
  const tri = (cx, cy, r, color, dir = 'right') => {
    for (let yy = -r; yy <= r; yy += 0.5) {
      const half = r - Math.abs(yy);
      const x0 = dir === 'right' ? cx - half : cx + half - half * 2;
      fillRect(x0, cy + yy, Math.max(1, half * 2), 0.6, color);
    }
  };

  fillRect(0, 0, 360, 240, bg);

  // Material/system treatment: palette and edge/frame styling only. Skeleton stays dominant for blind recognition.
  if (system.key === 'pixel-grid') {
    fillRect(0, 0, 360, 6, accent); fillRect(0, 234, 360, 6, accent);
    fillRect(0, 0, 4, 240, line); fillRect(356, 0, 4, 240, line);
  } else if (system.key === 'ink-broadsheet') {
    fillRect(6, 6, 348, 1.5, line); fillRect(6, 232.5, 348, 1.5, line);
    fillRect(6, 6, 1.5, 228, line); fillRect(352.5, 6, 1.5, 228, line);
  } else if (system.key === 'terminal-dense') {
    fillRect(0, 0, 360, 4, accent); fillRect(0, 236, 360, 1, line);
  } else if (system.key === 'brutal-raw') {
    fillRect(0, 0, 360, 6, ink); fillRect(0, 234, 360, 6, ink);
    fillRect(0, 0, 6, 240, ink); fillRect(354, 0, 6, 240, ink);
  } else if (system.key === 'gloss-dark') {
    fillRect(0, 0, 360, 12, line); fillRect(0, 0, 360, 3, accent);
  } else if (system.key === 'craft-warm') {
    fillRect(0, 0, 360, 5, accent); fillRect(0, 235, 360, 5, line);
  } else if (system.key === 'luxe-serif') {
    fillRect(24, 8, 312, 1.5, accent); fillRect(24, 230.5, 312, 1.5, accent);
  } else {
    fillRect(0, 0, 360, 4, line);
  }

  const A = archetype;
  if (A === 'music-library-player') {
    panel(22, 38, 104, 104, soft, line, 2);
    fillRect(30, 46, 88, 88, accent);
    circle(74, 90, 28, soft); circle(74, 90, 9, ink);
    lineRow(146, 40, 150, 12, ink); lineRow(146, 58, 90, 5, soft);
    for (let r = 0; r < 5; r += 1) {
      lineRow(146, 82 + r * 16, 110 + (r % 2) * 20, 5, r === index % 5 ? accent : ink);
      lineRow(318, 82 + r * 16, 20, 5, soft);
      fillRect(146, 92 + r * 16, 192, 1, line);
    }
    fillRect(22, 170, 316, 44, ink);
    circle(48, 192, 9, bg); tri(48, 192, 6, ink, 'left');
    circle(180, 192, 17, accent); tri(180, 192, 8, bg, 'right');
    circle(312, 192, 9, bg); tri(312, 192, 6, ink, 'right');
    fillRect(78, 186, 84, 3, accent); fillRect(78, 194, 84, 2, soft);
    fillRect(206, 190, 88, 4, bg);
  } else if (A === 'booking-flow') {
    lineRow(22, 22, 130, 11, ink); lineRow(22, 38, 80, 5, soft);
    panel(22, 56, 190, 142, soft, line, 2);
    for (let c = 0; c < 7; c += 1) for (let r = 0; r < 5; r += 1) {
      const x = 30 + c * 25; const y = 66 + r * 24;
      fillRect(x, y, 21, 20, (c * 3 + r * 5 + variant) % 9 === 0 ? accent : (c === 0 || r === 0 || c === 6 ? line : bg));
    }
    lineRow(232, 56, 100, 8, ink);
    for (let s = 0; s < 5; s += 1) panel(232, 74 + s * 21, 100, 17, s === (variant % 5) ? accent : soft, line, 1);
    panel(232, 188, 100, 30, accent, ink, 2);
    lineRow(258, 198, 48, 7, bg);
    circle(54, 192, 6, accent); lineRow(72, 190, 54, 5, ink);
  } else if (A === 'dashboard-table') {
    for (let k = 0; k < 4; k += 1) {
      panel(20 + k * 82, 34, 74, 40, soft, line, 1);
      lineRow(28 + k * 82, 42, 28, 4, soft); lineRow(28 + k * 82, 54, 44, 9, k === 1 ? accent : ink);
    }
    panel(20, 84, 156, 130, soft, line, 2);
    for (let b = 0; b < 7; b += 1) fillRect(32 + b * 19, 196 - (22 + ((b * 37 + variant * 11) % 70)), 11, 22 + ((b * 37 + variant * 11) % 70), b % 3 === 0 ? accent : ink);
    fillRect(30, 198, 136, 2, line);
    for (let r = 0; r < 8; r += 1) {
      fillRect(192, 92 + r * 16, 148, 1, line);
      lineRow(196, 97 + r * 16, 48, 4, r === 0 ? accent : ink);
      lineRow(252, 97 + r * 16, 28, 4, soft); lineRow(294, 97 + r * 16, 34, 4, r % 2 ? accent : soft);
    }
  } else if (A === 'editorial-article') {
    lineRow(22, 20, 190, 20, ink); lineRow(250, 26, 88, 5, soft); fillRect(22, 46, 316, 2, ink);
    panel(22, 60, 92, 76, accent, ink, 1); lineRow(32, 70, 60, 5, bg); lineRow(32, 82, 72, 4, bg);
    for (let c = 0; c < 2; c += 1) for (let r = 0; r < 9; r += 1) if (r < 4 || c === 0) lineRow(128 + c * 106, 60 + r * 12, c === 0 && r === 6 ? 70 : 94 - (r % 3) * 10, r === 0 ? 7 : 4, r === 0 ? ink : soft);
    panel(22, 148, 316, 55, soft, ink, 2);
    fillRect(30, 148, 6, 55, accent);
    lineRow(46, 162, 260, 11, ink); lineRow(46, 180, 190, 6, soft);
    lineRow(22, 216, 140, 4, line);
  } else if (A === 'commerce-product') {
    lineRow(22, 20, 110, 10, ink); panel(284, 18, 54, 18, accent, ink, 1); circle(298, 27, 4, bg);
    for (let c = 0; c < 3; c += 1) for (let r = 0; r < 2; r += 1) {
      const x = 22 + c * 108; const y = 48 + r * 86;
      panel(x, y, 98, 78, soft, line, 2);
      fillRect(x + 8, y + 8, 82, 38, (c + r) % 2 ? accent : ink); circle(x + 49, y + 27, 14, bg);
      lineRow(x + 8, y + 52, 52, 5, ink); lineRow(x + 8, y + 63, 28, 5, accent); fillRect(x + 72, y + 58, 18, 14, ink);
    }
  } else if (A === 'social-feed') {
    // Feed: header, then three post rows. Each row has avatar, name, timestamp,
    // body lines, one media block and an action row (like/comment/share).
    lineRow(22, 20, 96, 10, ink); panel(280, 18, 58, 18, accent, ink, 1);
    for (let r = 0; r < 3; r += 1) {
      const y = 42 + r * 62;
      panel(22, y, 316, 58, soft, line, 2);
      circle(40, y + 15, 9, r === 0 ? accent : ink);
      lineRow(54, y + 8, 64, 5, ink);
      lineRow(124, y + 9, 28, 3, soft);
      lineRow(54, y + 18, 36, 3, soft);
      lineRow(34, y + 33, 168, 4, ink);
      lineRow(34, y + 41, 118, 4, soft);
      fillRect(242, y + 9, 82, 34, r % 2 ? line : accent);
      circle(283, y + 26, 9, bg);
      circle(34, y + 50, 4, accent); lineRow(42, y + 48, 26, 3, soft);
      circle(80, y + 50, 4, ink); lineRow(88, y + 48, 22, 3, soft);
      circle(120, y + 50, 4, ink); lineRow(128, y + 48, 22, 3, soft);
    }
  } else if (A === 'tool-editor') {
    fillRect(20, 22, 34, 196, ink);
    for (let i = 0; i < 6; i += 1) fillRect(28, 36 + i * 28, 18, 14, i === 1 ? accent : bg);
    panel(64, 22, 210, 196, soft, line, 2);
    lineRow(78, 38, 120, 10, ink);
    for (let r = 0; r < 8; r += 1) {
      lineRow(78, 64 + r * 17, 70 + (r % 3) * 34, 5, r === 2 ? accent : ink);
      fillRect(78, 76 + r * 17, 180, 1, line);
    }
    panel(286, 22, 52, 196, line, line, 1);
    for (let s = 0; s < 5; s += 1) { lineRow(294, 38 + s * 30, 36, 4, bg); fillRect(294, 48 + s * 30, 30, 6, s % 2 ? accent : soft); }
  } else if (A === 'mobile-list-detail') {
    panel(118, 14, 124, 212, ink, ink, 4);
    panel(126, 26, 108, 188, bg, line, 1);
    lineRow(136, 34, 60, 8, ink);
    for (let r = 0; r < 4; r += 1) { fillRect(136, 52 + r * 26, 20, 20, r === 0 ? accent : soft); lineRow(162, 56 + r * 26, 48, 5, ink); lineRow(162, 66 + r * 26, 34, 4, soft); fillRect(136, 76 + r * 26, 88, 1, line); }
    panel(136, 160, 88, 44, soft, line, 1); lineRow(144, 168, 58, 7, ink); lineRow(144, 180, 70, 4, accent);
    lineRow(274, 70, 60, 8, ink); lineRow(274, 86, 50, 4, soft); lineRow(274, 100, 56, 4, soft);
    panel(42, 110, 60, 46, accent, ink, 1);
  } else if (A === 'generic-form') {
    panel(74, 24, 212, 196, soft, line, 2);
    lineRow(90, 38, 110, 10, ink);
    for (let f = 0; f < 4; f += 1) {
      lineRow(90, 62 + f * 34, 46, 4, soft);
      panel(90, 70 + f * 34, 180, 18, bg, line, 1);
      if (f === 1) fillRect(96, 75 + f * 34, 70, 7, ink);
    }
    panel(90, 198, 90, 22, accent, ink, 2); lineRow(110, 206, 50, 6, bg);
  } else if (A === 'game-quest-map') {
    // HUD bar, tile play field with winding path and nodes, hero sprite.
    fillRect(16, 16, 328, 24, ink); lineRow(24, 24, 44, 6, accent);
    for (let i = 0; i < 5; i += 1) panel(140 + i * 20, 22, 14, 12, i < 3 ? accent : line, ink, 1);
    lineRow(282, 24, 46, 6, bg);
    panel(16, 50, 328, 172, soft, line, 2);
    for (let tx = 0; tx < 13; tx += 1) for (let ty = 0; ty < 6; ty += 1) if ((tx * 3 + ty * 5) % 4 === 0) fillRect(24 + tx * 24, 58 + ty * 26, 22, 24, line);
    const nodes = [[44, 186], [104, 158], [152, 174], [210, 128], [252, 146], [302, 92]];
    for (let n = 0; n < nodes.length - 1; n += 1) {
      const [x1, y1] = nodes[n]; const [x2, y2] = nodes[n + 1];
      for (let t = 0; t <= 1; t += 0.02) fillRect(x1 + (x2 - x1) * t - 5, y1 + (y2 - y1) * t - 4, 12, 10, accent);
    }
    for (let n = 0; n < nodes.length; n += 1) { circle(nodes[n][0], nodes[n][1], 10, n === nodes.length - 1 ? ink : bg); circle(nodes[n][0], nodes[n][1], 5, n === 0 ? accent : ink); }
    // sprite
    fillRect(94, 132, 20, 16, accent); fillRect(98, 126, 12, 8, bg); fillRect(96, 148, 6, 8, ink); fillRect(106, 148, 6, 8, ink);
  } else if (A === 'inventory-grid') {
    lineRow(22, 20, 120, 10, ink);
    for (let r = 0; r < 4; r += 1) for (let c = 0; c < 5; c += 1) {
      const x = 22 + c * 38; const y = 44 + r * 42;
      panel(x, y, 34, 38, soft, line, 2);
      if ((r * 5 + c + index) % 3 !== 0) { circle(x + 17, y + 17, 9, (r + c) % 2 ? accent : ink); fillRect(x + 8, y + 28, 18, 3, line); }
    }
    panel(226, 44, 112, 172, soft, line, 2);
    fillRect(238, 56, 88, 72, accent); circle(282, 92, 22, bg);
    lineRow(238, 140, 72, 8, ink); lineRow(238, 156, 52, 5, soft);
    for (let s = 0; s < 3; s += 1) panel(238, 172 + s * 13, 88, 10, bg, line, 1);
  } else if (A === 'game-hud') {
    // Top-down playfield with health bar, wave enemies, minimap and score.
    panel(16, 48, 328, 174, soft, line, 2);
    for (let i = 0; i < 5; i += 1) { circle(66 + i * 42, 92 + (i % 2) * 42, 11, (i % 2) ? ink : accent); }
    circle(304, 180, 14, ink); circle(304, 180, 8, accent);
    // health bar top-left, score top-right, minimap bottom-left
    fillRect(16, 16, 328, 24, ink);
    lineRow(24, 24, 36, 8, accent); panel(64, 22, 100, 12, line, ink, 1); fillRect(66, 24, 62, 8, accent);
    lineRow(270, 24, 62, 7, bg);
    panel(26, 172, 66, 40, bg, ink, 2); fillRect(32, 178, 54, 28, line); circle(48, 192, 4, accent); circle(72, 190, 4, ink);
    lineRow(26, 158, 66, 5, ink);
  } else if (A === 'dialogue-panel') {
    panel(22, 28, 128, 140, soft, line, 2); fillRect(30, 36, 112, 124, accent); circle(86, 86, 26, bg); fillRect(70, 112, 32, 26, ink); fillRect(60, 138, 52, 14, ink);
    panel(22, 172, 316, 52, ink, ink, 2); lineRow(34, 184, 190, 6, bg); lineRow(34, 196, 252, 5, soft); lineRow(34, 208, 140, 5, soft);
    for (let c = 0; c < 2; c += 1) { panel(164 + c * 88, 154, 82, 22, c ? accent : soft, ink, 2); lineRow(176 + c * 88, 163, 44, 5, c ? bg : ink); }
  } else if (A === 'character-sheet') {
    panel(22, 24, 112, 126, soft, line, 2); circle(78, 76, 32, accent); fillRect(56, 108, 44, 36, ink);
    lineRow(150, 24, 120, 10, ink); lineRow(150, 40, 72, 5, soft);
    for (let s = 0; s < 4; s += 1) {
      lineRow(150, 62 + s * 24, 44, 5, ink); panel(200, 62 + s * 24, 124, 10, line, line, 1);
      fillRect(202, 64 + s * 24, 30 + ((s * 29 + variant * 13) % 80), 6, s % 2 ? accent : ink);
    }
    for (let e = 0; e < 4; e += 1) panel(22 + e * 26, 162, 22, 22, e < 3 ? accent : soft, ink, 2);
    panel(150, 162, 188, 54, soft, line, 2); lineRow(160, 172, 90, 6, ink); lineRow(160, 186, 140, 4, soft); lineRow(160, 196, 110, 4, soft);
  } else if (A === 'level-select') {
    lineRow(22, 20, 130, 11, ink); lineRow(260, 24, 70, 6, soft);
    panel(22, 48, 316, 174, soft, line, 2);
    const points = [[54, 184], [108, 140], [162, 188], [216, 118], [270, 162], [316, 80]];
    for (let p = 0; p < points.length - 1; p += 1) for (let t = 0; t <= 1; t += 0.03) fillRect(points[p][0] + (points[p + 1][0] - points[p][0]) * t - 8, points[p][1] + (points[p + 1][1] - points[p][1]) * t - 8, 16, 16, line);
    for (let p = 0; p < points.length; p += 1) {
      const [x, y] = points[p]; panel(x - 19, y - 19, 38, 38, p < points.length - 2 ? accent : soft, ink, 2);
      lineRow(x - 7, y - 7, 14, 8, p < points.length - 2 ? bg : ink);
      for (let s = 0; s < 3; s += 1) circle(x - 12 + s * 12, y + 26, 4, s < 2 ? ink : line);
    }
  } else if (A === 'victory-recap') {
    // Wide horizontal recap: left trophy block, middle stats, right continue button.
    fillRect(20, 34, 92, 150, ink); panel(32, 52, 68, 78, accent, ink, 2); fillRect(58, 66, 16, 36, bg); circle(66, 100, 16, bg); fillRect(42, 144, 48, 12, bg);
    lineRow(132, 40, 100, 12, ink); lineRow(132, 60, 64, 6, soft);
    for (let r = 0; r < 5; r += 1) { lineRow(132, 84 + r * 20, 58, 5, soft); panel(198, 82 + r * 20, 84, 10, line, line, 1); fillRect(200, 84 + r * 20, 30 + ((r * 23 + variant * 9) % 50), 6, r % 2 ? accent : ink); }
    panel(286, 38, 56, 148, soft, line, 2); lineRow(298, 52, 32, 5, ink); circle(314, 112, 18, accent); tri(314, 112, 9, bg, 'right'); lineRow(298, 160, 32, 5, soft);
    lineRow(20, 206, 150, 6, ink); fillRect(20, 220, 100, 2, line);
  } else if (A === 'shop-screen') {
    lineRow(22, 20, 100, 10, ink); panel(260, 18, 78, 20, accent, ink, 1); circle(278, 28, 5, bg); lineRow(288, 25, 36, 5, ink);
    for (let c = 0; c < 3; c += 1) for (let r = 0; r < 2; r += 1) {
      const x = 22 + c * 108; const y = 50 + r * 82;
      panel(x, y, 98, 74, soft, line, 2); circle(x + 49, y + 26, 18, (c + r) % 2 ? accent : ink);
      lineRow(x + 10, y + 48, 46, 5, ink); lineRow(x + 10, y + 58, 26, 5, accent);
      panel(x + 62, y + 52, 28, 14, ink, ink, 1); lineRow(x + 68, y + 56, 16, 4, bg);
    }
  } else if (A === 'codex-page') {
    fillRect(22, 18, 316, 24, ink);
    for (let t = 0; t < 4; t += 1) { panel(28 + t * 72, 24, 64, 13, t === 0 ? accent : line, ink, 1); lineRow(40 + t * 72, 28, 34, 4, t === 0 ? bg : ink); }
    panel(22, 52, 130, 110, soft, line, 2); fillRect(32, 62, 110, 90, accent); circle(86, 104, 26, bg);
    for (let c = 0; c < 2; c += 1) for (let r = 0; r < 8; r += 1) lineRow(168 + c * 86, 56 + r * 14, 70 - (r % 3) * 10, r === 0 ? 7 : 4, r === 0 ? ink : soft);
    lineRow(22, 178, 120, 8, ink);
    for (let r = 0; r < 3; r += 1) { lineRow(22, 194 + r * 12, 180, 4, soft); lineRow(220, 194 + r * 12, 112, 4, soft); }
  } else if (A === 'mini-map') {
    panel(16, 16, 328, 208, soft, line, 2);
    for (let i = 0; i < 9; i += 1) { panel(28 + (i % 3) * 102, 28 + Math.floor(i / 3) * 62, 80, 46, i % 2 ? line : bg, line, 1); }
    const route = [[44, 190], [94, 166], [130, 194], [190, 138], [236, 160], [292, 88], [318, 110]];
    for (let p = 0; p < route.length - 1; p += 1) for (let t = 0; t <= 1; t += 0.025) fillRect(route[p][0] + (route[p + 1][0] - route[p][0]) * t - 3, route[p][1] + (route[p + 1][1] - route[p][1]) * t - 3, 6, 6, accent);
    for (let p = 0; p < route.length; p += 1) { circle(route[p][0], route[p][1], 7, p === route.length - 1 ? ink : bg); circle(route[p][0], route[p][1], 3, p === route.length - 1 ? accent : ink); }
  } else if (A === 'album-sleeve') {
    // Full record sleeve with concentric vinyl grooves on the right and a title band on the left.
    fillRect(32, 16, 296, 208, accent);
    for (const [r, c] of [[86, ink], [70, bg], [56, ink], [42, accent], [28, bg], [13, ink]]) circle(224, 120, r, c);
    fillRect(42, 28, 104, 36, ink); lineRow(52, 38, 76, 8, bg); lineRow(52, 52, 52, 4, bg);
    for (let r = 0; r < 4; r += 1) lineRow(42, 84 + r * 16, 88 - (r % 2) * 20, 4, ink);
    fillRect(42, 190, 100, 16, ink); lineRow(52, 196, 60, 5, bg);
    fillRect(32, 224, 296, 3, ink);
  } else if (A === 'film-title-card') {
    // Cinema letterbox: sprocket filmstrip sides, stacked title panel and a large play badge.
    fillRect(0, 0, 360, 36, ink); fillRect(0, 204, 360, 36, ink);
    for (let y = 46; y < 198; y += 16) { fillRect(10, y, 10, 8, line); fillRect(340, y, 10, 8, line); }
    for (let i = 0; i < 4; i += 1) fillRect(54 + i * 68, 48, 16, 152, i % 2 ? line : soft);
    panel(92, 58, 176, 40, bg, ink, 3); lineRow(116, 68, 126, 12, ink); lineRow(132, 84, 86, 5, accent);
    circle(180, 146, 30, accent); tri(180, 146, 16, ink, 'right');
    lineRow(118, 184, 124, 5, soft);
  } else if (A === 'exhibition-poster') {
    // Poster frame with a stacked headline, three framed artwork cards and a date strip.
    panel(14, 12, 332, 216, soft, ink, 3);
    fillRect(22, 20, 316, 40, ink); lineRow(34, 30, 176, 12, bg); lineRow(34, 46, 96, 7, accent);
    fillRect(22, 68, 316, 118, accent);
    for (let r = 0; r < 3; r += 1) {
      const x = 34 + r * 100; const y = 78 + (r === 1 ? 10 : 0);
      fillRect(x + 4, y + 4, 86, 92, line); panel(x, y, 86, 92, r % 2 ? bg : ink, ink, 2);
      circle(x + 43, y + 40, 20, r % 2 ? ink : bg); lineRow(x + 16, y + 72, 54, 5, r % 2 ? ink : bg);
    }
    fillRect(22, 196, 316, 24, line); lineRow(32, 204, 120, 7, ink); lineRow(170, 204, 70, 7, ink); lineRow(266, 204, 56, 7, accent);
  } else if (A === 'book-cover') {
    panel(96, 16, 168, 208, soft, ink, 3); fillRect(106, 26, 148, 188, accent);
    lineRow(122, 46, 116, 14, bg); lineRow(122, 68, 78, 8, bg); fillRect(122, 92, 70, 2, bg);
    for (let i = 0; i < 4; i += 1) lineRow(122, 108 + i * 15, 116 - i * 12, 4, bg);
    lineRow(122, 190, 62, 6, bg); circle(200, 194, 16, ink);
  } else if (A === 'comic-spread') {
    panel(18, 18, 156, 100, soft, ink, 3); circle(78, 62, 26, accent); fillRect(54, 80, 50, 30, ink);
    panel(186, 18, 156, 100, soft, ink, 3); for (let i = 0; i < 4; i += 1) fillRect(198 + i * 34, 40, 22, 50, i % 2 ? accent : line);
    panel(18, 130, 104, 94, soft, ink, 3); fillRect(32, 144, 76, 40, line); lineRow(32, 194, 58, 5, ink);
    panel(134, 130, 208, 94, soft, ink, 3); lineRow(150, 146, 120, 8, ink); lineRow(150, 162, 160, 5, soft); lineRow(150, 174, 134, 5, soft);
    // speech bubbles
    panel(52, 28, 70, 30, bg, ink, 2); circle(88, 42, 3, ink); circle(100, 42, 3, ink);
    panel(224, 26, 72, 26, bg, ink, 2); lineRow(236, 36, 44, 4, ink);
  } else if (A === 'magazine-spread') {
    lineRow(22, 18, 190, 22, ink); lineRow(264, 24, 72, 5, soft); fillRect(22, 46, 316, 2, ink);
    fillRect(22, 56, 190, 110, accent); circle(96, 102, 38, ink); fillRect(140, 84, 60, 70, bg);
    for (let r = 0; r < 8; r += 1) lineRow(226, 58 + r * 14, 110 - (r % 3) * 14, r === 0 ? 6 : 4, r === 0 ? ink : soft);
    panel(22, 176, 190, 46, soft, ink, 2); fillRect(30, 176, 5, 46, accent); lineRow(46, 188, 140, 8, ink); lineRow(46, 202, 96, 5, soft);
    for (let r = 0; r < 3; r += 1) lineRow(226, 180 + r * 13, 100, 4, soft);
  } else if (A === 'newspaper-front') {
    fillRect(20, 18, 320, 2, ink); lineRow(90, 26, 180, 22, ink); fillRect(20, 54, 320, 2, ink); lineRow(22, 60, 80, 4, soft); lineRow(260, 60, 78, 4, soft);
    lineRow(22, 74, 220, 16, ink); lineRow(22, 96, 150, 7, soft);
    fillRect(22, 112, 140, 88, soft); circle(84, 148, 28, accent); fillRect(60, 166, 54, 26, ink);
    for (let c = 0; c < 1; c += 1) for (let r = 0; r < 7; r += 1) lineRow(180, 112 + r * 12, 150 - (r % 3) * 18, r === 0 ? 6 : 4, r === 0 ? ink : soft);
    for (let r = 0; r < 2; r += 1) lineRow(22, 212 + r * 10, 302, 4, soft);
  } else if (A === 'zine-cover') {
    fillRect(0, 0, 360, 240, bg); fillRect(22, 22, 150, 98, accent); fillRect(180, 22, 156, 66, ink); fillRect(50, 70, 200, 84, line); fillRect(270, 120, 66, 86, accent);
    lineRow(22, 132, 160, 26, ink); lineRow(22, 166, 110, 10, accent); lineRow(22, 210, 86, 5, ink); lineRow(264, 210, 74, 5, soft);
    for (let i = 0; i < 5; i += 1) lineRow(268, 132 + i * 11, 48 - (i % 2) * 14, 4, bg);
  } else if (A === 'playbill') {
    panel(92, 14, 176, 212, soft, ink, 3); fillRect(92, 14, 176, 6, accent);
    lineRow(124, 34, 112, 16, ink); lineRow(140, 56, 80, 7, accent);
    for (let r = 0; r < 6; r += 1) lineRow(112 + (r % 2) * 18, 84 + r * 17, 90 - (r % 3) * 12, r === 0 ? 6 : 4, r === 0 ? ink : soft);
    lineRow(126, 194, 108, 5, ink); circle(180, 182, 8, accent);
    lineRow(22, 112, 46, 5, soft); lineRow(22, 124, 36, 5, soft); lineRow(292, 112, 46, 5, soft);
  } else if (A === 'festival-poster') {
    fillRect(20, 20, 320, 200, accent);
    lineRow(32, 32, 190, 24, bg); lineRow(32, 62, 110, 10, ink);
    for (let r = 0; r < 5; r += 1) lineRow(32, 88 + r * 14, 150 - (r % 3) * 26, r === 0 ? 6 : 4, ink);
    panel(222, 40, 102, 90, bg, ink, 2); circle(264, 78, 26, ink); circle(300, 100, 14, accent);
    lineRow(222, 150, 96, 22, ink); lineRow(222, 180, 64, 6, bg);
    lineRow(32, 202, 140, 5, ink);
  } else if (A === 'hardware-panel') {
    // Synth control panel: display, three big labelled knobs, four faders and output switches.
    panel(12, 12, 336, 216, ink, ink, 3);
    panel(26, 26, 100, 64, bg, line, 2); lineRow(36, 38, 72, 6, accent); lineRow(36, 52, 50, 4, soft); lineRow(36, 64, 78, 4, soft);
    for (let k = 0; k < 3; k += 1) {
      const cx = 158 + k * 58; circle(cx, 56, 26, bg); circle(cx, 56, 20, soft); circle(cx, 56, 18, bg); lineRow(cx - 2, 41, 4, 14, accent);
      circle(cx, 88, 4, k === 0 ? accent : line);
    }
    for (let s = 0; s < 4; s += 1) {
      const sx = 32 + s * 54; fillRect(sx, 112, 5, 84, soft);
      panel(sx - 6, 122 + ((s * 13 + variant * 7) % 44), 17, 18, accent, bg, 2);
      lineRow(sx - 10, 204, 34, 4, line);
    }
    for (let t = 0; t < 3; t += 1) { panel(274, 112 + t * 30, 52, 20, t === 0 ? accent : soft, bg, 2); circle(t === 0 ? 286 : 312, 122 + t * 30, 6, ink); lineRow(294, 120 + t * 30, 24, 4, ink); }
  } else if (A === 'civic-wayfinding') {
    // Signpost with three stacked directional boards and an arrow map legend.
    fillRect(20, 20, 6, 196, line);
    panel(32, 26, 220, 54, accent, ink, 2); lineRow(48, 44, 104, 12, bg); tri(212, 52, 13, bg, 'right');
    panel(32, 94, 250, 50, soft, ink, 2); lineRow(48, 112, 100, 10, ink); tri(240, 119, 12, ink, 'right'); fillRect(166, 108, 24, 24, accent);
    panel(32, 158, 196, 46, ink, ink, 2); lineRow(48, 174, 96, 8, bg); tri(196, 181, 10, accent, 'left');
    panel(290, 32, 50, 74, soft, line, 2); circle(315, 54, 13, accent); lineRow(306, 76, 18, 6, ink); lineRow(303, 90, 24, 4, line);
    panel(290, 122, 50, 82, soft, line, 2); for (let i = 0; i < 4; i += 1) { fillRect(300, 132 + i * 17, 30, 9, i === 1 ? accent : line); tri(344, 136 + i * 17, 4, ink, 'right'); }
  } else if (A === 'studio-label') {
    panel(54, 32, 252, 176, soft, line, 2); fillRect(54, 32, 252, 8, accent);
    circle(108, 92, 34, accent); circle(108, 92, 20, bg); circle(108, 92, 8, ink);
    lineRow(162, 68, 110, 12, ink); lineRow(162, 88, 82, 7, soft); lineRow(162, 104, 96, 5, accent);
    lineRow(78, 148, 150, 6, ink); lineRow(78, 162, 184, 4, soft); lineRow(78, 174, 132, 4, soft);
    for (let i = 0; i < 12; i += 1) fillRect(80 + i * 8, 188, (i % 3 === 0 ? 3 : 1), 12, ink);
  } else if (A === 'field-guide') {
    panel(22, 22, 148, 168, soft, line, 2);
    // botanical plate: stem, leaves, bloom
    fillRect(94, 46, 4, 124, ink); circle(96, 46, 17, accent);
    for (let l = 0; l < 4; l += 1) { fillRect(l % 2 ? 96 : 60, 76 + l * 24, 36, 10, l % 2 ? ink : accent); fillRect(l % 2 ? 68 : 96, 86 + l * 24, 10, 4, line); }
    for (let g = 0; g < 6; g += 1) { lineRow(24, 196 + g * 7, 300, 0.8, line); }
    lineRow(188, 28, 130, 12, ink); lineRow(188, 46, 86, 6, accent);
    for (let r = 0; r < 8; r += 1) lineRow(188, 70 + r * 16, 144 - (r % 3) * 18, r === 0 ? 6 : 4, r === 0 ? ink : soft);
    circle(314, 200, 12, accent); lineRow(188, 210, 110, 4, line);
  } else if (A === 'packaging-label') {
    panel(56, 28, 248, 184, soft, ink, 3); panel(68, 40, 224, 38, accent, ink, 2); lineRow(80, 52, 120, 12, bg);
    for (let r = 0; r < 5; r += 1) lineRow(72, 92 + r * 14, 140 - (r % 3) * 16, r === 0 ? 6 : 4, r === 0 ? ink : soft);
    panel(232, 92, 52, 54, bg, ink, 2); for (let i = 0; i < 7; i += 1) fillRect(240 + i * 6, 100, i % 2 ? 2 : 4, 38, ink);
    lineRow(72, 168, 160, 6, ink); lineRow(72, 182, 120, 4, soft); lineRow(72, 194, 90, 4, soft);
  } else if (A === 'transit-map') {
    // Transit diagram: three bold colored lines, interchange rings and a station legend.
    panel(12, 12, 336, 216, soft, line, 3);
    const routes = [
      { c: accent, pts: [[28, 184], [100, 150], [170, 170], [250, 84], [328, 62]] },
      { c: ink, pts: [[36, 62], [112, 96], [170, 170], [206, 214]] },
      { c: line, pts: [[76, 216], [138, 126], [246, 136], [322, 190]] },
    ];
    for (const route of routes) for (let p = 0; p < route.pts.length - 1; p += 1) {
      const [x1, y1] = route.pts[p]; const [x2, y2] = route.pts[p + 1];
      for (let t = 0; t <= 1; t += 0.02) fillRect(x1 + (x2 - x1) * t - 4, y1 + (y2 - y1) * t - 4, 9, 9, route.c);
    }
    for (const route of routes) for (const [x, y] of route.pts) { circle(x, y, 9, bg); circle(x, y, 6, route.c); circle(x, y, 2, ink); }
    circle(170, 170, 15, ink); circle(170, 170, 10, bg); circle(170, 170, 5, accent);
    panel(22, 22, 92, 58, bg, ink, 2); for (let i = 0; i < 3; i += 1) { circle(34, 34 + i * 15, 4, i === 0 ? accent : i === 1 ? ink : line); lineRow(46, 31 + i * 15, 52, 5, ink); }
  } else if (A === 'architectural-facade') {
    fillRect(22, 22, 316, 10, ink); fillRect(22, 32, 316, 188, soft); fillRect(22, 32, 12, 188, line); fillRect(326, 32, 12, 188, line);
    for (let r = 0; r < 4; r += 1) for (let c = 0; c < 6; c += 1) {
      const x = 44 + c * 46; const y = 44 + r * 38;
      panel(x, y, 34, 26, (r + c) % 3 === 0 ? accent : bg, ink, 2);
      fillRect(x + 16, y + 2, 2, 22, ink); fillRect(x + 2, y + 12, 30, 2, ink);
    }
    panel(162, 184, 36, 36, ink, ink, 2); fillRect(176, 190, 8, 30, accent);
    lineRow(44, 222, 272, 4, line);
  } else if (A === 'fashion-lookbook') {
    fillRect(22, 22, 316, 174, soft); fillRect(54, 22, 180, 174, accent);
    circle(144, 72, 28, bg); fillRect(120, 102, 48, 74, ink); fillRect(112, 176, 24, 20, ink); fillRect(152, 176, 24, 20, ink);
    lineRow(246, 46, 76, 12, ink); lineRow(246, 66, 54, 6, soft); lineRow(246, 80, 68, 4, soft);
    lineRow(246, 162, 42, 5, accent); lineRow(246, 174, 64, 4, soft); lineRow(22, 210, 160, 6, ink); lineRow(310, 210, 28, 6, accent);
  } else if (A === 'toy-manual') {
    lineRow(22, 18, 140, 11, ink); lineRow(264, 22, 72, 5, soft);
    for (let i = 0; i < 3; i += 1) {
      const x = 22 + i * 108;
      panel(x, 46, 98, 170, soft, line, 2); circle(x + 18, 64, 11, accent); lineRow(x + 12, 60, 12, 7, bg);
      fillRect(x + 14, 88, 70, 52, line); if (i === 0) { fillRect(x + 24, 98, 28, 28, accent); fillRect(x + 54, 116, 20, 20, ink); }
      if (i === 1) { fillRect(x + 22, 120, 20, 20, ink); fillRect(x + 48, 100, 24, 40, accent); tri(x + 80, 122, 10, ink, 'right'); }
      if (i === 2) { fillRect(x + 24, 98, 50, 34, accent); circle(x + 50, 116, 10, bg); fillRect(x + 24, 138, 50, 10, ink); }
      lineRow(x + 14, 156, 54, 5, ink); lineRow(x + 14, 170, 70, 4, soft); lineRow(x + 14, 182, 44, 4, soft);
    }
  } else if (A === 'museum-wall') {
    fillRect(22, 22, 180, 150, ink); panel(32, 32, 160, 130, soft, ink, 2); fillRect(52, 52, 120, 90, accent); circle(112, 98, 30, bg); fillRect(92, 118, 40, 24, ink);
    lineRow(220, 40, 112, 11, ink); lineRow(220, 58, 76, 6, accent);
    for (let r = 0; r < 7; r += 1) lineRow(220, 82 + r * 14, 110 - (r % 3) * 18, r === 0 ? 5 : 4, r === 0 ? ink : soft);
    lineRow(22, 194, 120, 8, ink); lineRow(22, 208, 84, 5, soft); fillRect(22, 220, 60, 2, line);
  } else {
    // Safe fallback: a visible frame, never the old cream template.
    panel(24, 24, 312, 192, soft, line, 2); lineRow(40, 40, 120, 12, ink); lineRow(40, 60, 80, 6, accent);
    for (let r = 0; r < 6; r += 1) lineRow(40, 88 + r * 18, 260 - (r % 3) * 40, 5, r === 0 ? ink : soft);
  }

  // Unique system/record marker: small deterministic pip row, never the main structure.
  const markerX = 24 + ((index * 17 + subjectIndex * 11) % 240);
  fillRect(markerX, 228, 14, 4, accent);
  for (let b = 0; b < 8; b += 1) fillRect(320 - b * 4, 4, 2, 2, (index >> b) & 1 ? ink : line);

  return { pixels, elements: archetypeElements(archetype) };
}
