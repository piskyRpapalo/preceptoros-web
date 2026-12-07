// crab_strokes.mjs · the game's own blue crab (public/game/crab_body.js), recorded as flat polygons and strokes.
//
//   node atlas/emblem/crab_strokes.mjs '[{"raise":0.6,"open":0.8}, ...]'   → JSON, one drawing per pose
//
// Order of the Sovereign, 2026-12-06: «es hora de retirar la cara (el androide mármol y violeta queda fuera) del icono
// principal; vamos a cambiarla por un cangrejo, al igual que el logo de la app». The emblem is no longer drawn from an
// ASCII face: bin/icons_from_emblem.py asks this script for the crab exactly as crab_body.draw paints it on the map
// (same shell, claws, legs, eyes, same bands), so the icon can never drift from the crab you walk with.
// A small recording context stands in for the canvas: every curve is flattened into points; nothing is guessed.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const T = require('../../public/game/comic_tokens.js');
const body = require('../../public/game/crab_body.js');

// The painter's colour helpers (map_painter.js H()): same arithmetic, same rounding.
function rgbOf(s) {
  let m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(s);
  if (m) { return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)]; }
  m = /(\d+)\D+(\d+)\D+(\d+)/.exec(s); return m ? [+m[1], +m[2], +m[3]] : [128, 128, 128];
}
const H = {
  T, rgbOf,
  mix: (a, b, k) => a.map((v, j) => Math.round(v + (b[j] - v) * k)),
  shade: (c, f) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * f)))),
  css: (c) => '#' + c.map((v) => ('0' + v.toString(16)).slice(-2)).join(''),
};

function recorder() {
  const ops = [], stack = [];
  let subs = [], cur = null, st = { fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, globalAlpha: 1 };
  const at = () => (cur && cur.pts.length ? cur.pts[cur.pts.length - 1] : [0, 0]);
  const start = (x, y) => { cur = { pts: [[x, y]], closed: false }; subs.push(cur); };
  const to = (x, y) => { if (!cur) { start(x, y); } else { cur.pts.push([x, y]); } };
  const ell = (x, y, rx, ry, rot, a0, a1, ccw) => {
    let d = a1 - a0;
    if (!ccw && d < 0) { d += 2 * Math.PI; } if (ccw && d > 0) { d -= 2 * Math.PI; }
    const n = Math.max(8, Math.ceil(Math.abs(d) / (Math.PI / 32))), c = Math.cos(rot || 0), s = Math.sin(rot || 0);
    for (let i = 0; i <= n; i++) {
      const a = a0 + d * i / n, u = rx * Math.cos(a), v = ry * Math.sin(a);
      to(x + u * c - v * s, y + u * s + v * c);
    }
  };
  const emit = (op) => {
    const a = st.globalAlpha;
    if (a <= 0) { return; }
    ops.push({ op, color: op === 'fill' ? st.fillStyle : st.strokeStyle, alpha: a, width: st.lineWidth,
      subs: subs.filter((p) => p.pts.length > 1).map((p) => ({ closed: p.closed, pts: p.pts.map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]) })) });
  };
  const g = {
    ops, lineJoin: 'round', lineCap: 'round',
    save() { stack.push({ ...st }); }, restore() { st = stack.pop() || st; },
    beginPath() { subs = []; cur = null; },
    moveTo: start, lineTo: to,
    closePath() { if (cur) { cur.closed = true; const p = cur.pts[0]; cur = { pts: [[p[0], p[1]]], closed: false }; subs.push(cur); } },
    quadraticCurveTo(cx, cy, x, y) {
      const [x0, y0] = at();
      for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t; to(u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y); }
    },
    arc(x, y, r, a0, a1, ccw) { ell(x, y, r, r, 0, a0, a1, ccw); },
    ellipse(x, y, rx, ry, rot, a0, a1, ccw) { ell(x, y, rx, ry, rot, a0, a1, ccw); },
    fill() { emit('fill'); }, stroke() { emit('stroke'); },
  };
  for (const k of ['fillStyle', 'strokeStyle', 'lineWidth', 'globalAlpha']) {
    Object.defineProperty(g, k, { get: () => st[k], set: (v) => { st[k] = v; } });
  }
  return g;
}

// draw(pose) → the crab at k = 1 around (0, 0), its ring left out (ringAlpha 0: the ring is the map's floor, not the crab).
function draw(pose) {
  const g = recorder();
  const P = { legs: [0, 0, 0, 0, 0, 0], bob: 0, raise: pose.raise || 0, open: pose.open === undefined ? 0.35 : pose.open, sp: 1, look: null };
  body.draw(g, 0, 0, 1, P, H, 0, (c, x, y, rx, ry, a0, a1) => c.ellipse(x, y, rx, ry, 0, a0, a1));
  return g.ops.filter((o) => !(o.op === 'fill' && o.alpha < 0.5)); // the floor shadow is the map's too
}

const poses = JSON.parse(process.argv[2] || '[{}]');
const paper = T.NEUTRAL.paper, sea = H.css(H.mix(rgbOf(T.FRONT_DOOR.cyan), rgbOf(T.FRONT_DOOR['FIRMADO.base']), 0.35));
process.stdout.write(JSON.stringify({ ink: T.NEUTRAL.ink, paper, cyan: T.FRONT_DOOR.cyan, sea, drawings: poses.map(draw) }));
