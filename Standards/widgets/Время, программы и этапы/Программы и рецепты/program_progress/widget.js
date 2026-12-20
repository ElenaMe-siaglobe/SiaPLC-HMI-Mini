/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Прогресс программы: подпись и процент из scene.values (bind/progress/value/percent).
   В редакторе рисуется demo; в live до первого scene значения не выдумываются. */
(function () {
  "use strict";

  var DEFAULTS = {"label":"P3 · Стандарт 121/40","value":0,"decimals":0,"showBar":true,"card":true,"background":true,"bind":"progress","labelBind":"programLabel"};
  var DEMO = {
    "type": "program_progress",
    "label": "P3 · Стандарт 121/40",
    "value": 0,
    "decimals": 0,
    "showBar": true,
    "card": true,
    "background": true,
    "bind": "progress",
    "labelBind": "programLabel"
  };

  var isEmbedded = !!(window.__siaEmbedded || window.parent !== window);
  var query = readQuery();
  var baseProps = normalizeProps(Object.assign({}, DEFAULTS, query));
  var state = {
    mode: isEmbedded ? "waiting" : "edit",
    props: Object.assign({}, baseProps),
    value: null,
    label: "—",
    signature: ""
  };

  function boolValue(value, fallback) {
    if (value === true || value === false) { return value; }
    if (typeof value === "number") { return value !== 0; }
    if (typeof value === "string") {
      var t = value.trim().toLowerCase();
      if (t === "1" || t === "true" || t === "yes" || t === "on" || t === "да") { return true; }
      if (t === "0" || t === "false" || t === "no" || t === "off" || t === "нет") { return false; }
    }
    return fallback;
  }

  function numberOrNull(value) {
    if (value == null || value === "") { return null; }
    if (typeof value === "number") { return isFinite(value) ? value : null; }
    var text = String(value).trim().replace(",", ".");
    if (!text) { return null; }
    var n = Number(text);
    return isFinite(n) ? n : null;
  }

  function normalizeProps(raw) {
    var p = Object.assign({}, raw || {});
    ["showBar", "card", "background"].forEach(function (key) {
      if (p[key] !== undefined) { p[key] = boolValue(p[key], DEFAULTS[key]); }
    });
    ["label", "bind", "labelBind"].forEach(function (key) {
      if (p[key] != null && typeof p[key] !== "object") { p[key] = String(p[key]); }
    });
    var d = numberOrNull(p.decimals);
    p.decimals = d == null ? DEFAULTS.decimals : Math.max(0, Math.min(3, Math.round(d)));
    return p;
  }

  function readQuery() {
    var out = {};
    var q;
    try { q = new URLSearchParams(window.location.search || ""); } catch (e) { return out; }
    Object.keys(DEFAULTS).forEach(function (key) {
      if (q.get(key) != null) { out[key] = q.get(key); }
    });
    if (q.get("bg") != null) { out.background = q.get("bg"); }
    if (q.get("chrome") != null && /^(0|false|no|off)$/i.test(String(q.get("chrome")))) {
      out.card = false;
      out.background = false;
    }
    return out;
  }

  function mergeProps(raw) {
    return normalizeProps(Object.assign({}, DEFAULTS, query, raw || {}));
  }

  function clampPercent(value) {
    var n = numberOrNull(value);
    if (n == null) { return null; }
    return Math.max(0, Math.min(100, n));
  }

  function formatPercent(value, decimals) {
    if (value == null) { return "—"; }
    var d = Math.max(0, Math.min(3, Math.round(Number(decimals) || 0)));
    return value.toFixed(d) + "%";
  }

  function liveValue(p, values) {
    var bind = String(p.bind == null ? "" : p.bind).trim();
    if (bind) {
      var bound = numberOrNull(values[bind]);
      if (bound != null) { return bound; }
    }
    var candidates = ["progress", "value", "percent"];
    for (var i = 0; i < candidates.length; i++) {
      var n = numberOrNull(values[candidates[i]]);
      if (n != null) { return n; }
    }
    return null;
  }

  function liveLabel(p, values) {
    var bind = String(p.labelBind == null ? "" : p.labelBind).trim();
    if (bind && values[bind] != null && values[bind] !== "") { return String(values[bind]); }
    if (values.programLabel != null && values.programLabel !== "") { return String(values.programLabel); }
    if (values.programName != null && values.programName !== "") { return String(values.programName); }
    if (p.label != null && String(p.label) !== DEFAULTS.label) { return String(p.label); }
    return "—";
  }

  function render() {
    var card = document.getElementById("wb");
    var label = document.getElementById("label");
    var value = document.getElementById("value");
    var track = document.getElementById("track");
    var fill = document.getElementById("fill");
    if (!card || !label || !value || !track || !fill) { return; }
    var p = state.props;
    var waiting = state.mode === "waiting";
    var percent = state.value == null ? null : clampPercent(state.value);
    var shown = waiting ? "—" : formatPercent(percent, p.decimals);
    var barVisible = p.showBar !== false && percent != null;
    var sig = JSON.stringify([state.mode, state.label, shown, barVisible, percent, p.card, p.background]);
    if (sig === state.signature) { return; }
    state.signature = sig;

    label.textContent = waiting ? "—" : state.label;
    label.title = waiting ? "" : state.label;
    value.textContent = shown;
    track.classList.toggle("hidden", p.showBar === false);
    track.classList.toggle("is-unavailable", percent == null);
    track.style.visibility = barVisible || (p.showBar !== false && percent != null) ? "" : "hidden";
    fill.style.width = (percent == null ? 0 : percent) + "%";
    if (percent == null) { track.removeAttribute("aria-valuenow"); }
    else { track.setAttribute("aria-valuenow", String(percent)); }

    card.classList.toggle("no-card", p.card === false);
    card.classList.toggle("no-background", p.background === false);
    card.classList.toggle("is-waiting", waiting);
    card.dataset.mode = state.mode;
    card.dataset.value = percent == null ? "" : String(percent);
    card.setAttribute("aria-busy", waiting ? "true" : "false");
    document.body.classList.toggle("no-background", p.background === false);
  }

  function showDemo(raw) {
    var p = mergeProps(raw);
    state.mode = "edit";
    state.props = p;
    state.label = p.label != null ? String(p.label) : DEFAULTS.label;
    state.value = numberOrNull(p.value);
    render();
  }

  function showLive(raw, scene) {
    var p = mergeProps(raw);
    var values = scene && scene.values && typeof scene.values === "object" ? scene.values : {};
    state.mode = "live";
    state.props = p;
    state.label = liveLabel(p, values);
    state.value = liveValue(p, values);
    render();
  }

  function showWaiting() {
    state.mode = "waiting";
    state.props = Object.assign({}, baseProps);
    state.label = "—";
    state.value = null;
    render();
  }

  function begin() {
    window.addEventListener("message", function (event) {
      var message = event && event.data;
      if (!message || message.source !== "sia-scene" || message.type !== "values") { return; }
      var raw = message.values && typeof message.values === "object" ? message.values : {};
      if (raw.scene && typeof raw.scene === "object") {
        showLive(raw, raw.scene);
      } else {
        showDemo(raw);
      }
    });

    if (isEmbedded) { showWaiting(); } else { showDemo(query); }
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
  }

  if (document.readyState !== "loading") { begin(); }
  else { document.addEventListener("DOMContentLoaded", begin); }
})();
