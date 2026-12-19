/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* SiaPLC-HMI-Mini · text_card · 1.1.0 · текст/статус/режим в плашке.
   Контракт: после установки обработчиков шлём родителю ready.
   Приём sia-scene:values → props = values, scene = props.scene || {values: props}.
   В редакторе приходит просто props (демо), в live — props.scene.values (живые данные). */
(function () {
  "use strict";

  // Должно совпадать с widget.json → params (проверяется smoke-тестом).
  var DEFAULTS = {"text":"Ожидание","orientation":"vertical","card":true,"background":true,"tone":"normal","bind":""};

  var card = document.getElementById("card");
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
    if (typeof v === "boolean") { return v ? "ВКЛ" : "ВЫКЛ"; }
    return String(v);
  }

  // Флаги приходят и boolean, и строкой "false"/"0"/"off" (query-параметры панели).
  function flag(v, fallback) {
    if (v === undefined || v === null || v === "") { return fallback; }
    if (v === true || v === 1) { return true; }
    if (v === false || v === 0) { return false; }
    var s = String(v).toLowerCase();
    if (s === "0" || s === "false" || s === "no" || s === "off") { return false; }
    if (s === "1" || s === "true" || s === "yes" || s === "on") { return true; }
    return fallback;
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
    return firstText([p.text, p.value, p.title]);
  }

  function paint() {
    if (!card || !valueNode || !current) { return; }
    var p = current.props || {};
    var text = resolve(p);
    var horizontal = trim(p.orientation).toLowerCase() === "horizontal";
    var cardOn = flag(p.card, true);
    var backgroundOn = flag(p.background, true);

    valueNode.textContent = text;
    card.classList.toggle("horizontal", horizontal);
    card.classList.toggle("vertical", !horizontal);
    card.classList.toggle("no-card", !cardOn);
    document.body.classList.toggle("no-background", !backgroundOn);
    card.setAttribute("data-tone", normTone(p.tone));
    card.setAttribute("data-state", text === "" ? "empty" : "ready");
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
    // До первого sia-scene:values плашка пустая и невидимая (data-state="pending").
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
    ["text", "orientation", "tone", "bind"].forEach(function (key) {
      if (query.get(key) != null) { base[key] = query.get(key); }
    });
    if (query.get("card") != null) { base.card = !isOff(query.get("card")); }
    var bg = query.get("background");
    if (bg == null) { bg = query.get("bg"); }
    if (bg != null) { base.background = !isOff(bg); }
    if (isOff(query.get("chrome"))) { base.card = false; base.background = false; }
    current = { props: base, sceneValues: base, live: false };
    paint();
  }

  function isOff(value) {
    if (value == null) { return false; }
    var text = String(value).toLowerCase();
    return text === "0" || text === "false" || text === "no" || text === "off";
  }

  previewing = true;
  loadPreview(null);
  fetch("widget.json", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (w) { if (previewing) { loadPreview(w); } })
    .catch(function () { /* встроенные DEFAULTS уже показаны */ });
})();
