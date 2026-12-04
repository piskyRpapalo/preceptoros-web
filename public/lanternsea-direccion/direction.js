
(function () {
  'use strict';
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SQ3 = Math.sqrt(3), TAU = Math.PI * 2;
  // ---------- toolkit ----------
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hx(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mixA(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function css(c, a) { var r = Math.max(0, Math.min(255, c[0])) | 0, g = Math.max(0, Math.min(255, c[1])) | 0, b = Math.max(0, Math.min(255, c[2])) | 0; return a === undefined ? 'rgb(' + r + ',' + g + ',' + b + ')' : 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }
  function shade(c, f) { return css([c[0] * f, c[1] * f, c[2] * f]); }
  function ease(p) { var q = Math.max(0, Math.min(1, p)); return q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) { g.roundRect(x, y, w, h, r); } else { g.rect(x, y, w, h); } }

  var PEARL = [226, 236, 234], PEARL_D = [190, 208, 210], STONE = [168, 186, 190], EDGE = 'rgba(10,30,45,0.32)';
  var LANTERN = '#ffc46b', CITY = '#bff3ee', CORAL = '#ff8a6b';
  var DAY = { top: '#62c6d2', mid: '#2b88a2', deep: '#185170', floor: '#4a8a95', far: '#3f8197', haze: '#4fa2b4', ridge: ['#3c8597', '#327187', '#296178'], ray: 1.35, lat: 0.10 };
  var NIGHT = { top: '#2a7f93', mid: '#174a66', deep: '#0a1a30', floor: '#2c5b6b', far: '#1d4459', haze: '#16405a', ridge: ['#1c4c63', '#143a52', '#0f2c43'], ray: 0.75, lat: 0.07 };
  function pal(dn, base) {
    var D = base ? base.day : DAY, N = base ? base.night : NIGHT, o = {};
    ['top', 'mid', 'deep', 'floor', 'far', 'haze'].forEach(function (k) { o[k] = mixA(hx(D[k]), hx(N[k]), dn); });
    o.ridge = [0, 1, 2].map(function (i) { return mixA(hx(D.ridge[i]), hx(N.ridge[i]), dn); });
    o.ray = D.ray + (N.ray - D.ray) * dn; o.lat = D.lat + (N.lat - D.lat) * dn; return o;
  }

  // ---------- view (per scene) ----------
  var VT = 0.5, VR = 0;      // tilt and rotation of the current scene, read by the primitives
  function Cam() { return { fx: 0, fy: 0, th: 0.2, z: 30, tilt: 0.5, cx: 0, cy: 0, hz: 0 }; }
  function ax(q, r) { return [1.5 * q, SQ3 * (r + q / 2)]; }
  function proj(c, wx, wy) { var dx = wx - c.fx, dy = wy - c.fy, cs = Math.cos(c.th), sn = Math.sin(c.th); var X = dx * cs - dy * sn, Y = dx * sn + dy * cs; return [c.cx + X * c.z, c.cy + Y * c.z * c.tilt, Y]; }
  function unproj(c, sx, sy) { var X = (sx - c.cx) / c.z, Y = (sy - c.cy) / (c.z * c.tilt), cs = Math.cos(c.th), sn = Math.sin(c.th); return [c.fx + X * cs + Y * sn, c.fy - X * sn + Y * cs]; }
  function cubeRound(q, r) { var x = q, z = r, y = -x - z, rx = Math.round(x), ry = Math.round(y), rz = Math.round(z); var dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z); if (dx > dy && dx > dz) { rx = -ry - rz; } else if (dy <= dz) { rz = -rx - ry; } return [rx, rz]; }
  function snap(wx, wy) { return cubeRound(2 * wx / 3, -wx / 3 + wy / SQ3); }
  function hdist(a, b) { var dq = a[0] - b[0], dr = a[1] - b[1]; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
  function hline(a, b) { var n = hdist(a, b), out = []; for (var i = 1; i <= n; i++) { var t = i / n; out.push(cubeRound(a[0] + (b[0] - a[0]) * t + 1e-6, a[1] + (b[1] - a[1]) * t + 1e-6)); } return out; }
  var DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

  // ---------- primitives ----------
  function shadowE(g, x, y, rx) { var gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, 'rgba(3,12,22,0.42)'); gr.addColorStop(1, 'rgba(3,12,22,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, rx * VT * 0.85, 0, 0, TAU); g.fill(); }
  function hexPts(x, y, rad) { var P = []; for (var i = 0; i < 6; i++) { var a = VR + i * Math.PI / 3; P.push([x + rad * Math.cos(a), y + rad * Math.sin(a) * VT]); } return P; }
  function prism(g, x, y, rad, h, col, topCol) {
    var P = hexPts(x, y, rad), i;
    g.lineJoin = 'round'; g.lineWidth = 1; g.strokeStyle = EDGE;
    for (i = 0; i < 6; i++) {
      var j = (i + 1) % 6, m = VR + (i + 0.5) * Math.PI / 3; if (Math.sin(m) <= 0.01) { continue; }
      var f = 0.66 + 0.36 * Math.max(0, Math.cos(m - 2.3));
      g.fillStyle = shade(col, f); g.beginPath(); g.moveTo(P[i][0], P[i][1]); g.lineTo(P[j][0], P[j][1]); g.lineTo(P[j][0], P[j][1] - h); g.lineTo(P[i][0], P[i][1] - h); g.closePath(); g.fill(); g.stroke();
    }
    g.beginPath(); for (i = 0; i < 6; i++) { if (i) { g.lineTo(P[i][0], P[i][1] - h); } else { g.moveTo(P[i][0], P[i][1] - h); } } g.closePath();
    g.fillStyle = topCol ? css(topCol) : shade(col, 1.07); g.fill(); g.stroke();
  }
  function band(g, x, y, rad, color, alpha, lw, dash) {   // a line around the visible faces at one height (windows, glyphs)
    var P = hexPts(x, y, rad); g.save(); g.strokeStyle = color; g.globalAlpha = alpha; g.lineWidth = lw; g.lineCap = 'butt'; if (dash) { g.setLineDash(dash); }
    for (var i = 0; i < 6; i++) { var j = (i + 1) % 6, m = VR + (i + 0.5) * Math.PI / 3; if (Math.sin(m) <= 0.05) { continue; } var ix = P[i][0] + (P[j][0] - P[i][0]) * 0.15, iy = P[i][1] + (P[j][1] - P[i][1]) * 0.15, jx = P[i][0] + (P[j][0] - P[i][0]) * 0.85, jy = P[i][1] + (P[j][1] - P[i][1]) * 0.85; g.beginPath(); g.moveTo(ix, iy); g.lineTo(jx, jy); g.stroke(); }
    g.restore();
  }
  function cylinder(g, x, y, r, h, col) {
    var gr = g.createLinearGradient(x - r, 0, x + r, 0); gr.addColorStop(0, shade(col, 1.05)); gr.addColorStop(0.6, shade(col, 0.85)); gr.addColorStop(1, shade(col, 0.62));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - r, y - h); g.lineTo(x - r, y); g.ellipse(x, y, r, r * VT, 0, Math.PI, 0, true); g.lineTo(x + r, y - h); g.closePath(); g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1; g.stroke();
    g.fillStyle = shade(col, 1.08); g.beginPath(); g.ellipse(x, y - h, r, r * VT, 0, 0, TAU); g.fill(); g.stroke();
  }
  function glowDot(g, x, y, r, color, a) { var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, css(hx(color), a)); gr.addColorStop(1, css(hx(color), 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function pill(g, x, y, text, u, bg, fg, border) {
    g.font = '700 ' + (12.5 * u) + 'px Inter, system-ui, sans-serif'; var w = g.measureText(text).width + 22 * u, h = 25 * u;
    rr(g, x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = bg; g.fill(); g.strokeStyle = border || 'rgba(30,20,10,0.55)'; g.lineWidth = 1.4 * u; g.stroke();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 0.5 * u);
  }

  // ---------- A · the scientific capital ----------
  var DISTRICTS = [
    { id: 'babel', name: 'Babel · library and knowledge', a: -Math.PI / 2 },
    { id: 'lab', name: 'Lab · scientific research', a: -Math.PI / 2 + TAU / 5 },
    { id: 'mcp', name: 'MCP and MetaHarness', a: -Math.PI / 2 + 2 * TAU / 5 },
    { id: 'energy', name: 'Rack Energy', a: -Math.PI / 2 + 3 * TAU / 5 },
    { id: 'heritage', name: 'Native Intelligence · model heritage', a: -Math.PI / 2 + 4 * TAU / 5 }
  ];
  var GAPS = DISTRICTS.map(function (d) { return d.a + TAU / 10; });   // the five ways out of the capital
  var DR = 2.55, RING = 3.35;
  function babel(g, x, y, k) {
    shadowE(g, x, y, 1.7 * k); var yy = y, T = [[1.2, 0.5], [1.0, 0.55], [0.82, 0.55], [0.65, 0.5], [0.48, 0.45]];
    for (var i = 0; i < T.length; i++) { prism(g, x, yy, T[i][0] * k, T[i][1] * k, i % 2 ? PEARL_D : PEARL); yy -= T[i][1] * k; }
    g.fillStyle = css(PEARL); g.beginPath(); g.moveTo(x - 0.13 * k, yy); g.lineTo(x, yy - 0.6 * k); g.lineTo(x + 0.13 * k, yy); g.closePath(); g.fill(); g.strokeStyle = EDGE; g.stroke();
    return yy - 0.6 * k;
  }
  function babelGlow(g, x, y, k, t, L) {
    var yy = y, T = [[1.2, 0.5], [1.0, 0.55], [0.82, 0.55], [0.65, 0.5], [0.48, 0.45]];
    for (var i = 0; i < T.length; i++) { band(g, x, yy - T[i][1] * k * 0.5, T[i][0] * k, CITY, 0.35 + 0.6 * L, Math.max(1.2, 0.09 * k), [0.14 * k, 0.07 * k]); yy -= T[i][1] * k; }
    glowDot(g, x, yy - 0.62 * k, 0.5 * k, CITY, 0.5 * L);
  }
  function lab(g, x, y, k, t) {
    shadowE(g, x, y, 1.4 * k); prism(g, x, y, 1.05 * k, 0.25 * k, PEARL_D); var cy = y - 0.25 * k, R = 0.88 * k;
    g.strokeStyle = 'rgba(30,70,80,0.55)'; g.lineWidth = Math.max(1, 0.04 * k);
    g.beginPath(); g.ellipse(x, cy - 0.45 * k, 0.4 * k, 0.4 * k * Math.abs(Math.cos(t * 0.6)), t * 0.25, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(170,235,240,0.30)'; g.beginPath(); g.ellipse(x, cy, R, 0.95 * R, 0, Math.PI, TAU); g.ellipse(x, cy, R, R * VT, 0, 0, Math.PI); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(235,250,250,0.85)'; g.lineWidth = Math.max(1, 0.05 * k); g.stroke();
    g.strokeStyle = 'rgba(235,250,250,0.45)'; g.lineWidth = 1;
    for (var i = 0; i < 3; i++) { var rx = Math.abs(R * Math.sin(VR + i * Math.PI / 3)); g.beginPath(); g.ellipse(x, cy, Math.max(1, rx), 0.95 * R, 0, Math.PI, TAU); g.stroke(); }
    g.beginPath(); g.ellipse(x, cy - 0.45 * R, R * 0.97, R * 0.97 * VT * 0.6, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = Math.max(1, 0.06 * k); g.beginPath(); g.arc(x - 0.3 * R, cy - 0.55 * R, 0.3 * R, Math.PI * 1.1, Math.PI * 1.45); g.stroke();
  }
  function labGlow(g, x, y, k, t, L) {
    var cy = y - 0.25 * k - 0.45 * k; g.save(); g.strokeStyle = CITY; g.globalAlpha = 0.35 + 0.6 * L; g.lineWidth = Math.max(1, 0.05 * k);
    g.beginPath(); g.ellipse(x, cy, 0.4 * k, 0.4 * k * Math.abs(Math.cos(t * 0.6)), t * 0.25, 0, TAU); g.stroke();
    g.beginPath(); g.ellipse(x, cy, 0.4 * k * Math.abs(Math.sin(t * 0.45)), 0.4 * k, -t * 0.2, 0, TAU); g.stroke(); g.restore();
    glowDot(g, x, cy, 0.35 * k, CITY, 0.7 * L + 0.15);
  }
  function heritageTree(g, x, y, k, t, glow, L) {
    function br(px, py, ang, len, d) {
      var sw = 0.06 * Math.sin(t * 0.7 + d * 1.7 + px * 0.01), nx = px + Math.cos(ang + sw) * len, ny = py + Math.sin(ang + sw) * len;
      if (!glow) { g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); }
      if (d === 0) { if (glow) { glowDot(g, nx, ny, 0.16 * k, CITY, 0.35 + 0.6 * L); } else { g.beginPath(); g.arc(nx, ny, 0.045 * k, 0, TAU); g.fill(); } return; }
      br(nx, ny, ang - 0.48, len * 0.7, d - 1); br(nx, ny, ang + 0.44, len * 0.7, d - 1);
    }
    g.strokeStyle = 'rgba(235,250,248,0.8)'; g.fillStyle = 'rgba(235,250,248,0.9)'; g.lineWidth = Math.max(1, 0.035 * k);
    br(x, y, -Math.PI / 2, 0.42 * k, 4);
  }
  function heritage(g, x, y, k, t) {
    shadowE(g, x, y, 1.5 * k); prism(g, x, y, 1.15 * k, 0.24 * k, PEARL_D); prism(g, x, y - 0.24 * k, 0.88 * k, 0.24 * k, PEARL); prism(g, x, y - 0.48 * k, 0.6 * k, 0.24 * k, PEARL_D);
    heritageTree(g, x, y - 0.72 * k, k, t, false, 0);
  }
  function heritageGlow(g, x, y, k, t, L) { band(g, x, y - 0.12 * k, 1.15 * k, CITY, 0.3 + 0.5 * L, Math.max(1, 0.06 * k), [0.06 * k, 0.1 * k]); heritageTree(g, x, y - 0.72 * k, k, t, true, L); }
  function mcpFrame(x, y, k) { return { cx: x, cy: y - 0.2 * k - 1.05 * k, r: 0.72 * k }; }
  function mcp(g, x, y, k, t) {
    shadowE(g, x, y, 1.3 * k); prism(g, x, y, 0.95 * k, 0.2 * k, PEARL_D);
    var ox = Math.cos(VR) * 0.62 * k, oy = Math.sin(VR) * 0.62 * k * VT, P = [[x - ox, y - 0.2 * k - oy], [x + ox, y - 0.2 * k + oy]];
    P.sort(function (a, b) { return a[1] - b[1]; });
    var F = mcpFrame(x, y, k);
    prism(g, P[0][0], P[0][1], 0.15 * k, 1.75 * k, PEARL);
    g.save(); g.lineJoin = 'round'; g.lineWidth = Math.max(2, 0.13 * k); g.strokeStyle = '#c98f64'; g.fillStyle = 'rgba(120,220,225,0.12)';
    g.beginPath(); for (var i = 0; i < 6; i++) { var a = Math.PI / 6 + i * Math.PI / 3, px = F.cx + F.r * Math.cos(a), py = F.cy + F.r * Math.sin(a); if (i) { g.lineTo(px, py); } else { g.moveTo(px, py); } } g.closePath(); g.fill(); g.stroke(); g.restore();
    prism(g, P[1][0], P[1][1], 0.15 * k, 1.75 * k, PEARL);
  }
  function mcpGlow(g, x, y, k, t, L, tops) {
    var F = mcpFrame(x, y, k), s = F.cy - F.r; g.save();
    for (var r = 0; r < 3; r++) { var u = ((t * 0.35 + r / 3) % 1); g.strokeStyle = css(hx(CITY), (1 - u) * (0.3 + 0.5 * L)); g.lineWidth = Math.max(1, 0.04 * k); g.beginPath(); g.ellipse(F.cx, F.cy, F.r * u * 0.8, F.r * u * 0.8, 0, 0, TAU); g.stroke(); }
    (tops || []).forEach(function (p, i) {
      var mx = (F.cx + p[0]) / 2, my = Math.min(s, p[1]) - 1.2 * k;
      g.strokeStyle = css(hx(CITY), 0.12 + 0.3 * L); g.lineWidth = Math.max(1, 0.03 * k); g.beginPath(); g.moveTo(F.cx, s); g.quadraticCurveTo(mx, my, p[0], p[1]); g.stroke();
      var u = (t * 0.22 + i * 0.27) % 1, qx = (1 - u) * (1 - u) * F.cx + 2 * (1 - u) * u * mx + u * u * p[0], qy = (1 - u) * (1 - u) * s + 2 * (1 - u) * u * my + u * u * p[1];
      glowDot(g, qx, qy, 0.16 * k, CITY, 0.5 + 0.4 * L);
    });
    g.restore();
  }
  function energyStacks(x, y, k) { var S = []; [0.55, 2.65, 4.75].forEach(function (a, i) { S.push([x + Math.cos(a + VR) * 0.45 * k, y - 0.2 * k + Math.sin(a + VR) * 0.45 * k * VT, [1.35, 1.05, 0.8][i]]); }); S.sort(function (a, b) { return a[1] - b[1]; }); return S; }
  function energy(g, x, y, k) {
    shadowE(g, x, y, 1.35 * k); prism(g, x, y, 1.0 * k, 0.2 * k, PEARL_D);
    energyStacks(x, y, k).forEach(function (s) { cylinder(g, s[0], s[1], 0.22 * k, s[2] * k, STONE); g.strokeStyle = '#c98f64'; g.lineWidth = Math.max(1, 0.06 * k); g.beginPath(); g.ellipse(s[0], s[1] - s[2] * k * 0.55, 0.22 * k, 0.22 * k * VT, 0, 0, Math.PI); g.stroke(); g.fillStyle = '#20262c'; g.beginPath(); g.ellipse(s[0], s[1] - s[2] * k, 0.15 * k, 0.15 * k * VT, 0, 0, TAU); g.fill(); });
  }
  function energyGlow(g, x, y, k, t, L) { energyStacks(x, y, k).forEach(function (s, i) { glowDot(g, s[0], s[1] - s[2] * k, (0.4 + 0.06 * Math.sin(t * 2 + i)) * k, CORAL, 0.35 + 0.45 * L); }); }
  function commonsFloor(g, cam, k, t, L) {
    var c = proj(cam, 0, 0);
    [[1.75, 0.10, 0.38], [1.28, 0.0, 0.32], [0.85, 0.0, 0.3]].forEach(function (r, i) {
      var P = hexPts(c[0], c[1], r[0] * k); g.beginPath(); P.forEach(function (p, j) { if (j) { g.lineTo(p[0], p[1]); } else { g.moveTo(p[0], p[1]); } }); g.closePath();
      if (r[1]) { g.fillStyle = css(PEARL, r[1]); g.fill(); } g.strokeStyle = css(PEARL, r[2]); g.lineWidth = Math.max(1, 0.05 * k); g.stroke();
    });
    var P = hexPts(c[0], c[1], 0.55 * k); g.beginPath(); P.forEach(function (p, j) { if (j) { g.lineTo(p[0], p[1]); } else { g.moveTo(p[0], p[1]); } }); g.closePath(); g.fillStyle = 'rgba(140,225,232,0.45)'; g.fill();
    for (var i = 0; i < 2; i++) { var u = (t * 0.3 + i * 0.5) % 1; g.strokeStyle = 'rgba(235,252,252,' + (0.5 * (1 - u)) + ')'; g.lineWidth = 1; g.beginPath(); g.ellipse(c[0], c[1], 0.5 * k * u, 0.5 * k * u * VT, 0, 0, TAU); g.stroke(); }
  }
  function ringFloor(g, cam, k) {
    var gw = 0.2;
    for (var s = 0; s < 5; s++) {
      var a0 = GAPS[s] + gw, a1 = GAPS[(s + 1) % 5] - gw; if (a1 < a0) { a1 += TAU; }
      [[0.2, 'rgba(8,24,34,0.55)', 0.05], [0.06, 'rgba(226,236,234,0.55)', -0.04]].forEach(function (L) {
        g.strokeStyle = L[1]; g.lineWidth = Math.max(1, L[0] * k); g.lineCap = 'round'; g.beginPath();
        for (var a = a0; a <= a1 + 1e-6; a += 0.05) { var p = proj(cam, Math.cos(a) * RING, Math.sin(a) * RING); if (a === a0) { g.moveTo(p[0], p[1] + L[2] * k); } else { g.lineTo(p[0], p[1] + L[2] * k); } }
        g.stroke();
      });
    }
  }

  // ---------- B · real node buildings ----------
  var NODE0 = { name: 'Node 0', crown: 'dome', roof: '#6a7fd8', flag: '#ffc46b', live: true };
  function nodeTower(g, x, y, k, id, o) {
    var pres = o.pres, rise = o.rise, lan = o.lan; if (pres <= 0.01 || rise <= 0.01) { return; }
    g.save(); g.globalAlpha = pres;
    var top = y - 0.22 * k - 2.3 * k;
    if (rise < 1) { g.beginPath(); g.rect(x - 3 * k, y - 5 * k, 6 * k, 5.25 * k); g.clip(); g.translate(0, (1 - rise) * 3.4 * k); }
    shadowE(g, x, y, 1.25 * k);
    prism(g, x, y, 0.95 * k, 0.22 * k, PEARL_D);
    prism(g, x, y - 0.22 * k, 0.55 * k, 2.3 * k, [232, 240, 240]);
    g.fillStyle = lan > 0.5 ? '#f0b257' : '#3b5866';
    for (var i = 0; i < 3; i++) { g.fillRect(x - 0.24 * k + i * 0.18 * k, top + 0.45 * k, 0.08 * k, 0.32 * k); }
    g.fillStyle = '#16303e'; g.beginPath(); g.moveTo(x - 0.15 * k, y - 0.22 * k); g.lineTo(x - 0.15 * k, y - 0.62 * k); g.quadraticCurveTo(x, y - 0.82 * k, x + 0.15 * k, y - 0.62 * k); g.lineTo(x + 0.15 * k, y - 0.22 * k); g.closePath(); g.fill();
    var roof = hx(id.roof), cap = top;
    if (id.crown === 'dome') {
      g.fillStyle = css(roof); g.beginPath(); g.ellipse(x, top, 0.55 * k, 0.55 * k * VT, 0, 0, Math.PI); g.ellipse(x, top, 0.55 * k, 0.5 * k, 0, Math.PI, TAU); g.closePath(); g.fill(); g.strokeStyle = EDGE; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(x - 0.2 * k, top - 0.25 * k, 0.12 * k, 0.07 * k, -0.6, 0, TAU); g.fill(); cap = top - 0.5 * k;
    } else if (id.crown === 'spire') {
      g.fillStyle = css(roof); g.beginPath(); g.moveTo(x - 0.6 * k, top); g.lineTo(x, top - 1.15 * k); g.lineTo(x + 0.6 * k, top); g.ellipse(x, top, 0.6 * k, 0.6 * k * VT, 0, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = EDGE; g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.moveTo(x, top - 1.15 * k); g.lineTo(x + 0.6 * k, top); g.lineTo(x + 0.15 * k, top + 0.25 * k); g.closePath(); g.fill(); cap = top - 1.15 * k;
    } else {
      prism(g, x, top, 0.68 * k, 0.28 * k, roof);
      for (var m = -2; m <= 2; m++) { g.fillStyle = shade(roof, 0.9); g.fillRect(x + m * 0.26 * k - 0.07 * k, top - 0.28 * k - 0.22 * k + Math.abs(m) * 0.03 * k, 0.14 * k, 0.22 * k); }
      cap = top - 0.5 * k;
    }
    g.fillStyle = lan > 0.3 ? '#fff1d0' : '#5f7486'; g.beginPath(); g.arc(x, cap - 0.2 * k, 0.11 * k, 0, TAU); g.fill();
    g.strokeStyle = '#22394a'; g.lineWidth = Math.max(1, 0.05 * k); g.beginPath(); g.moveTo(x, cap - 0.3 * k); g.lineTo(x, cap - 0.85 * k); g.stroke();
    g.fillStyle = id.flag; g.beginPath(); g.moveTo(x, cap - 0.85 * k); g.lineTo(x + 0.38 * k, cap - 0.74 * k); g.lineTo(x, cap - 0.62 * k); g.closePath(); g.fill();
    g.restore();
    o.capY = cap - 0.2 * k + (rise < 1 ? (1 - rise) * 3.4 * k : 0);
  }
  function nodeGlow(g, x, y, k, o, L, day) {
    if (o.lan <= 0.01 || o.pres <= 0.01 || o.capY === undefined) { return; }
    var a = o.lan * o.pres; glowDot(g, x, o.capY, 1.2 * k, LANTERN, 0.55 * a);
    g.save(); g.globalAlpha = a * (0.16 + 0.12 * L); var gr = g.createLinearGradient(0, o.capY, 0, y + 0.3 * k); gr.addColorStop(0, css(hx(LANTERN), 0.9)); gr.addColorStop(1, css(hx(LANTERN), 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - 0.15 * k, o.capY); g.lineTo(x + 0.15 * k, o.capY); g.lineTo(x + 1.3 * k, y + 0.3 * k); g.lineTo(x - 1.3 * k, y + 0.3 * k); g.closePath(); g.fill(); g.restore();
    glowDot(g, x, y, 1.4 * k, LANTERN, 0.22 * a);
  }
  function territoryEdge(g, cam, wx, wy, k, color, solid, alpha) {
    if (alpha <= 0.01) { return; }
    g.save(); g.strokeStyle = css(hx(color), alpha); g.lineWidth = Math.max(1, 0.06 * k); if (!solid) { g.setLineDash([0.22 * k, 0.18 * k]); }
    g.beginPath(); for (var i = 0; i <= 6; i++) { var a = i * Math.PI / 3, p = proj(cam, wx + 2.15 * Math.cos(a), wy + 2.15 * Math.sin(a)); if (i) { g.lineTo(p[0], p[1]); } else { g.moveTo(p[0], p[1]); } } g.stroke(); g.restore();
  }

  // ---------- C · NPC civilization ----------
  var MAT = {
    reef: { wall: [236, 210, 190], roof: [255, 155, 125] }, kelp: { wall: [196, 217, 195], roof: [95, 168, 137] },
    ruins: { wall: [214, 211, 198], roof: [143, 163, 168] }, silt: { wall: [217, 205, 180], roof: [180, 154, 120] },
    abyss: { wall: [169, 199, 230], roof: [111, 143, 216] }, core: { wall: [92, 86, 108], roof: [255, 138, 107] }
  };
  function npcBase(g, x, y, k, m) { shadowE(g, x, y, 0.8 * k); g.fillStyle = shade(m.wall, 0.7); g.beginPath(); g.ellipse(x, y + 0.06 * k, 0.6 * k, 0.6 * k * VT, 0, 0, TAU); g.fill(); g.fillStyle = shade(m.wall, 0.92); g.beginPath(); g.ellipse(x, y - 0.04 * k, 0.56 * k, 0.56 * k * VT, 0, 0, TAU); g.fill(); }
  function door(g, x, y, k) { g.fillStyle = '#1b2f3a'; g.beginPath(); g.moveTo(x - 0.1 * k, y); g.lineTo(x - 0.1 * k, y - 0.2 * k); g.quadraticCurveTo(x, y - 0.34 * k, x + 0.1 * k, y - 0.2 * k); g.lineTo(x + 0.1 * k, y); g.closePath(); g.fill(); }
  function conch(g, x, y, k, m) {
    npcBase(g, x, y, k, m); var b = y - 0.05 * k;
    var gr = g.createLinearGradient(x - 0.45 * k, 0, x + 0.45 * k, 0); gr.addColorStop(0, shade(m.roof, 1.1)); gr.addColorStop(1, shade(m.roof, 0.72));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - 0.46 * k, b); g.quadraticCurveTo(x - 0.42 * k, b - 0.8 * k, x + 0.1 * k, b - 1.35 * k); g.quadraticCurveTo(x + 0.3 * k, b - 0.7 * k, x + 0.46 * k, b); g.ellipse(x, b, 0.46 * k, 0.46 * k * VT, 0, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1; g.stroke();
    g.strokeStyle = shade(m.roof, 0.6); g.lineWidth = Math.max(1, 0.045 * k);
    for (var j = 1; j <= 3; j++) { var yy = b - j * 0.3 * k, w = (0.46 - j * 0.11) * k; g.beginPath(); g.ellipse(x + j * 0.03 * k, yy, w, w * 0.35, -0.12, 0.1, Math.PI - 0.1); g.stroke(); }
    door(g, x, b, k);
  }
  function scallop(g, x, y, k, m) {
    npcBase(g, x, y, k, m); var b = y - 0.05 * k;
    g.fillStyle = shade(m.wall, 1.02); g.beginPath(); g.ellipse(x, b, 0.45 * k, 0.45 * k, 0, Math.PI, TAU); g.ellipse(x, b, 0.45 * k, 0.45 * k * VT, 0, 0, Math.PI); g.fill(); g.strokeStyle = EDGE; g.stroke();
    var fx = x, fy = b - 0.28 * k; g.fillStyle = shade(m.roof, 1); g.beginPath(); g.moveTo(fx, fy); g.arc(fx, fy, 0.62 * k, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = shade(m.roof, 0.68); g.lineWidth = Math.max(1, 0.035 * k);
    for (var a = Math.PI * 1.12; a < Math.PI * 1.92; a += 0.13) { g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * 0.6 * k, fy + Math.sin(a) * 0.6 * k); g.stroke(); }
    door(g, x, b, k);
  }
  function sponge(g, x, y, k, m) {
    npcBase(g, x, y, k, m);
    var S = [[x - 0.2 * k, y - 0.02 * k, 0.24, 1.25], [x + 0.25 * k, y + 0.05 * k, 0.18, 0.8]];
    S.forEach(function (s) {
      cylinder(g, s[0], s[1], s[2] * k, s[3] * k, m.roof); g.fillStyle = '#1b2a33'; g.beginPath(); g.ellipse(s[0], s[1] - s[3] * k, s[2] * k * 0.7, s[2] * k * 0.7 * VT, 0, 0, TAU); g.fill();
      g.fillStyle = shade(m.roof, 0.5); for (var j = 0; j < 3; j++) { g.beginPath(); g.ellipse(s[0] - s[2] * k * 0.25 + (j % 2) * s[2] * k * 0.4, s[1] - s[3] * k * (0.25 + j * 0.22), s[2] * k * 0.18, s[2] * k * 0.26, 0, 0, TAU); g.fill(); }
    });
  }
  function anemone(g, x, y, k, m, t) {
    npcBase(g, x, y, k, m); var b = y - 0.05 * k;
    g.fillStyle = shade(m.wall, 1.0); g.beginPath(); g.ellipse(x, b, 0.46 * k, 0.4 * k, 0, Math.PI, TAU); g.ellipse(x, b, 0.46 * k, 0.46 * k * VT, 0, 0, Math.PI); g.fill(); g.strokeStyle = EDGE; g.stroke();
    g.strokeStyle = css(m.roof); g.lineCap = 'round'; g.lineWidth = Math.max(1.5, 0.08 * k);
    for (var i = 0; i < 9; i++) { var a = Math.PI * (1.1 + 0.8 * i / 8), sx = x + Math.cos(a) * 0.42 * k, sy = b - 0.15 * k + Math.sin(a) * 0.3 * k, sw = Math.sin(t * 1.4 + i) * 0.1 * k, ex = sx + Math.cos(a) * 0.25 * k + sw, ey = sy - 0.4 * k; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + sw, sy - 0.25 * k, ex, ey); g.stroke(); g.fillStyle = shade(m.roof, 1.15); g.beginPath(); g.arc(ex, ey, 0.05 * k, 0, TAU); g.fill(); }
    door(g, x, b, k);
  }
  var FORMS = { conch: conch, scallop: scallop, sponge: sponge, anemone: anemone };
  function heldFlag(g, x, y, k) {
    var px = x + 0.42 * k, py = y - 0.1 * k; g.strokeStyle = '#22394a'; g.lineWidth = Math.max(1, 0.05 * k); g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - 1.3 * k); g.stroke();
    var cx = px + 0.28 * k, cy = py - 1.12 * k; g.fillStyle = LANTERN; g.beginPath(); for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; g.lineTo(cx + 0.22 * k * Math.cos(a), cy + 0.22 * k * Math.sin(a)); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(40,25,5,0.7)'; g.stroke();
    g.strokeStyle = '#2a1a05'; g.lineWidth = Math.max(1, 0.05 * k); g.beginPath(); g.arc(cx - 0.06 * k, cy, 0.08 * k, -1.2, 1.2); g.stroke(); g.beginPath(); g.arc(cx + 0.06 * k, cy, 0.08 * k, Math.PI - 1.2, Math.PI + 1.2); g.stroke();
  }
  // guardian: st 0 patrol · 1 watching · 2 alert. Shape, pulse and eyes change, not only colour.
  var GCOL = ['#7fe2e6', '#ffcf7a', '#ff8a6b'];
  function jelly(g, x, y, k, t, st, look) {
    var rate = [0.7, 1.4, 2.8][st], pul = Math.sin(t * rate * TAU), w = 0.4 * k * (1 + 0.09 * pul) * (st === 2 ? 1.28 : 1), h = 0.36 * k * (1 - 0.12 * pul) * (st === 2 ? 0.7 : 1);
    var bx = x, by = y - 1.05 * k - 0.08 * k * Math.sin(t * 0.9 + x * 0.01), col = hx(GCOL[st]);
    g.fillStyle = 'rgba(3,12,22,0.25)'; g.beginPath(); g.ellipse(x, y, 0.32 * k, 0.32 * k * VT * 0.7, 0, 0, TAU); g.fill();
    g.save(); g.lineCap = 'round'; g.strokeStyle = css(col, 0.7); g.lineWidth = Math.max(1, 0.05 * k);
    var len = [0.75, 0.5, 0.55][st] * k;
    for (var i = 0; i < 5; i++) {
      var sx = bx + (i - 2) / 2 * w * 0.8, ang = st === 2 ? (i - 2) * 0.42 : (i - 2) * 0.06, sw = Math.sin(t * (st === 0 ? 1.6 : 3) + i * 1.3) * 0.1 * k;
      var ex = sx + Math.sin(ang) * len + sw, ey = by + Math.cos(ang) * len; g.beginPath(); g.moveTo(sx, by); g.quadraticCurveTo(sx - sw, by + len * 0.5, ex, ey); g.stroke();
    }
    var gr = g.createRadialGradient(bx - w * 0.2, by - h * 0.6, 1, bx, by - h * 0.3, w * 1.1); gr.addColorStop(0, css(col, 0.9)); gr.addColorStop(1, css(col, 0.35));
    g.fillStyle = gr; g.beginPath(); g.ellipse(bx, by, w, h, 0, Math.PI, TAU);
    for (var j = 0; j < 4; j++) { var x0 = bx + w - (j + 0.5) * w / 2, x1 = bx + w - (j + 1) * w / 2; g.quadraticCurveTo(x0, by + 0.1 * k, x1, by); }
    g.closePath(); g.fill(); g.strokeStyle = css(col, 0.95); g.lineWidth = Math.max(1, 0.04 * k); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(bx - w * 0.35, by - h * 0.55, w * 0.22, h * 0.2, -0.5, 0, TAU); g.fill();
    var lx = look ? look[0] : 0, ly = look ? look[1] : 0;
    [-1, 1].forEach(function (s) {
      var ex = bx + s * 0.13 * k + lx * 0.05 * k, ey = by - h * 0.35 + ly * 0.04 * k;
      if (st === 2) { g.strokeStyle = '#fff5dc'; g.lineWidth = Math.max(1.2, 0.06 * k); g.beginPath(); g.moveTo(ex - 0.07 * k, ey - s * 0.035 * k * -1 - 0.03 * k); g.lineTo(ex + 0.07 * k, ey + s * 0.035 * k * -1 - 0.03 * k); g.stroke(); }
      else { g.fillStyle = '#fff5dc'; g.beginPath(); g.arc(ex, ey, (st ? 0.075 : 0.055) * k, 0, TAU); g.fill(); if (st === 1) { g.fillStyle = '#1e1826'; g.beginPath(); g.arc(ex + lx * 0.035 * k, ey + ly * 0.03 * k, 0.035 * k, 0, TAU); g.fill(); } }
    });
    g.restore();
    return [bx, by];
  }
  function jellyGlow(g, x, y, k, t, st, L) {
    glowDot(g, x, y - 1.05 * k, (0.8 + 0.1 * Math.sin(t * 3)) * k, GCOL[st], 0.12 + 0.35 * L);
    if (st === 2) { for (var i = 0; i < 2; i++) { var u = (t * 0.9 + i * 0.5) % 1; g.strokeStyle = css(hx(CORAL), (1 - u) * 0.6); g.lineWidth = Math.max(1, 0.05 * k); g.beginPath(); g.ellipse(x, y, 2 * k * u, 2 * k * u * VT, 0, 0, TAU); g.stroke(); } }
  }

  // ---------- the original crab · geometry ported from public/game/crab_body.js ----------
  var CRAB = { sea: [115, 179, 240], ink: '#1E1826', paper: '#F2F5F7', ring: '#FFB454' };
  function crabPose(steps, p, gp) {
    var moving = p < 1, legs = [], i, set, phase = Math.PI * (steps + p);
    for (i = 0; i < 6; i++) { set = (i === 0 || i === 2 || i === 4) ? 0 : 1; legs.push(moving ? Math.max(0, Math.sin(phase + set * Math.PI)) : 0); }
    var greeting = gp < 1, wave = greeting ? Math.abs(Math.sin(gp * Math.PI * 2)) : 0;
    return { legs: legs, bob: moving ? Math.abs(Math.sin(phase)) : 0, raise: greeting ? Math.sin(gp * Math.PI) : 0, open: greeting ? wave : 0.35 };
  }
  function crabSink(s) { return s >= 1 || s < 0 ? 0 : Math.sin(Math.PI * s) * (1 - s); }
  function crab(g, x, y, k, P, ringA) {
    var sea = CRAB.sea, ink = CRAB.ink, paper = CRAB.paper, R = 12 * k, dip = crabSink(P.sp === undefined ? 1 : P.sp), cy = y - 11 * k - P.bob * 2 * k + dip * 2.2 * k, i, a, L = P.look;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    g.globalAlpha = ringA; g.lineWidth = Math.max(1, 2.2 * k); g.strokeStyle = CRAB.ring; g.beginPath(); g.ellipse(x, y - 2 * k, 19 * k, 7.5 * k, 0, 0, TAU); g.stroke();
    g.globalAlpha = 0.25; g.fillStyle = ink; g.beginPath(); g.ellipse(x, y - 2 * k, 13 * k, 4.5 * k, 0, 0, TAU); g.fill();
    g.globalAlpha = 1; g.strokeStyle = ink; g.lineWidth = Math.max(1, 1.8 * k);
    for (i = 0; i < 6; i++) { var s = i < 3 ? -1 : 1, j = i % 3, up = P.legs[i] * 3.5 * k, bx = x + s * (6 + j * 3.5) * k, by = cy + 3 * k; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + s * 5 * k, by + 3 * k - up); g.lineTo(bx + s * (7 + P.legs[i] * 1.5 + dip * 2) * k, by + (7 - dip * 2) * k - up * 0.6); g.stroke(); }
    [-1, 1].forEach(function (s) {
      var hx2 = x + s * (17 - P.raise * 3) * k, hy = cy - (6 + P.raise * 9) * k, o = P.open;
      g.beginPath(); g.moveTo(x + s * 9 * k, cy - 1 * k); g.quadraticCurveTo(x + s * 15 * k, cy - (1 + P.raise * 4) * k, hx2, hy); g.stroke();
      g.fillStyle = shade(sea, 0.92); g.beginPath(); g.arc(hx2, hy, 4.6 * k, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = paper; g.beginPath(); g.moveTo(hx2, hy); g.arc(hx2, hy - 1 * k, 4.6 * k, -Math.PI / 2 - 0.25 - 0.55 * o, -Math.PI / 2 + 0.25 + 0.55 * o); g.closePath(); g.fill(); g.stroke();
    });
    g.fillStyle = css(sea); g.beginPath();
    for (i = 0; i <= 72; i++) { a = TAU * i / 72; var rr2 = R * (1 + 0.09 * Math.cos(6 * a)); g.lineTo(x + rr2 * Math.cos(a) * 1.08, cy + rr2 * Math.sin(a) * (Math.sin(a) < 0 ? 0.78 : 0.5)); }
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = css(mixA(sea, hx(paper), 0.55)); g.beginPath(); g.ellipse(x - 3 * k, cy - 5 * k, 5 * k, 2.2 * k, 0, 0, TAU); g.fill();
    [-1, 1].forEach(function (s) {
      var ex = x + (s * 4.5 + (L ? L[0] * 1.2 : 0)) * k, ey = cy - (12 + P.raise * 2) * k;
      g.beginPath(); g.moveTo(x + s * 3 * k, cy - 6 * k); g.lineTo(ex, ey); g.stroke();
      g.fillStyle = paper; g.beginPath(); g.arc(ex, ey, 3 * k, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = ink; g.beginPath(); g.arc(ex + (L ? L[0] * 1.4 : 0.6) * k, ey + (L ? L[1] * 1.1 : 0.3) * k, 1.3 * k, 0, TAU); g.fill();
    });
    g.restore();
    return cy;
  }
  function crabRim(g, x, cy, k, L) { if (L < 0.05) { return; } g.save(); g.globalAlpha = 0.5 * L; g.strokeStyle = CITY; g.lineWidth = Math.max(1, 1.2 * k); g.beginPath(); g.ellipse(x, cy, 12.5 * k * 1.08, 12.5 * k * 0.78, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.restore(); }

  // ---------- ambient ----------
  function water(g, W, H, P, hz) { var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, css(P.top)); gr.addColorStop(clamp(hz / H, 0.05, 0.9), css(P.mid)); gr.addColorStop(1, css(P.deep)); g.fillStyle = gr; g.fillRect(0, 0, W, H); var sb = g.createLinearGradient(0, 0, 0, H * 0.07); sb.addColorStop(0, 'rgba(190,240,236,0.3)'); sb.addColorStop(1, 'rgba(190,240,236,0)'); g.fillStyle = sb; g.fillRect(0, 0, W, H * 0.07); }
  function rays(g, W, H, P, t, seed, n) {
    var R = rng(seed); g.save(); g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < n; i++) { var x = W * (0.08 + 0.84 * R()), w = W * (0.025 + 0.05 * R()), lean = W * (0.06 + 0.09 * R()) * (R() < 0.5 ? -1 : 1) + Math.sin(t * 0.13 + i * 1.7) * W * 0.025, len = H * (0.55 + 0.4 * R()), a = 0.13 * P.ray * (0.75 + 0.25 * Math.sin(t * 0.21 + i * 2.1));
      var gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, 'rgba(159,230,224,' + a + ')'); gr.addColorStop(1, 'rgba(159,230,224,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w * 0.3, 0); g.lineTo(x + w * 0.3, 0); g.lineTo(x + lean + w, len); g.lineTo(x + lean - w, len); g.closePath(); g.fill(); }
    g.restore();
  }
  function ridge(g, W, y0, amp, col, shift, seed, rough) {
    g.fillStyle = css(col); g.beginPath(); g.moveTo(0, y0 + amp * 4); var ph = seed * 1.7;
    for (var i = 0; i <= 64; i++) { var x = W * i / 64, u = (i / 64) * TAU + shift; var y = y0 - amp * (0.55 + 0.3 * Math.sin(u * 2 + ph) + 0.18 * Math.sin(u * 5 + ph * 2) * rough + 0.08 * Math.sin(u * 11 + ph * 3)); g.lineTo(x, y); }
    g.lineTo(W, y0 + amp * 4); g.closePath(); g.fill();
  }
  function hazeBand(g, W, y0, y1, col, a) { var gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, css(col, a)); gr.addColorStop(1, css(col, 0)); g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0); }
  function seabed(g, W, H, hz, P) { var gr = g.createLinearGradient(0, hz, 0, H); gr.addColorStop(0, css(P.far)); gr.addColorStop(0.35, css(P.floor)); gr.addColorStop(1, css(P.floor)); g.fillStyle = gr; g.fillRect(0, hz, W, H - hz); }
  function caustics(g, W, H, hz, t, seed, n, P, dn) {
    var R = rng(seed); g.save(); g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < n; i++) { var x = W * R() + Math.sin(t * 0.17 + i) * W * 0.02, y = hz + (H - hz) * Math.pow(R(), 0.8), rx = W * (0.02 + 0.05 * R()), a = 0.06 * (1.25 - 0.55 * dn) * (0.7 + 0.3 * Math.sin(t * 0.5 + i * 1.3));
      var gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, 'rgba(159,230,224,' + a + ')'); gr.addColorStop(1, 'rgba(159,230,224,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, rx * 0.35, 0, 0, TAU); g.fill(); }
    g.restore();
  }
  function lattice(g, cam, W, H, R, P) {
    var off = []; for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3 + cam.th; off.push([Math.cos(a) * cam.z, Math.sin(a) * cam.z * cam.tilt]); }
    g.save(); g.beginPath(); g.rect(0, cam.hz, W, H - cam.hz); g.clip();
    var gr = g.createLinearGradient(0, cam.hz, 0, H); gr.addColorStop(0, 'rgba(216,243,240,0)'); gr.addColorStop(0.4, 'rgba(216,243,240,' + (P.lat * 0.6) + ')'); gr.addColorStop(1, 'rgba(216,243,240,' + P.lat + ')');
    g.strokeStyle = gr; g.lineWidth = 1; g.beginPath();
    for (var q = -R; q <= R; q++) { for (var r = -R; r <= R; r++) { if (Math.abs(q + r) > R) { continue; } var w = ax(q, r), p = proj(cam, w[0], w[1]); if (p[0] < -cam.z * 2 || p[0] > W + cam.z * 2 || p[1] < cam.hz - cam.z || p[1] > H + cam.z) { continue; }
      g.moveTo(p[0] + off[0][0], p[1] + off[0][1]); for (var j = 1; j < 6; j++) { g.lineTo(p[0] + off[j][0], p[1] + off[j][1]); } g.closePath(); } }
    g.stroke(); g.restore();
  }
  function kelp(g, x, y, k, t, seed, col) {
    g.strokeStyle = col; g.lineCap = 'round'; var R = rng(seed);
    for (var s = 0; s < 3; s++) { var ox = x + (s - 1) * 0.28 * k, hh = (2.0 + 1.3 * R()) * k, ph = R() * 6; g.lineWidth = Math.max(1, (0.13 - s * 0.025) * k); g.beginPath(); g.moveTo(ox, y);
      for (var i = 1; i <= 16; i++) { var u = i / 16; g.lineTo(ox + Math.sin(u * 4 + ph + t * 0.7) * 0.32 * k * u, y - u * hh); } g.stroke();
      g.fillStyle = col; for (var j = 3; j < 16; j += 3) { var u2 = j / 16, lx = ox + Math.sin(u2 * 4 + ph + t * 0.7) * 0.32 * k * u2, ly = y - u2 * hh; g.beginPath(); g.ellipse(lx + 0.18 * k, ly, 0.2 * k, 0.07 * k, -0.5 + Math.sin(t + j) * 0.2, 0, TAU); g.fill(); } }
  }
  function coral(g, x, y, k, col, seed) {
    var R = rng(seed); g.strokeStyle = col; g.lineCap = 'round';
    function br(px, py, ang, len, w, d) { if (d === 0) { return; } var nx = px + Math.cos(ang) * len, ny = py + Math.sin(ang) * len; g.lineWidth = w; g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); br(nx, ny, ang - 0.45 - R() * 0.2, len * 0.72, w * 0.7, d - 1); br(nx, ny, ang + 0.4 + R() * 0.2, len * 0.7, w * 0.7, d - 1); }
    br(x, y, -Math.PI / 2, 0.32 * k, Math.max(1, 0.09 * k), 4);
  }
  function bubbles(g, x, y, hgt, k, t, n, seed) {
    for (var i = 0; i < n; i++) { var u = ((t * (0.12 + 0.03 * ((seed + i) % 3)) + i / n + seed * 0.13) % 1), bx = x + Math.sin(u * 9 + i + seed) * 0.12 * k, by = y - u * hgt, br = (0.04 + u * 0.09) * k;
      g.strokeStyle = 'rgba(225,250,248,' + (0.6 * (1 - u)) + ')'; g.lineWidth = Math.max(0.8, 0.025 * k); g.beginPath(); g.arc(bx, by, br, 0, TAU); g.stroke(); }
  }
  function snow(g, W, H, t, n, seed, a) { var R = rng(seed); g.fillStyle = 'rgba(230,248,246,' + a + ')'; for (var i = 0; i < n; i++) { var x0 = W * R(), y0 = H * R(), sp = 6 + R() * 10, x = x0 + Math.sin(t * 0.3 + i) * 8, y = (y0 + t * sp) % H; g.beginPath(); g.arc(x, y, 0.6 + R() * 1.1, 0, TAU); g.fill(); } }
  function fishSchool(g, W, H, hz, t, col, s) {
    var cx = W * (0.5 + 0.38 * Math.sin(t * 0.035)), cy = hz * 0.62 + H * 0.03 * Math.sin(t * 0.09), dir = Math.cos(t * 0.035) >= 0 ? 1 : -1; g.fillStyle = col;
    for (var i = 0; i < 24; i++) { var a = i * 2.39996 + t * 0.25, rad = (6 + (i % 7) * 7) * s, fx = cx + Math.cos(a) * rad * 1.8, fy = cy + Math.sin(a) * rad * 0.5;
      g.beginPath(); g.ellipse(fx, fy, 4 * s, 1.6 * s, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(fx - dir * 4 * s, fy); g.lineTo(fx - dir * 7 * s, fy - 2 * s); g.lineTo(fx - dir * 7 * s, fy + 2 * s); g.closePath(); g.fill(); }
  }
  function manta(g, W, hz, t, col, s) {
    var x = (((t * 0.011 + 0.35) % 1.3) - 0.15) * W, y = hz * 0.42 + Math.sin(t * 0.3) * 6 * s, f = Math.sin(t * 1.1) * 6 * s; g.fillStyle = col;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 40 * s, y - 6 * s - f, x - 70 * s, y + 10 * s - f); g.quadraticCurveTo(x - 30 * s, y + 6 * s, x, y + 14 * s); g.quadraticCurveTo(x + 30 * s, y + 6 * s, x + 70 * s, y + 10 * s - f); g.quadraticCurveTo(x + 40 * s, y - 6 * s - f, x, y); g.fill();
    g.strokeStyle = col; g.lineWidth = 1.5 * s; g.beginPath(); g.moveTo(x, y + 14 * s); g.quadraticCurveTo(x - 6 * s, y + 40 * s, x + 4 * s, y + 60 * s); g.stroke();
  }
  function vignette(g, W, H) { var v = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.75); v.addColorStop(0, 'rgba(5,14,26,0)'); v.addColorStop(1, 'rgba(5,14,26,0.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
  function backdrop(g, W, H, cam, P, t, dn, seed) {
    water(g, W, H, P, cam.hz); rays(g, W, H, P, t, seed, 7);
    manta(g, W, cam.hz, t, css(P.deep, 0.45), W / 1600 * 1.2);
    fishSchool(g, W, H, cam.hz, t, css(P.deep, 0.5), W / 1600 * 1.2);
    var sh = cam.th;
    ridge(g, W, cam.hz - (cam.hz * 0.22), cam.hz * 0.2, P.ridge[2], sh * 0.5, seed + 1, 1); hazeBand(g, W, cam.hz * 0.7, cam.hz * 1.05, P.haze, 0.5);
    ridge(g, W, cam.hz - (cam.hz * 0.1), cam.hz * 0.16, P.ridge[1], sh * 0.8, seed + 2, 1.2); hazeBand(g, W, cam.hz * 0.82, cam.hz * 1.08, P.haze, 0.4);
    ridge(g, W, cam.hz + 2, cam.hz * 0.12, P.ridge[0], sh * 1.2, seed + 3, 1.4);
    seabed(g, W, H, cam.hz, P); caustics(g, W, H, cam.hz, t, seed + 4, 46, P, dn);
  }

  // ---------- the world ----------
  var WORLD = (function () {
    var R = rng(2026120202), W = { districts: [], nodes: [], villages: [], dwell: [], guards: [], kelp: [], corals: [], paths: [] };
    DISTRICTS.forEach(function (d) { var x = Math.cos(d.a) * DR, y = Math.sin(d.a) * DR; W.districts.push({ id: d.id, name: d.name, x: x, y: y, door: snap(Math.cos(d.a) * 1.25, Math.sin(d.a) * 1.25) }); });
    function nodeAt(gi, r, id) { var a = GAPS[gi], c = snap(Math.cos(a) * r, Math.sin(a) * r), w = ax(c[0], c[1]); var d = snap(Math.cos(a) * (r - 1.9), Math.sin(a) * (r - 1.9)); return { id: id, cell: c, x: w[0], y: w[1], door: d, a: a }; }
    W.nodes.push(nodeAt(0, 9.2, NODE0));
    W.nodes.push(nodeAt(3, 9.2, { name: 'Node B', crown: 'ring', roof: '#7a9bb0', flag: '#9fe6e0', live: true, example: true }));
    W.nodes.push(nodeAt(4, 9.6, { name: 'Node C', crown: 'spire', roof: '#5f9fc4', flag: '#e6b0ff', live: true, example: true, cycle: true }));
    var forms = ['conch', 'scallop', 'sponge', 'anemone'];
    function village(a, r, mat, held, seed) {
      var c = snap(Math.cos(a) * r, Math.sin(a) * r), w = ax(c[0], c[1]), V = { x: w[0], y: w[1], cell: c, mat: mat, door: snap(Math.cos(a) * (r - 1.6), Math.sin(a) * (r - 1.6)) };
      var ring = DIRS.slice(); var R2 = rng(seed); ring.sort(function () { return R2() - 0.5; });
      var n = 3 + Math.floor(R2() * 2);
      for (var i = 0; i < n; i++) { var cc = [c[0] + ring[i][0], c[1] + ring[i][1]], ww = ax(cc[0], cc[1]); W.dwell.push({ x: ww[0] + (R2() - 0.5) * 0.3, y: ww[1] + (R2() - 0.5) * 0.3, form: forms[(i + seed) % 4], mat: MAT[mat], held: held && i === 0 }); }
      W.guards.push({ vx: w[0], vy: w[1], r: 2.0, ph: R2() * TAU, sp: 0.12 + R2() * 0.05, st: 0 });
      W.corals.push({ x: w[0] + 0.9, y: w[1] + 0.7, col: mat === 'reef' ? '#ff9b7d' : '#b98cff', seed: seed });
      W.villages.push(V); return V;
    }
    village(GAPS[0] - 0.62, 6.3, 'reef', false, 11); village(GAPS[1] + 0.05, 6.6, 'reef', true, 12); village(GAPS[2] - 0.1, 6.4, 'reef', false, 13);
    village(GAPS[0] + 0.62, 11.5, 'kelp', false, 21); village(GAPS[1] + 0.6, 11.6, 'kelp', false, 22); village(GAPS[2] + 0.55, 11.4, 'kelp', false, 23); village(GAPS[3] - 0.6, 11.8, 'kelp', false, 24); village(GAPS[4] + 0.65, 11.5, 'kelp', false, 25);
    for (var i = 0; i < 46; i++) { var a = i / 46 * TAU + R() * 0.08, r = 13.2 + R() * 2.4; W.kelp.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, seed: 100 + i }); }
    W.nodes.concat(W.villages).forEach(function (n) { var a = Math.atan2(n.y, n.x), r = Math.hypot(n.x, n.y); W.paths.push({ a: a, r0: RING + 0.35, r1: r - 1.9, bend: (R() - 0.5) * 0.25 }); });
    return W;
  })();
  var PLACES = WORLD.districts.map(function (d) { var w = ax(d.door[0], d.door[1]); return { name: d.name, x: w[0], y: w[1], cell: d.door, kind: 'district' }; });
  PLACES.push({ name: 'Commons · public collaboration', x: 0, y: 0, cell: [0, 0], kind: 'commons' });
  WORLD.nodes.forEach(function (n) { var w = ax(n.door[0], n.door[1]); PLACES.push({ name: n.id.name + (n.id.example ? ' (example)' : ''), x: w[0], y: w[1], cell: n.door, kind: 'node', node: n }); });

  function cycleStage(T) { return RM ? 0 : (T / 9) % 4; }
  function lifeOf(s) {
    var pres, rise = 1, lan, grow;
    if (s < 1) { pres = 1; lan = 1; grow = 0; }
    else if (s < 2) { var u = s - 1; pres = 1 - ease(u * 1.15); lan = Math.max(0, 1 - u * 3); grow = 0; }
    else if (s < 3) { pres = 0; lan = 0; grow = ease((s - 2) * 1.2); }
    else { var v = s - 3; grow = 1 - ease(v * 1.6); pres = 1; rise = ease((v - 0.25) * 1.6); lan = v > 0.85 ? ease((v - 0.85) / 0.15) : 0; }
    return { pres: pres, rise: rise, lan: lan, grow: grow, solid: s < 1 || s >= 3.6 };
  }
  var STAGE_NAMES = ['connected', 'gone quiet', 'reclaimed by NPC growth', 'returned to the same ground'];

  // ---------- the crab walker ----------
  var GLIDE = RM ? 1 : 240, GREET = 640, SETTLE = 260;
  var walker = { cell: [0, 0], from: null, t0: 0, steps: 0, queue: [], g0: null, last: 0, tour: 0, user: -1e9, arrived: null, moveDir: [0, 0] };
  var TOUR = [];
  (function () { var byId = {}; PLACES.forEach(function (p) { byId[p.name] = p; }); TOUR = [PLACES[1], PLACES[0], PLACES[7], PLACES[2], { name: 'village', cell: WORLD.villages[1].door, kind: 'village' }, PLACES[3], PLACES[8], PLACES[5], PLACES[4], { name: 'village', cell: WORLD.villages[0].door, kind: 'village' }]; })();
  function routeTo(target) {
    var cur = walker.queue.length ? walker.queue[walker.queue.length - 1] : walker.cell, w0 = ax(cur[0], cur[1]), w1 = ax(target[0], target[1]);
    var a0 = Math.atan2(w0[1], w0[0]), a1 = Math.atan2(w1[1], w1[0]), da = Math.abs(Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)));
    var far0 = Math.hypot(w0[0], w0[1]) > 2.2, far1 = Math.hypot(w1[0], w1[1]) > 2.2;
    var path = (far0 && far1 && da > 0.45) || (far0 && !far1 && da > 0.8) || (!far0 && far1 && Math.hypot(w0[0], w0[1]) > 0.8) ? hline(cur, [0, 0]).concat(hline([0, 0], target)) : hline(cur, target);
    walker.queue = walker.queue.concat(path);
  }
  function walkerPos(now) {
    var p = walker.from ? Math.min(1, (now - walker.t0) / GLIDE) : 1, a = walker.from ? ax(walker.from[0], walker.from[1]) : null, b = ax(walker.cell[0], walker.cell[1]);
    if (!a) { return { x: b[0], y: b[1], p: 1 }; } var e = ease(p); return { x: a[0] + (b[0] - a[0]) * e, y: a[1] + (b[1] - a[1]) * e, p: p };
  }
  function nearestPlace(x, y, lim) { var best = null, bd = lim; PLACES.forEach(function (p) { var d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }); return best; }
  function walkerUpdate(now, paused) {
    if (walker.from && now - walker.t0 >= GLIDE) { walker.from = null; if (!walker.queue.length) { walker.last = now; var w = ax(walker.cell[0], walker.cell[1]), pl = nearestPlace(w[0], w[1], 0.9); if (pl) { walker.g0 = now; if (walker.arrived !== pl.name) { walker.arrived = pl.name; onArrive(pl); } } } }
    if (!walker.from && walker.queue.length) { walker.from = walker.cell; walker.cell = walker.queue.shift(); walker.t0 = now; walker.steps++; walker.moveDir = [walker.cell[0] - walker.from[0], walker.cell[1] - walker.from[1]]; if (walker.steps % 2 === 0) { beep(1600, 0.03, 0.015, 'triangle'); } if (walker.arrived) { var cw = ax(walker.cell[0], walker.cell[1]), np = nearestPlace(cw[0], cw[1], 0.9); if (!np || np.name !== walker.arrived) { walker.arrived = null; } } }
    if (!paused && !RM && !walker.from && !walker.queue.length && now - walker.last > 2600 && now > walker.user + 14000) {
      var tgt = TOUR[walker.tour % TOUR.length]; walker.tour++;
      if (tgt.node && tgt.node.id.cycle && lifeOf(cycleStage(clockT)).pres < 0.5) { tgt = TOUR[walker.tour % TOUR.length]; walker.tour++; }
      routeTo(tgt.cell);
    }
  }

  // ---------- notifications, sound, Acho ----------
  var notes = [], announce = document.getElementById('announce');
  function notify(text) { notes.push({ text: text, t: performance.now() }); if (notes.length > 2) { notes.shift(); } announce.textContent = text; }
  function onArrive(pl) { if (pl.kind !== 'village') { notify(pl.name); beep(660, 0.18, 0.05); setTimeout(function () { beep(880, 0.22, 0.04); }, 140); } }
  var AC = null, sound = false;
  function beep(f, d, v, type) { if (!sound || !AC) { return; } var o = AC.createOscillator(), gn = AC.createGain(), n = AC.currentTime; o.type = type || 'sine'; o.frequency.value = f; gn.gain.setValueAtTime(0.0001, n); gn.gain.exponentialRampToValueAtTime(v, n + 0.015); gn.gain.exponentialRampToValueAtTime(0.0001, n + d); o.connect(gn); gn.connect(AC.destination); o.start(n); o.stop(n + d + 0.05); }

  // ---------- global state ----------
  var view = { play: false, mobile: false, night: true, follow: true, orbit: false, paused: true };
  var dn = 1, clockT = 3, clockMs = 0, prevStage = 0, acho = { last: '' };

  // ---------- hero scene ----------
  var heroCam = Cam(), drag = null;
  function heroLayout(c) {
    var W = c.width, H = c.height, mob = view.mobile;
    heroCam.tilt = 0.5; heroCam.hz = H * (mob ? 0.24 : 0.29); heroCam.cy = H * (mob ? 0.56 : 0.64); heroCam.cx = W * 0.5;
    var zf = view.follow ? (mob ? W / 9.5 : W / 30) : (mob ? W / 26 : W / 46);
    heroCam.z += (zf - heroCam.z) * 0.08; if (Math.abs(zf - heroCam.z) < 0.05) { heroCam.z = zf; }
  }
  function drawWorld(g, W, H, cam, t, now, ui) {
    VT = cam.tilt; VR = cam.th; var P = pal(dn), k = cam.z, L = dn;
    backdrop(g, W, H, cam, P, t, dn, 7);
    lattice(g, cam, W, H, 15, P);
    // floor layer: paths, plaza, ring, territory edges
    g.save(); g.beginPath(); g.rect(0, cam.hz, W, H - cam.hz); g.clip();
    WORLD.paths.forEach(function (pt, i) { for (var r = pt.r0; r <= pt.r1; r += 0.32) { var u = (r - pt.r0) / (pt.r1 - pt.r0), a = pt.a + Math.sin(u * Math.PI) * pt.bend, p = proj(cam, Math.cos(a) * r, Math.sin(a) * r); if (p[1] < cam.hz) { continue; } g.fillStyle = 'rgba(226,236,234,' + (0.18 + 0.12 * ((i + Math.round(r * 3)) % 2)) + ')'; g.beginPath(); g.ellipse(p[0] + Math.sin(r * 7) * 0.08 * k, p[1], 0.07 * k, 0.07 * k * VT, 0, 0, TAU); g.fill(); } });
    commonsFloor(g, cam, k, t, L); ringFloor(g, cam, k);
    var stage = cycleStage(clockT), life = lifeOf(stage);
    WORLD.nodes.forEach(function (n) { var lf = n.id.cycle ? life : { solid: true, pres: 1 }; territoryEdge(g, cam, n.x, n.y, k, n.id.flag, lf.solid, n.id.cycle ? 0.25 + 0.3 * Math.max(lf.pres, lf.solid ? 1 : 0) : 0.55); });
    g.restore();
    // objects
    var me = walkerPos(now), objs = [];
    WORLD.districts.forEach(function (d) { var p = proj(cam, d.x, d.y); objs.push({ y: p[1], p: p, d: d, kind: 'district' }); });
    WORLD.nodes.forEach(function (n) { var p = proj(cam, n.x, n.y); objs.push({ y: p[1], p: p, n: n, kind: 'node', o: n.id.cycle ? lifeOf(stage) : { pres: 1, rise: 1, lan: 1, grow: 0 } }); });
    WORLD.dwell.forEach(function (d) { var p = proj(cam, d.x, d.y); objs.push({ y: p[1], p: p, d: d, kind: 'dwell' }); });
    var nC = WORLD.nodes[2], gr = life.grow;
    if (gr > 0.01) { [[1.0, -0.5, 'conch'], [-0.9, 0.6, 'scallop'], [0.3, 1.15, 'anemone']].forEach(function (o) { var p = proj(cam, nC.x + o[0], nC.y + o[1]); objs.push({ y: p[1], p: p, d: { form: o[2], mat: MAT.kelp }, kind: 'grow', s: gr }); }); }
    var nearestG = null, gd = 1e9;
    WORLD.guards.forEach(function (gu, i) {
      var d0 = Math.hypot(me.x - gu.vx, me.y - gu.vy), st = d0 < 2.6 ? 2 : d0 < 4.6 ? 1 : 0;
      if (st !== gu.st) { if (st > gu.st) { beep(st === 2 ? 300 : 520, 0.25, 0.05, st === 2 ? 'sawtooth' : 'sine'); if (st === 2) { notify('A guardian has seen you'); } } gu.st = st; }
      if (st === 0) { gu.ph += 0; }
      var a = gu.ph + (st === 0 ? t * gu.sp : 0), gx = gu.vx + Math.cos(a) * gu.r, gy = gu.vy + Math.sin(a) * gu.r * 0.8, p = proj(cam, gx, gy);
      var lk = proj(cam, me.x, me.y), dx = lk[0] - p[0], dy = lk[1] - p[1], dl = Math.hypot(dx, dy) || 1;
      objs.push({ y: p[1], p: p, kind: 'guard', st: st, look: st ? [dx / dl, dy / dl] : null, seed: i });
      if (d0 < gd) { gd = d0; nearestG = { st: st, d: d0 }; }
    });
    if (gr > 0.4) { var a2 = t * 0.15, p2 = proj(cam, nC.x + Math.cos(a2) * 1.4, nC.y + Math.sin(a2) * 1.1); objs.push({ y: p2[1], p: p2, kind: 'guard', st: 0, look: null, alpha: clamp((gr - 0.4) / 0.4, 0, 1) }); }
    WORLD.kelp.forEach(function (kk) { var p = proj(cam, kk.x, kk.y); objs.push({ y: p[1], p: p, kind: 'kelp', seed: kk.seed }); });
    WORLD.corals.forEach(function (c) { var p = proj(cam, c.x, c.y); objs.push({ y: p[1], p: p, kind: 'coral', c: c }); });
    var mp = proj(cam, me.x, me.y); objs.push({ y: mp[1] + 0.01, p: mp, kind: 'crab' });
    objs.sort(function (a, b) { return a.y - b.y; });
    var tops = [], kelpCol = css(mixA([46, 120, 92], [30, 88, 72], dn), 0.92), crabCy = 0;
    var sp = walker.from ? 1 : (now - walker.t0 - GLIDE) / SETTLE, gp = walker.g0 === null ? 1 : (now - walker.g0) / GREET; if (gp >= 1) { walker.g0 = null; }
    var pose = crabPose(walker.steps, me.p, gp < 0 ? 1 : gp); pose.sp = RM ? 1 : sp;
    var nearD = nearestPlace(me.x, me.y, 2.4); if (nearD && (nearD.kind === 'district' || nearD.kind === 'node')) { var pl = proj(cam, nearD.x, nearD.y), ddx = pl[0] - mp[0], ddy = pl[1] - mp[1], dl2 = Math.hypot(ddx, ddy); pose.look = dl2 > 2 ? [ddx / dl2, ddy / dl2] : null; }
    objs.forEach(function (o) {
      var x = o.p[0], y = o.p[1]; if (x < -6 * k || x > W + 6 * k || y < cam.hz - 6 * k || y > H + 6 * k) { return; }
      if (o.kind === 'district') { var f = { babel: babel, lab: lab, mcp: mcp, energy: energy, heritage: heritage }[o.d.id]; var top = f(g, x, y, k, t); tops.push([x, typeof top === 'number' ? top : y - 1.2 * k]); }
      else if (o.kind === 'node') { nodeTower(g, x, y, k, o.n.id, o.o); }
      else if (o.kind === 'dwell') { FORMS[o.d.form](g, x, y, k, o.d.mat, t); if (o.d.held) { heldFlag(g, x, y, k); } }
      else if (o.kind === 'grow') { g.save(); g.translate(x, y); g.scale(o.s, o.s); g.translate(-x, -y); g.globalAlpha = clamp(o.s * 1.4, 0, 1); FORMS[o.d.form](g, x, y, k, o.d.mat, t); g.restore(); }
      else if (o.kind === 'guard') { g.save(); if (o.alpha !== undefined) { g.globalAlpha = o.alpha; } jelly(g, x, y, k, t, o.st, o.look); g.restore(); }
      else if (o.kind === 'kelp') { kelp(g, x, y, k, t, o.seed, kelpCol); }
      else if (o.kind === 'coral') { coral(g, x, y, k, o.c.col, o.c.seed); }
      else if (o.kind === 'crab') { crabCy = crab(g, x, y, k / 30, pose, 0.9); }
    });
    hazeBand(g, W, cam.hz - 2, cam.hz + (H - cam.hz) * 0.16, P.haze, 0.55 + 0.15 * dn);
    if (dn > 0.01) { g.fillStyle = 'rgba(6,16,34,' + (0.3 * dn) + ')'; g.fillRect(0, 0, W, H); }
    // light pass
    g.save(); g.globalCompositeOperation = 'lighter';
    objs.forEach(function (o) {
      var x = o.p[0], y = o.p[1]; if (x < -6 * k || x > W + 6 * k || y < cam.hz - 6 * k || y > H + 6 * k) { return; }
      if (o.kind === 'district') { if (o.d.id === 'babel') { babelGlow(g, x, y, k, t, L); } else if (o.d.id === 'lab') { labGlow(g, x, y, k, t, L); } else if (o.d.id === 'heritage') { heritageGlow(g, x, y, k, t, L); } else if (o.d.id === 'energy') { energyGlow(g, x, y, k, t, L); } else if (o.d.id === 'mcp') { mcpGlow(g, x, y, k, t, L, tops.filter(function (q) { return Math.abs(q[0] - x) > 1; })); } }
      else if (o.kind === 'node') { nodeGlow(g, x, y, k, o.o, L); if (o.n.id.cycle && stage >= 1 && stage < 2) { for (var i = 0; i < 16; i++) { var u = ((stage - 1) * 1.3 + i * 0.061) % 1, ax2 = -o.n.x, ay2 = -o.n.y, al = Math.hypot(ax2, ay2), ux = ax2 / al, uy = ay2 / al; var cp = proj(cam, o.n.x + ux * u * 3, o.n.y + uy * u * 3); glowDot(g, cp[0] + Math.sin(i * 3) * 0.3 * k, cp[1] - (0.6 + u * 3.2) * k, 0.18 * k, '#e6b0ff', 0.55 * (1 - u) * (1 - (stage - 1))); } } }
      else if (o.kind === 'guard') { jellyGlow(g, x, y, k, t, o.st, L); }
      else if (o.kind === 'crab') { glowDot(g, x, y - 0.3 * k, 0.9 * k, LANTERN, 0.08 + 0.06 * L); }
    });
    g.restore();
    crabRim(g, mp[0], crabCy, k / 30, L);
    // bubbles from Rack Energy vents and village hearths
    objs.forEach(function (o) { if (o.kind === 'district' && o.d.id === 'energy') { energyStacks(o.p[0], o.p[1], k).forEach(function (s, i) { bubbles(g, s[0], s[1] - s[2] * k, 3.2 * k, k, t, 8, i + 1); }); } });
    WORLD.villages.forEach(function (v, i) { var p = proj(cam, v.x, v.y); if (p[1] > cam.hz) { bubbles(g, p[0], p[1], 2.6 * k, k, t, 7, 10 + i); } });
    snow(g, W, H, t, 90, 3, 0.3);
    vignette(g, W, H);
    // in-world text: LIVE pills, and a district's name only while the crab is at its door
    var u = W / (view.mobile ? 390 : 1180);
    WORLD.nodes.forEach(function (n, i) { var o = objs.filter(function (q) { return q.kind === 'node' && q.n === n; })[0]; if (!o || o.o.pres < 0.5 || o.o.lan < 0.5 || o.o.capY === undefined) { return; } pill(g, o.p[0], o.o.capY - 1.25 * k, n.id.name + ' · LIVE', u, LANTERN, '#2a1a05'); });
    if (ui && nearD && nearD.kind === 'district' && Math.hypot(nearD.x - me.x, nearD.y - me.y) < 0.95) { var dd = WORLD.districts.filter(function (d) { return d.name === nearD.name; })[0], dp = proj(cam, dd.x, dd.y); pill(g, dp[0], dp[1] - 3.4 * k, nearD.name, u, 'rgba(8,26,40,0.82)', '#e8f3f2', 'rgba(191,243,238,0.6)'); }
    return { me: me, near: nearD, guard: nearestG, stage: stage };
  }
  function drawUI(g, W, H, now) {
    var mob = view.mobile, u = mob ? W / 390 : W / 1180, bw = mob ? W - 32 * u : 520 * u, bx = (W - bw) / 2, by = 16 * u, bh = 54 * u;
    rr(g, bx, by, bw, bh, 27 * u); g.fillStyle = 'rgba(8,26,40,0.62)'; g.fill(); g.strokeStyle = 'rgba(160,220,225,0.35)'; g.lineWidth = 1.5 * u; g.stroke();
    ['Lore', 'Chat', 'Quest', 'Players'].forEach(function (tx, i) {
      var ix = bx + bw * (i + 0.5) / 4, iy = by + bh / 2 - 4 * u; g.strokeStyle = '#e8f3f2'; g.fillStyle = '#e8f3f2'; g.lineWidth = 2 * u;
      if (i === 0) { g.strokeRect(ix - 9 * u, iy - 8 * u, 8 * u, 13 * u); g.strokeRect(ix + 1 * u, iy - 8 * u, 8 * u, 13 * u); }
      if (i === 1) { rr(g, ix - 10 * u, iy - 8 * u, 20 * u, 13 * u, 4 * u); g.stroke(); }
      if (i === 2) { g.beginPath(); g.moveTo(ix - 6 * u, iy + 8 * u); g.lineTo(ix - 6 * u, iy - 9 * u); g.lineTo(ix + 8 * u, iy - 5 * u); g.lineTo(ix - 6 * u, iy - 1 * u); g.stroke(); }
      if (i === 3) { g.beginPath(); g.arc(ix - 4 * u, iy - 3 * u, 4 * u, 0, TAU); g.arc(ix + 6 * u, iy - 3 * u, 3.4 * u, 0, TAU); g.fill(); g.beginPath(); g.ellipse(ix - 4 * u, iy + 8 * u, 7 * u, 4 * u, 0, Math.PI, 0); g.fill(); }
      g.font = '500 ' + (10 * u) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(232,243,242,0.85)'; g.fillText(tx, ix, by + bh - 6 * u);
    });
    var live = notes.filter(function (n) { return now - n.t < 4000; });
    live.forEach(function (n, i) {
      var a = Math.min(1, (4000 - (now - n.t)) / 600), ny = by + bh + 12 * u + i * 42 * u; g.save(); g.globalAlpha = a; g.font = '600 ' + (12.5 * u) + 'px Inter, system-ui, sans-serif';
      var w = Math.min(W - 40 * u, g.measureText(n.text).width + 52 * u); rr(g, (W - w) / 2, ny, w, 34 * u, 17 * u); g.fillStyle = 'rgba(12,36,52,0.9)'; g.fill(); g.strokeStyle = 'rgba(255,196,107,0.6)'; g.lineWidth = 1.4 * u; g.stroke();
      g.fillStyle = LANTERN; g.beginPath(); g.arc((W - w) / 2 + 18 * u, ny + 17 * u, 4.5 * u, 0, TAU); g.fill(); g.fillStyle = '#e8f3f2'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(n.text, (W - w) / 2 + 32 * u, ny + 17.5 * u); g.restore();
    });
    var tw = mob ? W - 24 * u : 560 * u, tx0 = (W - tw) / 2, th = mob ? 138 * u : 124 * u, ty = H - th - 12 * u;
    rr(g, tx0, ty, tw, th, 34 * u); g.fillStyle = 'rgba(8,26,40,0.68)'; g.fill(); g.strokeStyle = 'rgba(160,220,225,0.3)'; g.lineWidth = 1.5 * u; g.stroke();
    var md = walker.moveDir, mv = walker.from ? [md[0] * 1.5, (md[1] + md[0] / 2) * SQ3] : [0, 0], ml = Math.hypot(mv[0], mv[1]) || 1, cs = Math.cos(heroCam.th), sn = Math.sin(heroCam.th), sx = walker.from ? (mv[0] * cs - mv[1] * sn) / ml : 0, sy = walker.from ? (mv[0] * sn + mv[1] * cs) / ml : 0;
    [[tx0 + 58 * u, 'Camera', '#63e0d3', [0, 0]], [tx0 + tw - 58 * u, 'Move', LANTERN, [sx, sy]]].forEach(function (j) {
      var jx = j[0], jy = ty + 62 * u; g.strokeStyle = css(hx(j[2]), 0.9); g.lineWidth = 3 * u; g.beginPath(); g.arc(jx, jy, 40 * u, 0, TAU); g.stroke();
      var kx = jx + j[3][0] * 16 * u, ky = jy + j[3][1] * 16 * u; g.fillStyle = 'rgba(232,243,242,0.14)'; g.beginPath(); g.arc(kx, ky, 21 * u, 0, TAU); g.fill(); g.strokeStyle = 'rgba(232,243,242,0.85)'; g.lineWidth = 2 * u; g.stroke();
      g.font = '600 ' + (10.5 * u) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#e8f3f2'; g.fillText(j[1], jx, jy + 56 * u);
    });
    ['Army', 'Places', 'Tutorial'].forEach(function (tx, i) { var x = W / 2 + (i - 1) * 50 * u, y = ty + 36 * u; rr(g, x - 22 * u, y, 44 * u, 50 * u, 12 * u); g.fillStyle = 'rgba(232,243,242,0.08)'; g.fill(); g.strokeStyle = 'rgba(160,220,225,0.35)'; g.lineWidth = 1.2 * u; g.stroke(); g.font = '600 ' + (9.5 * u) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#e8f3f2'; g.fillText(tx, x, y + 40 * u); g.beginPath(); g.arc(x, y + 18 * u, 7 * u, 0, TAU); g.stroke(); });
  }
  function heroDraw(s, t, now) {
    var c = s.c, g = s.g, W = c.width, H = c.height; heroLayout(c);
    var me = walkerPos(now);
    if (view.follow) { heroCam.fx += (me.x * 0.85 - heroCam.fx) * 0.06; heroCam.fy += (me.y * 0.85 - heroCam.fy) * 0.06; } else { heroCam.fx += (0 - heroCam.fx) * 0.06; heroCam.fy += (0 - heroCam.fy) * 0.06; }
    var res = drawWorld(g, W, H, heroCam, t, now, view.play);
    if (view.play) { drawUI(g, W, H, now); }
    var st = Math.floor(res.stage); if (st !== prevStage) { prevStage = st; if (st === 1) { notify('Node C went quiet; the sea reclaims its ground'); } if (st === 3) { notify('Node C came back to its own ground'); beep(784, 0.3, 0.05); setTimeout(function () { beep(1046, 0.4, 0.04); }, 180); } }
    var cell = walker.cell, rows = [
      ['crab', 'hex ' + cell[0] + ', ' + cell[1] + ' · ' + (walker.from || walker.queue.length ? 'walking' : walker.g0 !== null ? 'greeting' : 'standing')],
      ['at', res.near && Math.hypot(res.near.x - res.me.x, res.near.y - res.me.y) < 0.95 ? res.near.name : 'open seabed'],
      ['guardian', res.guard ? ['patrol', 'watching', 'alert'][res.guard.st] + ' · ' + res.guard.d.toFixed(1) + ' hex' : 'none near'],
      ['light', dn > 0.5 ? 'night' : 'day'],
      ['capital', 'public · lit · independent of nodes'],
      ['Node 0', 'LIVE (example)'], ['Node B', 'LIVE (example)'], ['Node C', STAGE_NAMES[Math.floor(res.stage)] + ' (example)']
    ];
    var html = rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('');
    var visualTime = performance.now();
    if (html !== acho.last && (!acho.last || visualTime - acho.t > 250)) { acho.last = html; acho.t = visualTime; document.getElementById('acho').innerHTML = html; }
  }

  // ---------- lifecycle plate ----------
  var lc = { s: 0, play: false }, LC_TEXT = [
    'Connected. The node\'s principal building stands on its own ground with its lantern lit. The territory edge is solid. In the capital register, its sigil is lit.',
    'Gone quiet. The lantern goes out and the building fades from the map. It is not destroyed: its identity waits in the capital register, outlined but unlit, and the edge turns dashed.',
    'Reclaimed. NPC coral dwellings and a guardian grow over the empty ground. The ground is still the node\'s root tile; only the surface has changed.',
    'Returned. The NPC growth recedes and the same building rises on the same root tile, with the same crown and flag. The lantern and the register light again.'
  ];
  var LCN = { name: 'Node C', crown: 'spire', roof: '#5f9fc4', flag: '#e6b0ff', example: true };
  function lifecycleDraw(s, t, now, dt) {
    var c = s.c, g = s.g, W = c.width, H = c.height, cam = Cam(); cam.th = 0.32; cam.z = W / 15; cam.tilt = 0.5; cam.hz = H * 0.28; cam.cx = W * 0.44; cam.cy = H * 0.64; cam.fx = 0; cam.fy = 0.4;
    if (lc.play && !view.paused) { lc.s = (lc.s + dt / 5.5) % 4; }
    VT = cam.tilt; VR = cam.th; var P = pal(dn), k = cam.z, L = dn, lf = lifeOf(lc.s);
    backdrop(g, W, H, cam, P, t, dn, 31); lattice(g, cam, W, H, 9, P);
    territoryEdge(g, cam, 0, 0, k, LCN.flag, lf.solid, 0.3 + 0.4 * Math.max(lf.pres, lf.solid ? 1 : 0));
    var objs = [], o = { pres: lf.pres, rise: lf.rise, lan: lf.lan };
    function add(wx, wy, kind, extra) { var p = proj(cam, wx, wy); var e = extra || {}; e.p = p; e.y = p[1]; e.kind = kind; objs.push(e); }
    add(0, 0, 'node');
    [[1.0, -0.5, 'conch'], [-0.9, 0.6, 'scallop'], [0.3, 1.15, 'anemone']].forEach(function (q) { if (lf.grow > 0.01) { add(q[0], q[1], 'grow', { form: q[2] }); } });
    [[-4.4, 1.6, 'sponge'], [-5.2, 0.2, 'conch'], [-3.6, 2.9, 'scallop']].forEach(function (q) { add(q[0], q[1], 'dwell', { form: q[2] }); });
    var ga = lf.grow > 0.4 ? clamp((lf.grow - 0.4) / 0.4, 0, 1) : 0, gx = -4.4 + (1 - ga) * 0 + ga * 3.6, gy = 1.4 - ga * 0.5;
    add(gx + Math.cos(t * 0.3) * 0.8, gy + Math.sin(t * 0.3) * 0.5, 'guard');
    [[-3, -3.5], [3.5, -3.2], [5.2, 1.5], [-6.2, -1.5], [6.2, -1]].forEach(function (q, i) { add(q[0], q[1], 'kelp', { seed: 300 + i }); });
    var crabX = 3.0, crabY = 2.2; add(crabX, crabY, 'crab');
    objs.sort(function (a, b) { return a.y - b.y; });
    var kelpCol = css(mixA([46, 120, 92], [30, 88, 72], dn), 0.92), np = proj(cam, 0, 0), cp = proj(cam, crabX, crabY), dl = Math.hypot(np[0] - cp[0], np[1] - cp[1]);
    var greet = lc.s > 3.85 ? (lc.s - 3.85) / 0.15 : 1, pose = crabPose(0, 1, greet); pose.look = [(np[0] - cp[0]) / dl, (np[1] - cp[1]) / dl]; pose.sp = 1;
    objs.forEach(function (q) {
      var x = q.p[0], y = q.p[1];
      if (q.kind === 'node') { nodeTower(g, x, y, k, LCN, o); }
      else if (q.kind === 'grow') { g.save(); g.translate(x, y); g.scale(lf.grow, lf.grow); g.translate(-x, -y); FORMS[q.form](g, x, y, k, MAT.kelp, t); g.restore(); }
      else if (q.kind === 'dwell') { FORMS[q.form](g, x, y, k, MAT.kelp, t); }
      else if (q.kind === 'guard') { jelly(g, x, y, k, t, 0, null); }
      else if (q.kind === 'kelp') { kelp(g, x, y, k, t, q.seed, kelpCol); }
      else if (q.kind === 'crab') { crab(g, x, y, k / 30, pose, 0.9); }
    });
    hazeBand(g, W, cam.hz - 2, cam.hz + (H - cam.hz) * 0.18, P.haze, 0.6);
    if (dn > 0.01) { g.fillStyle = 'rgba(6,16,34,' + (0.3 * dn) + ')'; g.fillRect(0, 0, W, H); }
    g.save(); g.globalCompositeOperation = 'lighter'; nodeGlow(g, np[0], np[1], k, o, L);
    if (lc.s >= 1 && lc.s < 2) { for (var i = 0; i < 18; i++) { var u = ((lc.s - 1) * 1.3 + i * 0.055) % 1; glowDot(g, np[0] + (Math.sin(i * 3) * 0.4 + u * 2.6) * k, np[1] - (0.6 + u * 3.2) * k, 0.2 * k, LCN.flag, 0.6 * (1 - u) * (2 - lc.s)); } }
    objs.forEach(function (q) { if (q.kind === 'guard') { jellyGlow(g, q.p[0], q.p[1], k, t, 0, L); } });
    g.restore();
    snow(g, W, H, t, 50, 9, 0.3); vignette(g, W, H);
    if (o.lan > 0.5 && o.capY !== undefined) { pill(g, np[0], o.capY - 1.25 * k, 'Node C · LIVE', W / 900, LANTERN, '#2a1a05'); }
    // capital register inset: the identity is kept off the map
    var u2 = W / 900, rx = W - 230 * u2, ry = 20 * u2; rr(g, rx, ry, 210 * u2, 96 * u2, 14 * u2); g.fillStyle = 'rgba(8,26,40,0.82)'; g.fill(); g.strokeStyle = 'rgba(191,243,238,0.45)'; g.lineWidth = 1.2 * u2; g.stroke();
    g.fillStyle = '#bff3ee'; g.font = '600 ' + (11 * u2) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('Capital register · Babel', rx + 14 * u2, ry + 22 * u2);
    var sig = [['Node 0', LANTERN, 1], ['Node B', '#9fe6e0', 1], ['Node C', LCN.flag, lf.lan > 0.5 ? 1 : 0]];
    sig.forEach(function (sg, i) { var sx = rx + 38 * u2 + i * 66 * u2, sy = ry + 56 * u2; g.beginPath(); for (var j = 0; j < 6; j++) { var a = j * Math.PI / 3 + Math.PI / 6; g.lineTo(sx + 14 * u2 * Math.cos(a), sy + 14 * u2 * Math.sin(a)); } g.closePath(); if (sg[2]) { g.fillStyle = sg[1]; g.fill(); } else { g.setLineDash([3 * u2, 3 * u2]); } g.strokeStyle = sg[1]; g.lineWidth = 2 * u2; g.stroke(); g.setLineDash([]); g.fillStyle = '#e8f3f2'; g.textAlign = 'center'; g.font = '500 ' + (9.5 * u2) + 'px Inter, system-ui, sans-serif'; g.fillText(sg[0] + (sg[2] ? '' : ' · kept'), sx, sy + 30 * u2); });
    var stg = Math.floor(lc.s); if (stg !== lc.shown) { lc.shown = stg; document.getElementById('lc-cap').textContent = LC_TEXT[stg]; for (var b = 0; b < 4; b++) { document.getElementById('s' + (b + 1)).setAttribute('aria-pressed', String(b === stg)); } }
  }

  // ---------- architecture plates ----------
  function plateCam(W, H, z, th) { var cam = Cam(); cam.th = th; cam.z = z; cam.tilt = 0.5; cam.hz = H * 0.2; cam.cx = W * 0.5; cam.cy = H * 0.62; return cam; }
  function plateBase(g, W, H, cam, t, seed, R) { VT = cam.tilt; VR = cam.th; var P = pal(dn); backdrop(g, W, H, cam, P, t, dn, seed); lattice(g, cam, W, H, R || 8, P); return P; }
  function plateEnd(g, W, H, P, cam) { hazeBand(g, W, cam.hz - 2, cam.hz + (H - cam.hz) * 0.15, P.haze, 0.55); if (dn > 0.01) { g.fillStyle = 'rgba(6,16,34,' + (0.3 * dn) + ')'; g.fillRect(0, 0, W, H); } }
  function label(g, x, y, text, u, col) { g.font = '600 ' + (11 * u) + 'px Inter, system-ui, sans-serif'; var w = g.measureText(text).width + 16 * u; rr(g, x - w / 2, y - 11 * u, w, 22 * u, 11 * u); g.fillStyle = 'rgba(8,26,40,0.85)'; g.fill(); g.strokeStyle = col || 'rgba(191,243,238,0.5)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#e8f3f2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 0.5 * u); }
  var ARCH = [
    { title: 'A · The scientific capital', meta: 'public · permanent · no node needed', text: 'One ensemble around the Commons plaza: Babel tower, Lab dome, Native Intelligence terraces, the MCP gate whose cables reach every district, and Rack Energy vents. One pearl ring holds it together. It turns slowly here so its silhouette reads from every side.',
      draw: function (s, t) { var c = s.c, g = s.g, W = c.width, H = c.height, cam = plateCam(W, H, W / 11, 0.2 + (RM ? 0 : t * 0.05)); cam.cy = H * 0.66; var P = plateBase(g, W, H, cam, t, 41, 7), k = cam.z, u = W / 640;
        commonsFloor(g, cam, k, t, dn); ringFloor(g, cam, k);
        var objs = WORLD.districts.map(function (d) { var p = proj(cam, d.x, d.y); return { d: d, p: p }; }).sort(function (a, b) { return a.p[1] - b.p[1]; }), tops = [];
        objs.forEach(function (o) { var f = { babel: babel, lab: lab, mcp: mcp, energy: energy, heritage: heritage }[o.d.id], tp = f(g, o.p[0], o.p[1], k, t); o.top = typeof tp === 'number' ? tp : o.p[1] - 1.3 * k; tops.push([o.p[0], o.top]); });
        plateEnd(g, W, H, P, cam); g.save(); g.globalCompositeOperation = 'lighter';
        objs.forEach(function (o) { var x = o.p[0], y = o.p[1]; ({ babel: function () { babelGlow(g, x, y, k, t, dn); }, lab: function () { labGlow(g, x, y, k, t, dn); }, heritage: function () { heritageGlow(g, x, y, k, t, dn); }, energy: function () { energyGlow(g, x, y, k, t, dn); }, mcp: function () { mcpGlow(g, x, y, k, t, dn, tops.filter(function (q) { return Math.abs(q[0] - x) > 1; })); } })[o.d.id](); });
        g.restore(); objs.forEach(function (o) { energyStacks(o.p[0], o.p[1], k); if (o.d.id === 'energy') { energyStacks(o.p[0], o.p[1], k).forEach(function (st, i) { bubbles(g, st[0], st[1] - st[2] * k, 2.5 * k, k, t, 7, i); }); } });
        objs.forEach(function (o) { label(g, o.p[0], o.top - 0.35 * k, o.d.name.split(' · ')[0], u); }); label(g, cam.cx, proj(cam, 0, 0)[1] + 0.2 * k, 'Commons', u); vignette(g, W, H); } },
    { title: 'B · Real node buildings', meta: 'one node · one building · one identity', text: 'Node 0 keeps its original tower: hex prism, three windows, arched door, blue-violet dome, flag. Other nodes share the tower family and differ in crown and flag. No secondary buildings, no decorative foundations: only the building and the edge of its ground.',
      draw: function (s, t) { var c = s.c, g = s.g, W = c.width, H = c.height, cam = plateCam(W, H, W / 15, 0.15); cam.cy = H * 0.7; var P = plateBase(g, W, H, cam, t, 51, 9), k = cam.z, u = W / 640;
        var N = [[-4.6, 0, NODE0, 'Node 0 · LIVE'], [0, -0.6, { crown: 'ring', roof: '#7a9bb0', flag: '#9fe6e0' }, 'Node B · example'], [4.6, 0, { crown: 'spire', roof: '#5f9fc4', flag: '#e6b0ff' }, 'Node C · example']];
        N.forEach(function (n) { territoryEdge(g, cam, n[0], n[1], k, n[2].flag, true, 0.5); });
        var os = N.map(function (n) { var p = proj(cam, n[0], n[1]), o = { pres: 1, rise: 1, lan: 1 }; nodeTower(g, p[0], p[1], k, n[2], o); return [p, o, n]; });
        plateEnd(g, W, H, P, cam); g.save(); g.globalCompositeOperation = 'lighter'; os.forEach(function (q) { nodeGlow(g, q[0][0], q[0][1], k, q[1], dn); }); g.restore();
        os.forEach(function (q) { if (q[2][3].indexOf('LIVE') > 0) { pill(g, q[0][0], q[1].capY - 1.25 * k, q[2][3], u, LANTERN, '#2a1a05'); } else { label(g, q[0][0], q[1].capY - 1.25 * k, q[2][3], u); } }); vignette(g, W, H); } },
    { title: 'C · NPC civilization', meta: 'the 72 conquerable buildings · same functions', text: 'Four grown forms on round coral bases: conch, scallop, sponge, anemone. Curves mean the sea\'s own people; hexes mean PreceptorOS. Villages of three to five gather around a hearth vent. A building held by a visitor carries a small gold hex flag with a claw mark.',
      draw: function (s, t) { var c = s.c, g = s.g, W = c.width, H = c.height, cam = plateCam(W, H, W / 13, 0); cam.cy = H * 0.62; var P = plateBase(g, W, H, cam, t, 61, 9), k = cam.z, u = W / 640;
        var F = [['conch', -4.5], ['scallop', -1.5], ['sponge', 1.5], ['anemone', 4.5]], ps = [];
        F.forEach(function (f, i) { var p = proj(cam, f[1], 0.3); FORMS[f[0]](g, p[0], p[1], k, i % 2 ? MAT.kelp : MAT.reef, t); if (i === 3) { heldFlag(g, p[0], p[1], k); } ps.push([p, f[0] + (i === 3 ? ' · held' : '')]); });
        var gp = proj(cam, Math.sin(t * 0.25) * 3, -1.6), gl = jelly(g, gp[0], gp[1], k, t, 0, null);
        plateEnd(g, W, H, P, cam); g.save(); g.globalCompositeOperation = 'lighter'; jellyGlow(g, gp[0], gp[1], k, t, 0, dn); g.restore();
        bubbles(g, proj(cam, 0, 0.6)[0], proj(cam, 0, 0.6)[1], 2.5 * k, k, t, 8, 4);
        ps.forEach(function (q) { label(g, q[0][0], q[0][1] + 0.75 * k, q[1], u); }); vignette(g, W, H); } },
    { title: 'Guardians in motion', meta: 'pose, pulse and eyes · not colour alone', text: 'Patrol: slow pulse, long trailing tentacles, eyes forward. Watching: it stops, pulses faster and its eyes follow the crab. Alert: the bell flattens, tentacles flare, eyes narrow and a ring runs across the floor. Shown for the owner\'s approval in motion.',
      draw: function (s, t) { var c = s.c, g = s.g, W = c.width, H = c.height, cam = plateCam(W, H, W / 12, 0); cam.cy = H * 0.56; var P = plateBase(g, W, H, cam, t, 71, 9), k = cam.z, u = W / 640;
        var cx = Math.sin(t * 0.5) * 1.2, cpp = proj(cam, cx, 3.1), J = [[-3.6, 0], [0, 0], [3.6, 0]].map(function (q, i) { var p = proj(cam, q[0], q[1]), dx = cpp[0] - p[0], dy = cpp[1] - p[1], dl = Math.hypot(dx, dy); jelly(g, p[0], p[1], k, t, i, i ? [dx / dl, dy / dl] : null); return p; });
        var pz = crabPose(Math.floor(t * 2), (t * 2) % 1, 1); pz.sp = 1; crab(g, cpp[0], cpp[1], k / 30, pz, 0.9);
        plateEnd(g, W, H, P, cam); g.save(); g.globalCompositeOperation = 'lighter'; J.forEach(function (p, i) { jellyGlow(g, p[0], p[1], k, t, i, dn); }); g.restore();
        ['patrol', 'watching', 'alert'].forEach(function (n, i) { label(g, J[i][0], J[i][1] + 0.55 * k, n, u, css(hx(GCOL[i]), 0.8)); }); vignette(g, W, H); } },
    { title: 'Our original crab, alive', meta: 'geometry ported from crab_body.js', text: 'The same scalloped shell, six legs in a tripod gait (three down, three up), eyes on stalks, claws that rise and open in greeting, and the small settle dip after each step. New here: a soft shadow, a rim of city light at night, and a lantern-warm glow at its feet.',
      draw: function (s, t) { var c = s.c, g = s.g, W = c.width, H = c.height, cam = plateCam(W, H, W / 10, 0); cam.cy = H * 0.64; var P = plateBase(g, W, H, cam, t, 81, 9), k = cam.z;
        var cyc = RM ? 3.5 : (t * 1.0) % 9, steps = Math.min(6, Math.floor(cyc / 0.5)), p = cyc < 3 ? (cyc % 0.5) / 0.5 : 1, back = Math.floor((t * 1.0) / 9) % 2 === 1;
        var col = cyc < 3 ? steps + p : 6, wx = -2.7 + col * 0.9; if (back) { wx = -wx; }
        var gp = cyc > 3.3 && cyc < 4.0 ? (cyc - 3.3) / 0.64 : 1, sp = cyc >= 3 && cyc < 3.26 ? (cyc - 3) / 0.26 : 1, pz = crabPose(steps, p, gp); pz.sp = sp;
        var pp = proj(cam, wx, 0.6), cy = crab(g, pp[0], pp[1], k / 22, pz, 0.9);
        plateEnd(g, W, H, P, cam); g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, pp[0], pp[1] - 0.3 * k, 1.1 * k, LANTERN, 0.12 + 0.06 * dn); g.restore(); crabRim(g, pp[0], cy, k / 22, dn); vignette(g, W, H); } }
  ];

  // ---------- biome plates ----------
  var BIOMES = [
    { name: 'Reef', meta: '10–40 m · tc1 · 2 guards', form: 'conch', mat: 'reef', flora: 'coral', ray: 1.3, day: { top: '#5ccad0', mid: '#2a8ca0', deep: '#16506a', floor: '#4a8a95', far: '#3f8197', haze: '#53a7b6', ridge: ['#3c8a99', '#327589', '#29657a'], ray: 1.4, lat: 0.1 }, night: { top: '#2a8796', mid: '#1b5a72', deep: '#0f3048', floor: '#2c5b6b', far: '#22506a', haze: '#1f5c74', ridge: ['#1c5568', '#174a5e', '#123d52'], ray: 0.8, lat: 0.07 }, words: 'Warm shafts and coral gardens. Conch dwellings in sun-bleached coral and sunset shell. Where the visit starts.' },
    { name: 'Kelp', meta: '40–80 m · tc1 · 3 guards', form: 'scallop', mat: 'kelp', flora: 'kelp', ray: 1.0, day: { top: '#4fb5b3', mid: '#257a80', deep: '#134652', floor: '#4a8a8a', far: '#3e7c80', haze: '#4a9a98', ridge: ['#2f7d78', '#28696a', '#215a5d'], ray: 1.1, lat: 0.1 }, night: { top: '#2f8f8f', mid: '#1b5e66', deep: '#10384a', floor: '#2b5a62', far: '#214b55', haze: '#21706f', ridge: ['#174f57', '#13444c', '#0f3a42'], ray: 0.6, lat: 0.07 }, words: 'Kelp curtains frame the view; scallop huts woven green under striped light.' },
    { name: 'Ruins', meta: '80–150 m · tc2 · 3 guards', form: 'scallop', mat: 'ruins', flora: 'ruins', ray: 0.8, day: { top: '#4f9fbb', mid: '#2a6a8c', deep: '#173d5a', floor: '#4a7f92', far: '#3c6f86', haze: '#4a86a6', ridge: ['#2d6383', '#265670', '#1f4a62'], ray: 0.9, lat: 0.1 }, night: { top: '#2b6f8c', mid: '#1a4a66', deep: '#0f2c45', floor: '#294f62', far: '#1f4256', haze: '#24577a', ridge: ['#1a4460', '#163b54', '#123248'], ray: 0.5, lat: 0.07 }, words: 'Old stone reused: the NPC people build their shells from what fell. Pale stone, grey-blue roofs.' },
    { name: 'Silt', meta: '150–400 m · tc3 · 3 guards', form: 'sponge', mat: 'silt', flora: 'silt', ray: 0.55, day: { top: '#5d8aa0', mid: '#38607a', deep: '#1f3c52', floor: '#587c86', far: '#4a6c78', haze: '#5f7f8c', ridge: ['#3e5c6e', '#344f60', '#2b4354'], ray: 0.7, lat: 0.09 }, night: { top: '#3d6478', mid: '#24425a', deep: '#14283c', floor: '#2f4e5a', far: '#26424e', haze: '#3a5868', ridge: ['#283f52', '#223747', '#1c2f3d'], ray: 0.4, lat: 0.06 }, words: 'Sponge towers in sand tones, dust in suspension, tube worms. Muffled, grey-green light.' },
    { name: 'Abyss', meta: '400–1000 m · tc4 · 4 guards', form: 'sponge', mat: 'abyss', flora: 'abyss', ray: 0.25, day: { top: '#2e4f78', mid: '#1c3456', deep: '#0d1a33', floor: '#355670', far: '#2a4660', haze: '#2c4a72', ridge: ['#1d3654', '#182e48', '#13263d'], ray: 0.4, lat: 0.08 }, night: { top: '#18304f', mid: '#0f2038', deep: '#070f1f', floor: '#203a50', far: '#182f44', haze: '#152a48', ridge: ['#0e1d33', '#0b192c', '#091424'], ray: 0.2, lat: 0.06 }, words: 'Glass-sponge dwellings, faintly translucent. Almost no sunlight: guardians and real nodes are the light.' },
    { name: 'Core', meta: '1000 m + · tc4 · 6 guards', form: 'anemone', mat: 'core', flora: 'core', ray: 0.15, day: { top: '#2e3866', mid: '#1d2650', deep: '#0e1230', floor: '#3a4a68', far: '#2e3c58', haze: '#2e3870', ridge: ['#1e2650', '#192046', '#141a3c'], ray: 0.3, lat: 0.08 }, night: { top: '#1b2346', mid: '#121836', deep: '#080a1c', floor: '#25304a', far: '#1c263c', haze: '#1e2550', ridge: ['#141a3a', '#111632', '#0d1228'], ray: 0.15, lat: 0.06 }, words: 'Basalt anemone houses beside hydrothermal vents, dark violet water, the strongest guardians.' }
  ];
  function biomeDraw(b, i) { return function (s, t) {
    var c = s.c, g = s.g, W = c.width, H = c.height, cam = plateCam(W, H, W / 11, 0.1); cam.hz = H * 0.36; cam.cy = H * 0.7; VT = 0.5; VR = cam.th; var P = pal(dn, b), k = cam.z;
    backdrop(g, W, H, cam, P, t, dn, 100 + i); lattice(g, cam, W, H, 8, P);
    if (b.flora === 'ruins') { g.fillStyle = css(P.ridge[1]); for (var j = 0; j < 5; j++) { var x = W * (0.1 + j * 0.2), h = H * (0.08 + ((j * 37) % 10) / 80); g.fillRect(x, cam.hz - h, W * 0.02, h); } }
    var A = proj(cam, -1.8, 0.4), B2 = proj(cam, 1.6, -0.6), gpp = proj(cam, 3.2 + Math.sin(t * 0.3) * 0.5, 0.8), objs = [[A, 'd'], [B2, 'd2'], [gpp, 'g']];
    if (b.flora === 'kelp') { objs.push([proj(cam, -4.2, -0.5), 'k'], [proj(cam, 4.4, -1.2), 'k']); }
    objs.sort(function (a, b2) { return a[0][1] - b2[0][1]; });
    objs.forEach(function (o) { var x = o[0][0], y = o[0][1]; if (o[1] === 'd') { FORMS[b.form](g, x, y, k, MAT[b.mat], t); } else if (o[1] === 'd2') { FORMS[b.form === 'conch' ? 'anemone' : b.form](g, x, y, k * 0.85, MAT[b.mat], t); } else if (o[1] === 'g') { jelly(g, x, y, k, t, b.flora === 'core' ? 2 : 0, null); } else { kelp(g, x, y, k * 1.2, t, 7 + x, css([46, 120, 92], 0.9)); } });
    if (b.flora === 'coral') { for (var q = 0; q < 5; q++) { var cp = proj(cam, -3.5 + q * 1.7, 1.9); coral(g, cp[0], cp[1], k, ['#ff9b7d', '#e88cff', '#ffc46b'][q % 3], 40 + q); } }
    if (b.flora === 'silt') { for (var w2 = 0; w2 < 6; w2++) { var wp = proj(cam, -3 + w2 * 1.2, 2.2 - (w2 % 2) * 0.5); g.strokeStyle = '#d9d0c0'; g.lineWidth = Math.max(1, 0.06 * k); g.beginPath(); g.moveTo(wp[0], wp[1]); g.lineTo(wp[0] + 2, wp[1] - 0.4 * k); g.stroke(); g.fillStyle = CORAL; g.beginPath(); g.arc(wp[0] + 2, wp[1] - 0.42 * k, 0.06 * k, 0, TAU); g.fill(); } snow(g, W, H, t, 60, 5, 0.18); }
    hazeBand(g, W, cam.hz - 2, cam.hz + (H - cam.hz) * 0.2, P.haze, 0.55);
    if (dn > 0.01) { g.fillStyle = 'rgba(6,16,34,' + (0.28 * dn) + ')'; g.fillRect(0, 0, W, H); }
    g.save(); g.globalCompositeOperation = 'lighter'; jellyGlow(g, gpp[0], gpp[1], k, t, b.flora === 'core' ? 2 : 0, dn);
    if (b.flora === 'abyss') { glowDot(g, A[0], A[1] - 0.7 * k, 0.9 * k, '#9fc4ff', 0.25 + 0.3 * dn); }
    if (b.flora === 'core') { [-3.6, 0].forEach(function (vx, j) { var vp = proj(cam, vx, 2); glowDot(g, vp[0], vp[1] - 0.4 * k, 0.8 * k, CORAL, 0.5); }); }
    g.restore();
    if (b.flora === 'core') { [-3.6, 0].forEach(function (vx, j) { var vp = proj(cam, vx, 2); g.fillStyle = '#20223a'; g.beginPath(); g.moveTo(vp[0] - 0.3 * k, vp[1]); g.lineTo(vp[0] - 0.1 * k, vp[1] - 0.5 * k); g.lineTo(vp[0] + 0.1 * k, vp[1] - 0.5 * k); g.lineTo(vp[0] + 0.3 * k, vp[1]); g.closePath(); g.fill(); bubbles(g, vp[0], vp[1] - 0.5 * k, 3 * k, k, t, 8, j); }); }
    else { bubbles(g, A[0] + 0.7 * k, A[1], 2.6 * k, k, t, 7, i); }
    snow(g, W, H, t, 40, 6 + i, 0.25); vignette(g, W, H);
  }; }

  // ---------- scenes and loop ----------
  var scenes = [], io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { scenes.forEach(function (s) { if (s.c === e.target) { s.vis = e.isIntersecting; } }); }); }, { rootMargin: '200px' }) : null;
  function scene(c, draw, cap) { var s = { c: c, g: c.getContext('2d'), draw: draw, vis: true, cap: cap || 2 }; scenes.push(s); if (io) { io.observe(c); } return s; }
  function fit(s) { var r = s.c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, s.cap), w = Math.round(r.width * d), h = Math.round(r.height * d); if (w > 0 && h > 0 && (s.c.width !== w || s.c.height !== h)) { s.c.width = w; s.c.height = h; } }
  var hero = scene(document.getElementById('world'), function (s, t, now) { heroDraw(s, t, now); }, 2);
  scene(document.getElementById('lifecycle'), lifecycleDraw, 1.5);
  var archWrap = document.getElementById('arch');
  ARCH.forEach(function (a) { var d = document.createElement('div'); d.className = 'cell'; d.innerHTML = '<canvas role="img" aria-label="' + a.title + '"></canvas><h3>' + a.title + '<span class="depth">' + a.meta + '</span></h3><p>' + a.text + '</p>'; archWrap.appendChild(d); scene(d.querySelector('canvas'), a.draw, 1.5); });
  var bWrap = document.getElementById('biomes');
  BIOMES.forEach(function (b, i) { var d = document.createElement('div'); d.className = 'cell'; d.innerHTML = '<canvas role="img" aria-label="' + b.name + ' biome with its NPC dwellings"></canvas><h3>' + b.name + '<span class="depth">' + b.meta + '</span></h3><p>' + b.words + '</p>'; bWrap.appendChild(d); scene(d.querySelector('canvas'), biomeDraw(b, i), 1.25); });

  var lastNow = performance.now();
  function frame(nowReal) {
    var dt = Math.min(0.1, (nowReal - lastNow) / 1000); lastNow = nowReal;
    if (!view.paused) { if (!RM) { clockT += dt; } clockMs += dt * 1000; }
    var target = view.night ? 1 : 0; dn += (target - dn) * Math.min(1, dt * 1.6); if (Math.abs(target - dn) < 0.002) { dn = target; }
    if (view.orbit && !view.paused && !RM) { heroCam.th += dt * TAU / 120; }
    walkerUpdate(clockMs, view.paused);
    scenes.forEach(function (s) { if (!s.vis) { return; } fit(s); if (s.c.width > 0) { s.draw(s, clockT, clockMs, view.paused ? 0 : dt); } });
    requestAnimationFrame(frame);
  }
  function startLoop() { requestAnimationFrame(frame); }
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(startLoop, startLoop); } else { startLoop(); }

  // ---------- controls ----------
  function pressed(ids, on) { ids.forEach(function (id) { document.getElementById(id).setAttribute('aria-pressed', String(id === on)); }); }
  function bind(id, fn) { document.getElementById(id).addEventListener('click', fn); }
  bind('v-beauty', function () { view.play = false; pressed(['v-beauty', 'v-play'], 'v-beauty'); });
  bind('v-play', function () { view.play = true; pressed(['v-beauty', 'v-play'], 'v-play'); });
  bind('d-desk', function () { view.mobile = false; document.getElementById('stage').classList.remove('mobile'); pressed(['d-desk', 'd-mob'], 'd-desk'); });
  bind('d-mob', function () { view.mobile = true; document.getElementById('stage').classList.add('mobile'); pressed(['d-desk', 'd-mob'], 'd-mob'); });
  function setNight(on) { view.night = on; pressed(['l-day', 'l-night'], on ? 'l-night' : 'l-day'); }
  bind('l-day', function () { setNight(false); }); bind('l-night', function () { setNight(true); });
  bind('c-follow', function () { view.follow = true; pressed(['c-follow', 'c-whole'], 'c-follow'); });
  bind('c-whole', function () { view.follow = false; pressed(['c-follow', 'c-whole'], 'c-whole'); });
  bind('c-orbit', function () { view.orbit = !view.orbit; document.getElementById('c-orbit').setAttribute('aria-pressed', String(view.orbit)); });
  bind('b-pause', function () { view.paused = !view.paused; document.getElementById('b-pause').setAttribute('aria-pressed', String(view.paused)); });
  document.getElementById('b-pause').setAttribute('aria-pressed', String(view.paused));
  bind('b-sound', function () { sound = !sound; if (sound && !AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { sound = false; } } if (AC && AC.state === 'suspended') { AC.resume(); } document.getElementById('b-sound').setAttribute('aria-pressed', String(sound)); if (sound) { beep(523, 0.2, 0.05); } });
  [1, 2, 3, 4].forEach(function (n) { bind('s' + n, function () { lc.s = lc.play ? n - 1 : n - 1 + 0.98; lc.shown = -1; }); });
  bind('s-play', function () { lc.play = !lc.play; document.getElementById('s-play').setAttribute('aria-pressed', String(lc.play)); });
  document.getElementById('s-play').setAttribute('aria-pressed', String(lc.play));

  var cv = hero.c;
  function toCanvas(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; }
  cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, th: heroCam.th, moved: false }; });
  cv.addEventListener('pointermove', function (e) { if (!drag) { return; } var dx = e.clientX - drag.x; if (Math.abs(dx) > 8) { drag.moved = true; heroCam.th = drag.th + dx * 0.006; } });
  cv.addEventListener('pointerup', function (e) {
    if (drag && !drag.moved) { var p = toCanvas(e); if (p[1] > heroCam.hz) { var w = unproj(heroCam, p[0], p[1]), c = snap(w[0], w[1]); if (hdist(c, [0, 0]) <= 14) { walker.queue = []; walker.user = clockMs; routeTo(c); } } }
    drag = null;
  });
  cv.addEventListener('pointerleave', function () { drag = null; });
  cv.addEventListener('keydown', function (e) {
    var key = e.key.toLowerCase(), v = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] }[key];
    if (v) { e.preventDefault(); var best = null, bd = -9, cs = Math.cos(heroCam.th), sn = Math.sin(heroCam.th);
      DIRS.forEach(function (d) { var w = ax(d[0], d[1]), X = w[0] * cs - w[1] * sn, Y = (w[0] * sn + w[1] * cs) * heroCam.tilt, l = Math.hypot(X, Y), dot = (X * v[0] + Y * v[1]) / l; if (dot > bd) { bd = dot; best = d; } });
      var base = walker.queue.length ? walker.queue[walker.queue.length - 1] : walker.cell, nx = [base[0] + best[0], base[1] + best[1]]; if (hdist(nx, [0, 0]) <= 14 && walker.queue.length < 3) { walker.queue.push(nx); walker.user = clockMs; } return; }
    if (key === 'l') { setNight(!view.night); } else if (key === 'o') { document.getElementById('c-orbit').click(); }
  });
})();
