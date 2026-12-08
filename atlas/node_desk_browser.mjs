// node_desk_browser.mjs · the node desk prototype (public/game/node_desk.js) on the real /openworld/, loopback, with two
// example nodes (atlas/node_desk_fixture.mjs), in real Chromium. Laws: each node tower has a focusable spot; Enter on
// it opens the desk of that node; four ARIA tabs (Dashboard, Wallet, Metrics, Lore; arrows, Home, End) with ≥ 44 px
// targets; every value's state is a word; the wallet is the owner's text as published; the two nodes differ; Escape, ✕ or «Back to the map» put focus back on
// the node's spot, also after a mouse tap; no horizontal scroll; reduced motion stills the lamp; without ?node-sample=1
// no example text is shown; no IP or endpoint in the page.
// Env: W, H (viewport), SHOT (a folder for screenshots). SABOTAJE=noarrows (tabs deaf to arrows) and SABOTAJE=noback
// (focus not returned to the spot) are red.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { launchChrome } from './chrome_launch.mjs';
import { serve } from './node_desk_preview.mjs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const failures = [], assert = (c, m) => { if (!c) { failures.push(m); } };
const SAB = process.env.SABOTAJE || null, SHOT = process.env.SHOT || null;
let server, chrome, ws, seq = 0; const pending = new Map();
async function main() {
  server = await serve(0);
  if (SAB) { // the sabotage edits one served file in memory
    const h = server.listeners('request')[0]; server.removeAllListeners('request');
    server.on('request', (req, res) => {
      const p = new URL(req.url, 'http://l').pathname;
      if (SAB === 'noarrows' && p === '/game/node_desk.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(String(readFileSync(new URL('../public/game/node_desk.js', import.meta.url))).replace('if (j == null) { return; }', 'return;')); return; }
      if (SAB === 'noback' && p === '/game/node_page.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(String(readFileSync(new URL('../public/game/node_page.js', import.meta.url))).replace('S.show(page, sp || undefined);', 'S.show(page);')); return; }
      h(req, res);
    });
  }
  const base = 'http://127.0.0.1:' + server.address().port;
  chrome = launchChrome(0); let targets = null;
  for (let i = 0; i < 70 && !targets && !chrome.failure(); i++) { await wait(200); try { targets = await (await fetch('http://127.0.0.1:' + await chrome.debugPort() + '/json')).json(); } catch {} }
  if (!targets) { throw Error(chrome.diagnostic()); }
  ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
  ws.addEventListener('message', (e) => { const x = JSON.parse(e.data); if (x.id && pending.has(x.id)) { pending.get(x.id)(x); pending.delete(x.id); } });
  const cmd = (method, params = {}) => new Promise((r) => { const id = ++seq; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (code) => { const x = await cmd('Runtime.evaluate', { expression: code, returnByValue: true, awaitPromise: true }); if (x.result?.exceptionDetails) { throw Error(x.result.exceptionDetails.text + ': ' + x.result.exceptionDetails.exception?.description); } return x.result?.result?.value; };
  const until = async (e, ms = 9000) => { for (let j = 0; j < Math.ceil(ms / 150); j++) { if (await ev(e)) { return true; } await wait(150); } return false; };
  const key = async (k) => { const code = { Enter: 13, Escape: 27, ArrowRight: 39, ArrowLeft: 37, Home: 36, End: 35, Tab: 9 }[k]; for (const type of ['keyDown', 'keyUp']) { await cmd('Input.dispatchKeyEvent', Object.assign({ type, key: k, code: k, windowsVirtualKeyCode: code }, k === 'Enter' && type === 'keyDown' ? { text: '\r' } : {})); } await wait(150); };
  const shot = async (name) => { if (!SHOT) { return; } mkdirSync(SHOT, { recursive: true }); const s = await cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(SHOT + '/' + name + '.png', Buffer.from(s.result.data, 'base64')); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  const W = +(process.env.W || 360), H = +(process.env.H || 740), out = { viewport: [W, H] };
  await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 600 });
  await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await cmd('Emulation.setFocusEmulationEnabled', { enabled: true });
  const state = () => ev(`JSON.stringify((()=>{const p=document.getElementById('node-page'),a=document.activeElement;if(!p)return {none:true};const r=p.getBoundingClientRect(),tabs=[...p.querySelectorAll('[role=tab]')],panes=[...p.querySelectorAll('[role=tabpanel]')],vis=panes.filter(x=>!x.hidden);
    return {hidden:p.hidden,node:p.dataset.node,tab:p.dataset.tab,sample:p.dataset.sample,title:document.getElementById('node-page-h')?.textContent,labelled:p.getAttribute('aria-labelledby')==='node-page-h'&&p.getAttribute('role')==='dialog',
      tabs:tabs.map(t=>t.textContent.trim()),sizes:tabs.map(t=>{const b=t.getBoundingClientRect();return Math.round(Math.min(b.width,b.height))}),inside:tabs.every(t=>{const b=t.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1}),
      roving:tabs.filter(t=>t.tabIndex===0).length,selected:tabs.filter(t=>t.getAttribute('aria-selected')==='true').map(t=>t.dataset.tab),wired:tabs.every(t=>document.getElementById(t.getAttribute('aria-controls'))?.getAttribute('aria-labelledby')===t.id),
      visible:vis.map(x=>x.dataset.tab),text:vis.map(x=>x.textContent.replace(/\\s+/g,' ')).join(' | '),focus:a&&(a.dataset.tab||a.dataset.node||a.id||a.className||a.tagName),
      states:[...(vis[0]||p).querySelectorAll('.nd-state')].map(s=>s.textContent),banner:!!p.querySelector('.nd-sample'),hscroll:document.documentElement.scrollWidth>document.documentElement.clientWidth,
      all:p.textContent,lamp:getComputedStyle(p.querySelector('.nd-tab[aria-selected=true]')||p,'::after').animationName}})())`).then(JSON.parse);
  async function visit(q) {
    await cmd('Page.navigate', { url: base + '/openworld/' + q }); await wait(400);
    assert(await until("!!document.querySelector('#node-spots .nd-spot[data-node=\"kelp-forge\"]')&&!!document.querySelector('#node-spots .nd-spot[data-node=\"tide-bell\"]')", 20000), 'the map has no focusable spot for each example node (' + q + ')');
  }
  async function openByKey(id) { await ev(`document.querySelector('.nd-spot[data-node="${id}"]').focus()`); out['spotFocus_' + id] = await ev("document.activeElement&&document.activeElement.dataset.node"); await key('Enter'); await until("document.getElementById('node-page')&&!document.getElementById('node-page').hidden", 4000); await wait(200); return state(); }
  // 1 · example data: Kelp Forge by keyboard
  await visit('?node-sample=1');
  out.spotLabel = await ev("document.querySelector('.nd-spot[data-node=\"kelp-forge\"]').getAttribute('aria-label')");
  assert(/^Node .+ · (LIVE|asleep) · open its desk$/.test(out.spotLabel || ''), 'the spot does not say what it opens: ' + out.spotLabel);
  assert(await ev("document.querySelector('.nd-spot[data-node=\"kelp-forge\"]').tabIndex===0"), 'the spot is not in the tab order');
  await ev(`document.querySelector('.nd-spot[data-node="kelp-forge"]').focus()`); await shot(W + '-0-map-spot');
  let s = await openByKey('kelp-forge'); out.kelp = { node: s.node, tabs: s.tabs, sizes: s.sizes, focus: s.focus, text: s.text.slice(0, 400), states: s.states };
  assert(!s.hidden && s.node === 'kelp-forge' && s.labelled, 'Enter on the spot does not open Kelp Forge\'s desk: ' + JSON.stringify([s.node, s.hidden, s.labelled]));
  assert(JSON.stringify(s.tabs) === JSON.stringify(['Overview', 'Purse', 'Pulse', 'Lore']), 'the four tabs are not there: ' + JSON.stringify(s.tabs));
  assert(s.sizes.every((x) => x >= 44) && s.inside && !s.hscroll, 'a tab is under 44 px, outside the panel, or the page scrolls sideways: ' + JSON.stringify([s.sizes, s.inside, s.hscroll]));
  assert(s.roving === 1 && s.wired && s.selected.join() === 'dashboard' && s.focus === 'dashboard', 'tabs are not one ARIA tablist with the focus on Dashboard: ' + JSON.stringify([s.roving, s.wired, s.selected, s.focus]));
  assert(s.banner && s.sample === '1' && /Map chunks.*as told/.test(s.text) && /NeighbourhoodNear the .+ · \d+ hex/.test(s.text), 'Kelp Forge does not show what it offers and where it stands: ' + s.text.slice(0, 300));
  assert(s.lamp === 'none', 'the lamp moves with reduced motion: ' + s.lamp);
  // what a screen reader is given: the browser's own accessibility tree (CDP Accessibility), not our DOM
  await cmd('Accessibility.enable'); const ax = (await cmd('Accessibility.getFullAXTree')).result.nodes || [];
  const role = (r) => ax.filter((x) => x.role && x.role.value === r && !x.ignored).map((x) => x.name && x.name.value);
  out.ax = { dialog: role('dialog').filter((x) => /kelp/i.test(x || '')), tabs: role('tab'), panels: role('tabpanel'), tablist: role('tablist') };
  assert(out.ax.dialog.length === 1 && JSON.stringify(out.ax.tabs) === JSON.stringify(['Overview', 'Purse', 'Pulse', 'Lore']) && out.ax.panels.includes('Overview') && out.ax.tablist.some((x) => /desk$/.test(x || '')), 'the accessibility tree does not name the dialog, the tab list, the tabs and the panel: ' + JSON.stringify(out.ax));
  await shot(W + '-1-kelp-dashboard');
  // 2 · keyboard across the tabs
  await key('ArrowRight'); s = await state(); assert(s.tab === 'wallet' && s.focus === 'wallet' && /kelp-forge-example-address.*published by the node's owner.*as told/.test(s.text) && /never links it, checks a balance or connects anything/.test(s.text), 'Wallet does not show the owner\'s text as published: ' + s.text.slice(0, 300));
  out.kelpWallet = s.text.slice(0, 300); await shot(W + '-1b-kelp-wallet');
  await key('ArrowRight'); s = await state(); assert(s.tab === 'metrics' && /Heartbeatbeating/.test(s.text) && /On the map\d+ days? since/.test(s.text) && /From the Capital\d+ hex/.test(s.text) && /Guardians nearby\d+ within 6 hexes/.test(s.text), 'Metrics does not read the heartbeat, the admission and the map: ' + s.text.slice(0, 300)); await shot(W + '-2-kelp-metrics');
  await key('End'); s = await state(); assert(s.tab === 'lore' && /Neighbour.+ · .+ hexes away, at the /.test(s.text) && /Its lost note.*«.+»/.test(s.text) && /LanternLit/.test(s.text), 'Lore does not tell the neighbour guardian, its note and the lantern: ' + s.text.slice(0, 300)); await shot(W + '-3-kelp-lore');
  await key('Home'); s = await state(); assert(s.tab === 'dashboard' && s.focus === 'dashboard', 'Home does not come back to Dashboard');
  assert(!/\b\d{1,3}(\.\d{1,3}){3}\b|https?:\/\/(?!127\.0\.0\.1)|pk_/.test(s.all), 'the desk shows an IP, an endpoint or a key');
  // 3 · Escape: back to the map, focus on the node's spot
  await key('Escape'); out.afterEscape = await ev("document.activeElement&&document.activeElement.dataset.node");
  assert(out.afterEscape === 'kelp-forge' && await ev("document.getElementById('node-page').hidden"), 'Escape does not give focus back to Kelp Forge on the map: ' + out.afterEscape);
  // 4 · Tide Bell: other example data, and «Back to the map»
  s = await openByKey('tide-bell'); out.tide = { node: s.node, text: s.text.slice(0, 400) };
  assert(s.node === 'tide-bell' && !/REPORTED · Map chunks|Map chunks REPORTED/.test(s.text) && /It offersNO_DATA/.test(s.text), 'Tide Bell does not open its own desk: ' + s.text.slice(0, 200));
  await key('ArrowRight'); const tideWallet = (await state()).text; out.differ = tideWallet !== out.kelpWallet && /not a real one.*example/.test(tideWallet);
  assert(out.differ, 'Tide Bell, which publishes no address, does not show labelled example text: ' + tideWallet.slice(0, 200));
  await ev("document.querySelector('#node-page .nd-back').click()"); await wait(200);
  out.afterBack = await ev("document.activeElement&&document.activeElement.dataset.node");
  assert(out.afterBack === 'tide-bell', 'Back to the map does not give focus to Tide Bell: ' + out.afterBack);
  // 5 · a mouse tap on the tower: the same desk, and focus still comes back to that node
  const hit = await ev("(()=>{const B=AtlasNodeBeacon,h=B.hits().find(x=>x.n&&x.n.id==='kelp-forge'),sf=document.getElementById('surface'),r=sf.getBoundingClientRect(),k=r.width/sf.width;return h?JSON.stringify({x:r.left+(h.x0+h.x1)/2*k,y:r.top+(h.y0+h.y1)/2*k}):null})()");
  if (hit) { const p = JSON.parse(hit); await ev("document.activeElement&&document.activeElement.blur&&document.activeElement.blur()");
    for (const type of ['mousePressed', 'mouseReleased']) { await cmd('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 }); }
    await wait(400); s = await state(); out.tap = s.node; assert(s.node === 'kelp-forge' && !s.hidden, 'a tap on Kelp Forge\'s tower does not open its desk: ' + s.node);
    await ev("document.querySelector('#node-page .sh-x').click()"); await wait(200); out.afterTap = await ev("document.activeElement&&document.activeElement.dataset.node");
    assert(out.afterTap === 'kelp-forge', 'after a tap, closing does not put focus on the node: ' + out.afterTap);
  } else { assert(false, 'no tap area for Kelp Forge'); }
  if (W >= 760) { s = await openByKey('kelp-forge'); out.rail = await ev("(()=>{const t=[...document.querySelectorAll('#node-page [role=tab]')].map(x=>x.getBoundingClientRect());return t.every((b,i)=>i===0||b.top>t[i-1].top)})()"); assert(out.rail, 'on a wide screen the tabs are not a rail'); await key('Escape'); }
  // 6 · without examples (as the public site would be): every example becomes NO_DATA with its cause
  await visit(''); s = await openByKey('tide-bell');
  assert(s.sample === '0' && !s.banner && !/ · example|Example text/.test(s.all), 'without ?node-sample=1 the desk still shows example text');
  await key('ArrowRight'); s = await state(); out.noData = s.states;
  assert(s.tab === 'wallet' && s.states[0] === 'not known yet · NO_DATA · wallet_not_published', 'a node that publishes no address does not say NO_DATA with its cause: ' + JSON.stringify(s.states));
  await shot(W + '-4-tide-wallet-nodata');
  console.log(JSON.stringify({ piece: 'node_desk_browser', sabotage: SAB, out, failures, receipt: failures.length ? 'RED' : 'GREEN' }));
  process.exitCode = failures.length ? 1 : 0;
}
main().catch((e) => { console.log(JSON.stringify({ piece: 'node_desk_browser', error: String(e && e.stack || e).slice(0, 600) })); process.exitCode = 1; })
  .finally(() => { try { ws && ws.close(); } catch {} try { chrome && chrome.close(); } catch {} try { server && server.close(); } catch {} setTimeout(() => process.exit(process.exitCode || 0), 200); });
