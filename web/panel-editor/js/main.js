/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-FBD-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Точка входа: связывает события UI, состояние и рендер
import {
  panel, sanitizePanel, setPanel, setIdCounter, savePanel, serializePanel,
  ensureValidSettings, loadScreenPresets, defaultMode, isPreset,
  getPages, getPage, getActivePage, countAllWidgets, getLayout, WIDGET_TYPES,
  addPage, renamePage, deletePage, switchActivePage, syncNavMenuItems,
  onPanelDirty, isPanelDirty, markPanelSaved, initPanelHistory,
  undoPanel, redoPanel, canUndo, canRedo, isPanelTheme
} from "./state.js";
import * as api from "./api.js";
import { startLive, refreshLive, refreshPreviewTheme } from "./live.js";
import { isEditMode, setupRuntimeListeners, setNavigateHandler } from "./runtime.js";
import { resetPreviewTheme } from "./appearance.js";
import {
  selection, getEffectiveSelection, setSelection, syncSelectionFromPanel
} from "./selection.js";
import {
  initCanvas, applySettingsUI, applyDeviceMode, renderAllWidgets,
  applyModeChange, renderPalette, syncNavigationState, removeWidget,
  renderPresetSelect, zoomBy, fitDeviceToViewport, setAllPaletteGroups
} from "./canvas.js";
import { initInspector, renderInspector, syncInspectorGeometry } from "./inspector.js";
import { initHmiTheme, initBetaNotice } from "./theme.js";

// Тема HMI изменилась — сразу отдаём новый признак dark/light виджетам,
// не пересоздавая iframe и не дожидаясь следующего опроса.
document.addEventListener("hmi-theme-changed", () => refreshLive(true));

if (window.location.protocol === "file:") {
  const warn = document.getElementById("file-warning");
  if (warn) warn.style.display = "block";
}

const device = document.getElementById("device");
const canvas = document.getElementById("canvas");
const inspector = document.getElementById("inspector");
const paletteEl = document.getElementById("palette");
const editModeToggle = document.getElementById("edit-mode-toggle");
const gridToggle = document.getElementById("grid-toggle");
const snapToggle = document.getElementById("snap-toggle");
const gridStepInput = document.getElementById("grid-step");
const undoBtn = document.getElementById("btn-undo");
const redoBtn = document.getElementById("btn-redo");

const pageTabsEl = document.getElementById("page-tabs");
const pageAddBtn = document.getElementById("page-add");
const pageRenameBtn = document.getElementById("page-rename");
const pageDeleteBtn = document.getElementById("page-delete");
const pagePrevBtn = document.getElementById("page-prev");
const pageNextBtn = document.getElementById("page-next");

// Страницы в верхней панели: при пяти и больше вкладки прокручиваются
// стрелками, панель инструментов при этом остаётся на месте.
function updatePageArrows() {
  if (!pageTabsEl) return;
  const max = pageTabsEl.scrollWidth - pageTabsEl.clientWidth;
  if (pagePrevBtn) pagePrevBtn.disabled = pageTabsEl.scrollLeft <= 1;
  if (pageNextBtn) pageNextBtn.disabled = pageTabsEl.scrollLeft >= max - 1;
}

function scrollPageTabs(direction) {
  if (!pageTabsEl) return;
  pageTabsEl.scrollBy({ left: direction * 150, behavior: "smooth" });
  setTimeout(updatePageArrows, 220);
}

if (pagePrevBtn) pagePrevBtn.addEventListener("click", () => scrollPageTabs(-1));
if (pageNextBtn) pageNextBtn.addEventListener("click", () => scrollPageTabs(1));
if (pageTabsEl) pageTabsEl.addEventListener("scroll", updatePageArrows);

// Панель проекта сохраняется на диск только по явной команде (кнопка/ Ctrl+S).
initInspector(inspector);
initCanvas({
  canvas, device, paletteEl, gridToggle, snapToggle, gridStepInput, editModeToggle,
  renderInspector, syncInspectorGeometry
});

function updateHistoryUi() {
  if (undoBtn) {
    undoBtn.disabled = !canUndo();
    undoBtn.title = canUndo() ? "Отменить действие (Ctrl+Z)" : "Нечего отменять";
  }
  if (redoBtn) {
    redoBtn.disabled = !canRedo();
    redoBtn.title = canRedo() ? "Опять вернуть (Ctrl+Y / Ctrl+Shift+Z)" : "Нечего возвращать";
  }
}

function applyDirtyBadge(dirty) {
  const badge = document.getElementById("save-state");
  if (badge) {
    badge.textContent = dirty ? "● Не сохранено" : (api.getSavedLabel() || "Сохранено");
    badge.className = "save-state " + (dirty ? "dirty" : "ok");
  }
  document.title = (dirty ? "* " : "") + "SIA HMI — Редактор интерфейса";
}

function refreshAfterHistory() {
  resetPreviewTheme();
  applyDeviceMode();
  renderPageTabs();
  renderAllWidgets();
  renderInspector();
  syncAppearanceSelect();
  refreshPreviewTheme();
  refreshLive(true);
  syncSelectionFromPanel();
  updateHistoryUi();
}

if (undoBtn) undoBtn.addEventListener("click", () => { if (undoPanel()) refreshAfterHistory(); });
if (redoBtn) redoBtn.addEventListener("click", () => { if (redoPanel()) refreshAfterHistory(); });

// Компактные кнопки рядом с заголовком «Виджеты»: свернуть/развернуть все категории.
document.getElementById("groups-collapse-all")?.addEventListener("click", () => setAllPaletteGroups(false));
document.getElementById("groups-expand-all")?.addEventListener("click", () => setAllPaletteGroups(true));

document.addEventListener("keydown", (event) => {
  const target = event.target;
  if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
    return;
  }
  const ctrl = event.ctrlKey || event.metaKey;
  if (!ctrl) return;
  const key = String(event.key || "").toLowerCase();
  if (key === "z" && !event.shiftKey) {
    event.preventDefault();
    if (undoBtn) undoBtn.click();
  } else if (key === "y" || (key === "z" && event.shiftKey)) {
    event.preventDefault();
    if (redoBtn) redoBtn.click();
  }
});

onPanelDirty((dirty) => {
  applyDirtyBadge(dirty);
  updateHistoryUi();
});
window.addEventListener("beforeunload", (event) => {
  if (isPanelDirty()) {
    event.preventDefault();
    event.returnValue = "";
  }
});

function renderPageTabs() {
  const active = getActivePage();
  const current = document.getElementById("page-current");
  if (current) current.textContent = active ? active.name : "—";
  if (!pageTabsEl) {
    const lockedTop = !isEditMode();
    if (pageAddBtn) pageAddBtn.disabled = lockedTop;
    if (pageRenameBtn) pageRenameBtn.disabled = lockedTop;
    if (pageDeleteBtn) pageDeleteBtn.disabled = lockedTop || getPages().length <= 1;
    return;
  }
  pageTabsEl.innerHTML = "";
  const activeId = getActivePage() ? getActivePage().id : null;
  getPages().forEach((pg) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "page-tab" + (pg.id === activeId ? " active" : "");
    btn.textContent = pg.name;
    btn.title = pg.id;
    btn.addEventListener("click", () => goToPage(pg.id));
    pageTabsEl.appendChild(btn);
  });
  const locked = !isEditMode();
  if (pageAddBtn) pageAddBtn.disabled = locked;
  if (pageRenameBtn) pageRenameBtn.disabled = locked;
  if (pageDeleteBtn) pageDeleteBtn.disabled = locked || getPages().length <= 1;

  // Активная вкладка всегда на виду: при длинном списке прокручиваем к ней.
  const activeBtn = pageTabsEl.querySelector(".page-tab.active");
  if (activeBtn && typeof activeBtn.scrollIntoView === "function") {
    activeBtn.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  updatePageArrows();
}

function goToPage(id) {
  if (!getPage(id)) return;
  setSelection([], null);
  switchActivePage(id);
  syncNavigationState(id); // обновить props до монтирования, чтобы iframe инициализировался с верным active
  renderAllWidgets();
  renderPageTabs();
  renderInspector();
  refreshLive();
}

function loadFromObject(obj) {
  setPanel(sanitizePanel(obj));
  resetPreviewTheme();
  syncSelectionFromPanel();
  setIdCounter(countAllWidgets() + 5);
  syncNavigationState(panel.activePageId);
  applyDeviceMode();
  renderAllWidgets();
  renderPalette();
  renderPageTabs();
  renderInspector();
  syncAppearanceSelect();
  initPanelHistory();
  applyDirtyBadge(false);
  updateHistoryUi();
  refreshLive();
  // Холодный WebView может ещё не отрисовать вложенные кадры после первой
  // раскладки. Повторяем снимок значений после загрузки шрифтов и кадров —
  // все виджеты появляются сами, без обязательного клика по странице.
  [350, 1100, 2200].forEach((delay) => setTimeout(() => refreshLive(true), delay));
  // Native WebView2 иногда оставляет один из холодно загруженных SVG-кадров
  // (trend_chart) вне composited-слоя до клика по странице. Повторное
  // монтирование активной страницы после загрузки — тот же путь, что и
  // обычный переход по вкладке, но без действий оператора.
  setTimeout(() => {
    if (document.hidden) return;
    renderAllWidgets();
    refreshLive(true);
  }, 1400);
}

// UI events
// Экран выбирается выпадающим списком из справочника пресетов. Выбор меняет
// разметку, но НЕ пишет panel.json: сохраняет только явная команда.
const presetSelect = document.getElementById("preset-select");
if (presetSelect) {
  presetSelect.addEventListener("change", () => {
    const next = presetSelect.value;
    if (!next || next === panel.mode) return;
    panel.mode = next;
    applyModeChange();
    // Только локальный черновик/история и пометка «не сохранено».
    savePanel();
  });
}

// Тема пульта — настройка проекта, отдельная от темы окна редактора.
// В panel.json попадает только по «Сохранить»; выбор оператора живёт на устройстве.
const appearanceSelect = document.getElementById("appearance-theme");
function syncAppearanceSelect() {
  if (!appearanceSelect) return;
  const theme = panel.appearance && isPanelTheme(panel.appearance.theme) ? panel.appearance.theme : "";
  appearanceSelect.value = theme;
}
if (appearanceSelect) {
  appearanceSelect.addEventListener("change", () => {
    const next = appearanceSelect.value;
    if (next && isPanelTheme(next)) panel.appearance = { theme: next };
    else delete panel.appearance;
    // Новый выбор темы проекта должен сразу отразиться в предпросмотре,
    // даже если перед этим оператор щёлкал тему только в живом просмотре.
    resetPreviewTheme();
    refreshPreviewTheme();
    refreshLive(true);
    savePanel();
  });
}

// Масштаб: −, %, +, «Вписать в окно». Ctrl + колесо и панорама — в canvas.js.
document.getElementById("zoom-out")?.addEventListener("click", () => zoomBy(1 / 1.2));
document.getElementById("zoom-in")?.addEventListener("click", () => zoomBy(1.2));
document.getElementById("zoom-fit")?.addEventListener("click", () => fitDeviceToViewport());

editModeToggle.addEventListener("change", () => {
  panel.settings.editMode = editModeToggle.checked;
  if (!isEditMode()) setSelection([], null);
  applySettingsUI();
  renderPalette();
  renderPageTabs();
  renderInspector();
  savePanel();
  refreshLive();
});

gridToggle.addEventListener("change", () => { panel.settings.grid = gridToggle.checked; applySettingsUI(); savePanel(); });
snapToggle.addEventListener("change", () => { panel.settings.snap = snapToggle.checked; savePanel(); });

gridStepInput.addEventListener("input", () => {
  const v = Number(gridStepInput.value);
  if (!Number.isFinite(v)) return;
  panel.settings.gridSize = Math.max(2, Math.min(100, Math.round(v)));
  applySettingsUI();
  savePanel();
});
gridStepInput.addEventListener("change", () => {
  let v = Number(gridStepInput.value);
  if (!Number.isFinite(v)) v = 10;
  panel.settings.gridSize = Math.max(2, Math.min(100, Math.round(v)));
  gridStepInput.value = String(panel.settings.gridSize);
  applySettingsUI();
  savePanel();
});

if (pageAddBtn) {
  pageAddBtn.addEventListener("click", () => {
    if (!isEditMode()) return;
    const name = prompt("Название новой страницы:", "Страница " + (getPages().length + 1));
    if (!name) return;
    const pg = addPage(name.trim());
    syncNavMenuItems();
    goToPage(pg.id);
  });
}
if (pageRenameBtn) {
  pageRenameBtn.addEventListener("click", () => {
    if (!isEditMode()) return;
    const active = getActivePage();
    if (!active) return;
    const name = prompt("Новое название страницы:", active.name);
    if (!name) return;
    renamePage(active.id, name.trim());
    syncNavMenuItems();
    syncNavigationState(panel.activePageId);
    renderPageTabs();
    renderInspector();
    savePanel();
  });
}
if (pageDeleteBtn) {
  pageDeleteBtn.addEventListener("click", () => {
    if (!isEditMode()) return;
    if (getPages().length <= 1) { alert("Нельзя удалить последнюю страницу."); return; }
    const active = getActivePage();
    if (!active) return;
    if (!confirm("Удалить страницу «" + active.name + "»? Её виджеты будут удалены.")) return;
    deletePage(active.id);
    syncNavMenuItems();
    goToPage(panel.activePageId);
  });
}

document.getElementById("btn-save").addEventListener("click", async () => {
  const saved = await api.saveNow(serializePanel());
  // Строку «Сохранено ЧЧ:ММ:СС» пишет сам saveNow; второй такой же
  // надписи рядом с бейджем состояния не нужно.
  if (saved !== false) markPanelSaved();
});
document.addEventListener("keydown", (event) => {
  const target = event.target;
  if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
  if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === "s") {
    event.preventDefault();
    document.getElementById("btn-save").click();
  }
});
document.getElementById("btn-clear").addEventListener("click", () => {
  if (!isEditMode()) return;
  const active = getActivePage();
  if (!active) return;
  if (!confirm("Очистить текущую страницу «" + active.name + "»? Закреплённые виджеты останутся.")) return;
  active.widgets = [];
  panel.selectedId = null;
  selection.selectedIds.clear();
  renderAllWidgets();
  renderInspector();
  savePanel();
});

document.addEventListener("keydown", (e) => {
  const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
  if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable) return;
  if ((e.key === "Delete" || e.key === "Backspace") && isEditMode() && (panel.selectedId || selection.selectedIds.size)) {
    e.preventDefault();
    const ids = getEffectiveSelection();
    if (!ids.length) return;
    const msg = ids.length > 1 ? ("Удалить выбранные виджеты (" + ids.length + ")?") : ("Удалить виджет «" + ids[0] + "»?");
    if (confirm(msg)) removeWidget(ids.length > 1 ? ids : ids[0]);
  }
});

/** Живая миниатюра виджета: тот же widget.html, уменьшенный до карточки. */
function widgetCard(x, overlay) {
  const w = x.w;
  const def = WIDGET_TYPES[w.type];
  const card = document.createElement("div");
  card.className = "links-card";

  const mini = document.createElement("div");
  mini.className = "links-mini";
  if (def) {
    const params = new URLSearchParams();
    Object.keys(w.props || {}).forEach((key) => {
      const value = w.props[key];
      if (value === undefined || value === null) return;
      params.set(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value));
    });
    const layout = getLayout(w);
    const boxW = Math.max(40, layout.w);
    const boxH = Math.max(30, layout.h);
    const scale = Math.min(158 / boxW, 86 / boxH);
    const frame = document.createElement("iframe");
    frame.title = "Виджет " + w.id;
    frame.setAttribute("aria-hidden", "true");
    frame.setAttribute("tabindex", "-1");
    frame.style.width = boxW + "px";
    frame.style.height = boxH + "px";
    frame.style.transform = "scale(" + scale + ")";
    frame.src = def.dir + "/widget.html?" + params.toString();
    mini.append(frame);
  } else {
    const none = document.createElement("div");
    none.className = "links-mini-none";
    none.textContent = w.type;
    mini.append(none);
  }
  card.append(mini);

  const cap = document.createElement("div");
  cap.className = "links-card-cap";
  const props = w.props || {};
  const name = document.createElement("span");
  name.className = "name";
  name.textContent = String(props.title || props.label || props.text || w.type);
  cap.append(name);
  if (x.pageName) {
    const page = document.createElement("span");
    page.className = "page";
    page.textContent = x.pageName;
    cap.append(page);
  }
  card.append(cap);
  card.title = "Показать виджет " + w.id + " на холсте";
  card.addEventListener("click", () => {
    if (x.pageId && panel.activePageId !== x.pageId) {
      switchActivePage(x.pageId);
      renderPageTabs();
      renderAllWidgets();
    }
    setSelection([w.id], w.id);
    renderInspector();
    overlay.remove();
  });
  return card;
}

/** Обзор связей: кубики схемы ↔ виджеты панели, битые ссылки. */
function openLinks() {
  document.querySelector(".links-overlay")?.remove();
  const allCubes = api.getWebCubes ? api.getWebCubes() : [];
  const byKey = new Map();
  allCubes.forEach((c) => { if (!byKey.has(c.key)) byKey.set(c.key, c); });
  const cubes = Array.from(byKey.values());
  const widgets = [];
  Object.values(panel.pages || {}).forEach((page) => {
    (page.widgets || []).forEach((w) => widgets.push({ w, pageId: page.id, pageName: page.name || page.id }));
  });
  (panel.sharedWidgets || []).forEach((w) => widgets.push({ w, pageId: null, pageName: "общие" }));
  // У обычного виджета одна привязка; у toggle-universal — по ключу на каждый items[].
  const linkKeys = (w) => {
    const props = w.props || {};
    if (w.type === "toggle-universal" && Array.isArray(props.items)) {
      const keys = [];
      props.items.forEach((item) => {
        const key = item && typeof item === "object" ? String(item.key || "").trim() : "";
        if (key && !keys.includes(key)) keys.push(key);
      });
      if (keys.length) return keys;
    }
    const one = String(props.targetKey || props.bind || "").trim();
    return one ? [one] : [];
  };
  const linkEntries = [];
  widgets.forEach((x) => { linkKeys(x.w).forEach((key) => linkEntries.push({ x, key })); });
  const linked = widgets.filter((x) => linkKeys(x.w).length > 0);
  const broken = linkEntries.filter((entry) => !byKey.has(entry.key));
  const ok = linkEntries.filter((entry) => byKey.has(entry.key));
  const unbound = widgets.length - linked.length;
  // Кубики без своего названия: на схеме из десяти «Веб-табло» ничего не понять.
  const unnamed = cubes.filter((cube) => !String(cube.title || "").trim());

  const overlay = document.createElement("div");
  overlay.className = "links-overlay";
  const modal = document.createElement("div");
  modal.className = "links-modal";

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  const head = el("div", "links-head");
  head.append(
    el("h2", null, "Связи панели и схемы"),
    el("span", "summary", "Кубиков: " + cubes.length + " · связей: " + ok.length + " · битых: " + broken.length +
      (unnamed.length ? " · без названия: " + unnamed.length : ""))
  );
  const close = el("button", "btn small", "Закрыть");
  close.type = "button";
  close.addEventListener("click", () => overlay.remove());
  head.append(close);
  modal.append(head);

  if (!cubes.length) {
    modal.append(el("div", "links-empty", "В схеме пока нет веб-кубиков. Создайте их в редакторе панели кнопкой «Создать…»."));
  }

  if (unnamed.length) {
    const block = el("div", "links-unnamed");
    block.append(el("div", "links-cube", "Кубики без названия: " + unnamed.length));
    block.append(el("div", null,
      "Пока у кубика нет имени, на схеме непонятно, что это за блок — и в списке «Источник» тоже. " +
      "Откройте кубик в схеме и заполните «Название в схеме»: например «Веб-часы», «Веб-обогрев». " +
      "Ключи: " + unnamed.map((cube) => cube.key).join(", ")));
    modal.append(block);
  }

  cubes.forEach((cube) => {
    const items = ok.filter((entry) => entry.key === cube.key).map((entry) => entry.x);
    const named = String(cube.title || "").trim();
    const row = el("div", "links-row");
    const title = el("div", "links-cube");
    title.append(el("span", null, named || (cube.name || cube.passport || cube.key)));
    if (!named) { title.append(el("span", "links-name-need", "без названия")); }
    title.append(el("span", "links-key", cube.key));
    title.append(el("span", "links-count", items.length + " видж."));
    row.append(title);
    if (!items.length) {
      row.append(el("div", "links-empty", "Не привязан"));
    } else {
      const list = el("div", "links-widgets");
      items.forEach((x) => list.append(widgetCard(x, overlay)));
      row.append(list);
    }
    modal.append(row);
  });

  if (broken.length) {
    const row = el("div", "links-row");
    row.append(el("div", "links-cube", "Битые связи"));
    broken.forEach((entry) => {
      const x = entry.x;
      row.append(el("div", "links-broken", (x.pageName ? x.pageName + " · " : "") + x.w.type + " · " + x.w.id + " → " + entry.key));
    });
    modal.append(row);
  }

  modal.append(el("div", "links-note",
    "Связь хранится в виджете панели. Один кубик может кормить несколько виджетов; " +
    "без привязки: " + unbound + " видж. — выберите блок в «Параметрах»."));
  overlay.append(modal);
  overlay.addEventListener("pointerdown", (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.append(overlay);
}

document.getElementById("btn-links")?.addEventListener("click", openLinks);

// ── Доп. настройки: всплывающее окно поверх холста ────────────────────
// Панели не сдвигаются: окно позиционируется по кнопке и живёт отдельным слоем.
const moreSettingsBtn = document.getElementById("btn-more-settings");
const settingsPop = document.getElementById("settings-pop");

function placeSettingsPop() {
  if (!settingsPop) return;
  const width = settingsPop.offsetWidth || 286;
  const rect = moreSettingsBtn ? moreSettingsBtn.getBoundingClientRect() : null;
  const desiredLeft = rect ? rect.left : window.innerWidth - width - 12;
  const left = Math.max(12, Math.min(desiredLeft, window.innerWidth - width - 12));
  settingsPop.style.left = left + "px";
  settingsPop.style.top = (rect ? rect.bottom + 8 : 8) + "px";
}

function setSettingsOpen(open) {
  if (!settingsPop) return;
  if (open) {
    placeSettingsPop();
    settingsPop.hidden = false;
  } else {
    settingsPop.hidden = true;
  }
  if (moreSettingsBtn) {
    moreSettingsBtn.setAttribute("aria-expanded", open ? "true" : "false");
    moreSettingsBtn.classList.toggle("active", open);
  }
}

// Кнопка «Доп. настройки» теперь в нативной шапке окна: она зовёт этот вход.
window.__hmiToggleMoreSettings = () => setSettingsOpen(settingsPop ? settingsPop.hidden : false);
moreSettingsBtn?.addEventListener("click", (event) => {
  event.stopPropagation();
  setSettingsOpen(settingsPop ? settingsPop.hidden : false);
});
document.getElementById("settings-close")?.addEventListener("click", () => setSettingsOpen(false));
document.addEventListener("pointerdown", (event) => {
  if (!settingsPop || settingsPop.hidden) return;
  if (settingsPop.contains(event.target) || moreSettingsBtn?.contains(event.target)) return;
  setSettingsOpen(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && settingsPop && !settingsPop.hidden) setSettingsOpen(false);
});
window.addEventListener("resize", () => {
  if (settingsPop && !settingsPop.hidden) placeSettingsPop();
});

// Init
ensureValidSettings();
syncSelectionFromPanel();
renderPalette();
renderPageTabs();
syncAppearanceSelect();
applyDeviceMode();
renderAllWidgets();
renderInspector();
initPanelHistory();
applyDirtyBadge(false);
updateHistoryUi();

setupRuntimeListeners();
setNavigateHandler((pageId) => { goToPage(pageId); });
startLive();
const wakeWidgets = () => { if (!document.hidden) refreshLive(true); };
window.addEventListener("focus", wakeWidgets);
window.addEventListener("pageshow", () => setTimeout(wakeWidgets, 120));
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshLive(true); });
initHmiTheme();
initBetaNotice();

// Панель проекта: если в projects-work уже есть panel.json — показываем его,
// если нет — берём имя проекта и раскладываем стартовый шаблон.
api.loadInfo().then(() => renderInspector());
(async () => {
  // Экраны — из справочника Standards\screen_presets.json: сначала пресеты,
  // потом панель, иначе раскладка незнакомого экрана потеряется при чтении.
  await loadScreenPresets();
  if (!panel.mode || !isPreset(panel.mode)) panel.mode = defaultMode();
  renderPresetSelect();
  applyDeviceMode();
  const data = await api.loadPanel();
  if (data && (data.pages || Array.isArray(data.widgets))) {
    loadFromObject(data);
  } else if (data && data.name) {
    panel.name = data.name;
    initPanelHistory();
    applyDirtyBadge(false);
  }
})();
