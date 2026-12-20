/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/*
 * SiaPLC-HMI-Mini · съёмка канонических preview.png 360×200.
 *
 * Источник рендера — живой SiaWidgetInspector (RELEASE\SiaWidgetInspector):
 *   его /__harness/index.html?widget=<id>&device=tablet (штатный iframe-харнесс),
 *   его же /files/** отдаёт widget.html + widget.css + widget.js без копирования.
 * Харнесс в display-only режиме не шлёт значения, поэтому генератор сам посылает
 * в iframe тот же пакет, что и панель: { source:'sia-scene', type:'values', values }.
 * Снимок делается headless Edge/CDP с DPR=2 по прямоугольнику именно этого iframe.
 * Компоновка на 360×200 (нейтральный фон #0d1626, contain) — hmi-preview-compose.py.
 *
 * Запуск:  node tools/hmi-preview-render.mjs --write
 *          (Inspector должен слушать http://127.0.0.1:48830 с --root ...\Standards\widgets;
 *           --base URL переопределяет адрес; --out DIR — временную папку сырых снимков;
 *           --only id1,id2 — точечная пересъёмка; --no-write — только сырой прогон.)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(HERE, '..');
const args = process.argv.slice(2);
function arg(name, fallback = '') {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback;
}
const ROOT = path.resolve(arg('--root', path.join(PROJECT, 'Standards', 'widgets')));
const BASE = arg('--base', process.env.INSPECTOR_BASE || 'http://127.0.0.1:48830').replace(/\/+$/, '');
const OUT = path.resolve(arg('--out', path.join(os.tmpdir(), 'hmi-widget-preview')));
const ONLY = new Set(arg('--only', '').split(',').map(s => s.trim()).filter(Boolean));
const WRITE = args.includes('--write');
const EDGE = process.env.HMI_EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const CDP_PORT = Number(process.env.HMI_CDP_PORT || 49337);
const CELL = 43;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function walkWidgets(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkWidgets(p, out);
    else if (e.name === 'widget.json') out.push(p);
  }
  return out;
}

function derive(j, override) {
  const params = j.params || {};
  const demo = j.demo || {};
  const props = Object.assign({}, params, demo);
  const bindings = Array.isArray(j.bindings) ? j.bindings : [];
  for (const b of bindings) {
    if (!b || !b.tag) continue;
    if (b.direction && !/^read/i.test(String(b.direction))) continue;
    const tag = b.tag;
    if (props[tag] !== undefined) continue;
    if (['bind', 'target', 'targetKey', 'page'].includes(tag)) continue;
    let v = demo[tag];
    const t = String(b.type || '').toLowerCase();
    if (v === undefined) {
      if (t === 'number') v = typeof demo.value === 'number' ? demo.value : undefined;
      else if (t === 'array') v = demo.values ?? demo.items ?? demo.bars ?? demo.rows;
      else if (t === 'bool' || t === 'boolean') v = demo.value ?? demo.on ?? demo.active ?? demo.enabled;
      else if (t === 'json') v = demo.items ?? demo.rows ?? demo.entries ?? demo.lines ?? demo.options;
      else if (t === 'text' || t === 'string') v = demo.value ?? demo.text ?? demo.active ?? demo.current;
      else if (demo.value !== undefined) v = demo.value;
    }
    if (v !== undefined) props[tag] = v;
  }
  if (typeof demo.tag === 'string' && demo.tag && props[demo.tag] === undefined && typeof props.value !== 'undefined') {
    props[demo.tag] = props.value;
  }
  if (override.copy) {
    for (const [to, from] of Object.entries(override.copy)) {
      if (props[from] !== undefined) props[to] = props[from];
    }
  }
  if (override.set) Object.assign(props, override.set);
  if (override.unset) for (const k of override.unset) delete props[k];

  const sceneValues = {};
  for (const k of Object.keys(props)) if (k !== 'scene') sceneValues[k] = props[k];
  const scene = {
    values: sceneValues,
    log: Array.isArray(override.sceneLogFrom) ? props[override.sceneLogFrom] : (props[override.sceneLogFrom] ?? (Array.isArray(demo.log) ? demo.log : [])),
    presets: Array.isArray(props.presets) ? props.presets : (Array.isArray(demo.presets) ? demo.presets : (Array.isArray(demo.items) ? demo.items : [])),
    queue: Array.isArray(props.queue) ? props.queue : (Array.isArray(demo.queue) ? demo.queue : []),
    settings: props.settings && typeof props.settings === 'object' ? props.settings : (demo.settings || {}),
    bench: props.bench && typeof props.bench === 'object' ? props.bench : (demo.bench || {}),
    ui: props.ui && typeof props.ui === 'object' ? props.ui : (demo.ui || {})
  };
  if (override.sceneCopy) Object.assign(scene, override.sceneCopy);
  if (override.noScene) delete props.scene; else props.scene = scene;
  return props;
}

// Демо-API для трёх виджетов, которые по своей природе читают HTTP, а не только props:
// json_view (/api/templates, /api/template), programs_board и bench_panel (/api/state).
// Подменяется только window.fetch в headless-браузере; сервер Inspector не меняется.
const TEMPLATES = {
  ok: true, source: 'LittleFS', folder: 'LittleFS:/templates',
  files: [
    { name: 'autoclave.json', bytes: 236, fsPath: 'LittleFS:/templates/autoclave.json', source: 'LittleFS' },
    { name: 'wifi.json', bytes: 118, fsPath: 'LittleFS:/templates/wifi.json', source: 'LittleFS' }
  ]
};
const TEMPLATE_TEXT = {
  'autoclave.json': JSON.stringify({ program: 'Стандарт 121/20', temperature: 121, holdSeconds: 1200, door: 'closed' }, null, 2),
  'wifi.json': JSON.stringify({ mode: 'STA', ssid: 'MyHomeWiFi', hostname: 'autoclave-1' }, null, 2)
};
const DEMO_STATE = {
  ok: true,
  values: { activePreset: 'p3', temperature: 82.4, stageText: 'Нагрев камеры', fault: false },
  presets: [{ id: 'p3', name: 'Стандарт 121/40', active: true }],
  programsData: {
    programs: [
      { id: 'p1', no: 1, name: 'Стандарт 121/20', group: 'sterilization', temperatureC: 121, durationSeconds: 1200, purgeEnabled: true, purgeTemperatureC: 100, purgeSeconds: 30 },
      { id: 'p3', no: 3, name: 'Стандарт 121/40', group: 'sterilization', temperatureC: 121, durationSeconds: 2400, purgeEnabled: true, purgeTemperatureC: 100, purgeSeconds: 30 },
      { id: 'p4', no: 4, name: 'Быстрый 134/4', group: 'quick', temperatureC: 134, durationSeconds: 240 }
    ],
    purgeProfiles: [],
    groups: [
      { id: 'sterilization', name: 'Стерилизация', programIds: ['p1', 'p3'] },
      { id: 'quick', name: 'Быстрый режим', programIds: ['p4'] }
    ],
    queue: [{ kind: 'program', programId: 'p4' }],
    queueEnabled: true,
    fields: []
  },
  bench: {
    enabled: true,
    sensors: [{ id: 'ntc1', label: 'Датчик температуры камеры', kind: 'NTC 10K', value: 82.4, unit: '°C', fault: false, min: -40, max: 150, step: 0.5 }]
  }
};
const FETCH_MOCK = `(() => {
  const realFetch = window.fetch.bind(window);
  const json = (value, status) => Promise.resolve(new Response(JSON.stringify(value), { status: status || 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } }));
  const templates = ${JSON.stringify(TEMPLATES)};
  const texts = ${JSON.stringify(TEMPLATE_TEXT)};
  const demoState = ${JSON.stringify(DEMO_STATE)};
  window.fetch = function (input, init) {
    try {
      const raw = typeof input === 'string' ? input : (input && input.url) || '';
      const u = new URL(raw, location.href);
      if (u.origin === location.origin) {
        if (u.pathname === '/api/templates') return json(templates, 200);
        if (u.pathname === '/api/template') {
          const name = u.searchParams.get('file') || '';
          const text = texts[name];
          if (text != null) return Promise.resolve(new Response(text, { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
          return json({ ok: false, error: 'Файл не найден: ' + name }, 404);
        }
        if (u.pathname === '/api/state' || u.pathname === '/hmi/api/state') return json(JSON.parse(JSON.stringify(demoState)), 200);
      }
    } catch (e) {}
    return realFetch(input, init);
  };
})();`;

async function waitHttp(url, tries = 120) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url); if (r.ok) return await r.json(); } catch {}
    await sleep(250);
  }
  throw new Error('CDP не ответил: ' + url);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const overridesPath = path.resolve(arg('--overrides', path.join(HERE, 'hmi-preview-demo.json')));
  const overrideDoc = JSON.parse(fs.readFileSync(overridesPath, 'utf8'));
  const overrides = overrideDoc.items || {};
  for (const key of Object.keys(overrides)) {
    if (key.startsWith('_')) delete overrides[key];
  }
  const files = walkWidgets(ROOT);
  const catalog = [];
  for (const file of files) {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!j.id) throw new Error('widget.json без id: ' + file);
    const folder = path.dirname(file);
    const rel = path.relative(ROOT, folder).replace(/\\/g, '/');
    catalog.push({ id: j.id, rel, folder, json: j });
  }
  catalog.sort((a, b) => a.id.localeCompare(b.id));
  const catalogIds = new Set(catalog.map(c => c.id));
  for (const key of Object.keys(overrides)) {
    if (!catalogIds.has(key)) throw new Error('В hmi-preview-demo.json неизвестный id: ' + key);
  }
  if (ONLY.size) for (const id of ONLY) if (!catalogIds.has(id)) throw new Error('--only: неизвестный id: ' + id);
  const targets = ONLY.size ? catalog.filter(c => ONLY.has(c.id)) : catalog;
  console.log('Каталог: ' + ROOT + ' -> ' + catalog.length + ' widget.json; снимаем ' + targets.length);
  const state = await (await fetch(BASE + '/api/state')).json();
  if (!state.ok) throw new Error('Inspector /api/state: ' + JSON.stringify(state));
  console.log('Inspector ' + state.version + ': root=' + state.root + ', widgets=' + state.widgets + ', job=' + (state.job && state.job.state));
  if (state.widgets !== catalog.length) console.log('ВНИМАНИЕ: Inspector видит ' + state.widgets + ', на диске ' + catalog.length);
  if (path.resolve(state.root || '').toLowerCase() !== ROOT.toLowerCase()) console.log('ВНИМАНИЕ: root Inspector не совпадает с --root (' + state.root + ')');

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hmi-preview-edge-'));
  const child = spawn(EDGE, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-background-networking', '--disable-features=Translate,msEdgeTranslate',
    '--remote-debugging-port=' + CDP_PORT, '--user-data-dir=' + profile, 'about:blank'
  ], { stdio: 'ignore' });
  let ws = null;
  const pending = new Map();
  const waiters = [];
  let msgId = 0;
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const once = (method, timeout = 20000) => new Promise((resolve, reject) => {
    const w = { method, resolve };
    waiters.push(w);
    setTimeout(() => {
      const i = waiters.indexOf(w);
      if (i >= 0) waiters.splice(i, 1);
      reject(new Error('timeout ' + method));
    }, timeout);
  });
  async function evaluate(expression) {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.exceptionDetails).slice(0, 800));
    return r.result.value;
  }
  let failure = null;
  try {
    await waitHttp(`http://127.0.0.1:${CDP_PORT}/json/version`);
    const t = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
    await new Promise((resolve, reject) => {
      ws = new WebSocket(t.webSocketDebuggerUrl);
      ws.onopen = resolve;
      ws.onerror = () => reject(new Error('CDP WebSocket error'));
      ws.onmessage = ev => {
        const m = JSON.parse(ev.data);
        if (m.id) {
          const p = pending.get(m.id);
          if (p) {
            pending.delete(m.id);
            m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
          }
        } else {
          for (let i = waiters.length - 1; i >= 0; i--) {
            const w = waiters[i];
            if (w.method === m.method) { waiters.splice(i, 1); w.resolve(m.params); }
          }
        }
      };
    });
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1200, deviceScaleFactor: 2, mobile: false });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: FETCH_MOCK });

    const metricsPath = path.join(OUT, 'metrics.json');
    let metrics = {};
    if (ONLY.size && fs.existsSync(metricsPath)) {
      try { metrics = JSON.parse(fs.readFileSync(metricsPath, 'utf8')); } catch { metrics = {}; }
    }
    let done = 0;
    for (const c of targets) {
      const ov = overrides[c.id] || {};
      const payload = derive(c.json, ov);
      const tablet = c.json.sizes && c.json.sizes.tablet;
      const baseW = tablet && tablet.w > 0 && tablet.h > 0 ? tablet.w * CELL : 4 * CELL;
      const baseH = tablet && tablet.w > 0 && tablet.h > 0 ? tablet.h * CELL : 2 * CELL;
      const vp = Array.isArray(ov.viewport) ? { w: ov.viewport[0], h: ov.viewport[1] } : { w: baseW, h: baseH };
      const url = `${BASE}/__harness/index.html?widget=${encodeURIComponent(c.id)}&device=tablet&t=${Date.now()}`;
      const loadP = once('Page.loadEventFired', 20000).catch(() => null);
      await send('Page.navigate', { url });
      await loadP;
      let info = null;
      for (let k = 0; k < 60; k++) {
        await sleep(50);
        info = await evaluate(`(async()=>{
          const ifr=document.querySelector('#grid iframe');
          if(!ifr)return {err:'no iframe',body:(document.body?document.body.innerText:'').slice(0,200)};
          const d=ifr.contentDocument,w=ifr.contentWindow;
          if(!d||!w)return {err:'no doc'};
          if(d.readyState!=='complete')await new Promise(r=>{ifr.addEventListener('load',r,{once:true});setTimeout(r,3000);});
          return {ok:true,rect:ifr.getBoundingClientRect().toJSON(),iw:w.innerWidth,ih:w.innerHeight,ready:d.readyState,title:d.title};
        })()`);
        if (info && info.ok && info.ready === 'complete') break;
      }
      if (!info || !info.ok) {
        metrics[c.id] = { id: c.id, rel: c.rel, folder: c.folder, info, error: 'iframe not ready' };
        console.log('FAIL iframe', c.id, info && info.err, info && info.body);
        failure = failure || c.id;
        continue;
      }
      // Свой логический размер (характерный для сложных/широких auto-виджетов).
      await evaluate(`(()=>{const ifr=document.querySelector('#grid iframe');if(!ifr)return false;ifr.style.width='${vp.w}px';ifr.style.height='${vp.h}px';ifr.style.display='block';return true;})()`);
      await sleep(140);
      const payloadJson = JSON.stringify(JSON.stringify(payload));
      for (const pause of [0, 140, 260]) {
        if (pause) await sleep(pause);
        await evaluate(`(()=>{const ifr=document.querySelector('#grid iframe');if(!ifr||!ifr.contentWindow)return false;ifr.contentWindow.postMessage({source:'sia-scene',type:'values',values:JSON.parse(${payloadJson})},'*');return true;})()`);
        if (pause === 0) await sleep(40);
      }
      if (Array.isArray(ov.clicks) && ov.clicks.length) {
        await sleep(150);
        for (const selector of ov.clicks) {
          await evaluate(`(()=>{const ifr=document.querySelector('#grid iframe');const d=ifr&&ifr.contentDocument;const el=d&&d.querySelector(${JSON.stringify(selector)});if(el){el.click();return true;}return false;})()`);
          await sleep(220);
        }
      }
      await sleep(520);
      const info2 = await evaluate(`(()=>{const ifr=document.querySelector('#grid iframe');if(!ifr)return {ok:false,err:'iframe gone'};const d=ifr.contentDocument,w=ifr.contentWindow;if(!d||!w)return {ok:false,err:'doc gone'};return {ok:true,rect:ifr.getBoundingClientRect().toJSON(),iw:w.innerWidth,ih:w.innerHeight,title:d.title,text:(d.body?d.body.innerText:'').replace(/\\s+/g,' ').trim().slice(0,500),sw:d.documentElement.scrollWidth,sh:d.documentElement.scrollHeight,cw:d.documentElement.clientWidth,ch:d.documentElement.clientHeight};})()`);
      if (!info2 || !info2.ok) {
        metrics[c.id] = { id: c.id, rel: c.rel, folder: c.folder, info: info2, error: 'after payload' };
        console.log('FAIL payload', c.id);
        failure = failure || c.id;
        continue;
      }
      const shot = await send('Page.captureScreenshot', {
        format: 'png', fromSurface: true, captureBeyondViewport: false,
        clip: { x: info2.rect.x, y: info2.rect.y, width: info2.rect.width, height: info2.rect.height, scale: 1 }
      });
      fs.writeFileSync(path.join(OUT, c.id + '.png'), Buffer.from(shot.data, 'base64'));
      metrics[c.id] = { id: c.id, rel: c.rel, folder: c.folder, viewport: { w: vp.w, h: vp.h }, info: info2, payload };
      done++;
      if (done % 10 === 0 || done === targets.length) console.log('снято ' + done + ' / ' + targets.length);
    }
    fs.writeFileSync(metricsPath, JSON.stringify(metrics, null, 1), 'utf8');
    console.log('Сырые снимки: ' + OUT);
    await send('Browser.close').catch(() => {});
  } catch (e) {
    failure = e;
    console.error('FAIL', e);
  } finally {
    try { ws && ws.close(); } catch {}
    try { child.kill(); } catch {}
    await sleep(400);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  }
  if (failure) process.exitCode = 1;
  if (!failure && WRITE) {
    const py = process.env.HMI_PYTHON || 'python';
    const compose = path.join(HERE, 'hmi-preview-compose.py');
    const r = spawnSync(py, [compose, '--raw', OUT, '--write', '--sheets', arg('--sheets', '')], { stdio: 'inherit' });
    if (r.status !== 0) { console.error('compose завершился с кодом ' + r.status); process.exitCode = r.status || 1; }
  }
}

main().catch(e => { console.error(e); process.exitCode = 1; });
