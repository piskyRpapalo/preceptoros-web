// Deeds in the world (WORLD-01, owner 2026-12-06: «que los cangrejos interactúen y modifiquen el mapa»). Loaded only by
// shared_crabs.js after the visitor's consent, mounted by coop_beacon.js into the same bar. It decides nothing: each
// press is ONE signed deed (client.deed → atlas.obra/1) that the authority does where IT holds the crab, or refuses
// with a cause; the map it draws is the authority's own world view (client.world → atlas.mundo/1):
//   Light a lantern  a lamp on a post that burns for everyone, then goes out
//   Lay a stone      one stone more on the hex (1 to 3, stacked: the count is the shape); anyone may repair it
//   Claim this hex   a pennant with the crab's tag, only while that crab is here. No land, no copper
//   Help <crab>      a LIVE crab next to you: its next deed counts double
// and the hexes any crab walked lift this page's fog (map_fog_layer.js share). Each outcome is one event read four
// ways: the mark on the map; a note (rising when done, falling when refused); one sentence in the live line; an
// «acho:event» with its frame; surface.dataset.world says what was drawn. A route the authority does not have yet
// says NO_DATA with its cause and shows no deed. Reduced motion changes nothing here: the marks never move.
(function (root) {
  'use strict';
  var RADIUS = 8, EVERY = 6000;
  var DEEDS = [['farol', 'Light a lantern'], ['piedra', 'Lay a stone'], ['reclamo', 'Claim this hex'], ['ayuda', 'Help']];
  var WHY = {
    deed_too_soon: 'too soon after your last deed', claimed_by_another: 'another crab holds this hex while it is here',
    stone_already_whole: 'the stone here is already whole', world_full_of_marks: 'the world holds as many marks as its law allows',
    world_not_in_this_law: 'the authority keeps no deeds yet', record_scope_rejected: 'the authority does not know this deed yet',
    partner_too_far: 'that crab is not next to you', partner_silent: 'that crab has fallen silent', partner_unknown: 'that crab is gone',
    route_unknown: 'the authority keeps no deeds yet', authority_unreachable: 'the authority does not answer'
  };
  // told(result, kind) → the one sentence for this outcome. Pure.
  function told(r, k) {
    if (!r || r.ok !== true) { var c = (r && r.cause) || 'authority_unreachable'; return 'Not done · ' + (WHY[c] || c) + ' (' + c + ')'; }
    var d = r.deed || {}, twice = d.twice ? ' · twice as long, thanks to a helping crab' : '';
    if (k === 'farol') { return 'You lit a lantern here · it burns for every visitor for ' + d.left + ' ticks' + twice; }
    if (k === 'piedra') { return (d.was ? 'You repaired the stone here · ' : 'You laid a stone here · ') + d.hp + ' of 3' + (d.twice ? ' · two at once, thanks to a helping crab' : ''); }
    if (k === 'reclamo') { return 'You claimed this hex while you are here · no land, no copper'; }
    return 'You helped ' + (d.who ? d.who[1] : 'a crab') + ' · its next deed counts double';
  }
  // summary(world) → what the world holds around this crab, in words. Pure.
  function summary(w) {
    if (!w || w.esquema !== 'atlas.mundo/1') { return ''; }
    var n = function (a, one, many) { return a.length === 1 ? '1 ' + one : a.length + ' ' + many; };
    return 'The world near you · ' + n(w.lamps, 'lantern', 'lanterns') + ', ' + n(w.stones, 'stone pile', 'stone piles') + ', ' + n(w.claims, 'claim', 'claims') +
      ', ' + (w.seen.length / 2) + ' hexes walked' + (w.more ? ' · ' + w.more + ' more beyond this frame' : '');
  }
  function mount(o) {
    var doc = o.doc, win = o.win, me = o.client, F = root.AtlasStateFrames;
    if (!me || typeof me.deed !== 'function' || typeof me.world !== 'function' || !o.bar || !o.surface) { return null; }
    var view = null, cause = '', near = null, busy = false, asked = 0, last = '', log = [], timer = 0, fails = 0;
    var box = doc.createElement('div'); box.id = 'world-deeds'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Deeds in the world');
    box.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;flex:1 1 100%;align-items:center';
    var line = doc.createElement('p'); line.id = 'world-result'; line.setAttribute('role', 'status'); line.setAttribute('aria-live', 'polite');
    line.style.cssText = 'margin:0;flex:1 1 100%;overflow-wrap:anywhere;font-weight:700';
    var buttons = DEEDS.map(function (d) {
      var b = doc.createElement('button'); b.type = 'button'; b.id = 'world-' + d[0]; b.dataset.deed = d[0]; b.textContent = d[1]; b.hidden = true;
      b.style.cssText = 'min-height:44px;min-width:44px;font:inherit;font-weight:800;padding:4px 10px;border:2px solid var(--fg);border-radius:10px;background:var(--bg);color:var(--fg)';
      b.addEventListener('click', function () { press(d[0]); }); box.appendChild(b); return b;
    });
    box.appendChild(line); o.bar.appendChild(box);
    function event(text, ok, k) { // k: the deed done, when the authority accepted it (crab_book.js counts it toward the molt)
      line.textContent = text; log.push({ text: text, ok: ok }); if (log.length > 20) { log.shift(); }
      var fr = F && F.stateFrame ? F.stateFrame({ id: 'world/' + me.id, sentence: text, waves: [ok ? [[1, 1, 0, 0], [6, 2, 0, 0], [2, 1, 1, 0]] : [[1, 1, 0, 0], [3, 2, 0, 0]]] }) : null;
      doc.dispatchEvent(new win.CustomEvent('acho:event', { detail: { id: 'world/' + me.id, frame: fr, world: view, ok: ok, deed: ok && k ? k : null } }));
      if (fr && root.AtlasSonifyAcho && o.audio) { var au = o.audio(), s = root.AtlasSonifyAcho.sonify(fr); if (au && s.ok) { try { if (au.resume) { au.resume(); } root.AtlasSonifyAcho.play(s, au); } catch (e) { /* the words stay */ } } }
    }
    function show() {
      var on = !!view && !busy;
      buttons.forEach(function (b) { b.hidden = !view || (b.dataset.deed === 'ayuda' && !near); b.disabled = !on; });
      buttons[3].textContent = near ? 'Help ' + near : 'Help';
    }
    // look(force): the authority's world view. A refused look waits twice as long each time (at most a minute), so an
    // authority that keeps no deeds is not asked every few seconds by every visitor.
    function look(force) {
      if (!force && fails && Date.now() - asked < Math.min(60000, EVERY * Math.pow(2, fails))) { return Promise.resolve(); }
      asked = Date.now();
      return me.world(RADIUS).then(function (w) {
        if (!w || w.esquema !== 'atlas.mundo/1') {
          var c = (w && w.cause) || 'authority_unreachable'; fails++;
          if (c !== cause) { cause = c; view = null; box.setAttribute('aria-label', 'Deeds in the world · NO_DATA · ' + (WHY[c] || c)); }
          show(); o.redraw(); return;
        }
        cause = ''; view = w; fails = 0;
        var M = root.AtlasMapFog; for (var i = 0; M && M.share && i + 1 < w.seen.length; i += 2) { M.share(w.seen[i], w.seen[i + 1]); }
        var s = summary(w); if (s !== last) { last = s; box.setAttribute('aria-label', 'Deeds in the world · ' + s); } // read, never written on the map
        show(); o.redraw();
      }, function () { fails++; cause = 'authority_unreachable'; view = null; show(); });
    }
    function press(k) {
      if (busy || !view) { return; }
      busy = true; show();
      me.deed(k, k === 'ayuda' ? near : '').then(function (r) { busy = false; event(told(r, k), !!(r && r.ok), k); show(); return look(true); },
        function () { busy = false; event(told(null, k), false); show(); });
    }
    // see(view, others, pos): the presence view moved on; a crab LIVE next to you may be helped; a step reloads the map.
    function see(v, others, pos) {
      var n = (others || []).filter(function (c) { return c.seal === 'LIVE' && c.distance <= 1; })[0];
      near = n ? n.id : null; show();
      var here = pos ? pos.q + ',' + pos.r : '';
      if (here !== see.at && Date.now() - asked > 1000) { see.at = here; look(); }
    }
    // paint(g, V, dpr): the marks, where the authority keeps them; projection only.
    function paint(g, V, dpr) {
      if (!view) { delete o.surface.dataset.world; return; }
      var H = V.H, ink = H.css(H.rgbOf(H.T.NEUTRAL.ink)), paper = H.css(H.rgbOf(H.T.NEUTRAL.paper)), cyan = H.rgbOf(H.T.NEUTRAL.cyan), k = V.G.k, drawn = [];
      var spot = function (q, r) {
        var c = V.world.cells.at[q + ',' + r], h0 = V.P(q, r), h1 = V.P(q + 1, r), p = V.turn(h0.x, h0.y), p1 = V.turn(h1.x, h1.y);
        return { x: V.G.cx + p.x * k, y: V.G.cy + p.y * k - (c ? V.height(c) * V.HSTEP : 0) * k, u: Math.max(7 * dpr, Math.hypot(p1.x - p.x, p1.y - p.y) * k) };
      };
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = 'round'; g.lineCap = 'round';
      view.stones.forEach(function (s) {
        var p = spot(s[0], s[1]), w = 0.26 * p.u;
        for (var i = 0; i < Math.min(3, s[2]); i++) { g.beginPath(); g.ellipse(p.x + (i - (s[2] - 1) / 2) * w * 0.9, p.y - i * w * 0.55, w, w * 0.62, 0, 0, Math.PI * 2); g.fillStyle = paper; g.fill(); g.lineWidth = 1.6 * dpr; g.strokeStyle = ink; g.stroke(); }
        drawn.push(['stone', s[0], s[1], s[2]]);
      });
      view.claims.forEach(function (c) {
        var p = spot(c[0], c[1]), h = 0.9 * p.u, x = p.x + 0.25 * p.u;
        g.beginPath(); g.moveTo(x, p.y); g.lineTo(x, p.y - h); g.lineWidth = 2 * dpr; g.strokeStyle = ink; g.stroke();
        g.beginPath(); g.moveTo(x, p.y - h); g.quadraticCurveTo(x + 0.35 * p.u, p.y - h + 0.08 * p.u, x + 0.55 * p.u, p.y - h + 0.2 * p.u); g.quadraticCurveTo(x + 0.3 * p.u, p.y - h + 0.3 * p.u, x, p.y - h + 0.4 * p.u); g.closePath();
        g.fillStyle = H.css(cyan); g.fill(); g.lineWidth = 1.5 * dpr; g.stroke();
        g.font = '700 ' + Math.round(10 * dpr) + 'px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = ink;
        g.fillText(c[2] === me.id ? 'yours' : c[2].slice(-4), x + 0.6 * p.u, p.y - h + 0.2 * p.u);
        drawn.push(['claim', c[0], c[1], c[2]]);
      });
      view.lamps.forEach(function (l) {
        var p = spot(l[0], l[1]), top = p.y - 1.05 * p.u, r = 0.2 * p.u, glow = g.createRadialGradient(p.x, top, 0, p.x, top, 0.9 * p.u);
        glow.addColorStop(0, H.css(cyan.concat(200))); glow.addColorStop(1, H.css(cyan.concat(0)));
        g.fillStyle = glow; g.beginPath(); g.arc(p.x, top, 0.9 * p.u, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x, top + r); g.lineWidth = 2 * dpr; g.strokeStyle = ink; g.stroke();
        g.beginPath(); g.arc(p.x, top, r, 0, Math.PI * 2); g.fillStyle = paper; g.fill(); g.lineWidth = 1.6 * dpr; g.stroke();
        drawn.push(['lamp', l[0], l[1], l[2]]);
      });
      g.restore();
      o.surface.dataset.world = JSON.stringify({ marks: drawn, seen: view.seen.length / 2, more: view.more || 0, cause: cause || null });
    }
    function stop() { if (timer) { win.clearInterval(timer); timer = 0; } if (box.parentNode) { box.parentNode.removeChild(box); } view = null; delete o.surface.dataset.world; }
    timer = win.setInterval(function () { if (doc.visibilityState !== 'hidden') { look(); } }, EVERY);
    look();
    return { see: see, paint: paint, stop: stop, press: press, look: look,
      state: function () { return { view: view, cause: cause || null, near: near, log: log.slice(), deeds: buttons.filter(function (b) { return !b.hidden; }).map(function (b) { return b.dataset.deed; }) }; } };
  }
  var api = { mount: mount, told: told, summary: summary, DEEDS: DEEDS, WHY: WHY, RADIUS: RADIUS };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasSharedWorld = api;
})(typeof window !== 'undefined' ? window : globalThis);
