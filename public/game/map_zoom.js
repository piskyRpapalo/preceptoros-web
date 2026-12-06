// H1b · the view of the colony map: zoom (0.6-3, two fingers or the wheel) and, since the orbit slice, the view angle.
// Everything lives on the canvas dataset (zoom, angle in whole degrees, panx/pany in canvas pixels) and colonia_pagina's
// geometry() reads it. Only the picture changes (law P5): no state, fog or result is touched here.
// Zoom is anchored to the pointer: the world point under the cursor (or between the fingers) stays where it is.
// Turning: Q/E or the page buttons snap by 60° (hex-friendly); right-button drag, Shift+drag or a two-finger twist turn
// freely. Pointer events read e.getCoalescedEvents() when the browser has it (W3C Pointer Events).
(function (raiz) {
  'use strict';
  var MIN = 0.6, MAX = 3, STEP = 1.25, SNAP = 60, DRAG = 0.5, SQUASH = Math.sqrt(3) / 4;   // DRAG: degrees per CSS pixel of a turning drag

  function num(v) { return Number(v) || 0; }
  function norm(deg) { return ((Math.round(deg) % 360) + 360) % 360; }

  // Pure view maths (canvas pixels). C is the canvas centre; a scene point s sits at C + pan + z·R(θ)·p.
  // zoomAt(view, z2, mx, my) → the pan that keeps the point under (mx, my) fixed when the zoom goes to z2.
  function zoomAt(view, z2, mx, my) {
    var f = z2 / view.zoom, ox = mx - view.w / 2, oy = my - view.h / 2;
    return { panx: ox - f * (ox - view.panx), pany: oy - f * (oy - view.pany) };
  }
  // turnAt(view, d, mx, my) → the pan after turning the view by d degrees around (mx, my).
  function turnAt(view, d, mx, my) {
    var a = d * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), ox = mx - view.w / 2, oy = my - view.h / 2;
    var qx = view.panx - ox, qy = view.pany - oy, sq = SQUASH * (view.tilt || 1);
    var u = qy / sq;   // the turn is on the ground, like colonia_pagina geometry().turn (with the 2.5D tilt)
    return { panx: ox + qx * cs - u * sn, pany: oy + (qx * sn + u * cs) * sq };
  }
  function snapped(angle, dir) { return norm(Math.round((angle + dir * SNAP) / SNAP) * SNAP); }

  function crea(c, opts) {
    opts = opts || {};
    var zm = 1, ang = 0, pts = {}, g0 = null, drag = null, moved = 0, gesture = false, tween = 0, goal = null;
    var reduced = !!(raiz.matchMedia && raiz.matchMedia('(prefers-reduced-motion: reduce)').matches);
    c.dataset.zoom = '1.00'; c.dataset.angle = '0';
    function changed() { if (opts.changed) { opts.changed(); } }
    function view() { return { w: c.width || 1, h: c.height || 1, zoom: zm, panx: num(c.dataset.panx), pany: num(c.dataset.pany), tilt: num(c.dataset.tilt) || 1 }; }
    function setPan(p) { c.dataset.panx = String(Math.round(p.panx)); c.dataset.pany = String(Math.round(p.pany)); }
    function local(x, y) {
      var r = c.getBoundingClientRect ? c.getBoundingClientRect() : { left: 0, top: 0, width: c.width, height: c.height };
      return [(x - r.left) * (c.width / (r.width || 1)), (y - r.top) * (c.height / (r.height || 1))];
    }
    // BEAUTY03 (SWARM K R1-02/03): a number that is not finite never reaches the view; the last valid view stays.
    // A missing or invalid anchor is the centre.
    function fin(v) { return typeof v === 'number' && isFinite(v); }
    function anchor(V, mx, my) { return fin(mx) && fin(my) ? [mx, my] : [V.w / 2, V.h / 2]; }
    // fija(v, mx, my): zoom to v, anchored at the canvas point (mx, my) — the centre when no point is given.
    function fija(v, mx, my) {
      if (!fin(v) || v <= 0) { return zm; }
      var z2 = Math.max(MIN, Math.min(MAX, v)), V = view(), a = anchor(V, mx, my);
      setPan(zoomAt(V, z2, a[0], a[1])); zm = z2; c.dataset.zoom = zm.toFixed(2); changed(); return zm;
    }
    // gira(d, mx, my): turn by d degrees around the canvas point (mx, my), the centre by default.
    function gira(d, mx, my) {
      if (!fin(d)) { return ang; }
      var V = view(), to = norm(ang + d), real = to - ang, a = anchor(V, mx, my);
      setPan(turnAt(V, real, a[0], a[1])); ang = to; c.dataset.angle = String(ang); changed();
    }
    // tilts(f, mx, my): the 2.5D tilt times f (0.6-1.8), anchored at (mx, my); the map redraws itself (the tilt is not in the page's view key).
    function tilts(f, mx, my) {
      if (!fin(f) || f <= 0) { return view().tilt; }
      var V = view(), t2 = Math.round(100 * Math.max(0.6, Math.min(1.8, V.tilt * f))) / 100, r = t2 / V.tilt, oy = anchor(V, mx, my)[1] - V.h / 2;
      c.dataset.pany = String(Math.round(oy - r * (oy - V.pany))); c.dataset.tilt = t2.toFixed(2);
      var ow = raiz.AtlasOpenworldView && raiz.AtlasOpenworldView(); if (ow && ow.redraw) { ow.redraw(); } changed();
    }
    function last(ev) { var l = ev.getCoalescedEvents ? ev.getCoalescedEvents() : null; return l && l.length ? l[l.length - 1] : ev; }
    function pair() {
      var k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]];
      return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, a: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, m: local((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) };
    }
    c.addEventListener('pointerdown', function (ev) {
      if (!Object.keys(pts).length) { moved = 0; gesture = false; }
      pts[ev.pointerId] = [ev.clientX, ev.clientY];
      if (Object.keys(pts).length >= 2) { gesture = true; }
      if (Object.keys(pts).length === 2) { g0 = pair(); drag = null; Object.keys(pts).forEach(function (k) { g0[k] = pts[k].slice(); }); }
      else if (ev.button === 2 || ev.shiftKey) { drag = { x: ev.clientX }; }
    });
    c.addEventListener('pointermove', function (ev) {
      if (!pts[ev.pointerId]) { return; }
      var e = last(ev), prev = pts[ev.pointerId];
      moved += Math.abs(e.clientX - prev[0]) + Math.abs(e.clientY - prev[1]);
      pts[ev.pointerId] = [e.clientX, e.clientY];
      var other = Object.keys(pts).filter(function (k) { return String(k) !== String(ev.pointerId); })[0];
      if (Object.keys(pts).length === 2 && g0 && g0[other] && Math.hypot(pts[other][0] - g0[other][0], pts[other][1] - g0[other][1]) < 12 &&
          Math.hypot(e.clientX - g0[ev.pointerId][0], e.clientY - g0[ev.pointerId][1]) >= 12) {
        // One finger anchored, the other turns (Sovereign 2026-11-08): the map takes its 2.5D perspective around the anchor.
        // Up flattens the ground into perspective, down raises it toward the plan; the angle around the anchor orbits.
        var an = local(pts[other][0], pts[other][1]), ga = Math.atan2(e.clientY - pts[other][1], e.clientX - pts[other][0]) * 180 / Math.PI;
        var gb = Math.atan2(prev[1] - pts[other][1], prev[0] - pts[other][0]) * 180 / Math.PI, dt = ga - gb;
        if (dt > 180) { dt -= 360; } else if (dt < -180) { dt += 360; }
        tilts(Math.exp((e.clientY - prev[1]) * 0.006), an[0], an[1]);
        g0.t = (g0.t || 0) + dt; if (Math.abs(g0.t) >= 1) { var rt = Math.trunc(g0.t); gira(rt, an[0], an[1]); g0.t -= rt; }
        g0.d = pair().d; g0.a = pair().a;
      } else if (Object.keys(pts).length === 2 && g0) {
        var g = pair(), dz = g.d / g0.d, da = g.a - g0.a;
        if (da > 180) { da -= 360; } else if (da < -180) { da += 360; }
        fija(zm * dz, g.m[0], g.m[1]);
        g0.d = g.d;
        if (Math.abs(da) >= 1) { var r = Math.round(da); gira(r, g.m[0], g.m[1]); g0.a += r; }
      } else if (drag) {
        var dd = (e.clientX - drag.x) * DRAG;
        if (Math.abs(dd) >= 1) { gira(dd); drag.x += Math.round(dd) / DRAG; }
      }
    });
    function suelta(ev) { delete pts[ev.pointerId]; g0 = null; if (!Object.keys(pts).length) { drag = null; } }
    c.addEventListener('pointerup', suelta);
    function cancelled(ev) { if (pts[ev.pointerId]) { gesture = true; suelta(ev); } }
    c.addEventListener('pointercancel', cancelled); c.addEventListener('lostpointercapture', cancelled);
    // A turning drag or a pinch is not a tap: its click is swallowed so it never walks the crab.
    function isGestureClick() { return gesture || moved > 6; }
    c.addEventListener('click', function (ev) { if (isGestureClick()) { ev.stopImmediatePropagation(); } });
    c.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    c.addEventListener('wheel', function (ev) {
      if (ev.ctrlKey) { return; } ev.preventDefault();
      var m = local(ev.clientX, ev.clientY); fija(zm * Math.exp(-ev.deltaY * 0.0015), m[0], m[1]);
    }, { passive: false });
    // snap(+1|-1): the next multiple of 60°. A short tween unless reduced motion is on; then it jumps.
    function snap(dir) {
      var to = snapped(goal === null ? ang : goal, dir), d = ((to - ang + 540) % 360) - 180, raf = raiz.requestAnimationFrame;
      tween++;
      if (reduced || !raf || !d) { gira(d); return ang; }
      var id = tween, done = 0, n = 6; goal = to;
      (function frame() {
        if (id !== tween) { return; }
        var s = Math.round(d * (done + 1) / n) - Math.round(d * done / n); done++;
        gira(s); if (done < n) { raf(frame); } else { goal = null; }
      })();
      return to;
    }
    function reset() { tween++; goal = null; zm = 1; ang = 0; c.dataset.zoom = '1.00'; c.dataset.angle = '0'; c.dataset.panx = '0'; c.dataset.pany = '0'; delete c.dataset.tilt; changed(); }
    // A11Y: the same view without a pointer — set(v), step(+1|-1|0), turn(+1|-1), reset() and the spoken line.
    // The canvas keeps its view (c.mapZoom) so the left stick drives the very pinch and twist of two fingers.
    return c.mapZoom = {
      factor: function () { return zm; }, angle: function () { return ang; }, set: fija, isGestureClick: isGestureClick,
      step: function (d) { fija(d === 0 ? 1 : zm * (d > 0 ? STEP : 1 / STEP)); return zm; },
      turn: snap, rotate: gira, tilt: tilts, reset: reset,
      say: function () { return 'Map view ' + ang + '° · zoom ' + zm.toFixed(2) + '×'; }
    };
  }

  var AtlasMapZoom = { crea: crea, create: crea, zoomAt: zoomAt, turnAt: turnAt, snapped: snapped, SQUASH: SQUASH, MIN: MIN, MAX: MAX, STEP: STEP, SNAP: SNAP };
  if (typeof module === 'object' && module.exports) { module.exports = AtlasMapZoom; } else { raiz.AtlasMapZoom = AtlasMapZoom; }
  // G1: the full-screen map lives in its own file, asked for once the map tools exist (the page HTML stays at its ceiling).
  var d = raiz.document;
  if (d && d.getElementById && d.getElementById('surface')) {
    // The map's CSS size for the painters (openworld_page.js, map_aura.js, map_chunks.js), read by a ResizeObserver where
    // layout is clean, never on every frame where a read forces layout; a new size draws the map again.
    var sf = d.getElementById('surface');
    if (raiz.ResizeObserver) {
      new raiz.ResizeObserver(function () {
        var was = raiz.AtlasSurfaceCss, now = { w: sf.clientWidth || 320, h: sf.clientHeight || 200 }; raiz.AtlasSurfaceCss = now;
        var ow = was && (was.w !== now.w || was.h !== now.h) && raiz.AtlasOpenworldView && raiz.AtlasOpenworldView();
        if (ow && ow.redraw) { ow.redraw(); }
      }).observe(sf);
    }
    var ancho = function () {
      if (raiz.AtlasMapWide || !d.getElementById('zoom-controls')) { return; }
      var s = d.createElement('script'); s.src = '/game/map_wide.js'; d.head.appendChild(s);
    };
    if (d.readyState === 'loading') { d.addEventListener('DOMContentLoaded', ancho); } else { ancho(); }
  }
})(this);
