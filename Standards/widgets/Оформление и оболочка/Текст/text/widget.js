/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* SiaPLC-HMI-Mini · text · 1.1.0 · заголовок/подпись HMI.
   Контракт: после установки обработчиков шлём родителю ready.
   Приём sia-scene:values → props = values, scene = props.scene || {values: props}.
   В редакторе приходит просто props (демо), в live — props.scene.values (живые данные). */
(function () {
  "use strict";

  // Должно совпадать с widget.json → params (проверяется smoke-тестом).
  var DEFAULTS = {"text":"Линия №1","bind":"","size":"md","tone":"normal","align":"left"};

  var root = document.getElementById("textRoot");
  var valueNode = document.getElementById("text");
  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var current = null;
  var previewing = false;

  function trim(v) { return v == null ? "" : String(v).trim(); }

  function firstText(list) {
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      if (v !== undefined && v !== null && String(v) !== "") { return String(v); }
    }
    return "";
  }

  function formatValue(v) {
    if (v === undefined || v === null) { return ""; }
    if (typeof v === "object") {
      try { return JSON.stringify(v); } catch (e) { return String(v); }
    }
    if (typeof v === "boolean") { return v ? "да" : "нет"; }
    return String(v);
  }

  var TONES = { normal: 1, muted: 1, accent: 1, ok: 1, warn: 1, bad: 1 };
  var TONE_ALIASES = {
    info: "accent", primary: "accent",
    success: "ok", good: "ok",
    warning: "warn",
    error: "bad", alarm: "bad", danger: "bad",
    secondary: "muted", dim: "muted"
  };

  function normTone(v) {
    var t = trim(v).toLowerCase();
    if (TONES[t]) { return t; }
    if (TONE_ALIASES[t]) { return TONE_ALIASES[t]; }
    return "normal";
  }

  function normAlign(v) {
    var a = trim(v).toLowerCase();
    return (a === "center" || a === "right") ? a : "left";
  }

  var SIZES = { sm: 1, md: 1, lg: 1, xl: 1 };
  function normSize(v) {
    var s = trim(v).toLowerCase();
    if (SIZES[s]) { return s; }
    if (/^[1-9][0-9]{0,2}$/.test(s)) { return s; } // числовой размер в px
    return "md";
  }

  // Что показать: связанное значение из scene.values[bind] важнее статичного текста.
  function resolve(props) {
    var p = props || {};
    var bind = trim(p.bind);
    if (bind && current) {
      var values = current.sceneValues || {};
      var bound = values[bind];
      if (bound !== undefined && bound !== null && bound !== "") { return formatValue(bound); }
      // В live связанное значение ещё не пришло — не подменяем его статичным демо.
      if (current.live) { return ""; }
    }
    return firstText([p.text, p.title, p.value]);
  }

  function paint() {
    if (!root || !valueNode || !current) { return; }
    var p = current.props || {};
    var text = resolve(p);
    var size = normSize(p.size);
    valueNode.textContent = text;
    root.setAttribute("data-size", size);
    root.setAttribute("data-tone", normTone(p.tone));
    root.setAttribute("data-align", normAlign(p.align));
    root.setAttribute("data-state", text === "" ? "empty" : "ready");
    if (/^[1-9][0-9]{0,2}$/.test(size)) { valueNode.style.fontSize = size + "px"; }
    else { valueNode.style.fontSize = ""; }
  }

  window.addEventListener("message", function (event) {
    var msg = event.data;
    if (!msg || msg.source !== "sia-scene" || msg.type !== "values") { return; }
    var props = (msg.values && typeof msg.values === "object") ? msg.values : {};
    var hasScene = !!(props.scene && typeof props.scene === "object");
    var scene = hasScene ? props.scene : { values: props };
    var sceneValues = (scene.values && typeof scene.values === "object") ? scene.values : {};
    current = { props: props, sceneValues: sceneValues, live: hasScene };
    previewing = false;
    paint();
  });

  // ready — только после установки обработчика values.
  try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}

  if (embedded) {
    // До первого sia-scene:values не показываем демо-текст «Линия №1»:
    // блок пустой и невидимый (data-state="pending" из widget.html).
    return;
  }

  // Автономный предпросмотр widget.html: widget.json → params, затем query.
  var query = new URLSearchParams(window.location.search || "");

  function loadPreview(widget) {
    var base = {};
    var k;
    for (k in DEFAULTS) { if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) { base[k] = DEFAULTS[k]; } }
    var params = (widget && (widget.params || widget.demo)) || {};
    for (k in params) {
      if (Object.prototype.hasOwnProperty.call(params, k) && params[k] !== undefined) { base[k] = params[k]; }
    }
    ["text", "bind", "size", "tone", "align"].forEach(function (key) {
      if (query.get(key) != null) { base[key] = query.get(key); }
    });
    current = { props: base, sceneValues: base, live: false };
    paint();
  }

  previewing = true;
  loadPreview(null);
  fetch("widget.json", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (w) { if (previewing) { loadPreview(w); } })
    .catch(function () { /* встроенные DEFAULTS уже показаны */ });
})();
