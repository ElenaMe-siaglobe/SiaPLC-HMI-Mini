/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Тема оформления HMI: четыре полные палитры. Выбор сохраняет программа,
// а этот модуль применяет выбранную тему к web-интерфейсу редактора.

const THEMES = ["qubit-11", "luma-1", "vectra-9", "kiber-7"];
const DEFAULT_THEME = "qubit-11";
const DARK_THEMES = ["qubit-11", "vectra-9"];

/** Одно слово для виджетов, которым нужен контраст текста: dark или light. */
export function hmiThemeAppearance() {
  const id = document.documentElement.dataset.hmiTheme || DEFAULT_THEME;
  return DARK_THEMES.includes(id) ? "dark" : "light";
}

function applyTheme(id) {
  const theme = THEMES.includes(id) ? id : DEFAULT_THEME;
  document.documentElement.dataset.hmiTheme = theme;
  try { document.dispatchEvent(new CustomEvent("hmi-theme-changed", { detail: { theme: theme, appearance: hmiThemeAppearance() } })); } catch (_) {}
  return theme;
}

async function fetchTheme() {
  try {
    const response = await fetch("/api/theme", { cache: "no-store" });
    if (!response.ok) return DEFAULT_THEME;
    const data = await response.json();
    return THEMES.includes(data.theme) ? data.theme : DEFAULT_THEME;
  } catch (_) {
    return DEFAULT_THEME;
  }
}

export async function initHmiTheme() {
  // Тему выбирает нативный ComboBox в шапке; он присылает id через ExecuteScriptAsync.
  applyTheme(await fetchTheme());
}

export function initBetaNotice() {
  const notice = document.getElementById("beta-notice");
  const ok = document.getElementById("beta-notice-ok");
  if (!notice || !ok) return;
  try {
    if (sessionStorage.getItem("hmi-beta-notice-seen") === "1") return;
  } catch (_) { /* приватный режим — покажем в этом запуске */ }

  const bar = document.getElementById("beta-notice-progress");
  const fill = document.getElementById("beta-notice-progress-fill");
  const rawSeconds = Number(new URLSearchParams(window.location.search).get("notice"));
  const seconds = Number.isFinite(rawSeconds) ? Math.min(30, Math.max(1, Math.round(rawSeconds))) : 10;
  const totalMs = seconds * 1000;
  let finished = false;
  let frame = 0;
  let deadline = 0;
  const startedAt = performance.now();

  const close = () => {
    if (finished) return;
    finished = true;
    if (frame) cancelAnimationFrame(frame);
    if (deadline) clearTimeout(deadline);
    notice.hidden = true;
    document.body.classList.remove("beta-open");
    try { sessionStorage.setItem("hmi-beta-notice-seen", "1"); } catch (_) {}
  };
  const tick = (now) => {
    if (finished) return;
    const progress = Math.min(1, Math.max(0, (now - startedAt) / totalMs));
    if (fill) fill.style.transform = "scaleX(" + progress + ")";
    if (bar) bar.setAttribute("aria-valuenow", (progress * seconds).toFixed(1));
    if (progress >= 1) {
      close();
      return;
    }
    frame = requestAnimationFrame(tick);
  };
  if (bar) bar.setAttribute("aria-valuemax", String(seconds));
  ok.addEventListener("click", close);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !notice.hidden) {
      event.preventDefault();
      close();
    }
  });
  notice.hidden = false;
  document.body.classList.add("beta-open");
  ok.focus({ preventScroll: true });
  frame = requestAnimationFrame(tick);
  deadline = setTimeout(close, totalMs + 60);
}
