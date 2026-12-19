/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* SiaPLC-HMI-Mini · divider · 1.1.0 · горизонтальная черта-разделитель.
   Контракт: после установки обработчиков шлём родителю ready.
   Приём sia-scene:values → props = values, scene = props.scene || {values: props}.
   Живые значения не нужны: это разметка, она рисуется сразу по props (толщина/цвет/ширина). */
(function () {
  "use strict";

  // Должно совпадать с widget.json → params (проверяется smoke-тестом).
  var DEFAULTS = {"thickness":2,"color":"#2b3d61","width":"100%","align":"center"};

  var root = document.getElementById("dividerRoot");
  var line = document.getElementById("line");
  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var props = {};
  var previewing = false;

  function copyDefaults() {
    var out = {};
    var k;
    for (k in DEFAULTS) { if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) { out[k] = DEFAULTS[k]; } }
    return out;
  }

  function trim(v) { return v == null ? "" : String(v).trim(); }

  function toNumber(v, fallback) {
    var n = parseFloat(String(v == null ? "" : v).replace(",", "."));
    return isFinite(n) ? n : fallback;
  }

  // Ширина: число → px, допустимая CSS-величина ("100%", "60%", "120px", "8em") → как есть.
  function cssWidth(v, fallback) {
    if (v === undefined || v === null || v === "") { return fallback; }
    if (typeof v === "number") { return (isFinite(v) && v >= 0 ? v : toNumber(fallback, 100)) + "px"; }
    var s = trim(v);
    if (/^[0-9]+(\.[0-9]+)?$/.test(s)) { return s + "px"; }
    if (/^[0-9]+(\.[0-9]+)?(px|%|em|rem|vw|vh|ch)$/i.test(s)) { return s; }
    return fallback;
  }

  function cssColor(v, fallback) {
    if (typeof v !== "string") { return fallback; }
    var s = v.trim();
    if (!s) { return fallback; }
    try {
      if (window.CSS && CSS.supports && !CSS.supports("color", s)) { return fallback; }
    } catch (e) { /* без CSS.supports доверяем браузеру: невалидный цвет просто не применится */ }
    return s;
  }

  function normAlign(v) {
    var a = trim(v).toLowerCase();
    if (a === "left" || a === "start") { return "left"; }
    if (a === "right" || a === "end") { return "right"; }
    return "center";
  }

  function paint() {
    if (!root || !line) { return; }
    var thickness = Math.max(0, Math.min(64, toNumber(props.thickness, DEFAULTS.thickness)));
    line.style.height = thickness + "px";
    line.style.width = cssWidth(props.width, DEFAULTS.width);
    line.style.backgroundColor = cssColor(typeof props.color === "string" ? props.color : null, DEFAULTS.color);
    line.style.borderRadius = thickness >= 2 ? "999px" : "0";
    root.setAttribute("data-align", normAlign(props.align));
    root.setAttribute("data-thickness", String(thickness));
  }

  function absorb(values) {
    // Свойства из сообщения авторитетны: чего нет в props — берём из DEFAULTS,
    // а не из устаревшего query-параметра iframe.
    var out = copyDefaults();
    if (values && typeof values === "object") {
      for (var k in values) {
        if (Object.prototype.hasOwnProperty.call(values, k) && k !== "scene" && values[k] !== undefined) { out[k] = values[k]; }
      }
    }
    return out;
  }

  window.addEventListener("message", function (event) {
    var msg = event.data;
    if (!msg || msg.source !== "sia-scene" || msg.type !== "values") { return; }
    previewing = false;
    props = absorb(msg.values);
    paint();
  });

  // ready — только после установки обработчика values.
  try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}

  // Стартовые параметры: DEFAULTS + query (canvas кладёт props в адрес iframe).
  // Черта не зависит от live-значений и видна сразу, ещё до первого сообщения.
  props = copyDefaults();
  var query = new URLSearchParams(window.location.search || "");
  ["thickness", "color", "width", "align"].forEach(function (key) {
    if (query.get(key) != null) { props[key] = query.get(key); }
  });
  paint();

  if (embedded) { return; }

  // Автономный предпросмотр: widget.json → params поверх DEFAULTS, затем query.
  previewing = true;
  fetch("widget.json", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (w) {
      if (!previewing) { return; }
      var params = (w && (w.params || w.demo)) || {};
      var base = absorb(params);
      props = base;
      ["thickness", "color", "width", "align"].forEach(function (key) {
        if (query.get(key) != null) { props[key] = query.get(key); }
      });
      paint();
    })
    .catch(function () { /* DEFAULTS + query уже показаны */ });
})();
