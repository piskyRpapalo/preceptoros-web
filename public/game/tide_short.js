// The Silent Tide · the short: «The Crab and the Silent Door» (Sovereign 2026-12-05: a funny full-screen crab film).
// Twenty seconds drawn on a canvas with the map's own crab (crab_body.js) and the Acho palette, scored with Web Audio
// FM (no video or sound file); a Sound button turns it off.
// Opened from Lore (silent_tide.js). Skip and Escape close it; Replay starts it again. With reduced motion it does not
// move: five still frames, one per scene, turned by Next. The caption of each scene is the canvas' name and is spoken
// by a live region, so the film is told the same by sight and as text.
(function (root) {
  'use strict';
  var LEN = 20000;
  var SCENES = [
    { to: 4000, say: 'The sea forgot its song. A small crab walks to Babel, whose lantern is dark.' },
    { to: 8000, say: 'Knock, knock. Babel\'s door stays shut. The crab knocks louder, with both claws.' },
    { to: 12000, say: 'An egg wobbles and hatches. Then a wave rises behind them: the Undertow wants in too. Both jump.' },
    { to: 16000, say: 'The crabs remember the old tune and dance. The lantern flickers, just once.' },
    { to: LEN, say: 'The Silent Tide · Chapter 1. Win five notes and make Babel sing.' }
  ];
  // Pure: sceneAt(ms) → the index of the scene playing at that time.
  function sceneAt(t) { for (var i = 0; i < SCENES.length; i++) { if (t < SCENES[i].to) { return i; } } return SCENES.length - 1; }
  // Pure: stillAt(i) → the time a still frame of scene i shows (its middle).
  function stillAt(i) { var a = i ? SCENES[i - 1].to : 0; return Math.round((a + SCENES[i].to) / 2); }
  // Pure: score() → the film's sound, [hz, start s, length s, gain]: the quiet sea, the knocks, the egg, the Undertow's
  // swell, the dance on the click sting's scale (220 Hz, click_trail.js), and the chord of Babel singing at the title.
  var DANCE = [0, 2, 4, 7, 9, 12, 9, 7, 4, 7, 9, 12, 14, 12, 9, 7];
  function score() {
    var n = [[110, 0.2, 3.6, 0.05], [165, 0.6, 3.2, 0.03]];
    [4.4, 4.62, 5.5, 5.7, 6.5, 6.62, 6.74].forEach(function (t) { n.push([92, t, 0.09, 0.22]); });            // knock, knock
    n.push([1760, 8.9, 0.05, 0.08], [880, 9.35, 0.12, 0.1], [1320, 9.47, 0.16, 0.1]);                         // the egg cracks, a chirp
    for (var i = 0; i < 6; i++) { n.push([55 + i * 9, 9.8 + i * 0.18, 0.4, 0.07]); }                           // the Undertow swells
    n.push([330, 10.3, 0.12, 0.09], [495, 10.42, 0.14, 0.09]);                                                 // boing: both jump
    DANCE.forEach(function (st, j) { n.push([220 * Math.pow(2, st / 12), 12.1 + j * 0.24, 0.2, 0.09]); });     // the old tune
    [220, 277.18, 329.63, 440].forEach(function (hz, j) { n.push([hz, 16.2 + j * 0.12, 3.2, 0.06]); });        // Babel sings
    return n;
  }
  var api = { LEN: LEN, SCENES: SCENES, sceneAt: sceneAt, stillAt: stillAt, score: score };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasTideShort = api;
  var doc = root.document;

  function oval(g, x, y, rx, ry, a0, a1) { g.ellipse(x, y, rx, ry, 0, a0, a1); }
  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  // frame(g, W, H, t, P): the whole picture at time t; P is the map painter's palette (V.H).
  function frame(g, W, Hh, t, P) {
    var css = function (k) { return P.css(P.rgbOf(k)); }, F = P.T.FRONT_DOOR, ink = css(P.T.NEUTRAL.ink), paper = css(P.T.NEUTRAL.paper);
    var ocean = css(P.T.NEUTRAL.ocean), cyan = css(F.cyan), gold = css(F['PROPUESTA.base']), u = Math.min(W, Hh) / 360, floor = Hh * 0.74;
    var s = sceneAt(t), lit = s === 3 ? (Math.sin(t / 90) > 0.6 ? 1 : 0) : s === 4 ? 1 : 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = ocean; g.fillRect(0, 0, W, Hh);
    g.globalAlpha = 0.35; g.strokeStyle = cyan; g.lineWidth = 2 * u;                            // the quiet sea: slow lines
    for (var i = 0; i < 6; i++) { var y0 = Hh * (0.12 + i * 0.1); g.beginPath(); for (var x = 0; x <= W; x += 12 * u) { g.lineTo(x, y0 + Math.sin(x / (40 * u) + t / 1400 + i) * 3 * u); } g.stroke(); }
    g.globalAlpha = 1;
    var bx = W * 0.66, bw = 70 * u, top = floor - 230 * u;                                        // Babel: a tower, a door, a lantern
    g.fillStyle = css(P.T.NEUTRAL.paper); g.strokeStyle = ink; g.lineWidth = 3 * u;
    g.beginPath(); g.moveTo(bx - bw / 2, floor); g.lineTo(bx - bw * 0.36, top); g.lineTo(bx + bw * 0.36, top); g.lineTo(bx + bw / 2, floor); g.closePath(); g.fill(); g.stroke();
    var knock = s === 1 ? Math.abs(Math.sin(t / 120)) : 0;
    g.fillStyle = ink; g.beginPath(); g.moveTo(bx - 16 * u, floor); g.lineTo(bx - 16 * u, floor - 40 * u); g.arc(bx, floor - 40 * u, 16 * u, Math.PI, 0); g.lineTo(bx + 16 * u, floor); g.fill();
    if (lit) { var gr = g.createRadialGradient(bx, top - 22 * u, 2, bx, top - 22 * u, 90 * u); gr.addColorStop(0, gold); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.beginPath(); g.arc(bx, top - 22 * u, 90 * u, 0, 7); g.fill(); }
    g.fillStyle = lit ? gold : ink; g.strokeStyle = ink; g.beginPath(); g.arc(bx, top - 22 * u, 14 * u, 0, 7); g.fill(); g.stroke();
    g.fillStyle = ink; g.fillRect(bx - 18 * u, top - 6 * u, 36 * u, 6 * u);
    var copper = P.css(P.mix(P.rgbOf(F['PROPUESTA.base']), P.rgbOf(P.T.NEUTRAL.ink), 0.3)); g.fillStyle = copper; g.strokeStyle = ink; g.lineWidth = 2 * u;          // copper bands and three windows
    [0.3, 0.62].forEach(function (f) { var yb = top + (floor - top) * f, hw = bw * (0.36 + 0.14 * f); g.fillRect(bx - hw, yb, 2 * hw, 8 * u); g.strokeRect(bx - hw, yb, 2 * hw, 8 * u); });
    [0.16, 0.44, 0.76].forEach(function (f, i) { var yw = top + (floor - top) * f - 14 * u; g.fillStyle = lit || (s === 3 && i === 0 && lit) ? gold : ink; g.beginPath(); g.arc(bx, yw, 6 * u, Math.PI, 0); g.lineTo(bx + 6 * u, yw + 10 * u); g.lineTo(bx - 6 * u, yw + 10 * u); g.closePath(); g.fill(); });
    g.strokeStyle = cyan; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(0, floor); g.lineTo(W, floor); g.stroke();
    // The crab: walks in, knocks, jumps at the wave, dances.
    var CB = root.AtlasCrabBody, k = 2.4 * u, cx, jump = 0, steps = Math.floor(t / 250), p = 0.5, gp = 1;
    if (s === 0) { cx = W * 0.08 + (bx - 70 * u - W * 0.08) * clamp(t / 3600); if (t > 3600) { p = 1; } }
    else { cx = bx - 70 * u; p = 1; }
    if (s === 1) { gp = (t % 600) / 600; cx += knock * 6 * u; }
    if (s === 2 && t > 10200) { jump = Math.abs(Math.sin((t - 10200) / 180)) * 40 * u * clamp((12000 - t) / 600); }
    if (s === 3) { gp = (t % 900) / 900; cx += Math.sin(t / 220) * 14 * u; jump = Math.abs(Math.sin(t / 220)) * 10 * u; }
    if (s === 4) { gp = 1; }
    if (CB) { var me = CB.pose(steps, p, gp); me.other = true; CB.draw(g, cx, floor - jump, k, me, P, 0, oval); } // other: the film's crab is a crab, never the visitor's sheet ghost
    if (s === 1 && t > 6200) { bubble(g, cx, floor - 110 * u, u, '?!', ink, paper); }
    if (s === 2 || s === 3) {                                                                    // the egg, then the hatchling
      var ex = cx - 70 * u, hatch = s === 3 || t > 9400;
      if (!hatch) { var wob = Math.sin(t / 70) * 0.25 * clamp((t - 8000) / 800); g.save(); g.translate(ex, floor - 18 * u); g.rotate(wob); g.fillStyle = paper; g.strokeStyle = ink; g.lineWidth = 3 * u; g.beginPath(); oval(g, 0, 0, 14 * u, 18 * u, 0, 7); g.fill(); g.stroke(); g.restore(); }
      else if (CB) { var hj = s === 2 && t > 10200 ? jump * 0.8 : s === 3 ? Math.abs(Math.cos(t / 220)) * 10 * u : 0; var kid = CB.pose(steps + 1, s === 3 ? 0.5 : 1, s === 3 ? ((t + 450) % 900) / 900 : 1); kid.other = true; CB.draw(g, ex - (s === 3 ? Math.sin(t / 220) * 10 * u : 0), floor - hj, k * 0.55, kid, P, 0, oval); }
    }
    if (s === 2 && t > 9800) {                                                                   // the Undertow's wave
      var h = 160 * u * clamp((t - 9800) / 1200) * clamp((12000 - t) / 500 + 0.2);
      g.fillStyle = cyan; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(0, floor);
      for (var wx = 0; wx <= W * 0.5; wx += 8 * u) { g.lineTo(wx, floor - h * Math.sin(Math.PI * wx / (W * 0.5)) - Math.sin(wx / (14 * u) + t / 120) * 5 * u); }
      g.lineTo(W * 0.5, floor); g.closePath(); g.fill(); g.globalAlpha = 1; g.strokeStyle = ink; g.lineWidth = 3 * u; g.stroke();
      if (h > 60 * u) {                                                                          // the Undertow has a face
        var fx = W * 0.25, fy = floor - h * 0.62, look = Math.min(1, (cx - fx) / (W * 0.4)), e = 9 * u, blink = Math.sin(t / 170) > 0.96 ? 0.15 : 1;
        [-1, 1].forEach(function (sd) { g.fillStyle = paper; g.beginPath(); oval(g, fx + sd * 20 * u, fy, e, e * blink, 0, 7); g.fill(); g.stroke();
          g.fillStyle = ink; g.beginPath(); g.arc(fx + sd * 20 * u + look * 4 * u, fy + 2 * u * blink, 3.6 * u * blink, 0, 7); g.fill();
          g.beginPath(); g.moveTo(fx + sd * 30 * u, fy - 14 * u); g.lineTo(fx + sd * 10 * u, fy - 8 * u); g.stroke(); });  // frowning brows
        g.beginPath(); g.moveTo(fx - 16 * u, fy + 24 * u); g.quadraticCurveTo(fx, fy + 14 * u, fx + 16 * u, fy + 24 * u); g.stroke(); // a sulky mouth
      }
    }
    if (s === 3) { g.font = '900 ' + Math.round(34 * u) + 'px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = gold; g.strokeStyle = ink; g.lineWidth = 2 * u;
      for (var n = 0; n < 4; n++) { var f = (t / 1200 + n / 4) % 1, nx = cx - 40 * u + n * 26 * u, ny = floor - 90 * u - f * 120 * u; g.globalAlpha = 1 - f * 0.6; g.strokeText('♪', nx, ny); g.fillText('♪', nx, ny); } g.globalAlpha = 1; }
    if (s === 4) {                                                                               // the title card
      var a = clamp((t - 16000) / 700); g.globalAlpha = a * 0.62; g.fillStyle = ink; g.fillRect(0, Hh * 0.08, W, 120 * u); g.globalAlpha = a;
      g.textAlign = 'center'; g.fillStyle = paper; g.font = '900 ' + Math.round(34 * u) + 'px ui-rounded, system-ui, sans-serif'; g.fillText('The Silent Tide', W / 2, Hh * 0.08 + 56 * u);
      g.font = '800 ' + Math.round(16 * u) + 'px ui-rounded, system-ui, sans-serif'; g.fillText('Chapter 1 · The Quiet Sea', W / 2, Hh * 0.08 + 92 * u); g.globalAlpha = 1;
    }
  }
  function bubble(g, x, y, u, text, ink, paper) {
    g.fillStyle = paper; g.strokeStyle = ink; g.lineWidth = 3 * u; g.beginPath(); g.arc(x, y, 22 * u, 0, 7); g.fill(); g.stroke();
    g.fillStyle = ink; g.font = '900 ' + Math.round(20 * u) + 'px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y); g.textBaseline = 'alphabetic';
  }

  // sound(at): plays the score from second at with the click sting's two-operator FM; returns its stop, or null when
  // Web Audio is absent (the film is then told by sight and text only, as with reduced motion).
  var ctx = null;
  function sound(at) {
    var AC = root.AudioContext || root.webkitAudioContext; if (!AC) { return null; }
    try {
      ctx = ctx || new AC(); if (ctx.state === 'suspended' && ctx.resume) { ctx.resume(); }
      var t0 = ctx.currentTime + 0.05 - at, out = ctx.createGain(); out.gain.value = 1; out.connect(ctx.destination);
      score().forEach(function (n) {
        var t = t0 + n[1]; if (t < ctx.currentTime) { return; }
        var c = ctx.createOscillator(), m = ctx.createOscillator(), depth = ctx.createGain(), v = ctx.createGain();
        c.frequency.setValueAtTime(n[0], t); m.frequency.setValueAtTime(n[0] * 2, t); depth.gain.setValueAtTime(n[0] * 0.3, t);
        v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(n[3], t + Math.min(0.03, n[2] / 3)); v.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
        m.connect(depth); depth.connect(c.frequency); c.connect(v); v.connect(out); c.start(t); m.start(t); c.stop(t + n[2] + 0.02); m.stop(t + n[2] + 0.02);
      });
      return function () { try { out.disconnect(); } catch (e) { /* already stopped */ } };
    } catch (e) { return null; }
  }
  // play(opener): the film over the whole window, focus on Skip, back to the opener on close.
  function play(opener) {
    var MP = root.AtlasMapPainter, V = MP && MP.view && MP.view(), P = V && V.H, N = P && P.T.NEUTRAL, c = function (k, w) { return P ? P.css(P.rgbOf(k)) : w; };
    var C = { ocean: c(N && N.ocean, 'black'), paper: c(N && N.paper, 'white'), ink: c(N && N.ink, 'black'), cyan: c(P && P.T.FRONT_DOOR.cyan, 'cyan') }; // the house bands, never raw colours
    var d = doc.createElement('dialog'); d.id = 'tide-film'; d.setAttribute('aria-label', 'The Crab and the Silent Door · a 20 second short');
    d.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:' + C.ocean + ';color:' + C.paper;
    var c = doc.createElement('canvas'); c.setAttribute('role', 'img'); c.style.cssText = 'display:block;width:100%;height:100%';
    var cap = doc.createElement('p'); cap.setAttribute('aria-live', 'polite'); cap.id = 'tide-caption';
    cap.style.cssText = 'position:absolute;left:12px;right:12px;bottom:76px;margin:0 auto;max-width:640px;padding:8px 12px;border-radius:12px;background:color-mix(in srgb,' + C.ink + ' 78%,transparent);font:700 16px/1.35 ui-rounded,system-ui,sans-serif;text-align:center';
    var bar = doc.createElement('div'); bar.style.cssText = 'position:absolute;left:0;right:0;bottom:max(12px,env(safe-area-inset-bottom,0px));display:flex;gap:10px;justify-content:center';
    var still = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches), raf = 0, t0 = 0, at = -1, shown = 0;
    function btn(text, fn) { var b = doc.createElement('button'); b.type = 'button'; b.textContent = text; b.style.cssText = 'min-height:44px;min-width:88px;padding:0 16px;border-radius:22px;border:2px solid ' + C.cyan + ';background:' + C.ink + ';color:' + C.paper + ';font:800 15px ui-rounded,system-ui,sans-serif'; b.addEventListener('click', fn); bar.appendChild(b); return b; }
    function paint(t) {
      var r = c.getBoundingClientRect(), dpr = Math.min(2, root.devicePixelRatio || 1), W = Math.round(r.width * dpr), Hh = Math.round(r.height * dpr);
      if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh; }
      var s = sceneAt(t); if (s !== at) { at = s; cap.textContent = SCENES[s].say; c.setAttribute('aria-label', SCENES[s].say); d.dataset.scene = String(s); }
      if (P) { frame(c.getContext('2d'), W, Hh, t, P); }
    }
    function tick(now) { if (!t0) { t0 = now; } var t = Math.min(LEN - 1, now - t0); paint(t); if (t < LEN - 1) { raf = root.requestAnimationFrame(tick); } }
    var hush = null, mute = false;
    function close() { if (raf) { root.cancelAnimationFrame(raf); } if (hush) { hush(); } d.close(); d.remove(); if (opener && opener.focus) { opener.focus(); } }
    var skip = btn('Skip', close);
    if (still) { btn('Next', function () { shown = (shown + 1) % SCENES.length; paint(stillAt(shown)); }); }
    else {
      btn('Replay', function () { if (raf) { root.cancelAnimationFrame(raf); } t0 = 0; at = -1; if (hush) { hush(); } hush = mute ? null : sound(0); raf = root.requestAnimationFrame(tick); });
      var snd = btn('Sound on', function () { mute = !mute; snd.textContent = mute ? 'Sound off' : 'Sound on'; snd.setAttribute('aria-pressed', String(!mute)); if (hush) { hush(); hush = null; } if (!mute && t0) { hush = sound((root.performance.now() - t0) / 1000); } });
      snd.setAttribute('aria-pressed', 'true');
    }
    d.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    d.appendChild(c); d.appendChild(cap); d.appendChild(bar); doc.body.appendChild(d);
    if (d.showModal) { d.showModal(); } else { d.setAttribute('open', ''); }
    if (!P) { cap.textContent = 'The short · NO_DATA · the map painter is not loaded'; } else if (still) { paint(stillAt(0)); } else { hush = sound(0); raf = root.requestAnimationFrame(tick); } // reduced motion: no sound, like the click sting
    skip.focus(); return d;
  }
  api.play = play; api.frame = frame;
})(typeof window !== 'undefined' ? window : globalThis);
