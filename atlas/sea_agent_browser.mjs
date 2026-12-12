// sea_agent_browser.mjs · an AI player plays the real game through window.AtlasSea only (2026-12-12), and the Sea's Log
// tells the story in the panels. The player never touches the page itself: it reads look(), presses ids that look()
// listed, and solves the Echo Conch from the outlines given as numbers (lobes of each ring against its card).
// Laws: from a cold visit, press Play → Sign → Army → summon, the hatch opens the conch, the player picks by shape and
// the conch says «known»; a choice not on screen presses nothing; the Song line in look() is the one on the Audio page
// and the shell drawing holds as many notes; the Bell Buoy's last entry says the tide line look() says; the Tide page
// offers the film, which opens with English captions; the Events panel is no taller than what it holds; a story page
// never keeps another panel open (Players and Nodes stays closed under Tide).
// SABOTAJE=ciego serves a conch that shows nothing as numbers: the player cannot see, the run is red.
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { resolve, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { launchChrome } from './chrome_launch.mjs';
const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SAB = process.env.SABOTAJE || '';
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.vtt': 'text/vtt', '.mp4': 'video/mp4' };
const server = createServer((req, res) => {
  try {
    let n = new URL(req.url, 'http://l').pathname; if (n.endsWith('/')) { n += 'index.html'; }
    if (n === '/sw.js' || n.startsWith('/api/')) { res.writeHead(404); res.end(); return; }
    const f = resolve(PUBLIC, '.' + n); let body = readFileSync(f);
    if (SAB === 'ciego' && n === '/game/echo_conch.js') { body = Buffer.from(String(body).replace('api.now = function () {', 'api.now = function () { return null;')); }
    res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const chrome = launchChrome(0); let targets = null;
for (let i = 0; i < 70 && !targets; i++) { await wait(200); try { targets = await (await fetch('http://127.0.0.1:' + await chrome.debugPort() + '/json')).json(); } catch {} }
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
let seq = 0; const pending = new Map(), errors = [];
ws.addEventListener('message', (e) => { const x = JSON.parse(e.data); if (x.id && pending.has(x.id)) { pending.get(x.id)(x); pending.delete(x.id); } if (x.method === 'Runtime.exceptionThrown') { errors.push((x.params.exceptionDetails.exception?.description || x.params.exceptionDetails.text).slice(0, 200)); } });
const cmd = (m, p = {}) => new Promise((r) => { const id = ++seq; pending.set(id, r); ws.send(JSON.stringify({ id, method: m, params: p })); });
const ev = async (c) => { const v = (await cmd('Runtime.evaluate', { expression: `(async()=>JSON.stringify(await (${c})))()`, returnByValue: true, awaitPromise: true })).result?.result?.value; try { return JSON.parse(v ?? 'null'); } catch { return v; } };
const W = +(process.env.W || 390), H = +(process.env.H || 844), fails = [], steps = [];
await cmd('Runtime.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 600 });
await cmd('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + '/openworld/' + (process.env.Q || '?capital-only=1') });
let ready = false; for (let i = 0; i < 80 && !ready; i++) { await wait(250); ready = await ev("!!(window.AtlasSea && window.AtlasSeaLog && document.getElementById('gp-play'))"); }
if (!ready) { fails.push('AtlasSea never arrived'); }

// the player: press only what look() lists
async function press(id) { const L = await ev(`AtlasSea.press(${JSON.stringify(id)})`); steps.push(id + (L && L.error ? ' ✗ ' + L.error : '')); return L; }
const lobes = (r) => { const n = r.length; let c = 0; for (let i = 0; i < n; i++) { const a = r[(i - 1 + n) % n], b = r[i], d = r[(i + 1) % n]; if (b > a && b >= d) { c++; } } return c; };
if (ready) {
  const ghost = await press('not-a-button'); if (!ghost || ghost.error !== 'not_a_choice') { fails.push('a choice not on screen was pressed: ' + JSON.stringify(ghost).slice(0, 120)); }
  for (const id of ['gp-play', 'welcome-play', 'cat-Army', 'visitor-summon-tc1']) {
    let L = null; for (let i = 0; i < 20; i++) { L = await ev('AtlasSea.look()'); if (L.choices.some((c) => c.id === id)) { break; } await wait(250); }
    if (!L.choices.some((c) => c.id === id)) { fails.push(`${id} never became a choice (choices: ${L.choices.map((c) => c.id).join(' ')})`); break; }
    const r = await press(id); if (r.error) { fails.push(id + ': ' + r.error); break; }
  }
  // the hatch takes about 20 s (tc1): the conch opens by itself
  let conch = null; for (let i = 0; i < 70 && !conch; i++) { await wait(500); const L = await ev('AtlasSea.look()'); conch = L && L.conch; }
  if (!conch) { fails.push('the player never saw the Echo Conch as numbers'); }
  else {
    const want = lobes(conch.card), pick = conch.choices.find((c) => lobes(c.ring) === want) || null;
    steps.push(`conch: card ${want} lobes · ` + conch.choices.map((c) => c.pick + ' ' + lobes(c.ring)).join(', '));
    if (!pick) { fails.push('no outline has as many lobes as the card'); }
    else { await press('conch-' + pick.pick); const L = await ev('AtlasSea.look()'); if (!L.conch || L.conch.state !== 'known') { fails.push(`the conch did not say known after ${pick.pick}: ${L.conch && L.conch.state}`); } }
  }
  // the story pages agree with look()
  const L = await ev('AtlasSea.look()');
  await press('tb-sound'); await wait(400);
  const song = await ev("({ line: document.getElementById('sea-song-line')?.textContent, n: document.getElementById('sea-song-shell')?.dataset.notes })");
  if (!song.line || song.line !== L.song) { fails.push(`the Song page says «${song.line}», look() says «${L.song}»`); }
  if (String((await ev('AtlasGuardianChallenges.keys().length'))) !== String(song.n)) { fails.push('the shell drawing holds ' + song.n + ' notes, the visit holds another count'); }
  await press('tb-sound'); await press('tb-echoes'); await wait(400);
  const buoy = await ev("(()=>{const s=document.getElementById('sea-history'),m=document.getElementById('tb-echoes-menu');if(!s||!m)return null;const b=m.getBoundingClientRect();let low=0;[...m.children].forEach(c=>{low=Math.max(low,c.getBoundingClientRect().bottom)});return {last:s.querySelector('li:last-child p')?.textContent||'',h:Math.round(b.height),low:Math.round(low-b.top),room:innerHeight}})()");
  if (!buoy) { fails.push('Events has no Bell Buoy'); }
  else {
    if (!buoy.last.startsWith(L.tide)) { fails.push(`the Bell Buoy's last line «${buoy.last.slice(0, 80)}» does not start with the tide «${L.tide}»`); }
    if (buoy.h > buoy.low + 40) { fails.push(`Events is ${buoy.h} px tall for ${buoy.low} px of content`); }
  }
  await press('tb-echoes'); await press('tb-lore'); await wait(500);
  const stray = await ev("getComputedStyle(document.getElementById('online-panels')).display");
  if (stray !== 'none') { fails.push('with Tide open, the Players and Nodes panel shows too (' + stray + '): a story page kept it open'); }
  const fl = await press('sea-film-open'); await wait(300);
  const film = await ev("(()=>{const v=document.getElementById('sea-film-video');const t=v&&v.querySelector('track');return v?{src:v.querySelector('source')?.getAttribute('src'),track:t&&t.getAttribute('srclang'),kind:t&&t.getAttribute('kind')}:null})()");
  if (fl.error || !film || film.track !== 'en' || film.kind !== 'captions' || !/tide-chapter1\.mp4$/.test(film.src || '')) { fails.push('the Tide film did not open with English captions: ' + JSON.stringify(film)); }
}
if (errors.length) { fails.push('page errors: ' + errors.slice(0, 3).join(' | ')); }
ws.close(); chrome.close(); server.close();
console.log(JSON.stringify({ piece: 'sea-agent', sabotage: SAB || null, viewport: [W, H], steps }));
if (fails.length) { console.error((SAB ? 'SABOTAJE ' + SAB + ' ' : '') + 'sea_agent_browser: RED\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('sea_agent_browser: green');
setTimeout(() => process.exit(0), 100);
