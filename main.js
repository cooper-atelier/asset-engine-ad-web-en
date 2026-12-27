import { createLibrary } from './library3d.js';

const W = 1920, H = 1080;
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

/* ---------- math helpers ---------- */
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, u) => a + (b - a) * u;
const inv = (t, a, b) => clamp((t - a) / (b - a));
const eOut = x => 1 - Math.pow(1 - clamp(x), 3);
const eInOut = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };

function rv(el, t, inA, inB, outA = null, outB = null, o = {}) {
  if (!el) return 0;
  const pin = eOut(inv(t, inA, inB));
  const pout = outA == null ? 1 : 1 - eInOut(inv(t, outA, outB));
  const a = pin * pout;
  el.style.opacity = (a * (o.max ?? 1)).toFixed(3);
  if (!o.opacityOnly) {
    const dy = (1 - pin) * (o.dy ?? 24) + (o.outDy != null ? (1 - pout) * o.outDy : 0);
    const dx = (1 - pin) * (o.dx ?? 0) + (o.outDx != null ? (1 - pout) * o.outDx : 0);
    const sc0 = o.s0 ?? 1;
    const sc = lerp(sc0, 1, pin);
    let extra = '';
    if (o.rot != null) extra += ` rotate(${o.rot}deg)`;
    el.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${sc.toFixed(4)})${extra}`;
  }
  return a;
}

function glitchAt(t, seed = 0) {
  const f = Math.floor(t * 30);
  const h = Math.sin((f + seed) * 12.9898) * 43758.5453;
  const v = h - Math.floor(h);
  return v > 0.87 ? (v - 0.87) / 0.13 : 0;
}

function pad2(n) { return String(n).padStart(2, '0'); }

/* ---------- scene timings ---------- */
const DUR = 100.0;
const SCENES = [
  { start: 0,    end: 12.4 },
  { start: 12.4, end: 23.2 },
  { start: 23.2, end: 34.0 },
  { start: 34.0, end: 47.5 },
  { start: 47.5, end: 60.0 },
  { start: 60.0, end: 72.5 },
  { start: 72.5, end: 86.5 },
  { start: 86.5, end: 100.0 },
];

/* ---------- load real library assets ---------- */
function loadImg(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error('img failed: ' + src));
    im.src = src;
  });
}
const libBase = 'assets/library/';
const TILES = [
  { id: 93, file: 'caxton.jpg', lic: 'PD' },
  { id: 62, file: '34_papal-bulla-of-pope-innocent-iv-findid-757135-jpg.jpg', lic: 'CC BY 2.0' },
  { id: 54, file: 'paris_doctors.jpg', lic: 'PD' },
  { id: 60, file: '32_entrevue-de-saint-louis-roi-de-france-et-du-pape-innocen.jpg', lic: 'PD' },
  { id: 65, file: '37_45-francesco-dandolo-supplica-clemente-v-di-levare-la-sc.jpg', lic: 'PD' },
  { id: 66, file: '38_friedrich-hottenroth-excomunication-of-friedrich-ii-by-i.jpg', lic: 'PD' },
  { id: 64, file: '36_francisco-rizi-auto-de-fe-jpg.jpg', lic: 'PD' },
  { id: 116, file: '88_book-of-hours-decorated-initial-d-with-a-m-monogram-walt.jpg', lic: 'CC0' },
  { id: 30, file: '01_gothic-architecture-in-france-england-and-italy-1915-147.jpg', lic: 'PD' },
  { id: 33, file: '04_an-introduction-to-the-study-of-gothic-architecture-1861.jpg', lic: 'PD' },
  { id: 58, file: '30_bruni1-jpg.jpg', lic: 'PD' },
  { id: 83, file: '55_barnimi-siegel-jpg.jpg', lic: 'PD' },
];
const grid = $('#s3-grid');
for (const d of TILES) {
  const tile = document.createElement('div');
  tile.className = 'tile';
  tile.dataset.id = d.id;
  tile.innerHTML = `<div class="tile-img"><img src="${libBase}${d.file}" alt=""></div><div class="tile-foot"><span>#${d.id}</span><span class="lic">${d.lic}</span></div>`;
  grid.appendChild(tile);
}
const tileEls = $$('#s3-grid .tile');
await Promise.all($$('#s3-grid img').map(im => im.decode ? im.decode().catch(() => {}) : Promise.resolve()));
const buildImg = $('#s4-output');
await loadImg(buildImg.src);
const depImg = $('#s5-file img');
await loadImg(depImg.src);

/* ---------- command blocks (real ae runs) ---------- */
const CMD_DATA = [
  {
    id: 'A', start: 18.95, end: 23.10, type: [19.16, 19.94],
    cmd: 'ae search --hero --curated --publishable --query "gothic" --limit 5',
    lines: [
      { t: 20.04, cls: 'hdr', text: 'id   kind   name                                                       score' },
      { t: 20.15, text: '30   photo  01_gothic-architecture…1915-147.jpg                 -19.86' },
      { t: 20.26, text: '31   photo  02_gothic-architecture…1915-147.jpg                 -19.86' },
      { t: 20.37, text: '33   photo  04_an-introduction…1861.jpg                        -19.85' },
      { t: 20.48, cls: 'hint', text: 'hint: using db …/assets.db (32476 assets)' },
    ],
    note: { t: 21.20, text: 'AGENT ▸ 5 candidates: gothic · print · publishable' },
  },
  {
    id: 'B', start: 34.15, end: 47.25, type: [34.36, 35.05],
    cmd: 'ae search --media --publishable --query "Caxton" --limit 3',
    lines: [
      { t: 35.16, cls: 'hdr', text: 'id  kind   name                                                       score' },
      { t: 35.27, text: '93  photo  65_daniel-maclise-caxton-showing…specimen-of-his.jpg  -48.00' },
      { t: 35.38, cls: 'hint', text: 'hint: using db …/assets.db (32476 assets)' },
    ],
    note: { t: 42.05, text: 'AGENT ▸ theme: gothic university. Narrowing the query to Caxton.' },
  },
  {
    id: 'C', start: 47.65, end: 59.75, type: [47.86, 49.25],
    cmd: 'ae checkout 93 54 30 --to build/agent_07 --credits build/agent_07/CREDITS.md --link copy',
    lines: [
      { t: 49.38, cls: 'ok', text: 'checkout 3 · errors 0 · link copy' },
      { t: 49.50, text: '#93  PD  Daniel Maclise       → build/agent_07/…' },
      { t: 49.62, text: '#54  PD  Étienne Colaud      → build/agent_07/…' },
      { t: 49.74, text: '#30  PD  Internet Archive    → build/agent_07/…' },
      { t: 49.86, cls: 'ok', text: 'credits → build/agent_07/CREDITS.md' },
    ],
    note: { t: 54.65, text: 'AGENT ▸ checkout records author and license; credit travels into the build.' },
  },
  {
    id: 'D', start: 59.95, end: 66.15, type: [60.16, 61.55],
    cmd: 'ae import output/gothic_keyframe.png --root ad_demo --to studies/gothic --license PD --credit "Asset-engine ad / original composite from #93, #54" --tag "style:gothic,project:agent-demo,scene:keyframe" --report /tmp/ad_import.json --link copy',
    lines: [
      { t: 61.68, cls: 'ok', text: 'imported 1 · already_present 0 · superseded 0' },
      { t: 61.80, text: 'asset_id 32477 · sha256 988c643be3a2…' },
      { t: 61.92, text: 'dest  /tmp/ad_root/studies/gothic/gothic_keyframe.png' },
      { t: 62.04, text: 'stats assets 32476 → 32477 · tags 3525 → 3526' },
    ],
    note: { t: 64.35, text: 'AGENT ▸ output gets a new identity and enters the local index.' },
  },
  {
    id: 'E', start: 66.35, end: 72.25, type: [66.56, 67.08],
    cmd: 'ae search --query "gothic_keyframe" --limit 3',
    lines: [
      { t: 67.18, cls: 'hdr', text: 'id     kind   name                  score' },
      { t: 67.30, text: '32477  image  gothic_keyframe.png   -25.00' },
      { t: 67.44, cls: 'ok', text: 'found — the asset just built is searchable right now.' },
    ],
  },
];
const cmdPanel = $('#cmd-panel');
const cmdBody = $('#cmd-body');
const CMD = new Map();
for (const d of CMD_DATA) {
  const b = document.createElement('div');
  b.className = 'cmd-block';
  b.dataset.id = d.id;
  b.innerHTML = `<div class="cmd-line"><span class="prompt">$</span> <span class="cmd-text"></span><span class="cursor cmd-cur">▌</span></div><div class="cmd-out"></div>${d.note ? '<div class="cmd-note"></div>' : ''}`;
  const textEl = b.querySelector('.cmd-text');
  const curEl = b.querySelector('.cmd-cur');
  const outEl = b.querySelector('.cmd-out');
  const noteEl = b.querySelector('.cmd-note');
  const rows = d.lines.map(l => {
    const r = document.createElement('div');
    r.className = 'cmd-row ' + (l.cls || '');
    r.textContent = l.text;
    outEl.appendChild(r);
    return { el: r, t: l.t };
  });
  if (d.note) noteEl.textContent = d.note.text;
  cmdBody.appendChild(b);
  CMD.set(d.id, { d, block: b, textEl, curEl, rows, note: d.note ? { el: noteEl, t: d.note.t } : null });
}

/* ---------- 3D library backdrop + fonts ---------- */
const lib = await createLibrary($('#gl'));
await document.fonts.ready;
await Promise.all([
  document.fonts.load('700 100px "Space Grotesk"'),
  document.fonts.load('500 20px "JetBrains Mono"'),
]).catch(() => {});

/* ---------- layout-derived geometry ---------- */
const tileRects = tileEls.map(el => el.getBoundingClientRect());
const tile0Base = { cx: tileRects[0].left + tileRects[0].width / 2, cy: tileRects[0].top + tileRects[0].height / 2 };
const focusTarget = { x: 430, y: 535, scale: 2.2 };

/* ---------- references ---------- */
const el = {
  scenes: SCENES.map((_, i) => $('#s' + i)),
  // s0
  s0Eyebrow: $('.s0-eyebrow'), s0Title: $('.s0-title'), s0Sub: $('#s0-sub'), s0Chat: $('#s0-chat'),
  s0M1: $('#s0-m1'), s0T1: $('#s0-t1'), s0C1: $('#s0-c1'), s0A1: $('#s0-a1'),
  s0M2: $('#s0-m2'), s0T2: $('#s0-t2'), s0C2: $('#s0-c2'), s0A2: $('#s0-a2'),
  s0Div: $('#s0-div'), s0M3: $('#s0-m3'), s0T3: $('#s0-t3'), s0C3: $('#s0-c3'), s0A3: $('#s0-a3'),
  s0Status: $('#s0-status'), s0Foot: $('#s0-foot'),
  // s1
  s1Head: $('.s1-head'), s1Sub: $('#s1-sub'), s1View: $('#s1-view'), s1State: $('#s1-state'),
  s1Goal: $('#s1-goal'), s1P1: $('#s1-p1'), s1P2: $('#s1-p2'), s1P3: $('#s1-p3'),
  s1Chips: $$('#s1-chips span'), s1Stream: $('#s1-stream'), s1Note: $('#s1-note'),
  // s2
  s2Eyebrow: $('.s2-head .eyebrow'), s2H1: $('.s2-h1'), s2Sub: $('#s2-sub'),
  s2Cards: $$('#s2-cards .s2-card'), s2Loop: $('#s2-loop'), loopNodes: $$('#s2-loop .loop-node'), s2Quote: $('#s2-quote'),
  // s3
  s3Head: $('.s3-head'), s3H1: $('#s3-h1'), s3Sub: $('#s3-sub'), s3Stage: $('#s3-stage'),
  s3State: $('#s3-state'), s3Scan: $('#s3-scan'), s3Fscan: $('#s3-fscan'), s3FscanBar: $('#s3-fscan-bar'),
  s3Pick: $('#s3-pick'), s3Meta: $('#s3-meta'), s3Reason: $('#s3-reason'),
  // s4
  s4Head: $('.s4-head'), s4H1: $('.s4-head .h-lg'), s4Sub: $('#s4-sub'), s4Rail: $('#s4-rail'), railTitle: $('.rail-title'),
  railCards: $$('#s4-rail .rail-card'), s4Credit: $('#s4-credit'), s4Build: $('#s4-build'), s4Status: $('#s4-status'),
  s4Canvas: $('#s4-canvas'), s4Img: $('#s4-output'), s4Guide: $('#s4-guide'), s4Scan: $('#s4-scan'), s4Tag: $('#s4-tag'),
  s4Layers: $$('#s4-layers .bl'), s4Outfile: $('#s4-outfile'), s4Quote: $('#s4-quote'),
  // s5
  s5Head: $('.s5-head'), s5H1: $('.s5-head .h-lg'), s5Sub: $('.s5-sub'), s5View: $('#s5-view'), s5File: $('#s5-file'),
  s5Newid: $('#s5-newid'), depSteps: $$('.dep-step'), s5Count: $('#s5-count'), s5Delta: $('#s5-delta'),
  s5Facts: $('#s5-facts'), s5Hit: $('#s5-hit'), s5Quote: $('#s5-quote'),
  // s6
  s6Left: $('#s6-left'), s6Head: $('#s6-left .eyebrow'), s6H1: $('.s6-h1'),
  s6C1: $('#s6-copy1'), s6C2: $('#s6-copy2'), s6C3: $('#s6-copy3'), s6Thesis: $('#s6-thesis'),
  s6Wheel: $('#s6-wheel'), fwNodes: $$('.fw-node'), fwOrbit: $('#s6-orbit'), fwCore: $('.fw-core'),
  fwRings: $$('.fw-ring'), s6Cycle: $('#s6-cycle'), s6Foot: $('#s6-foot'),
  // s7
  s7Lines: $('#s7-lines'), s7Pre: $('#s7-pre'), s7Main: $('#s7-main'), s7Sub: $('#s7-sub'),
  s7Brand: $('#s7-brand'), s7Logo: $('#s7-brand .logo-word'), s7Tag: $('#s7-brand .s7-tag'),
  s7Pillars: $('#s7-brand .s7-pillars'), s7Thesis: $('#s7-brand .s7-thesis'), s7Repo: $('#s7-brand .s7-repo'),
  s7Cta: $('#s7-brand .s7-cta'), s7Credit: $('#s7-brand .s7-credit'),
  // global
  sweep: $('#sweep'), flash: $('#flash'), blackout: $('#blackout'), hudTime: $('#hud-time'), prog: $('#hud-progress-fill'),
  cmdAssets: $('#cmd-assets'), cmdFootDot: $('.foot-dot'),
};

/* ---------- helpers for typed text ---------- */
function typeText(node, full, t, a, b, cur) {
  if (!node) return;
  const u = inv(t, a, b);
  const n = Math.floor(full.length * u);
  node.textContent = full.slice(0, n);
  if (cur) {
    const typing = t >= a && t <= b + 0.1;
    const done = t > b + 0.1;
    cur.style.opacity = typing ? (Math.floor(t * 3) % 2 === 0 ? '1' : '0.15') : (done ? '0' : '0');
  }
  return u;
}

const CHAT = [
  { box: el.s0M1, txt: el.s0T1, cur: el.s0C1, full: 'Download https://github.com/cooper-atelier/asset-engine', in: [0.95, 1.35], type: [1.30, 2.45] },
  { box: el.s0M2, txt: el.s0T2, cur: el.s0C2, full: 'Ingest [your source files] into asset-engine', in: [3.45, 3.85], type: [3.80, 5.20] },
  { box: el.s0M3, txt: el.s0T3, cur: el.s0C3, full: 'Now [what you want to make] — pull assets from asset-engine', in: [7.05, 7.50], type: [7.50, 9.20] },
];

function updateCmd(t) {
  let panelA = 0;
  for (const { d, block, textEl, curEl, rows, note } of CMD.values()) {
    const e = sm(inv(t, d.start, d.start + 0.22)) * (1 - sm(inv(t, d.end - 0.22, d.end)));
    block.style.opacity = e.toFixed(3);
    block.style.visibility = e > 0.002 ? 'visible' : 'hidden';
    if (e > panelA) panelA = e;
    if (e > 0.002) {
      const n = Math.floor(d.cmd.length * inv(t, d.type[0], d.type[1]));
      textEl.textContent = d.cmd.slice(0, n);
      curEl.style.opacity = (Math.floor(t * 3) % 2 === 0 || t < d.type[1]) ? '1' : '0.15';
      for (const r of rows) {
        const a = eOut(inv(t, r.t, r.t + 0.22));
        r.el.style.opacity = a.toFixed(3);
        r.el.style.transform = `translateY(${((1 - a) * 4).toFixed(2)}px)`;
      }
      if (note) {
        const a = eOut(inv(t, note.t, note.t + 0.28));
        note.el.style.opacity = a.toFixed(3);
        note.el.style.transform = `translateY(${((1 - a) * 4).toFixed(2)}px)`;
      }
    }
  }
  cmdPanel.style.opacity = panelA.toFixed(3);
  cmdPanel.style.transform = `translateY(${((1 - panelA) * 10).toFixed(2)}px)`;
  const assets = t >= 63.0 ? '32,477' : '32,476';
  if (el.cmdAssets) el.cmdAssets.textContent = assets;
  if (el.cmdFootDot) {
    const blink = 0.55 + 0.45 * Math.sin(t * 4.2);
    el.cmdFootDot.style.opacity = blink.toFixed(3);
    el.cmdFootDot.style.boxShadow = `0 0 ${(7 + 8 * blink).toFixed(1)}px rgba(125,255,178,${(0.5 + 0.4 * blink).toFixed(3)})`;
  }
}

/* ---------- main deterministic seek ---------- */
function seek(t) {
  t = clamp(t, 0, DUR);

  lib.update(t);

  /* scene cross-fades */
  for (let i = 0; i < SCENES.length; i++) {
    const s = SCENES[i];
    let a = sm(inv(t, s.start, s.start + 0.36));
    if (i < SCENES.length - 1) a *= 1 - sm(inv(t, s.end - 0.36, s.end));
    el.scenes[i].style.opacity = a.toFixed(3);
  }

  /* overlay transitions / blackout */
  el.blackout.style.opacity = (1 - sm(inv(t, 0.0, 0.32))).toFixed(3);
  const bounds = [12.4, 23.2, 34.0, 47.5, 60.0, 72.5, 86.5];
  const amps = [0.18, 0.34, 0.22, 0.24, 0.24, 0.20, 0.18];
  let sw = 0, fl = 0, swx = -300;
  bounds.forEach((b, bi) => {
    const u = inv(t, b - 0.05, b + 0.55);
    if (t > b - 0.06 && t < b + 0.56) {
      sw = Math.sin(Math.PI * u) * 0.7;
      swx = -260 + u * 2450;
    }
    const d = (t - b) / 0.11;
    fl = Math.max(fl, amps[bi] * Math.exp(-d * d));
  });
  el.sweep.style.opacity = sw.toFixed(3);
  el.sweep.style.transform = `translateX(${swx.toFixed(1)}px) skewX(-12deg)`;
  el.flash.style.opacity = fl.toFixed(3);

  /* HUD */
  const totalF = Math.floor(t * 30 + 1e-6);
  const mm = Math.floor(totalF / 1800), ss = Math.floor((totalF % 1800) / 30), ff = totalF % 30;
  el.hudTime.textContent = `${pad2(mm)}:${pad2(ss)}:${pad2(ff)}`;
  el.prog.style.width = (clamp(t / DUR) * 100).toFixed(2) + '%';

  updateCmd(t);

  /* ================= SCENE 0 : HUMAN → AGENT ================= */
  rv(el.s0Eyebrow, t, 0.35, 0.8, null, null, { dy: 10 });
  rv(el.s0Title, t, 0.4, 1.05, null, null, { dy: 22, s0: 0.97 });
  rv(el.s0Sub, t, 0.95, 1.55, null, null, { dy: 14 });
  rv(el.s0Chat, t, 0.65, 1.25, null, null, { dy: 20 });
  CHAT.forEach((c, i) => {
    rv(c.box, t, c.in[0], c.in[1], null, null, { dy: 14 });
    typeText(c.txt, c.full, t, c.type[0], c.type[1], c.cur);
  });
  rv(el.s0A1, t, 2.75, 3.15, null, null, { dy: 10 });
  rv(el.s0A2, t, 5.55, 5.95, null, null, { dy: 10 });
  rv(el.s0Div, t, 6.45, 6.85, null, null, { dy: 8 });
  rv(el.s0A3, t, 9.65, 10.05, null, null, { dy: 10 });
  rv(el.s0Foot, t, 10.55, 11.0, null, null, { dy: 8 });
  el.s0Status.textContent = t >= 9.7 ? 'TASK RECEIVED' : (t >= 6.35 ? 'CORPUS READY' : (t >= 2.65 ? 'INSTALLED' : 'CHANNEL OPEN'));
  el.s0Status.style.color = t >= 9.7 ? 'var(--amber)' : 'var(--green)';

  /* ================= SCENE 1 : HANDOFF ================= */
  rv(el.s1Head.querySelector('.eyebrow'), t, 12.65, 13.05, null, null, { dy: 10 });
  rv(el.s1Head.querySelector('.h-lg'), t, 12.7, 13.35, null, null, { dy: 24 });
  rv(el.s1Sub, t, 14.1, 14.65, null, null, { dy: 16 });
  rv(el.s1View, t, 15.1, 15.65, null, null, { dy: 22 });
  rv(el.s1Goal, t, 15.45, 16.0, null, null, { dy: 12 });
  rv(el.s1P1, t, 16.1, 16.45, null, null, { dy: 8 });
  rv(el.s1P2, t, 16.45, 16.8, null, null, { dy: 8 });
  rv(el.s1P3, t, 16.8, 17.15, null, null, { dy: 8 });
  el.s1Chips.forEach((c, i) => {
    rv(c, t, 17.3 + i * 0.13, 17.72 + i * 0.13, null, null, { dy: 8, s0: 0.9 });
    if (t > 20.6) {
      const q = 0.5 + 0.5 * Math.sin(t * 5.2 - i * 0.95);
      c.style.boxShadow = `0 0 ${(4 + 15 * q).toFixed(1)}px rgba(95,244,255,${(0.08 + 0.36 * q).toFixed(3)})`;
      c.style.borderColor = `rgba(95,244,255,${(0.28 + 0.48 * q).toFixed(3)})`;
      c.style.background = `rgba(${Math.round(5 + 8 * q)},${Math.round(18 + 18 * q)},${Math.round(28 + 22 * q)},0.78)`;
    } else {
      c.style.boxShadow = '';
      c.style.borderColor = '';
      c.style.background = '';
    }
  });
  rv(el.s1Note, t, 18.35, 18.8, null, null, { dy: 12 });
  rv(el.s1Stream, t, 18.4, 18.85, null, null, { dy: 8 });
  el.s1State.textContent = t < 19.0 ? 'PARSING GOAL' : (t < 21.2 ? 'SEARCHING CORPUS' : 'REVIEWING CANDIDATES');
  const matchDots = '.'.repeat(1 + Math.floor((Math.max(0, t - 21.1) * 3.2) % 3));
  el.s1Stream.innerHTML = t < 21.1
    ? '<span class="prompt">▸</span> agent is searching the local corpus…'
    : `<span class="prompt">▸</span> 5 candidates returned · matching against the goal${matchDots}`;
  el.s1Stream.style.textShadow = t >= 21.1 ? `0 0 ${(6 + 10 * (0.5 + 0.5 * Math.sin(t * 6.0))).toFixed(1)}px rgba(255,184,92,${(0.25 + 0.3 * (0.5 + 0.5 * Math.sin(t * 6.0))).toFixed(3)})` : 'none';

  /* ================= SCENE 2 : THE ACCELERATION ================= */
  rv(el.s2Eyebrow, t, 23.4, 23.8, null, null, { dy: 10 });
  rv(el.s2H1, t, 23.48, 24.15, null, null, { dy: 24 });
  rv(el.s2Sub, t, 25.0, 25.6, null, null, { dy: 16 });
  el.s2Cards.forEach((c, i) => rv(c, t, 26.2 + i * 0.32, 26.82 + i * 0.32, null, null, { dy: 24, s0: 0.95 }));
  rv(el.s2Loop, t, 28.9, 29.45, null, null, { dy: 14 });
  rv(el.s2Quote, t, 31.3, 32.0, null, null, { dy: 18 });
  el.loopNodes.forEach((n, i) => {
    const p = 0.5 + 0.5 * Math.sin(t * 2.8 - i * 0.95);
    const hot = n.classList.contains('hot');
    n.style.boxShadow = `0 0 ${10 + 24 * p}px rgba(${hot ? '255,184,92' : '95,244,255'},${(0.12 + 0.28 * p).toFixed(3)})`;
    n.style.borderColor = hot ? `rgba(255,184,92,${(0.45 + 0.45 * p).toFixed(3)})` : `rgba(95,244,255,${(0.22 + 0.45 * p).toFixed(3)})`;
    n.style.background = hot ? `rgba(44,26,8,${(0.62 + 0.18 * p).toFixed(3)})` : `rgba(4,16,26,${(0.66 + 0.2 * p).toFixed(3)})`;
  });

  /* ================= SCENE 3 : SEARCH + MATCH ================= */
  rv(el.s3Head.querySelector('.eyebrow'), t, 34.2, 34.6, null, null, { dy: 10 });
  rv(el.s3H1, t, 34.28, 34.92, null, null, { dy: 22 });
  rv(el.s3Sub, t, 35.55, 36.1, null, null, { dy: 14 });
  rv(el.s3Stage, t, 35.3, 35.85, null, null, { dy: 18 });
  {
    const scanOn = t >= 37.45 && t <= 40.05;
    const scanU = inv(t, 37.45, 40.05);
    const scanTop = 48 + scanU * 498;
    el.s3Scan.style.opacity = scanOn ? (0.85 * Math.sin(Math.PI * scanU) + 0.05).toFixed(3) : '0';
    el.s3Scan.style.top = scanTop.toFixed(1) + 'px';

    const zoom = eInOut(inv(t, 40.2, 41.4));
    const stageRect = el.s3Stage.getBoundingClientRect();
    const scanPageY = stageRect.top + scanTop;
    const pulse = 0.5 + 0.5 * Math.sin((t - 41.1) * 3.2);

    tileEls.forEach((tile, i) => {
      const pin = eOut(inv(t, 36.15 + i * 0.045, 36.57 + i * 0.045));
      const isFocus = i === 0;
      const otherDim = isFocus ? 1 : 1 - sm(inv(t, 40.1, 40.85));
      let op = pin * otherDim;
      let tx = 0, ty = 0, sc = 1;
      if (isFocus) {
        tx = (focusTarget.x - tile0Base.cx) * zoom;
        ty = (focusTarget.y - tile0Base.cy) * zoom;
        sc = 1 + (focusTarget.scale - 1) * zoom + 0.008 * zoom * Math.sin((t - 41.1) * 1.3);
        if (zoom > 0.5) {
          tx += Math.sin(t * 0.7) * 1.2 * zoom;
          ty += Math.cos(t * 0.55) * 1.2 * zoom;
        }
      } else {
        sc = 1 - 0.03 * zoom;
      }
      tile.style.opacity = op.toFixed(3);
      tile.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${sc.toFixed(4)})`;
      tile.style.zIndex = isFocus && zoom > 0.001 ? '20' : String(i + 1);

      let border = 'rgba(95,244,255,0.24)';
      let shadow = '0 12px 30px rgba(0,0,0,0.35)';
      if (scanOn) {
        const r = tileRects[i];
        const cy = r.top + r.height / 2;
        if (Math.abs(cy - scanPageY) < 85) {
          border = 'rgba(95,244,255,0.85)';
          shadow = '0 0 34px rgba(95,244,255,0.22)';
        }
      }
      if (isFocus && zoom > 0.35) {
        border = `rgba(95,244,255,${(0.75 + 0.2 * pulse).toFixed(3)})`;
        shadow = `0 0 ${(48 + 34 * pulse).toFixed(1)}px rgba(95,244,255,${(0.2 + 0.16 * pulse).toFixed(3)}), 0 34px 90px rgba(0,0,0,0.7)`;
      }
      tile.style.borderColor = border;
      tile.style.boxShadow = shadow;
    });

    rv(el.s3Pick, t, 41.4, 41.8, null, null, { dy: 0, dx: -10, s0: 1 });
    const fscanA = sm(inv(t, 41.6, 41.95)) * (1 - sm(inv(t, 46.95, 47.35)));
    el.s3Fscan.style.opacity = fscanA.toFixed(3);
    {
      const u = ((t - 41.6) / 2.0) % 1;
      const uu = u < 0 ? u + 1 : u;
      el.s3FscanBar.style.top = (uu * 345).toFixed(1) + 'px';
      el.s3FscanBar.style.opacity = (0.5 + 0.35 * Math.sin(Math.PI * uu)).toFixed(3);
    }
    const metaA = rv(el.s3Meta, t, 41.55, 42.15, null, null, { dy: 14, dx: 16 });
    rv(el.s3Reason, t, 43.3, 43.85, null, null, { dy: 8 });
    el.s3Meta.style.pointerEvents = metaA ? 'auto' : 'none';
    el.s3State.textContent = t < 40.1 ? 'SCANNING 12 CANDIDATES' : (t < 41.4 ? 'MATCHING #93' : 'MATCH · #93 SELECTED');
  }

  /* ================= SCENE 4 : USE + BUILD ================= */
  rv(el.s4Head.querySelector('.eyebrow'), t, 47.7, 48.1, null, null, { dy: 10 });
  rv(el.s4H1, t, 47.75, 48.4, null, null, { dy: 22 });
  rv(el.s4Sub, t, 48.9, 49.5, null, null, { dy: 14 });
  rv(el.railTitle, t, 48.75, 49.1, null, null, { dy: 8 });
  el.railCards.forEach((c, i) => rv(c, t, 48.9 + i * 0.25, 49.35 + i * 0.25, null, null, { dx: -18, dy: 0 }));
  rv(el.s4Credit, t, 51.15, 51.7, null, null, { dy: 8 });
  rv(el.s4Build, t, 49.35, 49.9, null, null, { dy: 18 });
  {
    const p = eInOut(inv(t, 50.0, 53.7));
    const after = t > 53.7;
    const scanOn = t >= 50.0 && t <= 53.75;
    const loopScan = t > 54.7 ? (((t - 54.7) % 2.0) / 2.0) : 0;
    el.s4Img.style.clipPath = `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`;
    el.s4Img.style.filter = `saturate(${(0.35 + 0.65 * eOut(p)).toFixed(3)}) contrast(${(1.06 - 0.06 * p).toFixed(3)})`;
    const scalePulse = after ? 1 + 0.008 * Math.sin((t - 54.7) * 0.8) : 1.025 - 0.025 * eOut(p);
    el.s4Img.style.transform = `scale(${scalePulse.toFixed(4)})`;
    el.s4Guide.style.opacity = (t > 49.75 && t < 55.0 ? (0.08 + 0.32 * Math.sin(Math.PI * p)) : 0).toFixed(3);
    if (scanOn) {
      el.s4Scan.style.opacity = (0.9 * Math.sin(Math.PI * inv(t, 50.0, 53.75)) + 0.05).toFixed(3);
      el.s4Scan.style.top = (p * 388).toFixed(1) + 'px';
    } else if (t > 54.7) {
      el.s4Scan.style.opacity = '0.28';
      el.s4Scan.style.top = (loopScan * 388).toFixed(1) + 'px';
    } else {
      el.s4Scan.style.opacity = '0';
    }
    const layerTimes = [50.0, 50.72, 51.44, 52.16, 52.88];
    let lit = 0;
    el.s4Layers.forEach((layer, i) => {
      const a = eOut(inv(t, layerTimes[i], layerTimes[i] + 0.35));
      layer.style.opacity = a.toFixed(3);
      const on = t >= layerTimes[i];
      layer.classList.toggle('on', on);
      if (on) lit = i + 1;
    });
    el.s4Status.textContent = t >= 53.9 ? 'READY · 5 / 5' : `LAYERS ${lit} / 5`;
    const tags = ['LAYER 1 · HERO #93', 'LAYER 2 · INSET #54', 'LAYER 3 · SEAL 1292', 'LAYER 4 · TYPE / GRID', 'LAYER 5 · CREDITS'];
    let tagIdx = 0;
    for (let i = 0; i < layerTimes.length; i++) if (t >= layerTimes[i]) tagIdx = i;
    if (t >= 53.9) tagIdx = 4;
    el.s4Tag.textContent = t >= 53.9 ? 'FRAME COMPLETE · READY TO DEPOSIT' : tags[tagIdx];
    const tagA = eOut(inv(t, 49.95, 50.35));
    el.s4Tag.style.opacity = tagA.toFixed(3);
    rv(el.s4Outfile, t, 53.95, 54.55, null, null, { dy: 8 });
    rv(el.s4Quote, t, 55.3, 55.95, null, null, { dy: 12 });
  }

  /* ================= SCENE 5 : DEPOSIT ================= */
  rv(el.s5Head.querySelector('.eyebrow'), t, 60.2, 60.6, null, null, { dy: 10 });
  rv(el.s5H1, t, 60.26, 60.9, null, null, { dy: 22 });
  rv(el.s5Sub, t, 61.0, 61.55, null, null, { dy: 14 });
  rv(el.s5View, t, 60.75, 61.3, null, null, { dy: 18 });
  rv(el.s5File, t, 61.25, 61.85, null, null, { dy: 16 });
  rv(el.s5Newid, t, 62.25, 62.7, null, null, { dy: 6 });
  {
    const stepTimes = [62.15, 62.55, 62.95, 63.35];
    el.depSteps.forEach((s, i) => {
      const on = t >= stepTimes[i];
      s.style.color = on ? 'var(--cyan)' : 'rgba(160,225,245,0.45)';
      s.style.borderColor = on ? 'rgba(95,244,255,0.62)' : 'rgba(95,244,255,0.22)';
      s.style.boxShadow = on ? '0 0 16px rgba(95,244,255,0.16)' : 'none';
      s.style.background = on ? 'rgba(8,30,42,0.8)' : 'rgba(4,14,23,0.66)';
    });
    const countU = eOut(inv(t, 62.25, 64.1));
    const count = Math.round(lerp(32476, 32477, countU));
    el.s5Count.textContent = count.toLocaleString('en-US');
    el.s5Count.style.textShadow = `0 0 ${(40 + 24 * Math.sin((t - 63.8) * 1.8)).toFixed(1)}px rgba(40,190,235,${(0.22 + 0.1 * (0.5 + 0.5 * Math.sin((t - 63.8) * 1.8))).toFixed(3)})`;
    rv(el.s5Delta, t, 64.2, 64.75, null, null, { dy: 8 });
    rv(el.s5Facts, t, 64.45, 65.1, null, null, { dy: 10 });
    rv(el.s5Hit, t, 67.55, 68.05, null, null, { dy: 10 });
    rv(el.s5Quote, t, 68.35, 69.05, null, null, { dy: 12 });
    // subtle life on the deposited card
    const glow = 0.5 + 0.5 * Math.sin((t - 60) * 1.6);
    el.s5File.style.boxShadow = `0 24px 70px rgba(0,0,0,0.55), 0 0 ${(24 + 26 * glow).toFixed(1)}px rgba(40,200,240,${(0.1 + 0.12 * glow).toFixed(3)})`;
    el.s5File.firstElementChild.style.transform = `scale(${(1.008 + 0.008 * Math.sin((t - 60) * 0.8)).toFixed(4)})`;
  }

  /* ================= SCENE 6 : FLYWHEEL ================= */
  rv(el.s6Head, t, 72.7, 73.1, null, null, { dy: 10 });
  rv(el.s6H1, t, 72.75, 73.45, null, null, { dy: 22 });
  rv(el.s6C1, t, 74.1, 74.65, null, null, { dy: 14 });
  rv(el.s6C2, t, 75.4, 76.05, null, null, { dy: 14 });
  rv(el.s6C3, t, 77.0, 77.65, null, null, { dy: 14 });
  rv(el.s6Thesis, t, 78.9, 79.5, null, null, { dy: 12 });
  rv(el.s6Wheel, t, 73.4, 74.1, null, null, { dy: 16, s0: 0.96 });
  {
    const nodeTimes = [74.8, 76.2, 77.6, 79.0];
    el.fwNodes.forEach((n, i) => {
      const a = eOut(inv(t, nodeTimes[i], nodeTimes[i] + 0.5));
      const pulse = 0.5 + 0.5 * Math.sin((t - nodeTimes[i]) * 2.2);
      n.style.opacity = (0.32 + 0.68 * a).toFixed(3);
      if (i === 3) {
        n.style.borderColor = `rgba(255,184,92,${(0.25 + 0.5 * a).toFixed(3)})`;
        n.style.boxShadow = a > 0 ? `0 0 ${(10 + 22 * pulse * a).toFixed(1)}px rgba(255,184,92,${(0.08 + 0.16 * a).toFixed(3)})` : 'none';
      } else {
        n.style.borderColor = `rgba(95,244,255,${(0.25 + 0.5 * a).toFixed(3)})`;
        n.style.boxShadow = a > 0 ? `0 0 ${(10 + 22 * pulse * a).toFixed(1)}px rgba(95,244,255,${(0.08 + 0.14 * a).toFixed(3)})` : 'none';
      }
    });
    const ang = (t - 73.0) * 1.35;
    const rad = 232;
    const ox = Math.sin(ang) * rad, oy = -Math.cos(ang) * rad;
    el.fwOrbit.style.transform = `translate(${ox.toFixed(2)}px, ${oy.toFixed(2)}px)`;
    el.fwRings.forEach((ring, i) => {
      ring.style.transform = `translate(-50%,-50%) rotate(${(i === 0 ? t * 6 : -t * 4).toFixed(2)}deg)`;
    });
    const corePulse = 1 + 0.025 * Math.sin((t - 72.5) * 1.8);
    el.fwCore.style.transform = `translate(-50%,-50%) scale(${corePulse.toFixed(4)})`;
    const cyc = t < 74.9 ? 'CYCLE 01' : t < 78.0 ? 'CYCLE 02' : t < 81.5 ? 'CYCLE 03' : 'CYCLE 04';
    el.s6Cycle.textContent = cyc;
    rv(el.s6Foot, t, 80.9, 81.5, null, null, { dy: 10 });
  }

  /* ================= SCENE 7 : CLOSING ================= */
  rv(el.s7Pre, t, 86.75, 87.3, null, null, { dy: 16 });
  rv(el.s7Main, t, 88.05, 88.85, null, null, { dy: 22, s0: 0.97 });
  rv(el.s7Sub, t, 90.0, 90.6, null, null, { dy: 14 });
  {
    const shift = eInOut(inv(t, 91.9, 92.4));
    el.s7Lines.style.transform = `translateY(${lerp(0, -66, shift).toFixed(2)}px) scale(${lerp(1, 0.76, shift).toFixed(4)})`;
    rv(el.s7Logo, t, 92.05, 92.6, null, null, { dy: 20, s0: 0.96 });
    rv(el.s7Tag, t, 92.25, 92.8, null, null, { dy: 10 });
    rv(el.s7Pillars, t, 92.45, 93.0, null, null, { dy: 10 });
    rv(el.s7Thesis, t, 92.65, 93.2, null, null, { dy: 8 });
    rv(el.s7Repo, t, 92.85, 93.4, null, null, { dy: 10 });
    rv(el.s7Cta, t, 93.05, 93.6, null, null, { dy: 8 });
    rv(el.s7Credit, t, 93.25, 93.8, null, null, { dy: 6 });
    const g = glitchAt(t, 7) * inv(t, 88.0, 88.6);
    el.s7Main.style.textShadow = `0 0 ${(30 + 20 * g).toFixed(1)}px rgba(95,244,255,0.32)`;
  }
}

window.seek = seek;
seek(0);
window.FILM_READY = true;

/* ---------- web embed bridge (site build) ---------- */
if (window.parent && window.parent !== window) {
  window.addEventListener('message', function (ev) {
    if (ev.source !== window.parent) return;
    var d = ev.data || {};
    if (d.type === 'film-seek' && typeof d.t === 'number') window.seek(d.t);
  });
  window.parent.postMessage({ type: 'film-ready' }, '*');
}
