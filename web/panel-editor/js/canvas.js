/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-FBD-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Холст: отрисовка виджетов активной страницы + общего слоя, сетка, перемещение/своп
import {
  panel, MODES, PRESETS, WIDGET_TYPES, deepClone, savePanel, currentPreset,
  getWidget, findWidgetEverywhere, getLayout, genId, ensureValidSettings, ensureModeLayout,
  getActivePage, getCurrentWidgets, getSharedWidgets, getCanvasHeight
} from "./state.js";
import { isEditMode, sendValuesToWidget, snapValue } from "./runtime.js";
import { applyPreviewTheme } from "./appearance.js";
import { selection, getEffectiveSelection, updateSelectionUI, setSelection, setupMarquee, attachDragHandlers } from "./selection.js";

export const frameMap = new Map();
export const boxMap = new Map();
export const badgeMap = new Map();

let canvasEl, deviceEl, stageEl, centerEl, paletteEl, gridToggle, snapToggle, gridStepInput, editModeToggle;
let ro = null;
let scrollExtentEl = null;
let boundaryEl = null;

// ── Масштаб и панорамирование холста ───────────────────────────────────
// Экран стоит на своём слое: масштаб и сдвиг — его transform. Панорама
// не уводит экран из окна, а масштаб ограничен разумными пределами.
const ZOOM_MIN = 0.2;
const ZOOM_MAX = 3;
// Поля вокруг холста в прокручиваемом редакторе: те же 16 px, что у «Вписать».
const SCROLL_GAP = 16;
const view = { zoom: 1, x: 0, y: 0, fit: true };
let spaceDown = false;
const PALETTE_MIME = "application/x-sia-hmi-widget";

function clampZoom(value) {
  return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, value));
}

function isScrollableCanvas(m = currentPreset()) {
  return !!m && m.noScroll !== true;
}

function syncStageSize() {
  const m = currentPreset();
  const height = getCanvasHeight(m);
  if (stageEl) {
    stageEl.style.width = m.width + "px";
    stageEl.style.height = height + "px";
  }
  if (deviceEl) {
    deviceEl.style.width = m.width + "px";
    deviceEl.style.height = height + "px";
  }
  if (canvasEl) canvasEl.style.height = height + "px";
  const scrollable = isScrollableCanvas(m);
  if (centerEl) {
    centerEl.classList.toggle("is-scrollable", scrollable);
    if (!scrollable) centerEl.scrollTop = 0;
  }
  if (boundaryEl) {
    boundaryEl.hidden = !scrollable;
    if (scrollable) {
      // На 1 px внутрь: иначе у страницы, которая ровно заполняет первый экран,
      // линия совпала бы с внешней рамкой и обрезалась бы overflow устройства.
      boundaryEl.style.top = Math.max(0, m.height - 1) + "px";
      boundaryEl.dataset.size = m.width + "×" + m.height;
    }
  }
}

export function initCanvas(dom) {
  canvasEl = dom.canvas;
  deviceEl = dom.device;
  stageEl = dom.stage || document.getElementById("device-stage");
  centerEl = dom.center || document.querySelector("main.center") || (stageEl ? stageEl.parentElement : deviceEl.parentElement);
  scrollExtentEl = dom.scrollExtent || document.getElementById("stage-scroll-extent");
  boundaryEl = dom.boundary || document.getElementById("viewport-boundary");
  paletteEl = dom.paletteEl;
  gridToggle = dom.gridToggle;
  snapToggle = dom.snapToggle;
  gridStepInput = dom.gridStepInput;
  editModeToggle = dom.editModeToggle;

  selection.boxMap = boxMap;
  selection.updateBoxPosition = updateBoxPosition;
  selection.renderInspector = () => { if (dom.renderInspector) dom.renderInspector(); };
  selection.syncInspectorGeometry = (w) => { if (dom.syncInspectorGeometry) dom.syncInspectorGeometry(w); };

  setupMarquee(canvasEl);

  if (centerEl && typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => { if (view.fit) fitDeviceToViewport(); else applyView(); });
    ro.observe(centerEl);
  }
  window.addEventListener("resize", () => { if (view.fit) fitDeviceToViewport(); else applyView(); });
  setupZoomAndPan();
  setupPaletteDrop();
  initPaletteSearch();
}

export function applySettingsUI() {
  ensureValidSettings();
  const step = panel.settings.gridSize;
  canvasEl.classList.toggle("show-grid", !!panel.settings.grid);
  canvasEl.style.backgroundSize = step + "px " + step + "px";
  canvasEl.classList.toggle("edit-mode", isEditMode());
  if (editModeToggle) editModeToggle.checked = isEditMode();
  if (gridToggle) gridToggle.checked = !!panel.settings.grid;
  if (snapToggle) snapToggle.checked = !!panel.settings.snap;
  if (gridStepInput && document.activeElement !== gridStepInput) gridStepInput.value = String(step);
  // Экран выбирается списком пресетов (renderPresetSelect): здесь только
  // держим выбранное значение в согласии с panel.mode.
  const presetSelect = document.getElementById("preset-select");
  if (presetSelect && panel.mode) presetSelect.value = panel.mode;
  const clearBtn = document.getElementById("btn-clear");
  if (clearBtn) clearBtn.disabled = !isEditMode();
  Array.from(paletteEl.querySelectorAll("button.palette-item")).forEach((b) => { b.disabled = !isEditMode(); });
}

/** Пересчитать положение слоя: масштаб и сдвиг, без выхода экрана из окна. */
export function applyView() {
  if (!stageEl || !deviceEl || !centerEl) return;
  const m = currentPreset();
  const sw = m.width * view.zoom;
  const cw = centerEl.clientWidth || sw;
  const ch = centerEl.clientHeight || (m.height * view.zoom);
  if (isScrollableCanvas(m)) {
    // Вертикаль листается нативно через .center. В «Вписать» масштаб
    // считается по первому экрану пресета, поэтому строка под ним не
    // уменьшает весь холст, а просто открывается прокруткой вниз.
    const sh = getCanvasHeight(m) * view.zoom;
    if (view.fit) {
      view.y = sh + SCROLL_GAP * 2 <= ch
        ? Math.max(SCROLL_GAP, Math.round((ch - sh) / 2))
        : SCROLL_GAP;
    }
    view.x = sw <= cw ? Math.round((cw - sw) / 2) : Math.min(0, Math.max(cw - sw, view.x));
    if (scrollExtentEl) {
      scrollExtentEl.style.height = Math.ceil(SCROLL_GAP + sh + SCROLL_GAP) + "px";
    }
  } else {
    const sh = m.height * view.zoom;
    view.x = sw <= cw ? (cw - sw) / 2 : Math.min(0, Math.max(cw - sw, view.x));
    view.y = sh <= ch ? (ch - sh) / 2 : Math.min(0, Math.max(ch - sh, view.y));
    if (scrollExtentEl) scrollExtentEl.style.height = "0px";
  }
  stageEl.style.transform = "translate(" + view.x + "px, " + view.y + "px) scale(" + view.zoom + ")";
  const label = document.getElementById("zoom-label");
  if (label) label.textContent = Math.round(view.zoom * 100) + "%";
}

/** «Вписать в окно»: первый экран целиком виден; прокручиваемая страница листается вниз. */
export function fitDeviceToViewport() {
  const m = currentPreset();
  syncStageSize();
  let next = 1;
  if (centerEl && centerEl.clientWidth > 20 && centerEl.clientHeight > 20) {
    next = Math.min(
      (centerEl.clientWidth - 32) / m.width,
      (centerEl.clientHeight - 32) / m.height
    );
  }
  view.zoom = clampZoom(next);
  view.fit = true;
  if (centerEl && isScrollableCanvas(m)) centerEl.scrollTop = 0;
  applyView();
}

/** Шаг масштаба кнопками − и +: точка центра области остаётся на месте. */
export function zoomBy(factor) {
  if (!centerEl) {
    view.zoom = clampZoom(view.zoom * factor);
    applyView();
    return;
  }
  zoomAt(centerEl.clientWidth / 2, centerEl.clientHeight / 2, view.zoom * factor);
}

function zoomAt(sx, sy, next) {
  const z = clampZoom(next);
  if (!centerEl) {
    view.zoom = z;
    applyView();
    return;
  }
  // Точка под курсором остаётся на месте: сдвиг пересчитывается вместе с масштабом.
  const px = (sx - view.x) / view.zoom;
  if (isScrollableCanvas()) {
    // В прокручиваемом холсте вертикаль — это scrollTop, а не сдвиг слоя.
    const py = (sy - view.y + centerEl.scrollTop) / view.zoom;
    view.zoom = z;
    view.x = sx - px * z;
    view.fit = false;
    applyView();
    centerEl.scrollTop = Math.max(0, view.y + py * z - sy);
  } else {
    const py = (sy - view.y) / view.zoom;
    view.zoom = z;
    view.x = sx - px * z;
    view.y = sy - py * z;
    view.fit = false;
    applyView();
  }
}

// Точка drop в координатах активного экрана (независимо от zoom/pan).
function dropPointFromEvent(event) {
  if (!canvasEl) return null;
  const rect = canvasEl.getBoundingClientRect();
  const m = currentPreset();
  if (rect.width <= 0 || rect.height <= 0) return null;
  if (event.clientX < rect.left || event.clientX > rect.right
    || event.clientY < rect.top || event.clientY > rect.bottom) return null;
  return {
    x: Math.max(0, Math.min(m.width, (event.clientX - rect.left) / rect.width * m.width)),
    y: Math.max(0, Math.min(getCanvasHeight(m), (event.clientY - rect.top) / rect.height * getCanvasHeight(m)))
  };
}

function setupPaletteDrop() {
  if (!centerEl) return;
  const accepting = (event) => {
    const dt = event.dataTransfer;
    if (!isEditMode() || !dt) return null;
    const types = Array.from(dt.types || []);
    if (!types.includes(PALETTE_MIME)) return null; // только перетаскивание из нашей палитры
    const point = dropPointFromEvent(event);
    if (!point) return null;
    event.preventDefault();
    dt.dropEffect = "copy";
    return point;
  };
  const clear = () => {
    document.body.classList.remove("palette-dragging");
    centerEl.classList.remove("palette-drop-target");
  };
  centerEl.addEventListener("dragover", (event) => {
    const point = accepting(event);
    centerEl.classList.toggle("palette-drop-target", !!point);
  });
  centerEl.addEventListener("dragleave", (event) => {
    if (!event.relatedTarget || !centerEl.contains(event.relatedTarget)) {
      centerEl.classList.remove("palette-drop-target");
    }
  });
  centerEl.addEventListener("drop", (event) => {
    const point = accepting(event);
    clear();
    if (!point) return;
    const type = event.dataTransfer.getData(PALETTE_MIME) || event.dataTransfer.getData("text/plain");
    if (!type || !WIDGET_TYPES[type]) return;
    addWidget(type, point);
  });
  document.addEventListener("dragend", clear);
  window.addEventListener("blur", clear);
}

function setupZoomAndPan() {
  if (!centerEl) return;

  // Ctrl + колесо — масштаб вокруг курсора; обычное колесо страницу не трогает.
  centerEl.addEventListener("wheel", (event) => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    const rect = centerEl.getBoundingClientRect();
    const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
    zoomAt(event.clientX - rect.left, event.clientY - rect.top, view.zoom * factor);
  }, { passive: false });

  // Панорама: средняя кнопка мыши или пробел + левая кнопка.
  let panning = false, panX = 0, panY = 0, panScrollTop = 0, fromX = 0, fromY = 0;

  centerEl.addEventListener("pointerdown", (event) => {
    const wantPan = event.button === 1 || (event.button === 0 && spaceDown);
    if (!wantPan) return;
    event.preventDefault();
    event.stopPropagation();
    panning = true;
    fromX = event.clientX; fromY = event.clientY;
    panX = view.x; panY = view.y;
    panScrollTop = centerEl.scrollTop;
    view.fit = false;
    centerEl.classList.add("panning");
    try { centerEl.setPointerCapture(event.pointerId); } catch (_) {}
  }, true);

  centerEl.addEventListener("pointermove", (event) => {
    if (!panning) return;
    event.preventDefault();
    view.x = panX + (event.clientX - fromX);
    if (isScrollableCanvas()) {
      view.fit = false;
      applyView();
      // Захватили холст и тянем вниз — прокрутка идёт к началу страницы.
      centerEl.scrollTop = Math.max(0, panScrollTop - (event.clientY - fromY));
    } else {
      view.y = panY + (event.clientY - fromY);
      applyView();
    }
  });

  function stopPan(event) {
    if (!panning) return;
    panning = false;
    centerEl.classList.remove("panning");
    try { centerEl.releasePointerCapture(event.pointerId); } catch (_) {}
  }
  centerEl.addEventListener("pointerup", stopPan);
  centerEl.addEventListener("pointercancel", stopPan);
  centerEl.addEventListener("auxclick", (event) => { if (event.button === 1) event.preventDefault(); });

  document.addEventListener("keydown", (event) => {
    if (event.code !== "Space") return;
    const t = event.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    spaceDown = true;
    centerEl.classList.add("pan-ready");
    event.preventDefault();
  });
  document.addEventListener("keyup", (event) => {
    if (event.code !== "Space") return;
    spaceDown = false;
    centerEl.classList.remove("pan-ready");
  });
  window.addEventListener("blur", () => { spaceDown = false; centerEl.classList.remove("pan-ready"); });

  // Двойной клик по пустому месту — вернуть вписанный вид.
  centerEl.addEventListener("dblclick", (event) => {
    if (event.target === centerEl || event.target === stageEl || event.target === deviceEl || event.target === canvasEl) {
      fitDeviceToViewport();
    }
  });
}

export function applyDeviceMode() {
  // Рамка устройства = ровно экран панели: холст чистый, без нижней подсказки.
  syncStageSize();
  applySettingsUI();
  view.fit = true;
  fitDeviceToViewport();
}

// Экран выбирается выпадающим списком: пресетов может быть десять и больше,
// поэтому кнопки в панели не помещаются, а список — помещается всегда.
export function renderPresetSelect() {
  const select = document.getElementById("preset-select");
  if (!select) return;
  select.innerHTML = "";
  PRESETS.forEach((preset) => {
    const option = document.createElement("option");
    option.value = preset.id;
    option.textContent = preset.label + " — " + preset.width + "×" + preset.height;
    select.appendChild(option);
  });
  if (PRESETS.length && !PRESETS.some((p) => p.id === panel.mode)) panel.mode = PRESETS[0].id;
  select.value = panel.mode;
  applySettingsUI();
}

// Старое имя оставлено для тех, кто ещё зовёт кнопки экранов.
export const renderModeButtons = renderPresetSelect;

export function updateBoxPosition(w) {
  const box = boxMap.get(w.id);
  const badge = badgeMap.get(w.id);
  const l = getLayout(w);
  if (box) {
    box.style.left = l.x + "px";
    box.style.top = l.y + "px";
    box.style.width = l.w + "px";
    box.style.height = l.h + "px";
    markOutOfBounds(box, l);
    // Геометрия из инспектора/перетаскивания меняет и высоту всего холста.
    syncStageSize();
    applyView();
  }
  if (badge) badge.textContent = "x:" + l.x + " y:" + l.y;
}

// Виджет, который из файла пришёл за границы экрана, виден сразу:
// предупреждающая рамка вместо молча обрезанного угла.
function markOutOfBounds(box, l) {
  if (!box) return;
  const m = currentPreset();
  // У прокручиваемого экрана нижние виджеты — нормальное содержимое, а не
  // выход за границы. На квадрате 480×480 вертикальный предел по-прежнему жёсткий.
  const height = isScrollableCanvas(m) ? getCanvasHeight(m) : m.height;
  const out = l.x < 0 || l.y < 0 || l.x + l.w > m.width + 0.5 || l.y + l.h > height + 0.5;
  box.classList.toggle("out-of-bounds", out);
  box.title = out
    ? (isScrollableCanvas(m)
      ? "Виджет выходит за границы холста " + m.width + "×" + height
      : "Виджет выходит за границы экрана " + m.width + "×" + m.height)
    : "";
}

// Колесо внутри iframe не всплывает в родительскую страницу. Передаём его
// прокрутке холста, иначе над виджетом страница не листается; Ctrl+колесо
// в этот момент так же масштабирует холст вокруг указателя.
function forwardFrameWheel(iframe, event) {
  if (!centerEl || !isScrollableCanvas()) return;
  if (event.ctrlKey) {
    event.preventDefault();
    const frameRect = iframe.getBoundingClientRect();
    const centerRect = centerEl.getBoundingClientRect();
    const ratio = frameRect.width / Math.max(1, iframe.clientWidth);
    zoomAt(
      frameRect.left - centerRect.left + event.clientX * ratio,
      frameRect.top - centerRect.top + event.clientY * ratio,
      view.zoom * (event.deltaY < 0 ? 1.12 : 1 / 1.12)
    );
    return;
  }
  let dy = event.deltaY;
  if (event.deltaMode === 1) dy *= 16;
  else if (event.deltaMode === 2) dy *= centerEl.clientHeight;
  if (!dy) return;
  event.preventDefault();
  centerEl.scrollTop += dy;
}

function bindFrameWheel(iframe) {
  try {
    const win = iframe.contentWindow;
    if (!win || win.__siaCanvasWheelBound) return;
    win.__siaCanvasWheelBound = true;
    win.addEventListener("wheel", (event) => {
      if (!event.defaultPrevented) forwardFrameWheel(iframe, event);
    }, { passive: false });
  } catch (_) { /* чужой/закрытый кадр не мешает редактору */ }
}

// Виджет внутри iframe может звать scrollIntoView (например, tab_menu
// подводит активную вкладку). В Chromium это способно прокрутить и родителя
// и утянуть весь редактор вверх. Даём элементу прокрутиться внутри кадра,
// но возвращаем позицию холста редактора, которую выбрал человек.
function guardFrameScroll(iframe) {
  try {
    const win = iframe.contentWindow;
    if (!win || win.__siaEditorScrollGuard) return;
    const proto = win.Element && win.Element.prototype;
    if (!proto || typeof proto.scrollIntoView !== "function") return;
    win.__siaEditorScrollGuard = true;
    const nativeScrollIntoView = proto.scrollIntoView;
    proto.scrollIntoView = function () {
      if (!centerEl) return nativeScrollIntoView.apply(this, arguments);
      const savedTop = centerEl.scrollTop;
      const savedLeft = centerEl.scrollLeft;
      try {
        return nativeScrollIntoView.apply(this, arguments);
      } finally {
        if (centerEl.scrollTop !== savedTop) centerEl.scrollTop = savedTop;
        if (centerEl.scrollLeft !== savedLeft) centerEl.scrollLeft = savedLeft;
      }
    };
  } catch (_) { /* без доступа к кадру прокрутка родителя не требуется */ }
}

function mountWidget(w) {
  const typeDef = WIDGET_TYPES[w.type];
  if (!typeDef) return;
  const l = getLayout(w);
  const box = document.createElement("div");
  box.className = "widget-box";
  box.dataset.id = w.id;
  box.style.left = l.x + "px";
  box.style.top = l.y + "px";
  box.style.width = l.w + "px";
  box.style.height = l.h + "px";
  markOutOfBounds(box, l);
  // Кнопка перехода — плавающий слой: она видна поверх остальных виджетов,
  // и слой берётся из параметров панели, а не из порядка в списке.
  if (w.type === "nav_button") {
    const z = Number((w.props || {}).z);
    box.style.zIndex = String(Number.isFinite(z) && z > 0 ? z : 50);
  }

  const params = new URLSearchParams();
  Object.keys(w.props || {}).forEach((k) => {
    const v = w.props[k];
    if (v === undefined || v === null) return;
    params.set(k, typeof v === "boolean" ? (v ? "1" : "0") : String(v));
  });

  const iframe = document.createElement("iframe");
  iframe.setAttribute("allowtransparency", "true");
  iframe.title = w.id;
  // Не показываем кадр с запасной тёмной палитрой, пока в него не загружен
  // hmi-audience.css. Событие load самого виджета этого не гарантирует:
  // таблицу темы мы добавляем уже после него.
  iframe.style.visibility = "hidden";
  // src ставим после frameMap.set и обработчика load: иначе локальный кадр
  // успевает загрузиться раньше, чем появится регистрация, и первое сообщение
  // со значениями (пункты tab_menu, активная страница) теряется.
  iframe.addEventListener("load", () => {
    guardFrameScroll(iframe);
    bindFrameWheel(iframe);
    // Тема содержимого панели — отдельно от темы окна редактора. Ставим её
    // до первого пакета значений, чтобы виджет сразу рисовался в нужной палитре.
    applyPreviewTheme(iframe, () => { iframe.style.visibility = ""; });
    sendValuesToWidget(w, frameMap);
    // Часть виджетов (ползунок, табло) не читает query-параметры и ждёт только
    // сообщение со значениями. Первое сообщение может обогнать регистрацию их
    // обработчика — повторяем его, когда документ кадра точно готов.
    // При холодном старте часть кадров (например, trend_chart) успевает
    // завершить загрузку раньше финальной раскладки и остаётся пустой до
    // первого клика. Несколько повторных пакетов будят такие виджеты без
    // участия оператора: значения и перерисовка приходят сами.
    [250, 900, 1800, 3500].forEach((delay) => {
      setTimeout(() => sendValuesToWidget(w, frameMap), delay);
    });
    // Сообщаем live.js: кадр перезагрузился, дедупликацию первого пакета
    // надо сбросить, иначе виджет остаётся с демо-значениями до смены данных.
    try {
      window.dispatchEvent(new CustomEvent("sia-frame-loaded", { detail: { id: w.id } }));
    } catch (e) {}
  });

  const shield = document.createElement("div");
  shield.className = "drag-shield";
  shield.title = "Перетащите для перемещения (группой, если выделено несколько).";

  const badge = document.createElement("div");
  badge.className = "coords-badge";
  badge.textContent = "x:" + l.x + " y:" + l.y;

  const handleSE = document.createElement("div");
  handleSE.className = "resize-handle se";
  handleSE.title = "Изменить размер";

  box.append(iframe, shield, badge, handleSE);
  canvasEl.appendChild(box);
  frameMap.set(w.id, iframe);
  boxMap.set(w.id, box);
  badgeMap.set(w.id, badge);
  iframe.src = typeDef.dir + "/widget.html?" + params.toString();
  // Первое сообщение сразу после монтирования; load-обработчик повторит его,
  // когда документ кадра будет готов.
  sendValuesToWidget(w, frameMap);

  attachDragHandlers(w, { box, shield });
  attachResizeHandler(w, box, handleSE);
}

function unmountWidget(id) {
  const box = boxMap.get(id);
  if (box && box.parentNode) box.parentNode.removeChild(box);
  frameMap.delete(id); boxMap.delete(id); badgeMap.delete(id);
}

function attachResizeHandler(w, box, handle) {
  let resizing = false, startX = 0, startY = 0, start = null;

  function onMove(e) {
    if (!resizing || !start) return;
    const scale = (canvasEl && canvasEl.clientWidth) ? (canvasEl.getBoundingClientRect().width / canvasEl.clientWidth) : 1;
    const dx = (e.clientX - startX) / scale;
    const dy = (e.clientY - startY) / scale;
    let right = start.x + start.w + dx;
    let bottom = start.y + start.h + dy;
    if (panel.settings.snap) {
      right = snapValue(right);
      bottom = snapValue(bottom);
    }
    let nw = right - start.x;
    let nh = bottom - start.y;
    const canvasW = canvasEl ? canvasEl.clientWidth : currentPreset().width;
    const canvasH = canvasEl ? canvasEl.clientHeight : currentPreset().height;
    const maxW = Math.max(40, canvasW - start.x);
    const maxH = Math.max(30, canvasH - start.y);
    nw = Math.max(40, Math.min(maxW, nw));
    nh = Math.max(30, Math.min(maxH, nh));
    const l = getLayout(w);
    l.w = Math.round(nw);
    l.h = Math.round(nh);
    updateBoxPosition(w);
    if (selection.syncInspectorGeometry) selection.syncInspectorGeometry(w);
  }

  function finish(e) {
    if (!resizing) return;
    resizing = false;
    start = null;
    box.classList.remove("resizing");
    try { handle.releasePointerCapture(e.pointerId); } catch (_) {}
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", finish);
    window.removeEventListener("pointercancel", finish);
    savePanel();
  }

  handle.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (!isEditMode()) return;
    const effective = getEffectiveSelection();
    if (effective.length !== 1 || effective[0] !== w.id) return;
    e.preventDefault();
    e.stopPropagation();
    resizing = true;
    startX = e.clientX; startY = e.clientY;
    const l = getLayout(w);
    start = { x: l.x, y: l.y, w: l.w, h: l.h };
    box.classList.add("resizing");
    try { handle.setPointerCapture(e.pointerId); } catch (_) {}
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  });

  handle.addEventListener("click", (e) => { e.stopPropagation(); });
}

export function renderAllWidgets() {
  const marquee = canvasEl.querySelector(".selection-marquee");
  canvasEl.innerHTML = "";
  if (marquee) canvasEl.appendChild(marquee);
  frameMap.clear(); boxMap.clear(); badgeMap.clear();
  // сначала общий слой, затем виджеты активной страницы
  getCurrentWidgets().forEach(mountWidget);
  if (centerEl) centerEl.scrollTop = 0;
  syncStageSize();
  applyView();
  updateSelectionUI();
}

export function applyModeChange() {
  applyDeviceMode();
  // У панели, собранной под другой экран, раскладки для этого режима может не быть:
  // заводим её копией ближайшей, иначе виджеты прыгают в левый верхний угол.
  getCurrentWidgets().forEach((w) => { ensureModeLayout(w); updateBoxPosition(w); });
  if (selection.syncInspectorGeometry) {
    const sel = getWidget(panel.selectedId);
    if (sel) selection.syncInspectorGeometry(sel);
  }
  // В карточке панели и в размещении подписан режим: после переключения он должен
  // смениться сразу, иначе справа остаётся «планшет», а холст уже квадратный.
  if (selection.renderInspector) selection.renderInspector();
}

export function syncNavigationState(pageId) {
  getCurrentWidgets().forEach((w) => {
    if (w.type !== "tab_menu" && w.type !== "settings_menu") return;
    // Активная страница и список пунктов вычисляются в runtime.sendValuesToWidget
    // из pages[] — в props ничего не пишем, чтобы не было второго источника.
    sendValuesToWidget(w, frameMap);
  });
}

export function addWidget(type, dropPoint) {
  if (!isEditMode()) return;
  const def = WIDGET_TYPES[type];
  const page = getActivePage();
  if (!def || !page) return;
  if (!Array.isArray(page.widgets)) page.widgets = [];

  const id = genId(type);
  const idx = getCurrentWidgets().length;
  const offset = (idx % 6) * 16;
  // Раскладку считаем сразу для каждого режима: новый виджет появляется
  // и на планшете, и на телефоне, и на квадратном экране — по границам своего экрана.
  const layout = {};
  Object.keys(MODES).forEach((mode) => {
    const m = MODES[mode];
    const w = Math.min(def.defaultSize.w, m.width - 24);
    const h = Math.min(def.defaultSize.h, m.height - 90);
    const width = Math.max(40, w);
    const height = Math.max(30, h);
    let x = Math.min(20 + offset, Math.max(0, m.width - width - 20));
    let y = Math.min(20 + offset, Math.max(0, m.height - 58 - 30 - height - 10));
    const activeMode = mode === panel.mode;
    const boundsHeight = activeMode ? getCanvasHeight(m) : m.height;
    if (dropPoint && Number.isFinite(dropPoint.x) && Number.isFinite(dropPoint.y)) {
      // Бросаем центр виджета под курсор; на других пресетах сохраняем ту же
      // относительную точку экрана и всегда зажимаем виджет внутри границ.
      // На прокручиваемом активном холсте можно бросить и ниже первого экрана.
      const source = MODES[panel.mode] || m;
      const fx = Math.max(0, Math.min(1, dropPoint.x / Math.max(1, source.width)));
      if (activeMode) {
        x = snapValue(Math.round(dropPoint.x - width / 2));
        y = snapValue(Math.round(dropPoint.y - height / 2));
      } else {
        const fy = Math.max(0, Math.min(1, dropPoint.y / Math.max(1, getCanvasHeight(source))));
        x = snapValue(Math.round(m.width * fx - width / 2));
        y = snapValue(Math.round(m.height * fy - height / 2));
      }
      x = Math.max(0, Math.min(m.width - width, x));
      y = Math.max(0, Math.min(boundsHeight - height, y));
    }
    layout[mode] = { x, y, w: width, h: height };
  });

  const w = { id, type, props: deepClone(def.defaultProps), layout };
  page.widgets.push(w);
  mountWidget(w);
  syncStageSize();
  applyView();
  setSelection([id], id);
  savePanel();
}

export function removeWidget(id) {
  if (!isEditMode()) return;
  const ids = Array.isArray(id) ? id : [id];
  if (!ids.length) return;
  ids.forEach((wid) => {
    const loc = findWidgetEverywhere(wid);
    if (loc) loc.list.splice(loc.index, 1);
    unmountWidget(wid);
    selection.selectedIds.delete(wid);
  });
  if (!selection.selectedIds.size) {
    const visible = getCurrentWidgets();
    panel.selectedId = visible.length ? visible[visible.length - 1].id : null;
    if (panel.selectedId) selection.selectedIds.add(panel.selectedId);
  } else if (!selection.selectedIds.has(panel.selectedId)) {
    panel.selectedId = Array.from(selection.selectedIds).slice(-1)[0] || null;
  }
  syncStageSize();
  applyView();
  updateSelectionUI();
  selection.renderInspector();
  savePanel();
}

export function duplicateWidget(id) {
  if (!isEditMode()) return;
  const loc = findWidgetEverywhere(id);
  if (!loc) return;
  const nid = genId(loc.widget.type);
  const copy = deepClone(loc.widget);
  copy.id = nid;
  // Копию сдвигаем во всех раскладках, которые у виджета реально есть.
  Object.keys(copy.layout).forEach(m => {
    if (!MODES[m]) return;
    const boundsHeight = m === panel.mode ? getCanvasHeight(MODES[m]) : MODES[m].height;
    copy.layout[m].x = Math.min(copy.layout[m].x + 20, Math.max(0, MODES[m].width - copy.layout[m].w - 10));
    copy.layout[m].y = Math.min(copy.layout[m].y + 20, Math.max(0, boundsHeight - 100));
  });
  loc.list.splice(loc.index + 1, 0, copy);
  mountWidget(copy);
  syncStageSize();
  applyView();
  setSelection([nid], nid);
  savePanel();
}

// ── Палитра: дерево разделов из фактического каталога и метка «Стандарт» ──
// Палитра не хранит список категорий: разделы, подразделы и виджеты приходят
// с сервера (/panel-editor/widgets-tree.json). Дерево строится из фактических
// папок Standards\widgets; здесь только рисуем его — с треугольником,
// счётчиком и вложенностью. При каждом запуске всё СВЁРНУТО: раскрывает
// пользователь вручную, прошлое состояние в localStorage не сохраняем.

const TREE_URL = "/panel-editor/widgets-tree.json";

// Метка «Стандарт»: список виджетов, прошедших приёмку. Источник —
// Standards\widgets\STANDARD.json: программа отдаёт его по своему адресу.
// Маленькие часы в эталон ещё не входят — метки у них нет.
const STANDARD_URL = "/panel-editor/widget-standard.json";
const STANDARD_EXCLUDE = new Set(["segclock_small"]);

let standardWidgets = null;
let paletteTree = null;       // null — ещё грузится; массив — ответ сервера
let paletteTreeFailed = false;
let paletteAddHandler = null;
let paletteRendered = false;

// Ключи раскрытых разделов (путь папки). Только память текущей сессии.
const expandedGroups = new Set();

// Поиск по палитре. Строка запроса и временно свёрнутые результаты поиска
// живут отдельно от expandedGroups, чтобы очистка вернула прежний вид дерева.
let paletteQuery = "";
let searchCollapsedGroups = new Set();
let paletteSearchInput = null;
let paletteSearchButton = null;
let paletteSearchClear = null;
let paletteSearchStatus = null;

// Метаданные widget.json для поиска по описанию/назначению/подсказкам/display.
// Дерево от сервера несёт только id и name, поэтому недостающие поля читаем
// из /panel-editor/widgets/<папка>/widget.json (путь берём из самого дерева).
const paletteWidgetMeta = new Map();      // id → поля widget.json
const paletteWidgetPaths = new Map();     // id → фактическая папка в Standards/widgets
const paletteMetaLoaded = new Set();
const paletteMetaLoading = new Set();
const paletteMetaQueue = [];
let paletteMetaActive = 0;
let paletteSearchRefreshTimer = 0;
const PALETTE_META_CONCURRENCY = 8;

function loadStandardWidgets() {
  fetch(STANDARD_URL, { cache: "no-store" })
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      const list = Array.isArray(data) ? data : (data && Array.isArray(data.widgets) ? data.widgets : []);
      standardWidgets = new Set(list.map(String).filter((id) => !STANDARD_EXCLUDE.has(id)));
      if (paletteRendered) renderPalette(paletteAddHandler);
    })
    .catch(() => { standardWidgets = new Set(); });
}

function loadPaletteTree() {
  fetch(TREE_URL, { cache: "no-store" })
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      paletteTree = data && Array.isArray(data.tree) ? data.tree : [];
      paletteTreeFailed = !paletteTree.length;
      if (paletteRendered) renderPalette(paletteAddHandler);
    })
    .catch(() => {
      paletteTree = [];
      paletteTreeFailed = true;
      if (paletteRendered) renderPalette(paletteAddHandler);
    });
}

loadStandardWidgets();
loadPaletteTree();
// Пользователь может перетасовать папки в Проводнике при открытой HMI.
// При возврате в окно перечитываем фактическое дерево, не сбрасывая панель.
window.addEventListener("focus", () => { if (!document.hidden) loadPaletteTree(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) loadPaletteTree(); });

// Дерево с сервера → дерево только из того, что редактор умеет добавить на холст.
// Счётчики — по фактически доступным виджетам, включая все подразделы.
function paletteNode(node) {
  const children = (Array.isArray(node.children) ? node.children : [])
    .map(paletteNode).filter(Boolean);
  const widgets = (Array.isArray(node.widgets) ? node.widgets : [])
    .map((item) => {
      if (item && typeof item === "object") {
        const id = item.id;
        if (typeof id !== "string" || !id) return null;
        if (typeof item.path === "string" && item.path) paletteWidgetPaths.set(id, item.path);
        rememberPaletteMeta(id, item);
        // Новый виджет, папку которого пользователь сам положил в каталог:
        // делаем минимальный описатель из живого widget.json, чтобы он был
        // виден и добавлялся без правки state.js.
        if (!Object.prototype.hasOwnProperty.call(WIDGET_TYPES, id)) {
          const props = item.params && typeof item.params === "object" && !Array.isArray(item.params) ? item.params : {};
          WIDGET_TYPES[id] = {
            name: String(item.name || id),
            dir: String(item.dir || ("widgets/" + id)),
            defaultSize: { w: 260, h: 140 },
            defaultProps: props,
            schema: []
          };
        }
        return id;
      }
      return typeof item === "string" && Object.prototype.hasOwnProperty.call(WIDGET_TYPES, item) ? item : null;
    })
    .filter(Boolean);
  const count = widgets.length + children.reduce((sum, child) => sum + child.count, 0);
  if (!count) return null;
  const title = String(node.title || node.name || "Раздел");
  const key = String(node.path || title);
  return { title, hint: node.hint ? String(node.hint) : "", key, widgets, children, count };
}

function paletteRoots() {
  if (paletteTree === null) return null; // дерево ещё грузится
  const roots = paletteTree.map(paletteNode).filter(Boolean);
  if (roots.length) return roots;
  // Плоский список — только при сетевой ошибке. Успешный пустой каталог
  // означает, что папок действительно нет: удалённые виджеты не воскрешаем.
  return paletteTreeFailed
    ? [{ title: "Все виджеты", hint: "Дерево каталога недоступно — плоский список", key: "__all__", widgets: Object.keys(WIDGET_TYPES), children: [], count: Object.keys(WIDGET_TYPES).length }]
    : [];
}

function paletteItem(type, onAdd) {
  const def = WIDGET_TYPES[type];
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "palette-item";
  btn.draggable = true;
  const standard = standardWidgets ? standardWidgets.has(type) : false;
  btn.innerHTML = '<span class="name">' + escapeHtml(def.name) + '</span>' +
    '<span class="meta-line">' +
      '<span class="meta">' + escapeHtml(type) + '</span>' +
      (standard ? '<span class="std-badge" title="Прошёл приёмку в стандарте виджетов">Стандарт</span>' : '') +
    '</span>' +
    '<span class="add" title="Перетащите на холст" aria-hidden="true">⠿</span>';
  btn.title = def.name + " — перетащите на холст";
  btn.addEventListener("dragstart", (event) => {
    if (!isEditMode() || !event.dataTransfer) { event.preventDefault(); return; }
    event.dataTransfer.setData(PALETTE_MIME, type);
    event.dataTransfer.setData("text/plain", type);
    event.dataTransfer.effectAllowed = "copy";
    document.body.classList.add("palette-dragging");
  });
  btn.addEventListener("dragend", () => {
    document.body.classList.remove("palette-dragging");
    if (centerEl) centerEl.classList.remove("palette-drop-target");
  });
  // Одиночный клик больше не добавляет виджет. Двойной — запасной способ,
  // как в FBD: поставить в центр активного экрана.
  btn.addEventListener("dblclick", (event) => {
    event.preventDefault();
    if (!isEditMode()) return;
    const m = currentPreset();
    (onAdd || addWidget)(type, { x: m.width / 2, y: m.height / 2 });
  });
  btn.disabled = !isEditMode();
  return btn;
}

// Один узел дерева: шапка-«папка» с треугольником и счётчиком, внутри —
// вложенные подразделы и/или сами виджеты. Во время поиска (searching) ветка
// раскрыта автоматически, а счётчик показывает число найденных виджетов.
function paletteNodeElement(node, depth, onAdd, searching) {
  const open = searching ? !searchCollapsedGroups.has(node.key) : expandedGroups.has(node.key);
  const section = document.createElement("section");
  section.className = "palette-group" + (depth > 0 ? " palette-subgroup" : "") + (open ? " open" : "");
  section.dataset.group = node.key;
  section.dataset.depth = String(depth);

  const head = document.createElement("button");
  head.type = "button";
  head.className = "palette-group-head";
  head.setAttribute("aria-expanded", String(open));
  head.title = node.hint || node.title;
  head.innerHTML = '<span class="group-tw">' + (open ? "\u25BE" : "\u25B8") + '</span>' +
    '<span class="group-name">' + escapeHtml(node.title) + '</span>' +
    '<span class="group-count" title="' + escapeHtml(tr(searching ? "Найдено в разделе" : "Виджетов в разделе")) + '">' + node.count + '</span>';
  head.addEventListener("click", () => {
    const isOpen = section.classList.toggle("open");
    head.setAttribute("aria-expanded", String(isOpen));
    const tw = head.querySelector(".group-tw");
    if (tw) tw.textContent = isOpen ? "\u25BE" : "\u25B8";
    if (searching) {
      if (isOpen) searchCollapsedGroups.delete(node.key);
      else searchCollapsedGroups.add(node.key);
    } else if (isOpen) {
      expandedGroups.add(node.key);
    } else {
      expandedGroups.delete(node.key);
    }
  });
  section.appendChild(head);

  const list = document.createElement("div");
  list.className = "group-list";
  node.children.forEach((child) => list.appendChild(paletteNodeElement(child, depth + 1, onAdd, searching)));
  node.widgets.forEach((type) => list.appendChild(paletteItem(type, onAdd)));
  section.appendChild(list);
  return section;
}

function paletteMessage(text) {
  const note = document.createElement("div");
  note.className = "palette-empty";
  note.textContent = text;
  return note;
}

// ── Поиск виджетов в палитре ──────────────────────────────────────────
// Поле ввода и #palette — разные узлы: при вводе перерисовывается только
// дерево, поэтому фокус и курсор в поле поиска не теряются.

function tr(text) {
  const source = String(text == null ? "" : text);
  try {
    const i18n = window.SiaI18n;
    if (i18n && typeof i18n.t === "function") return i18n.t(source);
  } catch (_) { /* без словаря показываем исходную строку */ }
  return source;
}

// Регистр, ё/е и разделители не должны мешать поиску по id и названиям.
function normalizePaletteSearch(value) {
  let text = String(value == null ? "" : value);
  try { text = text.normalize("NFKD").replace(/[\u0300-\u036f]/g, ""); } catch (_) { /* старый движок */ }
  return text
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[_\-./\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function paletteQueryTokens() {
  const normalized = normalizePaletteSearch(paletteQuery);
  return normalized ? normalized.split(" ") : [];
}

function rememberPaletteMeta(id, item) {
  if (!item || typeof item !== "object") return;
  const keys = ["name", "purpose", "how", "hint", "description", "keywords", "display", "category", "group"];
  const next = Object.assign({}, paletteWidgetMeta.get(id) || {});
  let hasDescriptive = false;
  keys.forEach((key) => {
    if (item[key] == null || item[key] === "") return;
    next[key] = item[key];
    if (key !== "name") hasDescriptive = true;
  });
  if (Object.keys(next).length) paletteWidgetMeta.set(id, next);
  // Обогащённое дерево (если сервер уже отдаёт описания) не требует догрузки.
  if (hasDescriptive) paletteMetaLoaded.add(id);
}

function collectPaletteMetaValues(value, into) {
  if (value == null) return;
  if (Array.isArray(value)) {
    value.forEach((item) => collectPaletteMetaValues(item, into));
  } else if (typeof value === "object") {
    Object.keys(value).forEach((key) => collectPaletteMetaValues(value[key], into));
  } else {
    into.push(String(value));
  }
}

const PALETTE_META_SEARCH_KEYS = [
  "purpose", "how", "hint", "description", "keywords", "display",
  "category", "group", "title", "tags", "aliases", "i18n", "locales", "names", "translations"
];

function paletteWidgetSearchText(type, ancestors) {
  const def = WIDGET_TYPES[type] || {};
  const meta = paletteWidgetMeta.get(type) || {};
  const parts = [type, def.dir || "", paletteWidgetPaths.get(type) || ""];
  if (def.name) {
    parts.push(def.name);
    parts.push(tr(def.name)); // название на текущем языке (если словарь его переводит)
  }
  if (meta.name) {
    parts.push(meta.name);
    parts.push(tr(meta.name));
  }
  PALETTE_META_SEARCH_KEYS.forEach((key) => {
    if (meta[key] != null) collectPaletteMetaValues(meta[key], parts);
  });
  ancestors.forEach((node) => {
    parts.push(node.title, node.hint, node.key);
    parts.push(tr(node.title), tr(node.hint));
  });
  return normalizePaletteSearch(parts.join(" "));
}

function paletteWidgetMatches(type, tokens, ancestors) {
  const haystack = paletteWidgetSearchText(type, ancestors);
  for (let i = 0; i < tokens.length; i += 1) {
    if (haystack.indexOf(tokens[i]) < 0) return false;
  }
  return true;
}

function filterPaletteNode(node, tokens, ancestors) {
  const pathNodes = ancestors.concat(node);
  const widgets = node.widgets.filter((type) => paletteWidgetMatches(type, tokens, pathNodes));
  const children = [];
  let count = widgets.length;
  node.children.forEach((child) => {
    const filtered = filterPaletteNode(child, tokens, pathNodes);
    if (filtered) {
      children.push(filtered);
      count += filtered.count;
    }
  });
  if (!count) return null;
  return { title: node.title, hint: node.hint, key: node.key, widgets, children, count };
}

function filteredPaletteRoots(roots, tokens) {
  return roots.map((node) => filterPaletteNode(node, tokens, [])).filter(Boolean);
}

function collectPaletteWidgetIds(nodes, into) {
  nodes.forEach((node) => {
    node.widgets.forEach((type) => into.push(type));
    collectPaletteWidgetIds(node.children, into);
  });
}

function paletteMetaPending() {
  return paletteMetaLoading.size > 0;
}

function schedulePaletteSearchRefresh() {
  if (!paletteQueryTokens().length || paletteSearchRefreshTimer) return;
  paletteSearchRefreshTimer = setTimeout(() => {
    paletteSearchRefreshTimer = 0;
    if (paletteQueryTokens().length) renderPalette(paletteAddHandler);
  }, 30);
}

function pumpPaletteMetaQueue() {
  while (paletteMetaActive < PALETTE_META_CONCURRENCY && paletteMetaQueue.length) {
    const id = paletteMetaQueue.shift();
    paletteMetaActive += 1;
    const path = paletteWidgetPaths.get(id) || id;
    const url = "/panel-editor/widgets/" + String(path).split("/").map(encodeURIComponent).join("/") + "/widget.json";
    fetch(url, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        const prev = paletteWidgetMeta.get(id) || {};
        if (data && typeof data === "object" && !Array.isArray(data)) {
          paletteWidgetMeta.set(id, Object.assign({}, data, prev));
        } else if (!paletteWidgetMeta.has(id)) {
          paletteWidgetMeta.set(id, {});
        }
      })
      .catch(() => { if (!paletteWidgetMeta.has(id)) paletteWidgetMeta.set(id, {}); })
      .then(() => {
        paletteMetaLoaded.add(id);
        paletteMetaLoading.delete(id);
        paletteMetaActive -= 1;
        schedulePaletteSearchRefresh();
        pumpPaletteMetaQueue();
      });
  }
}

function ensurePaletteMetadata(roots) {
  const ids = [];
  collectPaletteWidgetIds(roots, ids);
  let queued = false;
  ids.forEach((id) => {
    if (paletteMetaLoaded.has(id) || paletteMetaLoading.has(id)) return;
    paletteMetaLoading.add(id);
    paletteMetaQueue.push(id);
    queued = true;
  });
  if (queued) pumpPaletteMetaQueue();
}

function updatePaletteSearchClear() {
  if (paletteSearchClear) paletteSearchClear.hidden = !(paletteSearchInput && paletteSearchInput.value.length > 0);
}

export function focusPaletteSearch(select) {
  if (!paletteSearchInput) return false;
  try { paletteSearchInput.focus({ preventScroll: true }); } catch (_) { paletteSearchInput.focus(); }
  if (select && typeof paletteSearchInput.select === "function") paletteSearchInput.select();
  return true;
}

function clearPaletteSearch(focusInput) {
  const had = (paletteSearchInput && paletteSearchInput.value.length > 0) || paletteQuery.length > 0;
  if (paletteSearchInput) paletteSearchInput.value = "";
  paletteQuery = "";
  searchCollapsedGroups.clear();
  updatePaletteSearchClear();
  if (had) renderPalette(paletteAddHandler);
  if (paletteEl) paletteEl.scrollTop = 0;
  if (focusInput) focusPaletteSearch(true);
}

function onPaletteSearchInput() {
  const next = paletteSearchInput.value || "";
  if (next === paletteQuery) { updatePaletteSearchClear(); return; }
  paletteQuery = next;
  searchCollapsedGroups.clear();
  updatePaletteSearchClear();
  if (paletteEl) paletteEl.scrollTop = 0;
  renderPalette(paletteAddHandler);
}

function initPaletteSearch() {
  paletteSearchInput = document.getElementById("palette-search");
  paletteSearchButton = document.getElementById("palette-search-btn");
  paletteSearchClear = document.getElementById("palette-search-clear");
  paletteSearchStatus = document.getElementById("palette-search-status");
  if (!paletteSearchInput) return;

  paletteSearchInput.addEventListener("input", onPaletteSearchInput);
  paletteSearchInput.addEventListener("keydown", (event) => {
    // Глобальные горячие клавиши (Delete, Ctrl+Z/C, Ctrl+S, пробел-панорама,
    // Escape настроек) не должны срабатывать при наборе в поле поиска.
    event.stopPropagation();
    if (event.key === "Escape" && paletteSearchInput.value.length > 0) {
      event.preventDefault();
      clearPaletteSearch(true);
    }
  });
  paletteSearchInput.addEventListener("keyup", (event) => event.stopPropagation());

  if (paletteSearchButton) {
    paletteSearchButton.addEventListener("click", () => {
      focusPaletteSearch(false);
      const end = paletteSearchInput.value.length;
      try { paletteSearchInput.setSelectionRange(end, end); } catch (_) {}
    });
  }
  if (paletteSearchClear) paletteSearchClear.addEventListener("click", () => clearPaletteSearch(true));

  // Ctrl+F / Cmd+F в фазе захвата: поле поиска виджетов получает приоритет над
  // любыми прежними глобальными обработчиками; в русской раскладке ловим code.
  window.addEventListener("keydown", (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    const key = String(event.key || "").toLowerCase();
    if (key !== "f" && event.code !== "KeyF") return;
    event.preventDefault();
    event.stopPropagation();
    focusPaletteSearch(true);
  }, true);

  updatePaletteSearchClear();
}

export function renderPalette(onAdd) {
  paletteAddHandler = onAdd || null;
  paletteRendered = true;
  if (paletteSearchRefreshTimer) { clearTimeout(paletteSearchRefreshTimer); paletteSearchRefreshTimer = 0; }
  paletteEl.innerHTML = "";

  const tokens = paletteQueryTokens();
  const searching = tokens.length > 0;
  paletteEl.classList.toggle("is-searching", searching);
  updatePaletteSearchClear();
  if (paletteSearchStatus) {
    paletteSearchStatus.hidden = !searching;
    paletteSearchStatus.classList.remove("empty");
    paletteSearchStatus.textContent = "";
  }

  const roots = paletteRoots();
  if (roots === null) {
    paletteEl.appendChild(paletteMessage("Загрузка каталога виджетов…"));
    if (paletteSearchStatus) paletteSearchStatus.hidden = true;
    return;
  }
  if (!roots.length) {
    paletteEl.appendChild(paletteMessage("Каталог виджетов пуст: в Standards\\widgets нет widget.json."));
    if (paletteSearchStatus) paletteSearchStatus.hidden = true;
    return;
  }
  ensurePaletteMetadata(roots);
  if (!searching) {
    roots.forEach((node) => paletteEl.appendChild(paletteNodeElement(node, 0, onAdd, false)));
    return;
  }

  const filtered = filteredPaletteRoots(roots, tokens);
  const total = roots.reduce((sum, node) => sum + node.count, 0);
  const found = filtered.reduce((sum, node) => sum + node.count, 0);

  // Пока описания widget.json догружаются, не показываем ложное «не найдено».
  if (paletteMetaPending()) {
    if (paletteSearchStatus) paletteSearchStatus.hidden = true;
    filtered.forEach((node) => paletteEl.appendChild(paletteNodeElement(node, 0, onAdd, true)));
    if (!found) paletteEl.appendChild(paletteMessage(tr("Загрузка описаний виджетов…")));
    return;
  }

  if (paletteSearchStatus) {
    paletteSearchStatus.hidden = false;
    paletteSearchStatus.textContent = tr("Найдено: " + found + " из " + total);
    paletteSearchStatus.classList.toggle("empty", found === 0);
  }
  if (!found) {
    const empty = document.createElement("div");
    empty.className = "palette-empty-state";
    const title = document.createElement("div");
    title.className = "palette-empty-title";
    title.textContent = tr("Ничего не найдено");
    const hint = document.createElement("div");
    hint.textContent = tr("Попробуйте изменить запрос или очистите поиск.");
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "palette-empty-clear";
    clear.textContent = tr("Очистить поиск");
    clear.addEventListener("click", () => clearPaletteSearch(true));
    empty.append(title, hint, clear);
    paletteEl.appendChild(empty);
    return;
  }
  filtered.forEach((node) => paletteEl.appendChild(paletteNodeElement(node, 0, onAdd, true)));
}

function collectPaletteKeys(nodes, into) {
  nodes.forEach((node) => {
    into.push(node.key);
    collectPaletteKeys(node.children, into);
  });
}

export function setAllPaletteGroups(open) {
  const tokens = paletteQueryTokens();
  if (tokens.length) {
    // Во время поиска кнопки сворачивают/раскрывают только результаты и не
    // трогают запомненное состояние обычного дерева (expandedGroups).
    searchCollapsedGroups.clear();
    if (!open) {
      const roots = paletteRoots();
      if (roots) {
        const keys = [];
        collectPaletteKeys(filteredPaletteRoots(roots, tokens), keys);
        keys.forEach((key) => searchCollapsedGroups.add(key));
      }
    }
    renderPalette(paletteAddHandler);
    return;
  }
  expandedGroups.clear();
  if (open) {
    const roots = paletteRoots();
    if (roots) {
      const keys = [];
      collectPaletteKeys(roots, keys);
      keys.forEach((key) => expandedGroups.add(key));
    }
  }
  renderPalette(paletteAddHandler);
}

function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
