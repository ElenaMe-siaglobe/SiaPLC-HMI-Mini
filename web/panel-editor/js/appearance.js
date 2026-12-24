/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-FBD-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Тема рабочего пульта в живом предпросмотре редактора. Это НЕ тема самого
// редактора: нативный ThemeManager по-прежнему красит окно, здесь выбирается
// палитра содержимого панели. Палитры читает общий hmi-audience.css.
import {
  panel, getActivePage, PANEL_THEMES, DEFAULT_PANEL_THEME, isPanelTheme
} from "./state.js";

export { PANEL_THEMES, DEFAULT_PANEL_THEME, isPanelTheme };

// Щелчок по системному виджету темы меняет только предпросмотр. В рабочем
// пульте выбор оператора сохраняется на устройстве; проект и его panel.json
// от этого не меняются.
let previewOverride = "";

export function resetPreviewTheme() {
  previewOverride = "";
}

export function setPreviewTheme(id) {
  if (!isPanelTheme(id)) return false;
  previewOverride = id;
  return true;
}

export function previewTheme() {
  if (previewOverride) return previewOverride;
  const configured = panel && panel.appearance ? panel.appearance.theme : "";
  if (isPanelTheme(configured)) return configured;
  const active = getActivePage();
  const legacy = active ? String(active.theme || "") : "";
  if (/^[a-z0-9-]+$/.test(legacy)) return legacy;
  return DEFAULT_PANEL_THEME;
}

/** Применить тему пульта к загруженному iframe; onReady — когда CSS уже применён. */
export function applyPreviewTheme(frame, onReady) {
  let notified = false;
  const ready = () => {
    if (notified) return;
    notified = true;
    if (typeof onReady === "function") onReady();
  };
  if (!frame) { ready(); return; }
  try {
    const doc = frame.contentDocument;
    if (!doc || !doc.documentElement) { ready(); return; }
    doc.documentElement.setAttribute("data-hmi-audience", previewTheme());
    let link = doc.getElementById("sia-preview-theme");
    if (!link) {
      link = doc.createElement("link");
      link.id = "sia-preview-theme";
      link.rel = "stylesheet";
      // Слушатели до href: из кэша stylesheet может примениться сразу.
      link.addEventListener("load", ready);
      link.addEventListener("error", ready);
      // Из /panel-editor/widgets/<тип>/widget.html в /panel-editor/.
      link.href = "../../hmi-audience.css";
      (doc.head || doc.documentElement).appendChild(link);
      return;
    }
    let loaded = false;
    try { loaded = !!(link.sheet && link.sheet.cssRules && link.sheet.cssRules.length > 0); }
    catch (error) { loaded = true; }
    if (loaded) ready();
    else {
      link.addEventListener("load", ready);
      link.addEventListener("error", ready);
    }
  } catch (error) {
    // Закрытый или чужой кадр не должен ломать редактор.
    ready();
  }
}
