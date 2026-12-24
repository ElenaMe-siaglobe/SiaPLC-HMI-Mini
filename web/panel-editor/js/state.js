/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-FBD-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Состояние проекта (sia-panel/2): страницы + общий слой виджетов
const CASE_ID = (new URLSearchParams(window.location.search || "").get("case") || "demo").trim();
import { WIDGET_TYPES_EXTRA } from "./widget-extra.js";
export const STORAGE_KEY = "sia_panel_editor_v1:" + CASE_ID;
export const FORMAT = "sia-panel/2";
export const PANEL_THEMES = [
  { id: "luma-1", label: "LUMA-1" },
  { id: "vectra-9", label: "VECTRA-9" },
  { id: "kiber-7", label: "KIBER-7" },
  { id: "qubit-11", label: "QUBIT-11" }
];
export const DEFAULT_PANEL_THEME = "qubit-11";
export function isPanelTheme(id) { return PANEL_THEMES.some((theme) => theme.id === id); }

// ── Экраны устройства ────────────────────────────────────────────────────
// Размеры экранов — данные, а не константы кода: справочник лежит в
// Standards\screen_presets.json. Редактор, пульт HMI и Веб-шапка берут
// пресеты оттуда; здесь только резерв на случай, если файл не отдался.
export const PRESET_URL = "screen-presets.json";

const FALLBACK_PRESETS = [
  { id: "tablet", label: "Планшет", width: 1024, height: 700, grid: 10, fit: true },
  { id: "phone", label: "Смартфон", width: 390, height: 844, grid: 10, fit: false },
  // Квадрат — настенная панель с экраном 480×480: раскладка своя,
  // уменьшенная планшетная в квадрат не влезает.
  { id: "square", label: "Квадрат 480×480", width: 480, height: 480, grid: 8, fit: true, noScroll: true }
];

export const MODES = {};
export let PRESETS = [];

function normalizePreset(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  const width = Math.round(Number(raw.width));
  const height = Math.round(Number(raw.height));
  if (!id || !(width > 0) || !(height > 0)) return null;
  const grid = Math.round(Number(raw.grid));
  return {
    id: id,
    label: (typeof raw.label === "string" && raw.label) ? raw.label : id,
    width: width,
    height: height,
    grid: (grid > 0) ? grid : 10,
    fit: raw.fit !== false,
    noScroll: raw.noScroll === true,
    note: typeof raw.note === "string" ? raw.note : ""
  };
}

// Список пресетов → MODES. Один и тот же объект MODES живёт всё время жизни
// страницы: потребители держат ссылку, а содержимое меняется при загрузке.
export function applyPresets(list) {
  const clean = [];
  (Array.isArray(list) ? list : []).forEach((raw) => {
    const preset = normalizePreset(raw);
    if (!preset || clean.some((p) => p.id === preset.id)) return;
    clean.push(preset);
  });
  if (!clean.length) return PRESETS;
  PRESETS = clean;
  Object.keys(MODES).forEach((key) => { delete MODES[key]; });
  clean.forEach((preset) => { MODES[preset.id] = preset; });
  return PRESETS;
}

applyPresets(FALLBACK_PRESETS);

export function isPreset(id) { return Object.prototype.hasOwnProperty.call(MODES, id); }

export function presetIds() { return PRESETS.map((preset) => preset.id); }

export function defaultMode() { return PRESETS.length ? PRESETS[0].id : "tablet"; }

// Текущий экран панели: даже если в панели записан неизвестный id (старая
// сборка, чужой проект), редактор показывает первый пресет, а не пустоту.
export function currentPreset() {
  return MODES[panel.mode] || PRESETS[0] || { id: panel.mode, label: panel.mode, width: 1024, height: 700, grid: 10, fit: true };
}

export function loadScreenPresets() {
  return fetch(PRESET_URL, { cache: "no-store" })
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      if (data && Array.isArray(data.presets)) applyPresets(data.presets);
      return PRESETS;
    })
    .catch(() => PRESETS);
}

export const WIDGET_TYPES = {
  segclock_small: {
    name: "7 сег Часы",
    dir: "widgets/segclock_small",
    defaultSize: { w: 340, h: 120 },
    defaultProps: { type: "segclock", format: "HH:MM:SS", seconds: "auto", seconds_small: true, demo: false, blink: true, size: 150, color: "#ffd166", bind: "" },
    schema: [
      // Время берётся только из выбранного источника — так же, как у остальных
      // показателей. Скрытой привязки к ключу «time» больше нет.
      { key: "bind", label: "Источник", type: "webSource", valueType: "any" },
      // Демо — для сборки панели: часы идут сами, схема в этом режиме не участвует.
      { key: "demo", label: "Демо-часы (без схемы)", type: "boolean" },
      // Секунды: auto — как записано в старом формате, да/нет — прямой выбор.
      // Отдельного поля «Формат» нет: два поля про одно и то же только путают.
      { key: "seconds", label: "Показывать секунды", type: "select", options: [
        { value: "auto", label: "Как в формате" },
        { value: "yes", label: "Да" },
        { value: "no", label: "Нет" }
      ] },
      { key: "seconds_small", label: "Секунды мелкие", type: "boolean" },
      { key: "blink", label: "Мигают точки", type: "boolean" },
      { key: "size", label: "Размер цифры", type: "number", min: 24, max: 240, step: 1 },
      { key: "color", label: "Цвет цифр", type: "text" }
    ]
  },
  matrix_64x8: {
    name: "Матрица 64×8",
    dir: "widgets/matrix_64x8",
    defaultSize: { w: 720, h: 150 },
    defaultProps: { title: "ЧАСЫ NTP", bind: "", text: "--:--:--" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "any" }
    ]
  },
  matrix_probe_settings: {
    name: "Настройки теста MAX7219",
    dir: "widgets/matrix_probe_settings",
    defaultSize: { w: 720, h: 330 },
    defaultProps: { title: "ТЕСТ MAX7219", hint: "Меняйте раскладку и узор — матрица на плате обновится сразу.", bind: "matrix_probe" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "hint", label: "Подсказка", type: "text" },
      { key: "bind", label: "Ключ настроек", type: "text" }
    ]
  },
  temperature_big: {
    name: "Температура (крупно)",
    dir: "widgets/temperature_big",
    defaultSize: { w: 200, h: 92 },
    defaultProps: { title: "ТЕМПЕРАТУРА", value: 24.5, unit: "°C", decimals: 1, warnHigh: 125, alarmHigh: 140, card: true },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "real" },
      { key: "unit", label: "Единица", type: "text" },
      { key: "decimals", label: "Знаков после запятой", type: "number", min: 0, max: 3, step: 1 },
      { key: "warnHigh", label: "Порог предупреждения", type: "number", step: 1 },
      { key: "alarmHigh", label: "Порог аварии", type: "number", step: 1 },
      { key: "card", label: "Карточка", type: "boolean" }
    ]
  },
  status_lamp: {
    name: "Лампа состояния",
    dir: "widgets/status_lamp",
    defaultSize: { w: 170, h: 80 },
    defaultProps: { title: "Состояние", on: false, colorOn: "#34d399", colorOff: "#334155" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "bool" },
      { key: "colorOn", label: "Цвет (вкл)", type: "text" },
      { key: "colorOff", label: "Цвет (выкл)", type: "text" }
    ]
  },
  value_meter: {
    name: "Шкала значения",
    dir: "widgets/value_meter",
    defaultSize: { w: 230, h: 96 },
    defaultProps: { title: "Давление", value: 42, unit: "%", min: 0, max: 100, decimals: 0 },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "real" },
      { key: "unit", label: "Единица", type: "text" },
      { key: "min", label: "Минимум", type: "number", step: 1 },
      { key: "max", label: "Максимум", type: "number", step: 1 },
      { key: "decimals", label: "Знаков после запятой", type: "number", min: 0, max: 3, step: 1 }
    ]
  },
  peak_meter: {
    name: "Индикатор пиков",
    dir: "widgets/peak_meter",
    defaultSize: { w: 300, h: 110 },
    defaultProps: { title: "МОЩНОСТЬ", value: 42, unit: "%", min: 0, max: 100, decimals: 0, warnHigh: 70, alarmHigh: 90, holdMs: 1800, decay: 0.7, showPeakFrom: 0 },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "real" },
      { key: "unit", label: "Единица", type: "text" },
      { key: "min", label: "Минимум", type: "number", step: 1 },
      { key: "max", label: "Максимум", type: "number", step: 1 },
      { key: "decimals", label: "Знаков после запятой", type: "number", min: 0, max: 3, step: 1 },
      { key: "warnHigh", label: "Жёлтая зона с, %", type: "number", min: 1, max: 99, step: 1 },
      { key: "alarmHigh", label: "Красная зона с, %", type: "number", min: 2, max: 100, step: 1 },
      { key: "holdMs", label: "Держать пик, мс", type: "number", min: 0, max: 10000, step: 100 },
      { key: "decay", label: "Спад пика, %/такт", type: "number", min: 0.1, max: 5, step: 0.1 }
    ]
  },
  info_value: {
    name: "Инфо-значение",
    dir: "widgets/info_value",
    defaultSize: { w: 150, h: 70 },
    defaultProps: { label: "Параметр", value: "--", unit: "", hint: "", tone: "normal", padding: 6, paddingLeft: 6, sensitive: false },
    schema: [
      { key: "label", label: "Метка", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "any" },
      { key: "unit", label: "Единица", type: "text" },
      { key: "hint", label: "Подсказка", type: "text" },
      { key: "tone", label: "Тон", type: "select", options: [
        { value: "normal", label: "Обычный" },
        { value: "accent", label: "Акцент" },
        { value: "ok", label: "OK (зелёный)" },
        { value: "warn", label: "Предупреждение" },
        { value: "bad", label: "Ошибка" }
      ] },
      { key: "padding", label: "Внутр. отступ (px)", type: "number", min: 0, max: 20, step: 1 },
      { key: "paddingLeft", label: "Отступ слева (px)", type: "number", min: 0, max: 40, step: 1 },
      { key: "sensitive", label: "Скрывать в режиме скриншота", type: "boolean" }
    ]
  },
  firmware_version: {
    name: "Версия прошивки",
    dir: "widgets/firmware_version",
    defaultSize: { w: 660, h: 78 },
    defaultProps: { title: "Версия прошивки" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" }
    ]
  },
  json_view: {
    name: "JSON проекта",
    dir: "widgets/json_view",
    defaultSize: { w: 992, h: 520 },
    defaultProps: { title: "JSON проекта" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" }
    ]
  },  web_header: {
    name: "Веб-шапка",
    dir: "widgets/web_header",
    defaultSize: { w: 720, h: 56 },
    defaultProps: { title: "Пульт", status: "", alarm: false, showClock: true, showModes: true, showSim: true, bind: "" },
    schema: [
      { key: "title", label: "Заголовок экрана", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "any" },
      { key: "status", label: "Статус (текст)", type: "text" },
      { key: "alarm", label: "Тревога", type: "boolean" },
      { key: "showClock", label: "Часы", type: "boolean" },
      { key: "showModes", label: "Переключатель вида", type: "boolean" },
      { key: "showSim", label: "Кнопка «Симуляция»", type: "boolean" }
    ]
  },
  theme_switch: {
    name: "Тема оформления",
    dir: "widgets/theme_switch",
    defaultSize: { w: 360, h: 150 },
    defaultProps: { title: "Тема оформления" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" }
    ]
  },
  step_timeline: {
    name: "Шкала этапов",
    dir: "widgets/step_timeline",
    defaultSize: { w: 520, h: 76 },
    defaultProps: { steps: "Ожидание|Нагрев|Работа|Готово", active: "Ожидание", fault: false },
    schema: [
      { key: "bind", label: "Источник", type: "webSource", valueType: "any" },
      { key: "steps", label: "Этапы (через |)", type: "text" },
      { key: "fault", label: "Ошибка", type: "boolean" }
    ]
  },
  action_button: {
    name: "Кнопка действия",
    dir: "widgets/action_button",
    defaultSize: { w: 160, h: 46 },
    defaultProps: { label: "Кнопка", kind: "ghost", disabled: false, action: "pulse", targetKey: "", can: "" },
    schema: [
      { key: "label", label: "Надпись", type: "text" },
      { key: "kind", label: "Стиль", type: "select", options: [
        { value: "primary", label: "Основная (зелёная)" },
        { value: "danger", label: "Опасная (красная)" },
        { value: "ghost", label: "Обычная" }
      ] },
      { key: "targetKey", label: "Цель", type: "webControl", valueType: "bool", actions: ["pulse", "toggle"], create: ["hmi.web_button", "hmi.web_switch"] },
      { key: "can", label: "Доступность (canStart / canStop / canReset)", type: "text" },
      { key: "disabled", label: "Отключена", type: "boolean" }
    ]
  },
  tab_menu: {
    name: "Меню (вкладки)",
    dir: "widgets/tab_menu",
    defaultSize: { w: 520, h: 44 },
    defaultProps: {},
    schema: []
  },
  settings_menu: {
    name: "Меню настроек (список)",
    dir: "widgets/settings_menu",
    defaultSize: { w: 220, h: 220 },
    defaultProps: { title: "Настройки" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" }
    ]
  },
  gauge_bar: {
    name: "Прибор-бар (шкала)",
    dir: "widgets/gauge_bar",
    defaultSize: { w: 320, h: 96 },
    defaultProps: { title: "Температура", value: 45, unit: "°C", min: 0, max: 100, decimals: 0, warn: 70, alarm: 90 },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "real" },
      { key: "unit", label: "Единица", type: "text" },
      { key: "min", label: "Минимум", type: "number", step: 1 },
      { key: "max", label: "Максимум", type: "number", step: 1 },
      { key: "decimals", label: "Знаков после запятой", type: "number", min: 0, max: 3, step: 1 },
      { key: "warn", label: "Порог предупреждения", type: "number", step: 1 },
      { key: "alarm", label: "Порог аварии", type: "number", step: 1 }
    ]
  },
  thermometer: {
    name: "Термометр (столбик)",
    dir: "widgets/thermometer",
    defaultSize: { w: 180, h: 220 },
    defaultProps: { title: "Температура", value: 22, unit: "°C", min: 0, max: 140, decimals: 1 },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "real" },
      { key: "unit", label: "Единица", type: "text" },
      { key: "min", label: "Минимум", type: "number", step: 1 },
      { key: "max", label: "Максимум", type: "number", step: 1 },
      { key: "decimals", label: "Знаков после запятой", type: "number", min: 0, max: 3, step: 1 }
    ]
  },
  pressure_dial: {
    name: "Манометр (циферблат 270°)",
    dir: "widgets/pressure_dial",
    defaultSize: { w: 280, h: 320 },
    defaultProps: { title: "Давление", value: 3.5, unit: "бар", min: 0, max: 10, warn: 6, alarm: 8, decimals: 1 },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "real" },
      { key: "unit", label: "Единица", type: "text" },
      { key: "min", label: "Минимум", type: "number", step: 1 },
      { key: "max", label: "Максимум", type: "number", step: 1 },
      { key: "warn", label: "Порог предупреждения", type: "number", step: 0.1 },
      { key: "alarm", label: "Порог аварии", type: "number", step: 0.1 },
      { key: "decimals", label: "Знаков после запятой", type: "number", min: 0, max: 3, step: 1 }
    ]
  },
  pressure_led: {
    name: "Манометр (цифровой LED)",
    dir: "widgets/pressure_led",
    defaultSize: { w: 320, h: 180 },
    defaultProps: { title: "Давление", value: 5.0, unit: "бар", min: 0, max: 10, lo: 2, warn: 8, alarm: 9, decimals: 1 },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "real" },
      { key: "unit", label: "Единица", type: "text" },
      { key: "min", label: "Минимум", type: "number", step: 1 },
      { key: "max", label: "Максимум", type: "number", step: 1 },
      { key: "lo", label: "Нижний порог", type: "number", step: 0.1 },
      { key: "warn", label: "Верх. предупреждение", type: "number", step: 0.1 },
      { key: "alarm", label: "Верх. авария", type: "number", step: 0.1 },
      { key: "decimals", label: "Знаков после запятой", type: "number", min: 0, max: 3, step: 1 }
    ]
  },
  pressure_arc: {
    name: "Манометр (дуга с зонами)",
    dir: "widgets/pressure_arc",
    defaultSize: { w: 280, h: 240 },
    defaultProps: { title: "Давление", value: 4.2, unit: "бар", min: 0, max: 10, warn: 6, alarm: 8.2, decimals: 1 },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "real" },
      { key: "unit", label: "Единица", type: "text" },
      { key: "min", label: "Минимум", type: "number", step: 1 },
      { key: "max", label: "Максимум", type: "number", step: 1 },
      { key: "warn", label: "Порог предупреждения", type: "number", step: 0.1 },
      { key: "alarm", label: "Порог аварии", type: "number", step: 0.1 },
      { key: "decimals", label: "Знаков после запятой", type: "number", min: 0, max: 3, step: 1 }
    ]
  },
  pressure_vacuum: {
    name: "Манометр (вакуум, 2 шкалы)",
    dir: "widgets/pressure_vacuum",
    defaultSize: { w: 280, h: 340 },
    defaultProps: { title: "Вакуум / Давление", value: 3.9, unit: "бар", unit2: "МПа", min: -1, max: 9, warnHigh: 7.5, decimals: 1 },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "real" },
      { key: "unit", label: "Единица (осн.)", type: "text" },
      { key: "unit2", label: "Единица (доп.)", type: "text" },
      { key: "min", label: "Минимум", type: "number", step: 1 },
      { key: "max", label: "Максимум", type: "number", step: 1 },
      { key: "warnHigh", label: "Верх. авария", type: "number", step: 0.1 },
      { key: "decimals", label: "Знаков после запятой", type: "number", min: 0, max: 3, step: 1 }
    ]
  },
  autoclave_settings: {
    name: "Автоклав: настройки",
    dir: "widgets/autoclave_settings",
    defaultSize: { w: 520, h: 360 },
    defaultProps: { title: "Настройки автоклава", targetTemp: 121, holdMinutes: 20, kp: 2.0, ki: 0.1, kd: 0.5, tempOffset: 0, wifiSsid: "", wifiMode: "STA", benchMode: false },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "targetTemp", label: "Целевая температура, °C", type: "number", step: 0.5 },
      { key: "holdMinutes", label: "Выдержка, мин", type: "number", step: 1 },
      { key: "kp", label: "Kp", type: "number", step: 0.1 },
      { key: "ki", label: "Ki", type: "number", step: 0.01 },
      { key: "kd", label: "Kd", type: "number", step: 0.1 },
      { key: "tempOffset", label: "Смещение датчика, °C", type: "number", step: 0.1 },
      { key: "wifiSsid", label: "WiFi SSID", type: "text" },
      { key: "wifiMode", label: "Режим WiFi", type: "select", options: [
        { value: "STA", label: "STA (клиент)" }, { value: "AP", label: "AP (точка доступа)" }
      ] },
      { key: "benchMode", label: "Стендовый режим", type: "boolean" }
    ]
  },
  hmi_list: {
    name: "Список HMI (программы / журнал)",
    dir: "widgets/hmi_list",
    defaultSize: { w: 520, h: 360 },
    defaultProps: { kind: "presets", limit: 0 },
    schema: [
      { key: "kind", label: "Содержимое", type: "select", options: [
        { value: "presets", label: "Программы" },
        { value: "events", label: "Журнал" }
      ] },
      { key: "limit", label: "Строк (0 — все)", type: "number", min: 0, max: 40, step: 1 }
    ]
  },
  hmi_table: {
    name: "Таблица HMI (журнал / очередь)",
    dir: "widgets/hmi_table",
    defaultSize: { w: 420, h: 240 },
    defaultProps: { title: "Журнал", source: "log", bind: "", columns: "time,level,text", limit: 5 },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      // «Что показать» и «Источник» — разные вещи: первое выбирает готовый
      // список, второе берёт массив из схемы по ключу (только для строк JSON).
      { key: "source", label: "Что показать", type: "select", options: [
        { value: "log", label: "Журнал (log)" },
        { value: "queue", label: "Очередь запуска" },
        { value: "presets", label: "Программы/пресеты" },
        { value: "bind", label: "Строки из схемы (по ключу)" }
      ] },
      { key: "bind", label: "Источник", type: "webSource", valueType: "any" },
      { key: "columns", label: "Колонки через запятую", type: "text" },
      { key: "limit", label: "Строк (0 — все)", type: "number", min: 0, max: 40, step: 1 }
    ]
  },
  hmi_form: {
    name: "Форма HMI (настройки / WiFi / стенд)",
    dir: "widgets/hmi_form",
    defaultSize: { w: 620, h: 480 },
    defaultProps: { section: "settings" },
    schema: [
      { key: "section", label: "Раздел", type: "select", options: [
        { value: "settings", label: "Настройки (ПИД, продувка, безопасность, стенд)" },
        { value: "wifi", label: "WiFi" }
      ] }
    ]
  },
  mode_selector: {
    name: "Выбор режима",
    dir: "widgets/mode_selector",
    defaultSize: { w: 360, h: 200 },
    defaultProps: { title: "РЕЖИМ", options: ["Режим 1", "Режим 2", "Режим 3"], value: 0, columns: 2, bind: "", action: "mode" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "options", label: "Варианты (через | или запятую)", type: "text" },
      { key: "columns", label: "Колонок", type: "number", min: 1, max: 4, step: 1 },
      { key: "bind", label: "Источник", type: "webSource", valueType: "any" },
      { key: "action", label: "Команда", type: "text" }
    ]
  },
  slider_control: {
    name: "Ползунок",
    dir: "widgets/slider_control",
    defaultSize: { w: 360, h: 80 },
    defaultProps: { title: "ЗНАЧЕНИЕ", value: 50, min: 0, max: 100, step: 1, unit: "%", bind: "", targetKey: "", action: "setNumber" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "min", label: "Минимум", type: "number", step: 1 },
      { key: "max", label: "Максимум", type: "number", step: 1 },
      { key: "step", label: "Шаг", type: "number", step: 1 },
      { key: "unit", label: "Единица", type: "text" },
      { key: "targetKey", label: "Цель", type: "webControl", valueType: "real", actions: ["setNumber"], both: true, create: ["hmi.web_slider", "hmi.web_number"] }
    ]
  },
  number_field: {
    name: "Поле числа",
    dir: "widgets/number_field",
    defaultSize: { w: 200, h: 96 },
    defaultProps: { title: "ЧИСЛО", value: 0, min: 0, max: 99999999, step: 1, unit: "", bind: "", targetKey: "", action: "setNumber" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "targetKey", label: "Цель", type: "webControl", valueType: "real", actions: ["setNumber"], both: true, create: ["hmi.web_number", "hmi.web_slider"] },
      { key: "min", label: "Минимум", type: "number", step: 1 },
      { key: "max", label: "Максимум", type: "number", step: 1 },
      { key: "step", label: "Шаг", type: "number", step: 1 },
      { key: "unit", label: "Единица", type: "text" }
    ]
  },
  wifi_setup: {
    name: "Настройка Wi-Fi",
    dir: "widgets/wifi_setup",
    defaultSize: { w: 360, h: 300 },
    defaultProps: { title: "ДОМАШНЯЯ СЕТЬ", buttonSave: "Сохранить", buttonForget: "Забыть сеть", sensitive: true, bind: "" },
    schema: [
      { key: "bind", label: "Блок WiFi", type: "webControl", valueType: "any", actions: ["wifi.save", "wifi.forget"], both: true, bindOnly: true },
      { key: "title", label: "Заголовок", type: "text" },
      { key: "buttonSave", label: "Надпись «Сохранить»", type: "text" },
      { key: "buttonForget", label: "Надпись «Забыть»", type: "text" },
      { key: "sensitive", label: "Скрывать в режиме скриншота", type: "boolean" }
    ]
  },
  bench_panel: {
    name: "Стенд",
    dir: "widgets/bench_panel",
    defaultSize: { w: 640, h: 260 },
    defaultProps: { title: "Стенд" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" }
    ]
  },
  progress_bar: {
    name: "Прогресс",
    dir: "widgets/progress_bar",
    defaultSize: { w: 462, h: 84 },
    defaultProps: { title: "Программа", value: 0, max: 100, unit: "%", hint: "ожидание" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "bind", label: "Источник", type: "webSource", valueType: "real" },
      { key: "max", label: "Максимум", type: "number", step: 1 },
      { key: "unit", label: "Единица", type: "text" },
      { key: "hint", label: "Подсказка", type: "text" }
    ]
  },
  programs_board: {
    name: "Программы и очередь",
    dir: "widgets/programs_board",
    defaultSize: { w: 640, h: 320 },
    defaultProps: { title: "Программы" },
    schema: [
      { key: "title", label: "Заголовок", type: "text" }
    ]
  },
  incubator: {
    name: "Инкубатор",
    dir: "widgets/incubator",
    defaultSize: { w: 360, h: 220 },
    defaultProps: { temp: 37.5, heat: 65, air: 40, light: true, target: 37.5 },
    schema: [
      { key: "target", label: "Целевая температура", type: "number", step: 0.1 },
      { key: "temp", label: "Температура яйца", type: "number", step: 0.1 },
      { key: "heat", label: "Нагрев, %", type: "number", min: 0, max: 100, step: 1 },
      { key: "air", label: "Обдув, %", type: "number", min: 0, max: 100, step: 1 },
      { key: "light", label: "Свет", type: "boolean" }
    ]
  },
  "widget.logic.and": {
    name: "И (AND) — гибрид",
    dir: "widgets/widget.logic.and",
    defaultSize: { w: 220, h: 160 },
    defaultProps: { title: "И", variant: "text", in1: false, in2: false },
    schema: [
      { key: "title", label: "Заголовок", type: "text" },
      { key: "variant", label: "Вид", type: "select", options: [
        { value: "text", label: "С текстом" },
        { value: "compact", label: "Компактный" }
      ] },
      { key: "in1", label: "Условие 1", type: "boolean" },
      { key: "in2", label: "Условие 2", type: "boolean" }
    ]
  },
  nav_button: {
    name: "Кнопка перехода (иконка)",
    dir: "widgets/nav_button",
    defaultSize: { w: 56, h: 56 },
    // Плавающая кнопка поверх панели: цель берётся из списка страниц проекта,
    // а не из ручной строки — опечатка в id иначе оставляет кнопку без дела.
    defaultProps: { icon: "gear", targetPage: "", label: "", bg: "#0d192b", backdrop: "#0a1322", radius: 16, opacity: 0.8, z: 50 },
    schema: [
      { key: "icon", label: "Иконка", type: "select", options: [
        { value: "gear", label: "⚙ Настройки" },
        { value: "back", label: "← Назад" },
        { value: "home", label: "🏠 Главная" }
      ] },
      { key: "targetPage", label: "Страница перехода", type: "page" },
      { key: "label", label: "Подпись (пусто — только иконка)", type: "text" },
      { key: "bg", label: "Цвет подложки", type: "text" },
      { key: "backdrop", label: "Цвет карточки под кнопкой", type: "text" },
      { key: "radius", label: "Скругление, px", type: "number", min: 0, max: 40, step: 2 },
      { key: "opacity", label: "Прозрачность подложки", type: "number", min: 0.2, max: 1, step: 0.1 },
      { key: "z", label: "Слой поверх панели (z-index)", type: "number", min: 1, max: 100, step: 1 }
    ]
  }
};

// Виджеты, собранные из прежнего каталога SiaWidgetInspector. Их описатели
// интерфейса сгенерированы из widget.json; готовность к данным HMI остаётся
// отдельным статусом каждого виджета и не выдаётся за приёмку.
Object.assign(WIDGET_TYPES, WIDGET_TYPES_EXTRA);

export function deepClone(v) { return JSON.parse(JSON.stringify(v)); }
export function num(v, fb) { const n = Number(v); return Number.isFinite(n) ? n : fb; }

export function defaultPanel() {
  return {
    format: FORMAT,
    name: "Панель оператора",
    mode: defaultMode(),
    appearance: { theme: DEFAULT_PANEL_THEME },
    settings: { grid: true, snap: true, gridSize: 10, editMode: true },
    activePageId: "status",
    pageOrder: ["status"],
    pages: {
      status: { id: "status", name: "Состояние", widgets: [] }
    },
    sharedWidgets: [],
    selectedId: null
  };
}

function sanitizeWidget(w, i, used) {
  if (!w || typeof w !== "object") return null;
  const type = typeof w.type === "string" && w.type ? w.type : null;
  if (!type) return null;
  // Неизвестный тип не выбрасываем: иначе автосохранение «съедает» новые виджеты.
  const known = !!WIDGET_TYPES[type];
  const def = known ? WIDGET_TYPES[type] : { defaultProps: {}, defaultSize: { w: 200, h: 80 } };
  let id = (typeof w.id === "string" && w.id) ? w.id : (type + "_" + (i + 1));
  let suffix = 1;
  while (used.has(id)) { id = type + "_" + (i + 1) + "_" + (suffix++); }
  used.add(id);
  const props = Object.assign({}, deepClone(def.defaultProps), w.props || {});
  // Виджет не хранит дефолты блока: старое имя точки доступа из панели убираем.
  if (type === "wifi_setup") {
    delete props.apName;
    if (typeof props.bind !== "string") props.bind = "";
  }
  const defSize = def.defaultSize;
  // Раскладки виджетов живут по id экрана из справочника пресетов: чужие
  // записи не выбрасываем (панель могла прийти из проекта с другим набором),
  // а планшетную и телефонную раскладки заводим всегда — по ним редактор
  // открывает старые панели без пустого холста.
  const normalized = {};
  const sourceLayouts = (w.layout && typeof w.layout === "object" && !Array.isArray(w.layout)) ? w.layout : {};
  Object.keys(sourceLayouts).forEach((modeId) => {
    const raw = sourceLayouts[modeId];
    if (!raw || typeof raw !== "object") return;
    normalized[modeId] = {
      x: num(raw.x, 10),
      y: num(raw.y, 10),
      w: Math.max(40, num(raw.w, defSize.w)),
      h: Math.max(30, num(raw.h, defSize.h))
    };
  });
  if (!normalized.tablet) {
    normalized.tablet = { x: 20 + i * 10, y: 20 + i * 10, w: Math.max(40, defSize.w), h: Math.max(30, defSize.h) };
  }
  if (!normalized.phone) {
    normalized.phone = { x: 12, y: 12 + i * 10, w: Math.max(40, Math.min(defSize.w, 366)), h: Math.max(30, defSize.h) };
  }
  return {
    id, type, props,
    layout: normalized
  };
}

function sanitizeWidgetList(list, used) {
  const out = [];
  (Array.isArray(list) ? list : []).forEach((w, i) => {
    const sw = sanitizeWidget(w, i, used);
    if (sw) out.push(sw);
  });
  return out;
}

function visibleIn(pl) {
  const shared = Array.isArray(pl.sharedWidgets) ? pl.sharedWidgets : [];
  const page = pl.pages && pl.activePageId ? pl.pages[pl.activePageId] : null;
  return shared.concat(page && Array.isArray(page.widgets) ? page.widgets : []);
}

function normalizeSettings(input, base) {
  const s = Object.assign({}, base.settings, input || {});
  // Старой «Системной шапки» больше нет: на панели живёт только виджет web_header.
  delete s.header;
  // Редактор HMI — только проектирование: подстановка IP платы в предпросмотр убрана.
  delete s.useBoardIp;
  delete s.boardIp;
  const gs = Number(s.gridSize);
  s.gridSize = (Number.isFinite(gs) && gs >= 2) ? Math.min(100, Math.round(gs)) : 10;
  s.grid = !!s.grid;
  s.snap = !!s.snap;
  s.editMode = s.editMode !== false;
  return s;
}

export function sanitizePanel(data) {
  const base = defaultPanel();
  if (!data || typeof data !== "object") return base;

  const p = {
    format: FORMAT,
    name: typeof data.name === "string" ? data.name : base.name,
    // id экрана не подменяем молча: набор пресетов на момент чтения может быть
    // ещё резервным. Проверку по справочнику делает редактор после его загрузки.
    mode: (typeof data.mode === "string" && data.mode) ? data.mode : defaultMode(),
    settings: normalizeSettings(data.settings, base),
    activePageId: typeof data.activePageId === "string" ? data.activePageId : "",
    pageOrder: [],
    pages: {},
    sharedWidgets: [],
    selectedId: typeof data.selectedId === "string" ? data.selectedId : null
  };
  // Тема пульта — необязательная настройка проекта. У старых панелей её нет:
  // они продолжают жить на страничных аудиторных темах garden/lab/cockpit.
  if (data.appearance && typeof data.appearance === "object"
      && isPanelTheme(data.appearance.theme)) {
    p.appearance = { theme: data.appearance.theme };
  }

  const used = new Set();
  p.sharedWidgets = sanitizeWidgetList(data.sharedWidgets, used);

  const pagesIn = (data.pages && typeof data.pages === "object" && !Array.isArray(data.pages)) ? data.pages : null;
  if (pagesIn) {
    const order = Array.isArray(data.pageOrder) ? data.pageOrder.slice() : Object.keys(pagesIn);
    order.forEach((key, idx) => {
      const raw = pagesIn[key];
      if (!raw || typeof raw !== "object") return;
      const id = (typeof raw.id === "string" && raw.id) ? raw.id : String(key || ("page_" + (idx + 1)));
      if (!id || p.pages[id]) return;
      const name = (typeof raw.name === "string" && raw.name) ? raw.name : ("Страница " + (idx + 1));
      p.pages[id] = { id: id, name: name, widgets: sanitizeWidgetList(raw.widgets, used) };
      p.pageOrder.push(id);
    });
  }

  // Совместимость со старыми файлами: плоский список widgets -> первая страница
  if (!p.pageOrder.length && Array.isArray(data.widgets)) {
    const legacyId = "main";
    p.pages[legacyId] = { id: legacyId, name: "Основная", widgets: sanitizeWidgetList(data.widgets, used) };
    p.pageOrder.push(legacyId);
  }

  if (!p.pageOrder.length) {
    const fallback = base;
    fallback.name = p.name;
    fallback.mode = p.mode;
    fallback.settings = p.settings;
    return fallback;
  }

  if (!p.pages[p.activePageId]) p.activePageId = p.pageOrder[0];
  if (p.selectedId && !visibleIn(p).some(w => w.id === p.selectedId)) p.selectedId = null;
  return p;
}

export function loadPanel() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && (saved.pages || Array.isArray(saved.widgets))) return sanitizePanel(saved);
  } catch (e) {}
  return defaultPanel();
}

export let panel = loadPanel();
export let idCounter = 1;

let remoteSaver = null;
export function setRemoteSaver(fn) { remoteSaver = typeof fn === "function" ? fn : null; }

// ── история и «несохранённые изменения» ────────────────────────────────
let undoStack = [];
let redoStack = [];
let lastSnapshot = "";
let savedSnapshot = "";
let historyStarted = false;
let dirty = false;
const dirtyListeners = new Set();

function snapshotPanel() {
  const out = serializePanel();
  // Открытая страница и выделение — состояние вида, а не правка панели:
  // переключение страниц и выбор виджета не поднимают «есть несохранённые
  // изменения» и не засоряют историю отмены. В panel.json они сохраняются.
  delete out.activePageId;
  delete out.selectedId;
  // widgets — плоская копия текущей страницы для старых читателей. Она зависит
  // от открытой страницы, поэтому в снимке её нет: иначе смена страницы
  // выглядела бы как правка панели.
  delete out.widgets;
  // Режим редактирования — тоже состояние вида: включили просмотр и вернулись —
  // панель не изменилась, «несохранённых изменений» быть не должно.
  if (out.settings) delete out.settings.editMode;
  return JSON.stringify(out);
}

export function onPanelDirty(fn) {
  if (typeof fn === "function") dirtyListeners.add(fn);
  return () => dirtyListeners.delete(fn);
}

function notifyDirty() {
  dirtyListeners.forEach((fn) => { try { fn(dirty); } catch (e) {} });
}

export function isPanelDirty() { return dirty; }

export function initPanelHistory() {
  lastSnapshot = snapshotPanel();
  savedSnapshot = lastSnapshot;
  historyStarted = true;
  dirty = false;
  undoStack = [];
  redoStack = [];
  notifyDirty();
}

export function markPanelSaved() {
  lastSnapshot = snapshotPanel();
  savedSnapshot = lastSnapshot;
  dirty = false;
  notifyDirty();
}

export function canUndo() { return undoStack.length > 0; }
export function canRedo() { return redoStack.length > 0; }

function applyHistorySnapshot(text) {
  // Отмена правки не переключает страницу и не сбрасывает выделение:
  // это вид редактора, а не содержимое панели.
  const pageId = panel.activePageId;
  const selected = panel.selectedId;
  setPanel(sanitizePanel(JSON.parse(text)));
  panel.activePageId = getPage(pageId) ? pageId : (getPages()[0] ? getPages()[0].id : panel.activePageId);
  panel.selectedId = selected && getWidget(selected) ? selected : null;
  ensureValidSettings();
  // «Несохранённые» — сравнение с последним сохранением: отмена назад к сохранённому
  // состоянию обязана снять пометку, иначе Ctrl+Z навсегда оставляет «● изменения».
  dirty = snapshotPanel() !== savedSnapshot;
  notifyDirty();
}

export function undoPanel() {
  if (!undoStack.length) return false;
  const previous = undoStack.pop();
  redoStack.push(lastSnapshot);
  lastSnapshot = previous;
  applyHistorySnapshot(previous);
  return true;
}

export function redoPanel() {
  if (!redoStack.length) return false;
  const next = redoStack.pop();
  undoStack.push(lastSnapshot);
  lastSnapshot = next;
  applyHistorySnapshot(next);
  return true;
}

export function setPanel(next) { panel = next; }
export function setIdCounter(v) { idCounter = v; }

export function getPages() {
  if (!panel.pageOrder || !panel.pages) return [];
  return panel.pageOrder.map(id => panel.pages[id]).filter(Boolean);
}
export function getPage(id) { return (panel.pages && panel.pages[id]) || null; }
export function getActivePage() { return getPage(panel.activePageId) || getPages()[0] || null; }
export function getSharedWidgets() {
  if (!Array.isArray(panel.sharedWidgets)) panel.sharedWidgets = [];
  return panel.sharedWidgets;
}
export function getCurrentWidgets() {
  const active = getActivePage();
  return getSharedWidgets().concat(active && Array.isArray(active.widgets) ? active.widgets : []);
}
/**
 * Высота холста редактора для текущего пресета. У прокручиваемого экрана
 * нижняя граница не обрезает содержимое: холст растёт до самого нижнего
 * виджета плюс запас 24 px, как stage у живого HMI. У экрана без прокрутки
 * (квадрат 480×480) высота всегда равна экрану.
 */
export function getCanvasHeight(preset = currentPreset()) {
  if (!preset) return 0;
  const screenHeight = Math.max(0, Math.round(num(preset.height, 0)));
  if (preset.noScroll === true) return screenHeight;
  let contentBottom = 0;
  getCurrentWidgets().forEach((w) => {
    const l = getLayout(w);
    contentBottom = Math.max(contentBottom, num(l.y, 0) + num(l.h, 0));
  });
  return Math.max(screenHeight, Math.ceil(contentBottom + 24));
}
export function countAllWidgets() {
  let n = getSharedWidgets().length;
  getPages().forEach(pg => { n += (pg.widgets || []).length; });
  return n;
}
export function switchActivePage(id) {
  if (!getPage(id) || panel.activePageId === id) return false;
  panel.activePageId = id;
  return true;
}

let pageCounter = 1;
export function addPage(name) {
  let id = "page_" + (pageCounter++);
  while (getPage(id)) id = "page_" + (pageCounter++);
  const pg = { id: id, name: (name || ("Страница " + (getPages().length + 1))), widgets: [] };
  if (!panel.pages) panel.pages = {};
  if (!Array.isArray(panel.pageOrder)) panel.pageOrder = [];
  panel.pages[id] = pg;
  panel.pageOrder.push(id);
  return pg;
}
export function renamePage(id, name) {
  const pg = getPage(id);
  if (!pg || !name) return false;
  pg.name = name;
  return true;
}
export function deletePage(id) {
  if (getPages().length <= 1 || !getPage(id)) return false;
  delete panel.pages[id];
  panel.pageOrder = panel.pageOrder.filter(pid => pid !== id);
  if (panel.activePageId === id) panel.activePageId = panel.pageOrder[0];
  return true;
}

export function syncNavMenuItems() {
  // Меню вкладок строит пункты само из pages[] (runtime/device), а не из строки
  // props.items. Старую ручную строку вычищаем, чтобы не было двух источников.
  function patchList(list) {
    (list || []).forEach(w => {
      if (w.type !== "tab_menu" && w.type !== "settings_menu") return;
      w.props = w.props || {};
      delete w.props.items;
      delete w.props.active;
    });
  }
  patchList(getSharedWidgets());
  getPages().forEach(pg => patchList(pg.widgets));
}

export function getWidget(id) { return getCurrentWidgets().find(w => w.id === id) || null; }
export function findWidgetEverywhere(id) {
  const shared = getSharedWidgets();
  let idx = shared.findIndex(w => w.id === id);
  if (idx !== -1) return { widget: shared[idx], list: shared, kind: "shared", pageId: null, index: idx };
  const pages = getPages();
  for (let pi = 0; pi < pages.length; pi++) {
    const pg = pages[pi];
    idx = (pg.widgets || []).findIndex(w => w.id === id);
    if (idx !== -1) return { widget: pg.widgets[idx], list: pg.widgets, kind: "page", pageId: pg.id, index: idx };
  }
  return null;
}
export function getSelected() { return getWidget(panel.selectedId); }
export function getLayout(w) {
  // Раскладка под текущий экран; если её ещё нет — ближайшая из имеющихся,
  // чтобы панель, собранная под планшет, открылась и на квадрате без пустого холста.
  if (!w || !w.layout) return { x: 10, y: 10, w: 200, h: 80 };
  if (w.layout[panel.mode]) return w.layout[panel.mode];
  const ids = Object.keys(MODES);
  for (let i = 0; i < ids.length; i++) {
    if (w.layout[ids[i]]) return w.layout[ids[i]];
  }
  const known = Object.keys(w.layout);
  return known.length ? w.layout[known[0]] : { x: 10, y: 10, w: 200, h: 80 };
}

// Раскладка для текущего экрана: если её нет, кладём копию ближайшей и вписываем в экран.
export function ensureModeLayout(w) {
  const m = currentPreset();
  if (!w || !w.layout || !m || w.layout[panel.mode]) return;
  const src = getLayout(w);
  if (!src || src === w.layout[panel.mode]) return;
  const width = Math.max(40, Math.min(num(src.w, 200), m.width - 20));
  const height = Math.max(30, Math.min(num(src.h, 80), m.height - 20));
  w.layout[panel.mode] = {
    x: Math.min(Math.max(0, num(src.x, 10)), Math.max(0, m.width - width - 10)),
    y: Math.min(Math.max(0, num(src.y, 10)), Math.max(0, m.height - height - 10)),
    w: width,
    h: height
  };
}

export function isPinned(id) {
  const loc = findWidgetEverywhere(id);
  return !!(loc && loc.kind === "shared");
}
export function setPinned(id, pinned) {
  const loc = findWidgetEverywhere(id);
  if (!loc) return null;
  if (pinned && loc.kind === "page") {
    loc.list.splice(loc.index, 1);
    getSharedWidgets().push(loc.widget);
    return "shared";
  }
  if (!pinned && loc.kind === "shared") {
    loc.list.splice(loc.index, 1);
    const pg = getActivePage();
    if (!pg) return null;
    if (!Array.isArray(pg.widgets)) pg.widgets = [];
    pg.widgets.push(loc.widget);
    return "page";
  }
  return loc.kind;
}

export function serializePanel() {
  const out = deepClone(panel);
  out.format = FORMAT;
  out.widgets = deepClone(getCurrentWidgets()); // совместимость со старыми читателями
  return out;
}

export function savePanel(force = false) {
  if (!historyStarted) {
    lastSnapshot = snapshotPanel();
    historyStarted = true;
  }

  const current = snapshotPanel();
  if (current !== lastSnapshot) {
    undoStack.push(lastSnapshot);
    if (undoStack.length > 100) undoStack.shift();
    redoStack = [];
    lastSnapshot = current;
  }

  // «Несохранённые» — это разница с последним сохранением, а не с прошлым
  // движением: вернули виджет на прежнее место — пометка снимается сама.
  const nextDirty = current !== savedSnapshot;
  if (nextDirty !== dirty) {
    dirty = nextDirty;
    notifyDirty();
  }

  try { localStorage.setItem(STORAGE_KEY, current); } catch (e) {}

  // Автосохранения в проект больше нет: panel.json пишется только по «Сохранить»
  // или Ctrl+S. Здесь только локальный черновик и история.
}

export function ensureValidSettings() {
  panel.settings = panel.settings || {};
  if (typeof panel.settings.grid !== "boolean") panel.settings.grid = true;
  if (typeof panel.settings.snap !== "boolean") panel.settings.snap = true;
  if (typeof panel.settings.editMode !== "boolean") panel.settings.editMode = true;
  panel.settings.gridSize = Math.max(2, Math.min(100, Math.round(num(panel.settings.gridSize, 10))));
  if (!panel.pages || typeof panel.pages !== "object" || !Array.isArray(panel.pageOrder) || !panel.pageOrder.length) {
    const base = defaultPanel();
    panel.pages = base.pages;
    panel.pageOrder = base.pageOrder;
    panel.sharedWidgets = base.sharedWidgets;
    panel.activePageId = base.activePageId;
  }
  if (!getPage(panel.activePageId)) panel.activePageId = panel.pageOrder[0];
}

export function genId(type) {
  let n = idCounter + 1;
  idCounter = n;
  const used = new Set();
  getSharedWidgets().forEach(w => used.add(w.id));
  getPages().forEach(pg => (pg.widgets || []).forEach(w => used.add(w.id)));
  let id = type + "_" + n;
  while (used.has(id)) { n++; idCounter = n; id = type + "_" + n; }
  return id;
}

export function downloadPanel() {
  savePanel(true);
  const data = JSON.stringify(serializePanel(), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safeName = (panel.name || "operator-panel").replace(/[^\w\u0400-\u04FF-]+/g, "_");
  a.href = url;
  a.download = safeName + ".json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
