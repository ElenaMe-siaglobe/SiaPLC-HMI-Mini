/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
// Прибор (полоса): число, полоса заполнения и цвет порогов.
// Значение берётся из props.bind / props.value / scene.values[bind]; демо — только вне live.
(function () {
  "use strict";

  var root = document.getElementById("wb");
  var titleEl = document.getElementById("title");
  var valueEl = document.getElementById("value");
  var unitEl = document.getElementById("unit");
  var track = document.getElementById("track");
  var fill = document.getElementById("fill");
  var DEMO = { title: "Загрузка", value: 47, unit: "%", min: 0, max: 100, decimals: 0, warnHigh: null, alarmHigh: null, surface: "card", accent: "auto" };
  var DEFAULT_BIND = "load";

  function isObject(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function nonEmpty(v) { return typeof v === "string" && v.trim() ? v.trim() : ""; }
  function editorIsLive() {
    try {
      var parent = window.parent;
      if (!parent || parent === window) return false;
      var toggle = parent.document && parent.document.getElementById("edit-mode-toggle");
      return !!(toggle && toggle.checked === false);
    } catch (error) { return false; }
  }
  function number(v, fallback) {
    if (typeof v === "number") return isFinite(v) ? v : fallback;
    if (typeof v !== "string") return fallback;
    var s = v.trim();
    if (!s || s === "—" || s === "--") return fallback;
    var n = Number(s.replace(/\s+/g, "").replace(",", "."));
    return isFinite(n) ? n : fallback;
  }
  function digits(v, fallback) { return Math.max(0, Math.min(3, Math.round(number(v, fallback)))); }
  function formatNumber(n, decimals) { return n.toFixed(digits(decimals, 0)).replace(".", ","); }
  function clamp01(n) { return Math.max(0, Math.min(1, n)); }
  function firstNumber(a, b) { var x = number(a, null); return x != null ? x : number(b, null); }

  function viewProps(props) {
    var scene = isObject(props.scene) ? props.scene : null;
    var all = scene ? (isObject(scene.values) ? scene.values : props) : null;
    var bind = nonEmpty(props.bind) || nonEmpty(props.tag) || nonEmpty(props.source);
    var hint = bind || DEFAULT_BIND;
    var forcedLive = editorIsLive();
    var live = !!scene || forcedLive || !!(bind && has(props, bind));
    var have = false;
    var raw;
    if (scene) {
      if (bind && has(props, bind)) { raw = props[bind]; have = true; }
      else if (all && hint && has(all, hint)) { raw = all[hint]; have = true; }
      else if (bind) { raw = undefined; }
      else if (has(props, "value")) { raw = props.value; have = true; }
    } else if (bind && has(props, bind)) {
      raw = props[bind]; have = true;
    } else if (!live) {
      raw = has(props, "value") ? props.value : DEMO.value; have = true;
    }
    return { live: live, have: have, raw: raw, cfg: Object.assign({}, DEMO, props) };
  }

  function render(view) {
    var cfg = view.cfg;
    var min = number(cfg.min, DEMO.min);
    var max = number(cfg.max, DEMO.max);
    if (!(max > min)) max = min + 1;
    var value = view.have ? number(view.raw, null) : null;
    var missing = value == null;
    var unit = cfg.unit == null ? "" : String(cfg.unit);
    var title = cfg.title == null ? DEMO.title : String(cfg.title);
    var surface = cfg.surface == null ? DEMO.surface : String(cfg.surface).trim().toLowerCase();
    titleEl.textContent = title;
    titleEl.hidden = !title;
    unitEl.textContent = unit;
    unitEl.hidden = !unit;
    root.classList.toggle("is-missing", missing);
    root.classList.toggle("surface-none", surface === "none" || surface === "transparent" || surface === "off" || surface === "bare");
    root.classList.remove("is-warn", "is-alarm");
    if (missing) {
      valueEl.textContent = "—";
      valueEl.style.color = "";
      fill.style.width = "0%";
      fill.style.background = "";
      track.setAttribute("aria-valuenow", "");
      track.setAttribute("aria-valuetext", "нет данных");
      root.setAttribute("aria-label", (title ? title + ": " : "") + "нет данных");
      return;
    }
    var warn = firstNumber(cfg.warnHigh, cfg.warn);
    var alarm = firstNumber(cfg.alarmHigh, cfg.alarm);
    var alarmOn = alarm != null && value >= alarm;
    var warnOn = !alarmOn && warn != null && value >= warn;
    var accent = nonEmpty(cfg.accent);
    var customAccent = accent && accent.toLowerCase() !== "auto" && accent.toLowerCase() !== "theme" ? accent : "";
    var tone = alarmOn ? "#ef4444" : (warnOn ? "#f59e0b" : "");
    var pct = clamp01((value - min) / (max - min)) * 100;
    valueEl.textContent = formatNumber(value, cfg.decimals);
    fill.style.width = pct.toFixed(2) + "%";
    valueEl.style.color = tone || customAccent || "";
    fill.style.background = tone || customAccent || "";
    root.classList.toggle("is-warn", warnOn);
    root.classList.toggle("is-alarm", alarmOn);
    track.setAttribute("aria-valuemin", String(min));
    track.setAttribute("aria-valuemax", String(max));
    track.setAttribute("aria-valuenow", String(value));
    track.setAttribute("aria-valuetext", valueEl.textContent + (unit ? " " + unit : ""));
    root.setAttribute("aria-label", (title ? title + ": " : "") + valueEl.textContent + (unit ? " " + unit : ""));
  }

  window.addEventListener("message", function (event) {
    var message = event && event.data;
    if (!message || message.source !== "sia-scene" || message.type !== "values") return;
    render(viewProps(isObject(message.values) ? message.values : {}));
  });

  if (window.parent === window) {
    render({ live: false, have: true, raw: DEMO.value, cfg: Object.assign({}, DEMO) });
  } else {
    render({ live: true, have: false, raw: undefined, cfg: Object.assign({}, DEMO) });
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (error) {}
  }
})();
