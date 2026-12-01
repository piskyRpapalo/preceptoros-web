(function (root) {
  'use strict';
  function project(q, r) {
    if (!Number.isSafeInteger(q) || !Number.isSafeInteger(r) || Math.abs(q) > 1000000 || Math.abs(r) > 1000000) throw Error('invalid cell');
    var x = 48 * q, y = 12 * q + 24 * r;
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y)) throw Error('cell out of range');
    return { x: x, y: y };
  }
  // The one invertible 2.5D camera (BEAUTY03). Scene (x, y) → ground (x, y / SQ): there the cells are a regular hex
  // lattice. Screen = centre + k · S(SQ · tilt) · R(deg) · ground, the very formula of colony_page geometry().at.
  // Every factor is invertible (k > 0, tilt in 0.6–1.8), so picking is the exact inverse, never a nearest search.
  var SQ = Math.sqrt(3) / 4, EPS = 1e-9;
  var DIRS = [['east', 1, 0], ['north-east', 1, -1], ['north-west', 0, -1], ['west', -1, 0], ['south-west', -1, 1], ['south-east', 0, 1]];
  function tiltOf(t) { t = Number(t) || 1; return Math.max(0.6, Math.min(1.8, t)); }
  // back(dx, dy, deg, sq, tilt) → the ground vector under a screen vector (linear part of the inverse).
  function back(dx, dy, deg, sq, tilt) {
    var a = (deg || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), u = dy / ((sq || 1) * tiltOf(tilt));
    return { x: dx * c + u * s, u: -dx * s + u * c };
  }
  // round(q, r) → the cell containing a fractional axial point (cube rounding = nearest centre of the lattice).
  function round(q, r) {
    var s = -q - r, rq = Math.round(q), rr = Math.round(r), rs = Math.round(s);
    var dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
    if (dq > dr && dq > ds) { rq = -rr - rs; } else if (dr > ds) { rr = -rq - rs; }
    return { q: rq + 0, r: rr + 0 };
  }
  function dist(a, b) { var dq = a.q - b.q, dr = a.r - b.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
  // camera({ cx, cy, k, deg, tilt }) → { at(x, y, lift), ground(px, py), cell(px, py) }.
  function camera(v) {
    var a = (v.deg || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = v.k, sq = SQ * tiltOf(v.tilt);
    var cam = {
      at: function (x, y, lift) { var u = y / SQ; return { x: v.cx + (x * c - u * s) * k, y: v.cy + (x * s + u * c) * sq * k - (lift || 0) * k }; },
      ground: function (px, py) { var g = back((px - v.cx) / k, (py - v.cy) / k, v.deg, SQ, v.tilt); return { x: g.x, y: g.u * SQ }; },
      cell: function (px, py) { var g = cam.ground(px, py), q = g.x / 48; return round(q, (g.y - 12 * q) / 24); }
    };
    return cam;
  }
  // dirOf(dx, dy, deg, sq, tilt) → the neighbour whose ground direction is nearest the screen vector's; an exact tie
  // keeps the earlier of DIRS, so a push right is east and left is west at the home view.
  function dirOf(dx, dy, deg, sq, tilt) {
    var g = back(dx, dy, deg, sq, tilt), L = Math.hypot(g.x, g.u) || 1, best = null, bc = -2;
    DIRS.forEach(function (d) {
      var x = 48 * d[1], u = (12 * d[1] + 24 * d[2]) / (sq || 1), m = (g.x * x + g.u * u) / (L * Math.hypot(x, u));
      if (m > bc + EPS) { bc = m; best = d[0]; }
    });
    return best;
  }
  project.SQUASH = SQ; project.DIRS = DIRS; project.camera = camera; project.round = round; project.dist = dist; project.dirOf = dirOf;
  if (typeof module === 'object' && module.exports) module.exports = project;
  else root.HexProjection = project;
})(typeof globalThis === 'object' ? globalThis : this);
