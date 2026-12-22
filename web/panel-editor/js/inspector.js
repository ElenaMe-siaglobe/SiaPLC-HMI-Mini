/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-FBD-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Правая колонка «Параметры» и отправка postMessage во фреймы
import {
  panel, WIDGET_TYPES, getLayout, getSelected, savePanel, currentPreset,
  getCurrentWidgets, getActivePage, getPages, isPinned, setPinned, getCanvasHeight
} from "./state.js";
import { isEditMode, sendValuesToWidget } from "./runtime.js";
import { getWebCubes, createWebCube } from "./api.js";
import { selection, getEffectiveSelection, setSelection } from "./selection.js";
import { applySettingsUI, frameMap, updateBoxPosition, removeWidget, duplicateWidget, renderAllWidgets } from "./canvas.js";

let inspectorEl;

// Название режима для подписей: «планшет», «смартфон», «квадрат 480».
function modeWord() {
  const preset = currentPreset();
  const label = preset.label || panel.mode;
  return label.toLowerCase();
}

export function initInspector(el) {
  inspectorEl = el;
  selection.syncInspectorGeometry = syncInspectorGeometry;
  selection.renderInspector = renderInspector;
}

function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function createField(id, labelText, inputEl) {
  const wrap = document.createElement("div");
  wrap.className = "field";
  const label = document.createElement("label");
  label.setAttribute("for", id);
  label.textContent = labelText;
  inputEl.id = id;
  wrap.append(label, inputEl);
  return wrap;
}

function parseValue(input, type) {
  if (type === "boolean") return !!input.checked;
  if (type === "number") {
    const raw = input.value;
    if (raw === "" || raw == null) return undefined;
    const n = Number(String(raw).replace(",", "."));
    return Number.isFinite(n) ? n : undefined;
  }
  return input.value;
}

export function syncInspectorGeometry(w) {
  const g = inspectorEl._geom;
  if (!g || g.id !== w.id) return;
  const l = getLayout(w);
  g.xInput.value = l.x; g.yInput.value = l.y; g.wInput.value = l.w; g.hInput.value = l.h;
}

/** Примагнитить виджет к углу рабочей области с отступом сетки. */
function snapWidgetToCorner(w, corner) {
  if (!isEditMode()) return;
  const l = getLayout(w);
  const preset = currentPreset();
  // Отступ — сетка экрана из справочника пресетов (у квадрата 480×480 это 8 px),
  // а не «шаг» панели: угол должен совпадать у всех экранов одного пресета.
  const gap = Math.max(2, Math.round(Number(preset.grid) || 8));
  const maxX = Math.max(0, preset.width - l.w - gap);
  const maxY = Math.max(0, getCanvasHeight(preset) - l.h - gap);
  l.x = (corner === "tr" || corner === "br") ? maxX : gap;
  l.y = (corner === "bl" || corner === "br") ? maxY : gap;
  updateBoxPosition(w);
  syncInspectorGeometry(w);
  savePanel();
}

function updateGeometryFromInspector(w) {
  if (!isEditMode()) return;
  const g = inspectorEl._geom;
  if (!g || g.id !== w.id) return;
  const l = getLayout(w);
  const nx = Number(g.xInput.value), ny = Number(g.yInput.value), nw = Number(g.wInput.value), nh = Number(g.hInput.value);
  if (Number.isFinite(nx)) l.x = Math.max(0, Math.round(nx));
  if (Number.isFinite(ny)) l.y = Math.max(0, Math.round(ny));
  if (Number.isFinite(nw)) l.w = Math.max(40, Math.round(nw));
  if (Number.isFinite(nh)) l.h = Math.max(30, Math.round(nh));
  updateBoxPosition(w);
  savePanel();
}

function updatePropFromInspector(w, field, input) {
  const value = parseValue(input, field.type);
  if (value === undefined) return;
  w.props = w.props || {};
  w.props[field.key] = value;
  sendValuesToWidget(w, frameMap);
  savePanel();
  refreshInspectorNotes();
}

/** Строки состояния пересчитываем после каждой правки: «демо», «нет источника». */
function refreshInspectorNotes() {
  if (typeof inspectorEl._notes === "function") inspectorEl._notes();
}

const ACTION_LABELS = {
  pulse: "Импульс",
  toggle: "Переключить",
  setNumber: "Установить число",
  set: "Установить"
};

const CREATE_LABELS = {
  "hmi.web_button": "Создать Веб-кнопку",
  "hmi.web_switch": "Создать Веб-переключатель",
  "hmi.web_slider": "Создать Веб-слайдер",
  "hmi.web_number": "Создать ввод числа",
  "hmi.web_display": "Создать Веб-табло",
  "hmi.web_indicator": "Создать Веб-индикатор",
  "hmi.web_gauge": "Создать Веб-шкалу",
  "hmi.web_power": "Создать Веб-мощность"
};

function cubeTitle(cube) {
  // Своё имя человека важнее имени типа: иначе три «Веб-табло» не различить.
  const own = String(cube.title || "").trim();
  const label = own || (cube.name || cube.passport || cube.key);
  return (own ? label : label + " — без названия") + " · " + cube.key;
}

/** Правда о том, что виджет делает сейчас: не ошибка, а понятное «почему так». */
function widgetNotes(w) {
  const notes = [];
  const props = w.props || {};
  if (w.type === "segclock_small") {
    const demo = props.demo === true || props.demo === "true" || props.demo === "1" || props.demo === "да";
    if (demo) {
      notes.push({
        text: "Демо-часы: идут сами от запуска панели, схема в этом режиме не участвует. " +
          "Выключите демо, чтобы часы показывали время с платы.",
        level: "info"
      });
    }
    // Про пустой источник уже сказано под списком «Источник» — второй раз не повторяем.
  }
  return notes;
}

function webCubesFor(mode, valueType, actions) {
  const want = valueType || "any";
  const seen = new Set();
  return (getWebCubes() || []).filter((cube) => {
    const role = cube.role || "output";
    const kind = cube.kind || (role === "output" ? "source" : "control");
    if (mode === "source" && kind !== "source") return false;
    if (mode === "target" && kind !== "control") return false;
    const roleOk = mode === "source"
      ? role === "output" || role === "both"
      : role === "input" || role === "both";
    if (!roleOk) return false;
    const type = cube.valueType || "any";
    if (want !== "any" && type !== "any" && type !== want) return false;
    if (mode === "target" && Array.isArray(actions) && actions.length) {
      const allowed = Array.isArray(cube.actions) ? cube.actions : [];
      if (!allowed.some((a) => actions.includes(a))) return false;
    }
    return true;
  }).filter((cube) => {
    if (seen.has(cube.key)) return false;
    seen.add(cube.key);
    return true;
  });
}

function renderPageTarget(w, field) {
  // Страница перехода — из реального списка страниц проекта. Ручная строка
  // в id страницы слишком легко оставляет кнопку без дела.
  const pages = getPages ? getPages() : [];
  const current = String((w.props || {})[field.key] || "");
  const select = document.createElement("select");
  const empty = document.createElement("option");
  empty.value = "";
  empty.textContent = "— не выбрана (кнопка ничего не делает) —";
  select.appendChild(empty);

  let found = false;
  pages.forEach((pg) => {
    const option = document.createElement("option");
    option.value = pg.id;
    option.textContent = pg.name + " · " + pg.id;
    if (pg.id === current) { option.selected = true; found = true; }
    select.appendChild(option);
  });

  if (current && !found) {
    const option = document.createElement("option");
    option.value = current;
    option.textContent = current + " · нет в проекте";
    option.selected = true;
    select.appendChild(option);
  }

  select.addEventListener("change", () => updatePropFromInspector(w, field, select));
  const wrap = createField("f-" + field.key, field.label, select);

  const hint = document.createElement("div");
  hint.className = "hint";
  hint.textContent = pages.length
    ? "Кнопка переводит панель на выбранную страницу. Показывать её в меню не нужно."
    : "В проекте одна страница: добавлять кнопку перехода некуда.";
  wrap.appendChild(hint);
  return wrap;
}

function renderWebSource(w, field) {
  const cubes = webCubesFor("source", field.valueType);
  const current = String((w.props || {})[field.key] || "");
  const select = document.createElement("select");
  const empty = document.createElement("option");
  empty.value = "";
  empty.textContent = "— не привязано —";
  select.appendChild(empty);

  let found = false;
  cubes.forEach((cube) => {
    const option = document.createElement("option");
    option.value = cube.key;
    option.textContent = cubeTitle(cube);
    if (cube.key === current) { option.selected = true; found = true; }
    select.appendChild(option);
  });

  if (current && !found) {
    const option = document.createElement("option");
    option.value = current;
    option.textContent = current + " · нет в схеме";
    option.selected = true;
    select.appendChild(option);
  }

  select.addEventListener("change", () => {
    w.props = w.props || {};
    w.props[field.key] = select.value;
    sendValuesToWidget(w, frameMap);
    savePanel();
  });

  const wrap = createField("f-" + field.key, field.label, select);
  if (!cubes.length) {
    const hint = document.createElement("div");
    hint.className = "hint";
    hint.textContent = "В схеме пока нет подходящих веб-кубиков.";
    wrap.appendChild(hint);
    return wrap;
  }

  // Подсказка под списком: что это за кубик и почему у него должно быть имя.
  const hint = document.createElement("div");
  const refreshHint = () => {
    const cube = cubes.find((item) => item.key === select.value);
    hint.className = "hint";
    if (!cube) {
      // У часов нет демонстрационного значения: без источника они идут от
      // времени компьютера, поэтому общая фраза «демо-значение» тут врёт.
      hint.textContent = w.type === "segclock_small"
        ? "Источник не выбран: часы показывают время компьютера. Выберите кубик времени, чтобы брать его с платы."
        : "Без источника виджет показывает демонстрационное значение. " +
          "Выберите «Источник», чтобы брать данные со схемы.";
      return;
    }
    if (!String(cube.title || "").trim()) {
      hint.className = "hint hint-warn";
      hint.textContent = "У этого кубика нет названия. Дайте ему имя в схеме: " +
        (cube.purpose ? cube.purpose + ". " : "") + "Иначе «" + cube.key + "» ничего не говорит о том, что это.";
      return;
    }
    hint.textContent = cube.title + (cube.purpose ? " — " + cube.purpose : "");
  };
  select.addEventListener("change", refreshHint);
  select.addEventListener("change", refreshInspectorNotes);
  refreshHint();
  wrap.appendChild(hint);
  return wrap;
}

function renderWebControl(w, field) {
  const cubes = webCubesFor("target", field.valueType, field.actions);
  const current = String((w.props || {}).targetKey || (w.props || {}).bind || "");
  w.props = w.props || {};
  if (current) {
    if (!w.props.targetKey) w.props.targetKey = current;
    if (field.both) w.props.bind = current;
  }

  const target = document.createElement("select");
  const empty = document.createElement("option");
  empty.value = "";
  empty.textContent = "— не привязано —";
  target.appendChild(empty);
  cubes.forEach((cube) => {
    const option = document.createElement("option");
    option.value = cube.key;
    option.textContent = cubeTitle(cube);
    if (cube.key === current) option.selected = true;
    target.appendChild(option);
  });
  if (current && !cubes.some((c) => c.key === current)) {
    const option = document.createElement("option");
    option.value = current;
    option.textContent = current + " · нет в схеме";
    option.selected = true;
    target.appendChild(option);
  }

  const action = document.createElement("select");
  const actionWrap = document.createElement("div");
  actionWrap.className = "field";
  const actionLabel = document.createElement("label");
  actionLabel.textContent = "Действие";
  actionWrap.append(actionLabel, action);

  const status = document.createElement("div");
  status.className = "hint";

  function actionsFor(key) {
    const cube = cubes.find((c) => c.key === key);
    if (!cube) return [];
    const list = Array.isArray(cube.actions) ? cube.actions : [];
    return list.filter((a) => !field.actions || field.actions.includes(a));
  }

  function paintActions() {
    if (field.bindOnly) return;
    const list = actionsFor(target.value);
    action.innerHTML = "";
    if (!list.length) {
      action.disabled = true;
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "— выберите кубик —";
      action.appendChild(option);
      return;
    }
    action.disabled = false;
    list.forEach((name) => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = ACTION_LABELS[name] || name;
      if (name === w.props.action) option.selected = true;
      action.appendChild(option);
    });
    if (!list.includes(w.props.action)) {
      w.props.action = list[0];
      action.value = list[0];
    }
  }

  target.addEventListener("change", () => {
    w.props.targetKey = target.value;
    if (field.both) w.props.bind = target.value;
    if (!field.bindOnly) {
      const list = actionsFor(target.value);
      if (!list.includes(w.props.action)) {
        const cube = cubes.find((c) => c.key === target.value);
        w.props.action = cube && cube.defaultAction ? cube.defaultAction : (list[0] || "");
      }
    }
    sendValuesToWidget(w, frameMap);
    savePanel();
    renderInspector();
  });

  action.addEventListener("change", () => {
    w.props.action = action.value;
    sendValuesToWidget(w, frameMap);
    savePanel();
  });

  paintActions();
  const selected = cubes.find((c) => c.key === target.value);
  status.textContent = selected ? "Привязано: " + cubeTitle(selected) : "Не привязано";
  if (!cubes.length) status.textContent = "В схеме пока нет подходящих веб-кубиков.";

  const wrap = createField("f-" + field.key, field.label, target);
  if (!field.bindOnly) wrap.appendChild(actionWrap);
  wrap.appendChild(status);

  const createRow = document.createElement("div");
  createRow.className = "actions-row";
  (field.create || []).forEach((passportId) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn small";
    btn.textContent = CREATE_LABELS[passportId] || "Создать кубик";
    btn.title = "Добавить кубик в схему и сразу привязать его";
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      try {
        const created = await createWebCube(passportId);
        w.props = w.props || {};
        w.props.targetKey = created.key;
        if (field.both) w.props.bind = created.key;
        const cube = (getWebCubes() || []).find((c) => c.key === created.key);
        w.props.action = cube && cube.defaultAction
          ? cube.defaultAction
          : ((field.actions && field.actions[0]) || "");
        sendValuesToWidget(w, frameMap);
        savePanel();
        renderInspector();
      } catch (e) {
        status.textContent = "Не удалось создать: " + e.message;
      } finally {
        btn.disabled = false;
      }
    });
    createRow.appendChild(btn);
  });
  if (createRow.children.length) {
    const note = document.createElement("div");
    note.className = "hint";
    note.textContent = "Кубик добавится в схему без проводов — подключите его в редакторе схемы.";
    wrap.appendChild(createRow);
    wrap.appendChild(note);
  }
  return wrap;
}

export function renderInspector() {
  const effective = getEffectiveSelection();
  const w = getSelected();
  inspectorEl.innerHTML = "";
  const h2 = document.createElement("h2"); h2.textContent = "Параметры"; inspectorEl.appendChild(h2);

  // Настройки панели
  const panelBlock = document.createElement("div"); panelBlock.className = "panel-block";
  const pbt = document.createElement("h3"); pbt.textContent = "Панель"; panelBlock.appendChild(pbt);
  const nameInput = document.createElement("input"); nameInput.type = "text"; nameInput.value = panel.name || "";
  nameInput.placeholder = "Название панели";
  nameInput.addEventListener("input", () => {
    panel.name = nameInput.value || "Панель оператора";
    savePanel();
  });
  panelBlock.appendChild(createField("f-panel-name", "Название", nameInput));

  const activePage = getActivePage();
  const modeInfo = document.createElement("div"); modeInfo.className = "note";
  modeInfo.textContent = "Страница: " + (activePage ? activePage.name : "—") +
    " · Виджетов: " + getCurrentWidgets().length +
    " · Режим: " + modeWord() +
    (effective.length > 1 ? " · Выделено: " + effective.length : "");
  panelBlock.appendChild(modeInfo);
  inspectorEl.appendChild(panelBlock);

  if (effective.length === 0) {
    const sub = document.createElement("p"); sub.className = "sub"; sub.textContent = "Выберите виджет на холсте";
    const empty = document.createElement("div"); empty.className = "empty";
    empty.textContent = isEditMode()
      ? "Ничего не выбрано. Добавьте виджет слева, нажмите на виджет или выделите несколько рамкой на холсте (Ctrl/Shift+клик — добавить/убрать из выделения)."
      : "Режим редактирования выключен. Включите тумблер «Режим редактирования» сверху, чтобы добавлять, перемещать или удалять виджеты.";
    inspectorEl.append(sub, empty);
    inspectorEl._geom = null;
    return;
  }

  if (effective.length > 1) {
    const sub = document.createElement("p"); sub.className = "sub";
    sub.textContent = "Выделено элементов: " + effective.length;
    inspectorEl.appendChild(sub);

    if (isEditMode()) {
      const actions = document.createElement("div"); actions.className = "actions-row";
      const del = document.createElement("button"); del.type = "button"; del.className = "btn danger"; del.textContent = "Удалить выбранные";
      del.addEventListener("click", () => { if (confirm("Удалить выбранные виджеты (" + effective.length + ")?")) removeWidget(effective.slice()); });
      actions.append(del);
      inspectorEl.appendChild(actions);
    }

    const info = document.createElement("div"); info.className = "panel-block";
    const it = document.createElement("h3"); it.textContent = "Групповое выделение"; info.appendChild(it);
    const list = document.createElement("div"); list.className = "note";
    list.textContent = isEditMode()
      ? "Перетащите любой из выделенных виджетов, чтобы переместить группу целиком. Параметры и точные координаты редактируются при выделении одного виджета."
      : "Включите «Режим редактирования», чтобы перемещать, добавлять или удалять виджеты.";
    info.appendChild(list);
    inspectorEl.appendChild(info);
    inspectorEl._geom = null;
    return;
  }

  const typeDef = WIDGET_TYPES[w.type] || { name: w.type, schema: [] };
  const l = getLayout(w);
  const sub = document.createElement("p"); sub.className = "sub";
  sub.textContent = typeDef.name + " · " + w.id + " · режим: " + modeWord();
  inspectorEl.appendChild(sub);

  if (isEditMode()) {
    const actions = document.createElement("div"); actions.className = "actions-row";
    const dup = document.createElement("button"); dup.type = "button"; dup.className = "btn"; dup.textContent = "Дублировать";
    dup.addEventListener("click", () => duplicateWidget(w.id));
    const del = document.createElement("button"); del.type = "button"; del.className = "btn danger"; del.textContent = "Удалить";
    del.addEventListener("click", () => { if (confirm("Удалить виджет «" + w.id + "»?")) removeWidget(w.id); });
    actions.append(dup, del);
    inspectorEl.appendChild(actions);

    const pinWrap = document.createElement("label"); pinWrap.className = "check";
    const pin = document.createElement("input");
    pin.type = "checkbox";
    pin.checked = isPinned(w.id);
    pin.disabled = !isEditMode();
    pin.title = "Виджет будет отображаться на всех страницах панели";
    pin.addEventListener("change", () => {
      if (!isEditMode()) return;
      setPinned(w.id, pin.checked);
      renderAllWidgets();
      setSelection([w.id], w.id);
      savePanel(true);
    });
    pinWrap.append(pin, document.createTextNode(" Закрепить на всех страницах"));
    inspectorEl.appendChild(pinWrap);
  }

  const geom = document.createElement("div"); geom.className = "panel-block";
  const gt = document.createElement("h3"); gt.textContent = "Размещение (" + modeWord() + ")"; geom.appendChild(gt);

  const idInput = document.createElement("input"); idInput.type = "text"; idInput.value = w.id; idInput.disabled = true;
  geom.appendChild(createField("f-id", "ID", idInput));

  const rowXY = document.createElement("div"); rowXY.className = "row2";
  const xInput = document.createElement("input"); xInput.type = "number"; xInput.step = "1"; xInput.value = l.x; xInput.disabled = !isEditMode();
  const yInput = document.createElement("input"); yInput.type = "number"; yInput.step = "1"; yInput.value = l.y; yInput.disabled = !isEditMode();
  xInput.addEventListener("input", () => updateGeometryFromInspector(w));
  yInput.addEventListener("input", () => updateGeometryFromInspector(w));
  rowXY.append(createField("f-x", "X, px", xInput), createField("f-y", "Y, px", yInput));
  geom.appendChild(rowXY);

  const rowWH = document.createElement("div"); rowWH.className = "row2";
  const wInput = document.createElement("input"); wInput.type = "number"; wInput.step = "1"; wInput.min = "40"; wInput.value = l.w; wInput.disabled = !isEditMode();
  const hInput = document.createElement("input"); hInput.type = "number"; hInput.step = "1"; hInput.min = "30"; hInput.value = l.h; hInput.disabled = !isEditMode();
  wInput.addEventListener("input", () => updateGeometryFromInspector(w));
  hInput.addEventListener("input", () => updateGeometryFromInspector(w));
  rowWH.append(createField("f-w", "Ширина, px", wInput), createField("f-h", "Высота, px", hInput));
  geom.appendChild(rowWH);

  // Примагничивание к углам: один клик ставит виджет в угол с отступом сетки.
  const snapRow = document.createElement("div"); snapRow.className = "corner-row";
  [
    { key: "tl", glyph: "↖", label: "Примагнитить к верхнему левому углу" },
    { key: "tr", glyph: "↗", label: "Примагнитить к верхнему правому углу" },
    { key: "bl", glyph: "↙", label: "Примагнитить к нижнему левому углу" },
    { key: "br", glyph: "↘", label: "Примагнитить к нижнему правому углу" }
  ].forEach((corner) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn corner-btn";
    button.textContent = corner.glyph;
    button.title = corner.label;
    button.setAttribute("aria-label", corner.label);
    button.disabled = !isEditMode();
    button.addEventListener("click", () => snapWidgetToCorner(w, corner.key));
    snapRow.appendChild(button);
  });
  geom.appendChild(snapRow);
  inspectorEl.appendChild(geom);

  const propsPanel = document.createElement("div"); propsPanel.className = "panel-block";
  const pt = document.createElement("h3"); pt.textContent = "Параметры виджета"; propsPanel.appendChild(pt);

  if (!typeDef.schema || !typeDef.schema.length) {
    const empty = document.createElement("div"); empty.className = "empty"; empty.textContent = "Нет настраиваемых параметров."; propsPanel.appendChild(empty);
  } else {
    typeDef.schema.forEach((field) => {
      const current = (w.props || {})[field.key];
      if (field.type === "boolean") {
        const wrap = document.createElement("label"); wrap.className = "check";
        const input = document.createElement("input"); input.type = "checkbox"; input.checked = !!current;
        input.addEventListener("change", () => updatePropFromInspector(w, field, input));
        wrap.append(input, document.createTextNode(field.label));
        propsPanel.appendChild(wrap);
      } else if (field.type === "select") {
        const select = document.createElement("select");
        (field.options || []).forEach((opt) => {
          const o = document.createElement("option"); o.value = String(opt.value); o.textContent = opt.label || String(opt.value);
          if (String(current) === String(opt.value)) o.selected = true;
          select.appendChild(o);
        });
        select.addEventListener("change", () => updatePropFromInspector(w, field, select));
        propsPanel.appendChild(createField("f-" + field.key, field.label, select));
      } else if (field.type === "webSource") {
        propsPanel.appendChild(renderWebSource(w, field));
      } else if (field.type === "webControl") {
        propsPanel.appendChild(renderWebControl(w, field));
      } else if (field.type === "page") {
        propsPanel.appendChild(renderPageTarget(w, field));
      } else {
        const input = document.createElement("input");
        input.type = field.type === "number" ? "number" : "text";
        if (field.step != null) input.step = String(field.step);
        if (field.min != null) input.min = String(field.min);
        if (field.max != null) input.max = String(field.max);
        input.value = current == null ? "" : current;
        input.addEventListener("input", () => updatePropFromInspector(w, field, input));
        propsPanel.appendChild(createField("f-" + field.key, field.label, input));
      }
    });

    // Состояние виджета словами — внизу параметров, чтобы не спорить с полями.
    const notesBox = document.createElement("div");
    notesBox.className = "w-notes";
    propsPanel.appendChild(notesBox);
    inspectorEl._notes = () => {
      notesBox.innerHTML = "";
      widgetNotes(w).forEach((item) => {
        const box = document.createElement("div");
        box.className = "w-note" + (item.level === "warn" ? " warn" : "");
        box.textContent = item.text;
        notesBox.appendChild(box);
      });
    };
    inspectorEl._notes();
  }
  inspectorEl.appendChild(propsPanel);

  const note = document.createElement("div"); note.className = "note";
  note.textContent = isEditMode()
    ? "Позиция сохраняется отдельно для планшета и смартфона. Виджеты добавляются на активную страницу; закреплённые виджеты видны на всех страницах. Несколько виджетов можно выделить рамкой или Ctrl/Shift+клик и перетащить группой. Для изменения размера потяните за угол выделенного виджета."
    : "Режим редактирования выключен. Позиция и параметры просмотра доступны, изменение компоновки отключено.";
  inspectorEl.appendChild(note);

  inspectorEl._geom = { xInput, yInput, wInput, hInput, id: w.id };
}
