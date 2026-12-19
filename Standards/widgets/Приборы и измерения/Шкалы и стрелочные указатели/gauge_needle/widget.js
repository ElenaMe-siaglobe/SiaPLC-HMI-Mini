/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
// Стрелочный прибор: стрелка на дуге −90…+90°, значение и цвет порогов.
// Источник — props.bind / props.value / scene.values[bind]; без данных стрелка скрыта, на табло «—».
(function () {
  "use strict";

  var root = document.getElementById("wb");
  var titleEl = document.getElementById("title");
  var valueEl = document.getElementById("value");
  var unitEl = document.getElementById("unit");
  var needle = document.getElementById("needle");
  var DEMO = { title: "Давление", value: 6, unit: "бар", min: 0, max: 10, warn: 7, alarm: 9, decimals: 1 };
  var DEFAULT_BIND = "press";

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
  function formatNumber(n, decimals) { return n.toFixed(digits(decimals, 1)).replace(".", ","); }
  function clamp01(n) { return Math.max(0, Math.min(1, n)); }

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
    var warnAt = number(cfg.warn, null);
    var alarmAt = number(cfg.alarm, null);
    titleEl.textContent = title;
    titleEl.hidden = !title;
    unitEl.textContent = unit;
    unitEl.hidden = !unit;
    root.classList.toggle("is-missing", missing);
    root.classList.remove("is-warn", "is-alarm");
    if (missing) {
      valueEl.textContent = "—";
      valueEl.style.color = "";
      root.setAttribute("aria-label", (title ? title + ": " : "") + "нет данных");
      return;
    }
    var pct = clamp01((value - min) / (max - min));
    var angle = -90 + pct * 180;
    var alarmOn = alarmAt != null && value >= alarmAt;
    var warnOn = !alarmOn && warnAt != null && value >= warnAt;
    root.classList.toggle("is-alarm", alarmOn);
    root.classList.toggle("is-warn", warnOn);
    needle.setAttribute("transform", "rotate(" + angle.toFixed(2) + " 100 100)");
    valueEl.textContent = formatNumber(value, cfg.decimals);
    valueEl.style.color = alarmOn ? "#ef4444" : (warnOn ? "#f59e0b" : "");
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
