/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Цифровые часы: время из scene.values[bind] (по умолчанию time), затем deviceTime/time.
   В редакторе и автономном demo — локальные часы; в live без значения — «—», не локальное время. */
(function () {
  "use strict";

  var DEFAULTS = {"format":"HH:MM:SS","title":"Время","bind":"time","card":true,"background":true};
  var DEMO = {"type":"clock","format":"HH:MM:SS","title":"Время","bind":"time","card":true,"background":true};

  var isEmbedded = !!(window.__siaEmbedded || window.parent !== window);
  var query = readQuery();
  var baseProps = normalizeProps(Object.assign({}, DEFAULTS, query));
  var state = {
    mode: isEmbedded ? "waiting" : "edit",
    props: Object.assign({}, baseProps),
    parsed: null,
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

  function normalizeProps(raw) {
    var p = Object.assign({}, raw || {});
    ["card", "background"].forEach(function (key) {
      if (p[key] !== undefined) { p[key] = boolValue(p[key], DEFAULTS[key]); }
    });
    ["format", "title", "bind"].forEach(function (key) {
      if (p[key] != null && typeof p[key] !== "object") { p[key] = String(p[key]); }
    });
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

  function pad2(n) {
    n = Number(n) || 0;
    return (n < 10 ? "0" : "") + n;
  }

  function fromDate(date) {
    return { h: date.getHours(), m: date.getMinutes(), s: date.getSeconds(), hasSeconds: true };
  }

  function parseClock(value) {
    if (value == null || value === "") { return null; }
    if (value instanceof Date && !isNaN(value.getTime())) { return fromDate(value); }
    if (typeof value === "number") {
      if (!isFinite(value)) { return null; }
      if (value >= 0 && value < 86400) {
        var total = Math.floor(value);
        return { h: Math.floor(total / 3600), m: Math.floor(total / 60) % 60, s: total % 60, hasSeconds: true };
      }
      if (value >= 1e9) {
        var d = new Date(value >= 1e12 ? value : value * 1000);
        if (!isNaN(d.getTime())) { return fromDate(d); }
      }
      return null;
    }
    var text = String(value).trim();
    if (!text) { return null; }
    var match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:[.,]\d+)?$/.exec(text);
    if (match) {
      var h = Number(match[1]), m = Number(match[2]), s = match[3] == null ? 0 : Number(match[3]);
      if (h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) { return null; }
      return { h: h, m: m, s: s, hasSeconds: match[3] != null };
    }
    if (/^[+-]?\d+(?:[.,]\d+)?$/.test(text)) {
      return parseClock(Number(text.replace(",", ".")));
    }
    if (/[-T]/.test(text)) {
      var parsedDate = new Date(text);
      if (!isNaN(parsedDate.getTime())) { return fromDate(parsedDate); }
    }
    return null;
  }

  function formatClock(parsed, format) {
    if (!parsed) { return "—"; }
    var wantsSeconds = /S/i.test(String(format == null ? DEFAULTS.format : format));
    var base = pad2(parsed.h) + ":" + pad2(parsed.m);
    return wantsSeconds && parsed.hasSeconds ? base + ":" + pad2(parsed.s) : base;
  }

  function liveTimeValue(p, values) {
    var bind = String(p.bind == null ? "" : p.bind).trim();
    var candidates = [];
    if (bind) { candidates.push(values[bind]); }
    candidates.push(values.deviceTime);
    candidates.push(values.time);
    for (var i = 0; i < candidates.length; i++) {
      var parsed = parseClock(candidates[i]);
      if (parsed) { return parsed; }
    }
    return null;
  }

  function render() {
    var card = document.getElementById("wb");
    var title = document.getElementById("title");
    var clock = document.getElementById("clock");
    if (!card || !title || !clock) { return; }
    var p = state.props;
    var waiting = state.mode === "waiting";
    var parsed = waiting ? null : state.parsed;
    var text = waiting ? "—" : formatClock(parsed, p.format);
    var sig = JSON.stringify([state.mode, p.title, p.format, p.card, p.background, text]);
    if (sig === state.signature) { return; }
    state.signature = sig;

    title.textContent = p.title != null ? p.title : "";
    clock.textContent = text;
    clock.dataset.time = text === "—" ? "" : text;
    clock.setAttribute("aria-label", text === "—" ? "Время недоступно" : "Время " + text);
    card.classList.toggle("no-card", p.card === false);
    card.classList.toggle("no-background", p.background === false);
    card.classList.toggle("is-waiting", waiting || text === "—");
    card.dataset.mode = state.mode;
    card.setAttribute("aria-busy", waiting ? "true" : "false");
    document.body.classList.toggle("no-background", p.background === false);
  }

  function showDemo(raw) {
    var p = mergeProps(raw);
    state.mode = "edit";
    state.props = p;
    state.parsed = fromDate(new Date());
    render();
  }

  function showLive(raw, scene) {
    var p = mergeProps(raw);
    var values = scene && scene.values && typeof scene.values === "object" ? scene.values : {};
    state.mode = "live";
    state.props = p;
    state.parsed = liveTimeValue(p, values);
    render();
  }

  function showWaiting() {
    state.mode = "waiting";
    state.props = Object.assign({}, baseProps);
    state.parsed = null;
    render();
  }

  function tick() {
    if (state.mode === "edit") {
      state.parsed = fromDate(new Date());
      render();
    }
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
    setInterval(tick, 250);
  }

  if (document.readyState !== "loading") { begin(); }
  else { document.addEventListener("DOMContentLoaded", begin); }
})();
