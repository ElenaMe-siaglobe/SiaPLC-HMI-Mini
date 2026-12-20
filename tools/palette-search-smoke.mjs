/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Живой smoke-тест поиска палитры SiaPLC-HMI-Mini через CDP (headless Edge).
// Запуск: node tools/palette-search-smoke.mjs <appUrl> <screenshotPath> <reportJsonPath>
// Нужны запущенная release-программа (например, http://127.0.0.1:48902/panel-editor/)
// и установленный Microsoft Edge; путь к нему можно задать в EDGE_PATH.
// Тест не сохраняет panel.json: работает на демо-странице без ?case=.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const APP_URL = process.argv[2] || 'http://127.0.0.1:48902/panel-editor/';
const SHOT = process.argv[3];
const OUT_JSON = process.argv[4];
const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const CDP_PORT = 9400 + Math.floor(Math.random() * 300);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hmi-palette-edge-'));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const results = [];
const errors = [];
let failed = 0;
function check(name, cond, detail) {
  const pass = !!cond;
  if (!pass) failed += 1;
  results.push({ name, pass, detail });
  console.log((pass ? 'PASS ' : 'FAIL ') + name + (detail === undefined ? '' : ' :: ' + (typeof detail === 'string' ? detail : JSON.stringify(detail))));
}

const edge = spawn(EDGE, [
  '--headless=new', '--remote-debugging-port=' + CDP_PORT, '--remote-allow-origins=*',
  '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--disable-sync', '--disable-background-networking',
  '--disable-features=msEdgeFirstRunExperience,msEdgeSidebarV2',
  '--window-size=1560,1040', 'about:blank'
], { stdio: 'ignore' });

async function getWsUrl() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const res = await fetch('http://127.0.0.1:' + CDP_PORT + '/json/list');
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page && page.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch (_) { /* ещё стартует */ }
    await sleep(150);
  }
  throw new Error('CDP did not start');
}

let ws;
const pending = new Map();
const eventHandlers = new Map();
let nextId = 0;
function send(method, params = {}) {
  const id = nextId += 1;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (!pending.has(id)) return;
      pending.delete(id);
      reject(new Error('CDP timeout: ' + method));
    }, 15000);
    pending.set(id, {
      resolve: (value) => { clearTimeout(timer); resolve(value); },
      reject: (err) => { clearTimeout(timer); reject(err); }
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
function on(method, fn) {
  if (!eventHandlers.has(method)) eventHandlers.set(method, []);
  eventHandlers.get(method).push(fn);
}
async function evaluate(expression, awaitPromise = true) {
  const answer = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise, userGesture: true });
  if (answer.exceptionDetails) {
    throw new Error('evaluate failed: ' + (answer.exceptionDetails.exception?.description || answer.exceptionDetails.text) + ' :: ' + expression.slice(0, 160));
  }
  return answer.result.value;
}
async function waitFor(fn, timeout = 12000, step = 120) {
  const started = Date.now();
  let last;
  while (Date.now() - started < timeout) {
    try {
      last = await fn();
      if (last) return last;
    } catch (err) { last = String(err); }
    await sleep(step);
  }
  throw new Error('waitFor timeout; last=' + JSON.stringify(last));
}
async function key(type, keyName, code, vk, modifiers = 0, extra = {}) {
  await send('Input.dispatchKeyEvent', Object.assign({ type, key: keyName, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers }, extra));
}
async function pressKey(keyName, code, vk, modifiers = 0) {
  await key('rawKeyDown', keyName, code, vk, modifiers);
  await key('keyUp', keyName, code, vk, modifiers);
}
async function clickAtPoint(x, y, clickCount = 1) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount });
}
async function clickSelector(selector) {
  const point = await evaluate('(() => { const el = document.querySelector(' + JSON.stringify(selector) + '); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; })()');
  if (!point || !point.w || !point.h) throw new Error('no clickable ' + selector + ' ' + JSON.stringify(point));
  await clickAtPoint(point.x, point.y);
}

const snapshotCode = `(() => {
  const groups = [...document.querySelectorAll('#palette .palette-group')];
  const items = [...document.querySelectorAll('#palette .palette-item')];
  const input = document.getElementById('palette-search');
  const status = document.getElementById('palette-search-status');
  const clear = document.getElementById('palette-search-clear');
  return {
    roots: groups.filter((g) => g.dataset.depth === '0').length,
    subs: groups.filter((g) => g.dataset.depth === '1').length,
    items: items.length,
    open: groups.filter((g) => g.classList.contains('open')).map((g) => g.dataset.group),
    counts: Object.fromEntries(groups.map((g) => [g.dataset.group, Number(g.querySelector('.group-count').textContent)])),
    groupStates: Object.fromEntries(groups.map((g) => [g.dataset.group, { open: g.classList.contains('open'), expanded: g.querySelector('.palette-group-head').getAttribute('aria-expanded'), count: Number(g.querySelector('.group-count').textContent) }])),
    itemIds: items.map((b) => (b.querySelector('.meta') || {}).textContent || ''),
    status: status.textContent.trim(), statusHidden: status.hidden, statusEmpty: status.classList.contains('empty'),
    clearHidden: clear.hidden,
    value: input.value,
    activeId: document.activeElement ? document.activeElement.id : null,
    caret: input.selectionStart, caretEnd: input.selectionEnd,
    placeholder: input.getAttribute('placeholder'), inputAria: input.getAttribute('aria-label'),
    btnAria: document.getElementById('palette-search-btn').getAttribute('aria-label'),
    emptyState: (() => { const e = document.querySelector('.palette-empty-state'); return e ? e.textContent.replace(/\\s+/g, ' ').trim() : null; })()
  };
})()`;
const snapshot = () => evaluate(snapshotCode);
async function clearByEsc() {
  await pressKey('Escape', 'Escape', 27);
  await sleep(60);
}
async function typeChars(text) {
  for (const ch of Array.from(text)) {
    await send('Input.insertText', { text: ch });
    await sleep(18);
  }
  await sleep(80);
}
async function setQueryViaInput(text) {
  await evaluate('(() => { const i = document.getElementById("palette-search"); i.focus(); i.select(); })()');
  if (text) await typeChars(text); else await pressKey('Delete', 'Delete', 46);
  await sleep(80);
}

try {
  ws = new WebSocket(await getWsUrl());
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(typeof event.data === 'string' ? event.data : String(event.data));
    if (msg.id) {
      const p = pending.get(msg.id);
      if (!p) return;
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else p.resolve(msg.result);
    } else {
      for (const fn of eventHandlers.get(msg.method) || []) fn(msg.params);
    }
  });
  on('Runtime.exceptionThrown', (p) => errors.push('exception: ' + (p.exceptionDetails.exception?.description || p.exceptionDetails.text)));
  on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') errors.push('console.error: ' + p.args.map((a) => a.value || a.description || '').join(' ')); });
  on('Log.entryAdded', (p) => { if (p.entry && p.entry.level === 'error') errors.push('log: ' + p.entry.text + ' ' + (p.entry.url || '')); });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1560, height: 1040, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: APP_URL });
  await waitFor(() => evaluate("document.readyState === 'complete' && document.querySelectorAll('#palette .palette-group').length > 0"), 20000);
  await sleep(150);

  // Стартовая бета-плашка (штатное поведение редактора) — закрываем как пользователь.
  const betaOpen = await evaluate("(() => { const b = document.getElementById('beta-notice'); return !!(b && !b.hidden); })()");
  if (betaOpen) { await clickSelector('#beta-notice-ok'); await sleep(120); }
  check('beta notice dismissed', await evaluate("document.getElementById('beta-notice').hidden === true"), betaOpen);

  // Ждём, пока клиент догрузит описания всех 110 widget.json.
  await waitFor(() => evaluate("performance.getEntriesByType('resource').filter((e) => /\\/widget\\.json(?:$|\\?)/.test(e.name)).length >= 110"), 20000);
  await sleep(250);
  const metaCount = await evaluate("performance.getEntriesByType('resource').filter((e) => /\\/widget\\.json(?:$|\\?)/.test(e.name)).length");
  check('metadata prefetched for all 110 widgets', metaCount >= 110, metaCount);

  const base = await snapshot();
  check('baseline: 110 widgets in 8 roots / 28 subgroups', base.items === 110 && base.roots === 8 && base.subs === 28, { items: base.items, roots: base.roots, subs: base.subs });
  const rootSum = Object.entries(base.counts).filter(([k]) => k.indexOf('/') < 0).reduce((s, [, v]) => s + v, 0);
  check('baseline: original counters sum to 110', rootSum === 110, rootSum);
  check('baseline: search input + loupe button accessible, clear hidden', base.placeholder === 'Поиск виджетов…' && base.inputAria === 'Поиск виджетов' && base.btnAria === 'Искать виджеты' && base.clearHidden === true, { placeholder: base.placeholder, inputAria: base.inputAria, btnAria: base.btnAria, clearHidden: base.clearHidden });
  const iconInfo = await evaluate("(() => { const b = document.getElementById('palette-search-btn'); const svg = b && b.querySelector('svg'); return { hasSvg: !!svg, circles: svg ? svg.querySelectorAll('circle').length : 0, paths: svg ? svg.querySelectorAll('path').length : 0, aria: b ? b.getAttribute('aria-label') : '' }; })()");
  check('loupe button contains inline SVG', iconInfo.hasSvg && iconInfo.circles === 1 && iconInfo.paths >= 1 && !!iconInfo.aria, iconInfo);

  // Запоминаем ручное состояние свёрнутости: раскроем две ветки.
  await evaluate("(() => { for (const sel of ['[data-group=\"Приборы и измерения\"] > .palette-group-head', '[data-group=\"Приборы и измерения/Температура\"] > .palette-group-head', '[data-group=\"Управление и ввод\"] > .palette-group-head']) { const h = document.querySelector(sel); if (h) h.click(); } })()");
  await sleep(80);
  const beforeSearch = await snapshot();
  check('manual expand state recorded', beforeSearch.open.length === 3, beforeSearch.open);

  // 1) Ввод посимвольно с проверкой, что фокус и картинка не теряются.
  await evaluate("(() => { const i = document.getElementById('palette-search'); i.focus(); i.setSelectionRange(0, 0); window.__focusLog = []; i.addEventListener('input', () => { window.__focusLog.push({ v: i.value, active: document.activeElement.id, caret: i.selectionStart }); }); })()");
  let focusOk = true;
  const focusSamples = [];
  for (const ch of Array.from('манометр')) {
    await send('Input.insertText', { text: ch });
    await sleep(45);
    const state = await evaluate("({ active: document.activeElement.id, caret: document.getElementById('palette-search').selectionStart, len: document.getElementById('palette-search').value.length, value: document.getElementById('palette-search').value })");
    focusSamples.push(state);
    if (state.active !== 'palette-search' || state.caret !== state.len) focusOk = false;
  }
  await sleep(150);
  check('focus and caret stay in search while filtering (typed char by char)', focusOk, focusSamples.map((s) => s.active + ':' + s.caret + '/' + s.len).join(' '));
  const searchM = await snapshot();
  check('query "манометр": status "Найдено: 6 из 110"', searchM.status === 'Найдено: 6 из 110' && searchM.statusHidden === false, searchM.status);
  check('query "манометр": 6 widgets found', searchM.items === 6, searchM.itemIds);
  const expectedManometr = ['pressure', 'pressure_arc', 'pressure_dial', 'pressure_dual', 'pressure_led', 'pressure_vacuum'];
  check('query "манометр": matched widget ids', JSON.stringify([...searchM.itemIds].sort()) === JSON.stringify([...expectedManometr].sort()), searchM.itemIds);
  check('query "манометр": only non-empty branches shown and auto-expanded with found counters', searchM.roots === 1 && searchM.subs === 1 && searchM.counts['Приборы и измерения'] === 6 && searchM.counts['Приборы и измерения/Давление и вакуум'] === 6 && searchM.groupStates['Приборы и измерения'].open === true && searchM.groupStates['Приборы и измерения'].expanded === 'true' && searchM.groupStates['Приборы и измерения/Давление и вакуум'].open === true, searchM.groupStates);
  check('clear cross becomes visible when text present', searchM.clearHidden === false, searchM.clearHidden);

  // Скриншот результата поиска «манометр».
  await evaluate("(() => { document.getElementById('palette').scrollTop = 0; })()");
  await sleep(180);
  const shotRes = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  fs.writeFileSync(SHOT, Buffer.from(shotRes.data, 'base64'));
  check('screenshot saved', fs.existsSync(SHOT) && fs.statSync(SHOT).size > 10000, { path: SHOT, bytes: fs.statSync(SHOT).size });

  // 2) Глобальные горячие клавиши не всплывают из поля поиска.
  await evaluate("(() => { window.__paletteProbe = { doc: 0, win: 0 }; document.addEventListener('keydown', () => window.__paletteProbe.doc += 1); window.addEventListener('keydown', () => window.__paletteProbe.win += 1); })()");
  await evaluate("(() => { const i = document.getElementById('palette-search'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); })()");
  const undoBefore = await evaluate("document.getElementById('btn-undo').disabled");
  // Синтетические keydown на самом поле: проверяем именно всплытие до document/window
  // (нативные Ctrl+C/Ctrl+S в headless Edge открывают системные действия браузера).
  await evaluate(`(() => {
    const i = document.getElementById('palette-search');
    i.focus();
    i.setSelectionRange(i.value.length, i.value.length);
    const keys = [
      { key: 'Delete', code: 'Delete' },
      { key: 'z', code: 'KeyZ', ctrlKey: true },
      { key: 'c', code: 'KeyC', ctrlKey: true },
      { key: 's', code: 'KeyS', ctrlKey: true },
      { key: ' ', code: 'Space' }
    ];
    for (const init of keys) i.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ bubbles: true, cancelable: true }, init)));
  })()`);
  await sleep(80);
  const probe = await evaluate("window.__paletteProbe");
  const panReady = await evaluate("document.getElementById('center').classList.contains('pan-ready')");
  const undoAfter = await evaluate("document.getElementById('btn-undo').disabled");
  check('global keydown listeners do not receive keys typed in search', probe.doc === 0 && probe.win === 0, probe);
  check('space-pan on canvas did not activate while search focused', panReady === false, panReady);
  check('global undo stayed untouched (disabled) while Ctrl+Z was pressed in search', undoBefore === true && undoAfter === true, { undoBefore, undoAfter });
  // после возможного нативного undo в поле снова набираем запрос для следующих проверок
  await setQueryViaInput('манометр');

  // 3) Ctrl+F / Cmd+F: фокус и выделение всего текста (в т.ч. из другого элемента и в русской раскладке).
  await evaluate("(() => { document.getElementById('btn-undo').focus(); })()");
  await pressKey('f', 'KeyF', 70, 2); // Ctrl+F, event.key='f'
  await sleep(80);
  let cf = await snapshot();
  check('Ctrl+F focuses widget search and selects all text', cf.activeId === 'palette-search' && cf.caret === 0 && cf.caretEnd === cf.value.length && cf.value === 'манометр', { activeId: cf.activeId, caret: cf.caret, caretEnd: cf.caretEnd, value: cf.value });
  await evaluate("(() => { document.getElementById('btn-undo').focus(); })()");
  await key('rawKeyDown', 'а', 'KeyF', 70, 2); // русская раскладка: key='а', code='KeyF'
  await key('keyUp', 'а', 'KeyF', 70, 2);
  await sleep(80);
  cf = await snapshot();
  check('Ctrl+F in Russian layout (code=KeyF) also focuses and selects', cf.activeId === 'palette-search' && cf.caret === 0 && cf.caretEnd === cf.value.length, { activeId: cf.activeId, caret: cf.caret, caretEnd: cf.caretEnd });
  await evaluate("(() => { const i = document.getElementById('palette-search'); i.setSelectionRange(i.value.length, i.value.length); })()");

  // 4) Esc очищает и возвращает исходные счётчики/состояние свёрнутости.
  await clearByEsc();
  const afterEsc = await snapshot();
  check('Esc clears search, keeps input focused', afterEsc.value === '' && afterEsc.activeId === 'palette-search' && afterEsc.statusHidden === true && afterEsc.clearHidden === true, { value: afterEsc.value, activeId: afterEsc.activeId, statusHidden: afterEsc.statusHidden, clearHidden: afterEsc.clearHidden });
  check('after Esc: all 110 widgets / 8 roots / 28 subgroups restored', afterEsc.items === 110 && afterEsc.roots === 8 && afterEsc.subs === 28, { items: afterEsc.items, roots: afterEsc.roots, subs: afterEsc.subs });
  check('after Esc: original counters restored', JSON.stringify(afterEsc.counts) === JSON.stringify(base.counts));
  check('after Esc: pre-search collapse state restored exactly', JSON.stringify([...afterEsc.open].sort()) === JSON.stringify([...beforeSearch.open].sort()), { before: beforeSearch.open, after: afterEsc.open });

  // 5) Кнопка с лупой фокусирует поле; крестик сбрасывает.
  await evaluate("document.getElementById('btn-undo').focus()");
  await clickSelector('#palette-search-btn');
  await sleep(100);
  let s = await snapshot();
  check('clicking loupe button focuses the search input', s.activeId === 'palette-search', s.activeId);
  await typeChars('WEB_HEADER');
  s = await snapshot();
  check('case-insensitive technical id search "WEB_HEADER" finds web_header only', s.items === 1 && s.itemIds[0] === 'web_header' && s.status === 'Найдено: 1 из 110', { items: s.itemIds, status: s.status });
  check('auto-expanded ancestors for web_header', s.roots === 1 && s.subs === 1 && s.counts['Оболочка, навигация и сеть'] === 1 && s.counts['Оболочка, навигация и сеть/Веб-оболочка и сеть'] === 1 && Object.values(s.groupStates).every((g) => g.open && g.expanded === 'true'), s.groupStates);
  await clickSelector('#palette-search-clear');
  await sleep(120);
  s = await snapshot();
  check('clicking clear cross clears query, returns focus and restores all', s.value === '' && s.activeId === 'palette-search' && s.items === 110 && s.roots === 8 && s.subs === 28 && s.clearHidden === true && s.statusHidden === true && JSON.stringify(s.counts) === JSON.stringify(base.counts) && JSON.stringify([...s.open].sort()) === JSON.stringify([...beforeSearch.open].sort()), { value: s.value, activeId: s.activeId, items: s.items, roots: s.roots, subs: s.subs });

  // 6) Поиск по описанию/purpose/how/hint/display и по категории.
  const checks = [
    ['светящейся', ['pressure_arc'], 1, 'description-only word "светящейся" (purpose pressure_arc)'],
    ['крыльчатка', ['motor'], 1, 'description-only word "крыльчатка" (purpose/how motor)'],
    ['давление и вакуум', expectedManometr, 6, 'subgroup name "Давление и вакуум" finds its 6 widgets'],
    ['Приборы и измерения', null, 25, 'category name "Приборы и измерения" finds 25 widgets in 6 subgroups'],
    ['indicator', null, 18, 'display field "indicator" finds 18 widgets (incl. those with display only)'],
    ['PRESSURE_ARC', ['pressure_arc'], 1, 'upper-case technical id "PRESSURE_ARC"'],
    ['ёлка', null, 6, 'ё/е normalization: "ёлка" matches "стрелка" in metadata'],
    ['манометр дуга', ['pressure_arc'], 1, 'multi-word query "манометр дуга" (AND by tokens)']
  ];
  for (const [q, ids, expectedCount, label] of checks) {
    await setQueryViaInput(q);
    const cur = await snapshot();
    const idsOk = ids ? JSON.stringify([...cur.itemIds].sort()) === JSON.stringify([...ids].sort()) : true;
    check('search: ' + label, cur.items === expectedCount && cur.status === 'Найдено: ' + expectedCount + ' из 110' && idsOk, { q, items: cur.itemIds, status: cur.status });
    await clearByEsc();
  }

  // 7) Empty state and its clear button.
  await setQueryViaInput('zzzz-nope');
  s = await snapshot();
  check('empty query: "Найдено: 0 из 110", no groups, empty-state with clear button', s.status === 'Найдено: 0 из 110' && s.statusEmpty === true && s.items === 0 && s.roots === 0 && s.subs === 0 && !!s.emptyState && s.emptyState.includes('Ничего не найдено') && s.emptyState.includes('Очистить поиск'), { status: s.status, items: s.items, emptyState: s.emptyState });
  await clickSelector('.palette-empty-clear');
  await sleep(120);
  s = await snapshot();
  check('empty-state "Очистить поиск" clears and restores 110 widgets, focus back in input', s.value === '' && s.activeId === 'palette-search' && s.items === 110 && s.roots === 8 && s.subs === 28 && JSON.stringify(s.counts) === JSON.stringify(base.counts), { value: s.value, activeId: s.activeId, items: s.items });

  // 8) Коллапс/разворот результатов поиска не портит обычное дерево.
  await setQueryViaInput('манометр');
  await evaluate("document.querySelector('#palette .palette-group[data-group=\"Приборы и измерения\"] > .palette-group-head').click()");
  await sleep(60);
  s = await snapshot();
  check('clicking a group during search collapses only search results', s.groupStates['Приборы и измерения'].open === false && s.items === 6, s.groupStates['Приборы и измерения']);
  await clearByEsc();
  s = await snapshot();
  check('after search-group collapse + Esc: pre-search expand state is intact', JSON.stringify([...s.open].sort()) === JSON.stringify([...beforeSearch.open].sort()), { before: beforeSearch.open, after: s.open });
  // кнопки «развернуть/свернуть все» во время поиска не меняют обычное состояние
  await setQueryViaInput('манометр');
  await evaluate("document.getElementById('groups-collapse-all').click()");
  await sleep(60);
  s = await snapshot();
  check('"collapse all" during search collapses search groups only', s.open.length === 0 && s.items === 6, s.open);
  await evaluate("document.getElementById('groups-expand-all').click()");
  await sleep(60);
  s = await snapshot();
  check('"expand all" during search re-opens search groups', s.open.length === 2 && s.items === 6, s.open);
  await clearByEsc();
  s = await snapshot();
  check('after group buttons in search + Esc: ordinary state unchanged', JSON.stringify([...s.open].sort()) === JSON.stringify([...beforeSearch.open].sort()), { before: beforeSearch.open, after: s.open });

  // 9) Найденный виджет всё ещё добавляется на холст (двойной клик) и даёт drag MIME.
  const beforeAdd = await evaluate("document.querySelectorAll('#canvas .widget-box').length");
  await setQueryViaInput('pressure_arc');
  const dragInfo = await evaluate(`(() => {
    const btn = document.querySelector('#palette .palette-item');
    const dt = new DataTransfer();
    const ev = new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt });
    btn.dispatchEvent(ev);
    return { mime: dt.getData('application/x-sia-hmi-widget'), plain: dt.getData('text/plain'), draggable: btn.draggable, types: Array.from(dt.types) };
  })()`);
  check('found widget is draggable and dragstart provides palette MIME + text/plain', dragInfo.draggable === true && dragInfo.mime === 'pressure_arc' && dragInfo.plain === 'pressure_arc', dragInfo);
  const dblPoint = await evaluate("(() => { const b = document.querySelector('#palette .palette-item'); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()");
  await clickAtPoint(dblPoint.x, dblPoint.y, 1);
  await clickAtPoint(dblPoint.x, dblPoint.y, 2);
  await sleep(300);
  const afterAdd = await evaluate("document.querySelectorAll('#canvas .widget-box').length");
  check('double-click on found widget adds it to canvas', afterAdd === beforeAdd + 1, { beforeAdd, afterAdd });
  s = await snapshot();
  check('search results stay intact after adding a widget', s.items === 1 && s.itemIds[0] === 'pressure_arc' && s.status === 'Найдено: 1 из 110', { items: s.itemIds, status: s.status });
  await clearByEsc();

  // 10) Четыре темы: поле поиска использует переменные темы, а не жёсткие цвета.
  const themeStyles = [];
  for (const themeId of ['qubit-11', 'luma-1', 'vectra-9', 'kiber-7']) {
    // Ждём 220 мс: border-color плавно переходит через transition .12s.
    const info = await evaluate(`(async () => { document.documentElement.dataset.hmiTheme = ${JSON.stringify(themeId)}; await new Promise((r) => setTimeout(r, 220)); const box = document.querySelector('.palette-search-box'); const cs = getComputedStyle(box); const inp = getComputedStyle(document.getElementById('palette-search')); return { theme: ${JSON.stringify(themeId)}, bg: cs.backgroundColor, border: cs.borderTopColor, color: inp.color }; })()`);
    themeStyles.push(info);
  }
  await evaluate("document.documentElement.dataset.hmiTheme = 'qubit-11'");
  check('all 4 themes paint the search box (4 distinct backgrounds and borders)', new Set(themeStyles.map((t) => t.bg)).size === 4 && new Set(themeStyles.map((t) => t.border)).size === 4 && themeStyles.every((t) => t.bg !== 'rgba(0, 0, 0, 0)' && t.color !== ''), themeStyles);

  // 11) Три языка: статические подписи (i18n) и динамический счётчик (SiaI18n.t + patterns).
  await setQueryViaInput('манометр');
  const langs = {};
  for (const code of ['en', 'zh', 'ru']) {
    await evaluate('window.SiaI18n.set(' + JSON.stringify(code) + ').then(() => true)');
    await sleep(160);
    langs[code] = await evaluate(`(() => { const i = document.getElementById('palette-search'); const s = document.getElementById('palette-search-status'); return { placeholder: i.getAttribute('placeholder'), inputAria: i.getAttribute('aria-label'), btnAria: document.getElementById('palette-search-btn').getAttribute('aria-label'), btnTitle: document.getElementById('palette-search-btn').getAttribute('title'), clearAria: document.getElementById('palette-search-clear').getAttribute('aria-label'), clearTitle: document.getElementById('palette-search-clear').getAttribute('title'), status: s.textContent.trim(), count: document.querySelector('#palette .palette-group .group-count') ? document.querySelector('#palette .palette-group .group-count').getAttribute('title') : '' }; })()`);
  }
  check('i18n EN: placeholder/labels/status translated', langs.en.placeholder === 'Search widgets…' && langs.en.inputAria === 'Search widgets' && langs.en.btnAria === 'Find widgets' && langs.en.clearAria === 'Clear search' && langs.en.status === 'Found: 6 of 110' && langs.en.count === 'Matches in this section', langs.en);
  check('i18n ZH: placeholder/labels/status translated', langs.zh.placeholder === '搜索控件…' && langs.zh.inputAria === '搜索控件' && langs.zh.btnAria === '查找控件' && langs.zh.clearAria === '清除搜索' && langs.zh.status === '已找到：6 / 110' && langs.zh.count === '本节匹配数', langs.zh);
  check('i18n RU: restored Russian labels/status', langs.ru.placeholder === 'Поиск виджетов…' && langs.ru.inputAria === 'Поиск виджетов' && langs.ru.btnAria === 'Искать виджеты' && langs.ru.clearAria === 'Очистить поиск' && langs.ru.status === 'Найдено: 6 из 110', langs.ru);
  // Пустое состояние на EN/ZH
  await evaluate('window.SiaI18n.set("en").then(() => true)');
  await setQueryViaInput('zzzz-nope');
  const emptyEn = await snapshot();
  check('i18n EN: empty state translated', emptyEn.status === 'Found: 0 of 110' && emptyEn.emptyState.includes('Nothing found') && emptyEn.emptyState.includes('Clear search'), emptyEn.emptyState);
  await clearByEsc();
  await evaluate('window.SiaI18n.set("ru").then(() => true)');
  await sleep(120);

  check('no uncaught page errors / console errors during test', errors.length === 0, errors);

  const summary = { appUrl: APP_URL, when: new Date().toISOString(), passed: results.filter((r) => r.pass).length, failed, results, themeStyles, langs, errors };
  fs.writeFileSync(OUT_JSON, JSON.stringify(summary, null, 2), 'utf8');
  console.log('\nSUMMARY passed=' + summary.passed + ' failed=' + failed + ' errors=' + errors.length);
  process.exitCode = failed ? 1 : 0;
} catch (err) {
  console.error('TEST HARNESS ERROR:', err && err.stack || err);
  try { fs.writeFileSync(OUT_JSON, JSON.stringify({ harnessError: String(err && err.stack || err), results, errors }, null, 2), 'utf8'); } catch (_) {}
  process.exitCode = 2;
} finally {
  try { ws && ws.close(); } catch (_) {}
  try { edge.kill(); } catch (_) {}
  await sleep(400);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (_) {}
}
