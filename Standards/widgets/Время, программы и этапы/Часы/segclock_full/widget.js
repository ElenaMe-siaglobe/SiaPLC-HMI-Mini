/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
// 7-сегментные часы (полные) — демо на основе project-2.html.
// Карта сегментов a–g для каждой цифры (как в настоящем 7-сегментном индикаторе).
const SEG_MAP = {
  0: 'abcdef',
  1: 'bc',
  2: 'abged',
  3: 'abgcd',
  4: 'fbgc',
  5: 'afgcd',
  6: 'afgecd',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcfgd',
};

const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');

// Создаём 7 сегментов в каждой цифровой позиции
const digits = Array.from(document.querySelectorAll('.digit'), (el) => {
  const segs = {};
  for (const s of 'abcdefg') {
    const seg = document.createElement('i');
    seg.className = 'seg s-' + s;
    el.appendChild(seg);
    segs[s] = seg;
  }
  return segs;
});

const display = $('display');
const c1 = $('c1');
const gSS = $('g-ss');
const ampmEl = $('ampm');
const ampm = {
  AM: ampmEl.querySelector('[data-ampm="am"]'),
  PM: ampmEl.querySelector('[data-ampm="pm"]'),
};

const DOW = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

const state = { h24: true, showSec: true, smallSec: false, blink: true, test: false };

function setDigit(segs, ch) {
  const lit = SEG_MAP[ch] || '';
  for (const s of 'abcdefg') segs[s].classList.toggle('on', lit.includes(s));
}

function render() {
  const now = new Date();
  display.classList.toggle('small-sec', state.smallSec);

  let h = now.getHours();
  let meridiem = '';
  if (!state.h24) {
    meridiem = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
  }
  const hh = state.h24 ? pad(h) : h < 10 ? ' ' + h : String(h);
  const chars = (state.test
    ? '888888'
    : hh + pad(now.getMinutes()) + (state.showSec ? pad(now.getSeconds()) : '')
  ).padEnd(6, ' ');

  for (let i = 0; i < 6; i++) setDigit(digits[i], chars[i] === ' ' ? '' : chars[i]);

  const colonOn = state.test || !state.blink || now.getSeconds() % 2 === 0;
  c1.classList.toggle('on', colonOn);

  const showSec = state.showSec || state.test;
  gSS.classList.toggle('gone', !showSec);
  ampmEl.classList.toggle('gone', state.h24 && !state.test);
  const litMer = state.test ? 'AMPM' : meridiem;
  ampm.AM.classList.toggle('lit', litMer.includes('AM'));
  ampm.PM.classList.toggle('lit', litMer.includes('PM'));

  $('dow').textContent = DOW[now.getDay()];
  $('date').textContent = `${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  $('unix').textContent = String(Math.floor(now.getTime() / 1000));
}

// Часовой пояс браузера (аналог GMT_OFFSET из configTime на ESP32)
function initTz() {
  try {
    $('tz').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone || '—';
  } catch {
    $('tz').textContent = '—';
  }
  const off = -new Date().getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const abs = Math.abs(off);
  $('offset').textContent = `UTC${sign}${Math.floor(abs / 60)}:${pad(abs % 60)}`;
}

const THEMES = {
  amber:  { on: '#ffb648', off: '#2b1c08', glow: 'rgba(255, 182, 72, 0.55)' },
  green:  { on: '#54ff7d', off: '#0d2a16', glow: 'rgba(84, 255, 125, 0.55)' },
  ice:    { on: '#5ad1ff', off: '#0c2430', glow: 'rgba(90, 209, 255, 0.55)' },
  red:    { on: '#ff5a4e', off: '#30100d', glow: 'rgba(255, 90, 78, 0.55)' },
  violet: { on: '#c98bff', off: '#241333', glow: 'rgba(201, 139, 255, 0.55)' },
};

function applyTheme(name) {
  const t = THEMES[name] || THEMES.amber;
  const root = document.documentElement.style;
  root.setProperty('--on', t.on);
  root.setProperty('--off', t.off);
  root.setProperty('--glow', t.glow);
}

function updateButtons() {
  $('btn-format').textContent = state.h24 ? '24-часовой' : '12-часовой (AM/PM)';
  $('btn-seconds').textContent = state.showSec ? 'Секунды: вкл' : 'Секунды: выкл';
  $('btn-blink').textContent = state.blink ? 'Двоеточие: мигает' : 'Двоеточие: горит';
  $('btn-secsize').textContent = state.smallSec ? 'Размер секунд: меньше' : 'Размер секунд: обычные';
}

$('btn-format').addEventListener('click', () => { state.h24 = !state.h24; updateButtons(); render(); });
$('btn-seconds').addEventListener('click', () => { state.showSec = !state.showSec; updateButtons(); render(); });
$('btn-secsize').addEventListener('click', () => { state.smallSec = !state.smallSec; updateButtons(); render(); });
$('btn-blink').addEventListener('click', () => { state.blink = !state.blink; updateButtons(); render(); });
$('theme').addEventListener('change', (e) => applyTheme(e.target.value));

// «Тест сегментов» — как тест «8.8.8.8» на реальных индикаторах, пока кнопка удерживается
const btnTest = $('btn-test');
const setTest = (v) => {
  if (state.test === v) return;
  state.test = v;
  btnTest.classList.toggle('holding', v);
  render();
};
btnTest.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (btnTest.setPointerCapture) btnTest.setPointerCapture(e.pointerId);
  setTest(true);
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  btnTest.addEventListener(ev, () => setTest(false));
}
btnTest.addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setTest(true); }
});
btnTest.addEventListener('keyup', () => setTest(false));

initTz();
updateButtons();
applyTheme($('theme').value);
render();
setInterval(render, 100);