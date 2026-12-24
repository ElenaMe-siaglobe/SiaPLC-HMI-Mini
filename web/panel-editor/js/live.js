/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-FBD-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Живой режим панели: данные HMI-симулятора SiaPLC-AiStudio и команды оператора.
// Редактор — проектирование; выключили «Режим редактирования» — панель живая,
// как старый HMI. Данные и команды идут через /api/hmi/* — тот же контракт,
// что у пульта и у платы.
import { getCurrentWidgets, panel } from "./state.js";
import { frameMap } from "./canvas.js";
import { isEditMode, navigateWidgetAction, setLiveSceneProvider } from "./runtime.js";
import { hmiThemeAppearance } from "./theme.js";
import {
  previewTheme, setPreviewTheme, applyPreviewTheme, PANEL_THEMES
} from "./appearance.js";

const CASE_ID = new URLSearchParams(window.location.search || "").get("case") || "";
const CASE_QUERY = CASE_ID ? "?case=" + encodeURIComponent(CASE_ID) : "";
const STATE_URL = "/api/hmi/state" + CASE_QUERY;
const COMMAND_URL = "/api/hmi/command" + CASE_QUERY;

let ui = null;
let state = null;
let timer = null;
let busy = false;

function val(key) {
  return state && state.values ? state.values[key] : undefined;
}

/**
 * Состояние приходит плоским: temperature, setpoint, heat…
 * Сводим числа и флаги в state.values — по ним и работает поле «Источник».
 */
function normalize(raw) {
  if (!raw || typeof raw !== "object") return { values: {} };
  if (raw.values && typeof raw.values === "object") return raw;
  const values = {};
  Object.keys(raw).forEach((key) => {
    const value = raw[key];
    if (value === null || value === undefined || typeof value === "object") return;
    values[key] = value;
  });
  return Object.assign({}, raw, {
    values,
    log: Array.isArray(raw.log) ? raw.log : [],
    presets: Array.isArray(raw.presets) ? raw.presets : []
  });
}

function tone(value) {
  return value === "ok" || value === "warn" || value === "bad" ? value : "normal";
}

function fmtTime(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
}

function fmtNum(value) {
  if (value == null || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  return Math.abs(number % 1) < 0.000001 ? String(Math.round(number)) : String(number);
}

const lastSent = new Map();

// Перезагрузка iframe виджета сбрасывает дедупликацию: первый пакет мог уйти
// до готовности документа и потеряться, виджет оставался с демо-данными.
window.addEventListener("sia-frame-loaded", (event) => {
  const id = event && event.detail ? event.detail.id : "";
  if (id) lastSent.delete(id);
});

function send(w, values) {
  const frame = frameMap.get(w.id);
  if (!frame || !frame.contentWindow) return;
  // Дедупликация: без неё виджеты (tab_menu и др.) перерисовывают DOM
  // каждый секундный опрос, и около кнопок видна пульсация.
  let payload = null;
  try { payload = JSON.stringify(values); } catch (error) { payload = null; }
  if (payload !== null && lastSent.get(w.id) === payload) return;
  lastSent.set(w.id, payload);
  frame.contentWindow.postMessage({ source: "sia-scene", type: "values", values }, "*");
}

/** Данные HMI для виджета-списка. */
function listValues(w) {
  const embeddedPresets = (ui && ui.presets && ui.presets.items) || [];
  const presets = state && state.presets && state.presets.length ? state.presets : embeddedPresets;
  return {
    kind: w.props.kind || "presets",
    presets: presets,
    log: state.log || [],
    canStop: !!(state.values && state.values.canStop),
    limit: w.props.limit == null ? 0 : Number(w.props.limit)
  };
}

/** Данные HMI для виджета-формы (настройки, WiFi, стенд). */
function formValues(w) {
  return {
    section: w.props.section || "settings",
    ui: ui,
    settings: state.settings || {},
    bench: state.bench || {},
    values: state.values || {}
  };
}

/** Согласованный снимок живых данных и параметров панели для виджета. */
function sceneFor(w) {
  const live = state || {};
  return {
    values: Object.assign({}, w.props || {}, live.values || {}),
    // Чистая карта живых значений: по ней items[].key читаются без коллизии с props.
    liveValues: Object.assign({}, live.values || {}),
    log: live.log || [],
    presets: live.presets || (ui && ui.presets && ui.presets.items) || [],
    queue: live.queue || [],
    settings: live.settings || {},
    bench: live.bench || {},
    ui: Object.assign({}, ui || {}, { appearance: hmiThemeAppearance() })
  };
}

function withScene(payload, w) {
  payload.scene = sceneFor(w);
  return payload;
}

setLiveSceneProvider(sceneFor);

/** Живые значения для обычного виджета по props.bind / props.can. */
function liveProps(w) {
  const p = Object.assign({}, w.props || {});
  p.scene = sceneFor(w);
  p.themeAppearance = hmiThemeAppearance();
  if (w.type === "theme_switch") {
    p.theme = previewTheme();
    p.themes = PANEL_THEMES;
  }
  const bind = String(p.bind || "");

  if (w.type === "action_button") {
    if (p.can) {
      const can = val(p.can);
      if (can !== undefined && can !== null) p.disabled = !can;
    }
    return p;
  }

  if (w.type === "status_lamp") {
    if (bind) p.on = !!val(bind);
    return p;
  }

  if (w.type === "matrix_64x8") {
    const value = bind ? val(bind) : undefined;
    p.text = value == null ? (p.text || "--:--:--") : String(value);
    return p;
  }

  if (w.type === "step_timeline") {
    // Этап — из выбранного источника, иначе из свойства виджета.
    if (bind && val(bind) != null) p.active = val(bind);
    return p;
  }

  if (w.type === "progress_bar") {
    if (bind && val(bind) != null) p.value = val(bind);
    return p;
  }

  if (!bind) return p;

  const value = val(bind);
  // Значение привязки отдаём и под собственным ключом: так его читают
  // виджеты, у которых нет поля value (например, часы).
  p[bind] = value;
  switch (String(p.format || "")) {
    case "time":
      p.value = value == null ? "--:--" : fmtTime(value);
      break;
    case "bool":
      p.on = !!value;
      break;
    case "num":
      p.value = fmtNum(value);
      break;
    default:
      p.value = value == null ? "—" : String(value);
      break;
  }

  if (p.bindHint && val(p.bindHint) != null) p.hint = String(val(p.bindHint));
  if (p.bindTone && val(p.bindTone)) p.tone = tone(val(p.bindTone));

  if (bind === "programName") {
    p.hint = fmtNum(val("programTemp")) + " °C · " + fmtTime(val("programDuration"));
  } else if (bind === "sensorText") {
    p.hint = fmtNum(val("temperature")) + " °C";
  } else if (bind === "wifiText") {
    p.hint = val("ip") || p.hint;
  }

  return p;
}

/** Данные HMI для виджета-таблицы (массив объектов). */
function tableValues(w) {
  const p = w.props || {};
  const source = String(p.source || "bind");
  let rows = [];
  const embeddedPresets = (ui && ui.presets && ui.presets.items) || [];
  if (source === "presets") {
    rows = state && state.presets && state.presets.length ? state.presets : embeddedPresets;
  } else if (source === "queue") {
    rows = state && state.queue && state.queue.length
      ? state.queue
      : embeddedPresets.map((item, index) => Object.assign({ position: index + 1 }, item));
  } else if (source === "log") {
    rows = state && state.log ? state.log : [];
  } else if (p.bind) {
    const current = val(p.bind);
    if (Array.isArray(current)) {
      rows = current;
    } else if (typeof current === "string" && current.length > 0) {
      try {
        const parsed = JSON.parse(current);
        if (Array.isArray(parsed)) rows = parsed;
      } catch (error) {
        rows = [];
      }
    }
  }
  return {
    title: p.title || "",
    columns: p.columns || "",
    limit: p.limit == null ? 0 : Number(p.limit),
    rows
  };
}

function updateChrome() {
  const link = document.getElementById("linkText");
  const hint = document.getElementById("hintBar");
  const bench = document.getElementById("benchBadge");
  const dev = document.querySelector(".brand-dev");

  if (isEditMode()) {
    if (link) link.textContent = "редактор";
    if (hint) hint.textContent = "Режим редактирования: добавляйте виджеты слева, настраивайте справа.";
    if (bench) bench.hidden = true;
  } else {
    const fault = !!val("fault");
    const running = !!val("canStop");
    if (link) {
      link.textContent = fault ? "связь: авария" : running ? "связь: цикл" : "связь: демо";
    }
    if (hint) hint.textContent = val("hint") || "Панель оператора: данные HMI-сервера.";
    if (bench) bench.hidden = !(state && state.bench && state.bench.enabled);
  }

  if (dev && ui && ui.device) dev.textContent = ui.device;
}

function apply() {
  if (!state) return;
  const editing = isEditMode();
  getCurrentWidgets().forEach((w) => {
    if (w.type === "hmi_list") {
      const payload = listValues(w);
      send(w, editing ? payload : withScene(payload, w));
      return;
    }

    if (w.type === "hmi_form") {
      const payload = formValues(w);
      send(w, editing ? payload : withScene(payload, w));
      return;
    }

    if (w.type === "hmi_table") {
      const payload = tableValues(w);
      send(w, editing ? payload : withScene(payload, w));
      return;
    }

    const plain = Object.assign({}, w.props || {}, { themeAppearance: hmiThemeAppearance() });
    if (w.type === "theme_switch") {
      plain.theme = previewTheme();
      plain.themes = PANEL_THEMES;
    }
    send(w, editing ? plain : liveProps(w));
  });
  updateChrome();
}

export function refreshLive(force) {
  // force нужен после загрузки/фокуса окна: дедупликация не должна оставить
  // неразбуженный виджет, если первый пакет потерялся при холодном старте.
  if (force) lastSent.clear();
  apply();
}

/** Перекрасить уже загруженные виджеты после смены темы предпросмотра. */
export function refreshPreviewTheme() {
  frameMap.forEach((frame) => applyPreviewTheme(frame));
  lastSent.clear();
  if (state) apply();
}

async function poll() {
  if (busy) return;
  busy = true;
  try {
    const url = STATE_URL + (STATE_URL.includes("?") ? "&" : "?") + "t=" + Date.now();
    const response = await fetch(url, { cache: "no-store" });
    if (response.ok) {
      state = normalize(await response.json());
      if (state && state.ui) { ui = state.ui; }
      apply();
    }
  } catch (e) {
    // HMI-сервер ещё поднимается или плата недоступна — панель остаётся в редакторе.
  } finally {
    busy = false;
  }
}

export async function startLive() {
  if (!CASE_ID) {
    // Демо-папка без ?case=: проекта нет, HMI-симулятор опрашивать нечего.
    return;
  }
  if (timer) return;
  await poll();
  timer = setInterval(poll, 1000);
}

function widgetBySource(source) {
  if (!source) return null;
  const list = getCurrentWidgets() || [];
  for (const [id, frame] of frameMap.entries()) {
    if (frame && frame.contentWindow === source) {
      return list.find((w) => w.id === id) || null;
    }
  }
  return null;
}

function sendCommand(message, widget) {
  let action = String(message.action || "").trim();
  if (!action) return;
  const payload = Object.assign({}, message.payload && typeof message.payload === "object" ? message.payload : {});
  // Тот же контракт, что в пульте: ключ берётся из поля «Цель» или «Источник».
  // Без этого команда уходила бы без адреса.
  if (widget && (payload.key == null || payload.key === "")) {
    const props = widget.props || {};
    const key = String(props.targetKey || props.bind || "");
    if (key) payload.key = key;
  }
  // Переключатель: плата умеет только «поставь значение», поэтому обратное
  // состояние считаем сами — ровно так же, как это делает пульт.
  if (action === "toggle" || action === "websw_toggle") {
    const key = String(payload.key || "");
    payload.value = key && val(key) ? 0 : 1;
    action = "set";
  }
  if (action === "navigate" && navigateWidgetAction(message, payload)) return;
  // Старый контракт читает payload, плата и selectPreset — поля верхнего уровня.
  // Дублируем payload наверху, не позволяя ему подменить action или вложенный payload.
  const body = Object.assign({}, payload, {
    action,
    payload,
    key: payload.key,
    value: payload.value,
    id: payload.id
  });
  const url = COMMAND_URL;
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  })
    .then((response) => response.json())
    .then((answer) => {
      if (answer && answer.ok) {
        if (answer.state) {
          state = normalize(answer.state);
          apply();
        } else {
          poll();
        }
      } else if (answer && answer.error) {
        const hint = document.getElementById("hintBar");
        if (hint) hint.textContent = answer.error;
      }
    })
    .catch(() => {});
}

window.addEventListener("message", (event) => {
  const message = event.data;
  if (!message || message.source !== "sia-widget") return;
  if (message.type === "ready" && !isEditMode() && state) {
    const widget = widgetBySource(event.source);
    if (widget) {
      lastSent.delete(widget.id);
      apply();
    }
    return;
  }
  // Системный виджет темы: меняем только предпросмотр панели, не окно
  // редактора, не panel.json и не отправляем на плату никаких команд.
  if (message.type === "theme" && !isEditMode()) {
    if (setPreviewTheme(String(message.theme || ""))) refreshPreviewTheme();
    return;
  }
  if (message.type !== "action" || isEditMode()) return;
  sendCommand(message, widgetBySource(event.source));
});
