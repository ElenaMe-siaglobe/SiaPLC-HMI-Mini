/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-FBD-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Режим редактирования/просмотра и взаимодействие с виджетами
import { panel, getPage, getPages } from "./state.js";
import { hmiThemeAppearance } from "./theme.js";
import { previewTheme, PANEL_THEMES } from "./appearance.js";

let navigateHandler = null;
let liveSceneProvider = null;

export function isEditMode() { return !!(panel.settings && panel.settings.editMode); }

export function setNavigateHandler(fn) { navigateHandler = typeof fn === "function" ? fn : null; }

export function setLiveSceneProvider(fn) { liveSceneProvider = typeof fn === "function" ? fn : null; }

export function navigateToPage(pageId, message) {
  const id = String(pageId == null ? "" : pageId).trim();
  if (!id || !getPage(id) || !navigateHandler) return false;
  navigateHandler(id, message);
  return true;
}

/** action:"navigate" от виджета: ищем id существующей страницы в payload. */
export function navigateWidgetAction(message, payload) {
  if (!navigateHandler) return false;
  const p = payload && typeof payload === "object" ? payload : {};
  const candidates = [
    p.page, p.pageId, p.targetPage, p.target, p.active, p.id,
    p.key === "page" || p.key === "pageId" ? undefined : p.key,
    p.value,
    message && message.page, message && message.active,
    p.key
  ];
  for (const candidate of candidates) {
    if (typeof candidate !== "string" && typeof candidate !== "number") continue;
    if (navigateToPage(candidate, message)) return true;
  }
  return false;
}

export function snapValue(value) {
  if (!panel.settings.snap) return value;
  const step = Math.max(2, panel.settings.gridSize || 10);
  return Math.round(value / step) * step;
}

export function sendValuesToWidget(w, frameMap) {
  const iframe = frameMap.get(w.id);
  if (!iframe || !iframe.contentWindow) return;
  const values = Object.assign({}, w.props);
  // Один бит активной темы для контрастных виджетов. Не палитра: только dark/light.
  values.themeAppearance = hmiThemeAppearance();
  if (w.type === "tab_menu" || w.type === "settings_menu") {
    // Единственный источник пунктов — реальный список страниц проекта.
    values.items = getPages().map(pg => pg.id + ":" + pg.name).join("|");
    values.active = panel.activePageId;
  }
  if (w.type === "theme_switch") {
    // В редакторе показываем выбранную тему пульта, а не тему окна редактора.
    values.theme = previewTheme();
    values.themes = PANEL_THEMES;
  }
  // В живом режиме даже стартовый пакет при загрузке iframe несёт scene.
  if (!isEditMode() && liveSceneProvider) {
    values.scene = liveSceneProvider(w);
  }
  iframe.contentWindow.postMessage({ source: "sia-scene", type: "values", values }, "*");
}

export function setupRuntimeListeners() {
  window.addEventListener("message", (event) => {
    const msg = event.data;
    if (!msg || msg.source !== "sia-widget") return;
    if (msg.type !== "navigate") return;

    const id = String(msg.page || msg.active || "");
    navigateToPage(id, msg);
  });
}
