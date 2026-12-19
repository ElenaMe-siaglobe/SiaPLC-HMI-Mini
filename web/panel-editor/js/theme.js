/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Тема оформления HMI: четыре полные палитры. Выбор сохраняет программа,
// а этот модуль применяет выбранную тему к web-интерфейсу редактора.

const THEMES = ["qubit-11", "luma-1", "vectra-9", "kiber-7"];
const DEFAULT_THEME = "qubit-11";

function applyTheme(id) {
  const theme = THEMES.includes(id) ? id : DEFAULT_THEME;
  document.documentElement.dataset.hmiTheme = theme;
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

  const close = () => {
    notice.hidden = true;
    document.body.classList.remove("beta-open");
    try { sessionStorage.setItem("hmi-beta-notice-seen", "1"); } catch (_) {}
  };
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
}
