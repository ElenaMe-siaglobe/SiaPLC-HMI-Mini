/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: siaplc.ru · MANIFEST-CODE-MIT */
/* Универсальный прогресс: значение из scene.values по bind (progress/value/percent).
   В редакторе — demo по params; в live до первого scene и без числа — «—» и скрытая шкала. */
(function () {
  "use strict";

  var DEFAULTS = {"title":"Программа","value":47,"unit":"%","min":0,"max":100,"decimals":0,"warnHigh":null,"alarmHigh":null,"surface":"card","accent":"auto","hint":"ожидание","bind":"progress"};
  var DEMO = {"type":"progress","title":"Программа","value":47,"unit":"%","min":0,"max":100,"decimals":0,"warnHigh":null,"alarmHigh":null,"surface":"card","accent":"auto","hint":"ожидание","bind":"progress"};

  var isEmbedded = !!(window.__siaEmbedded || window.parent !== window);
  var query = readQuery();
  var baseProps = normalizeProps(Object.assign({}, DEFAULTS, query));
  var state = {
    mode: isEmbedded ? "waiting" : "edit",
    props: Object.assign({}, baseProps),
    value: null,
    hint: "—",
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
    ["title", "unit", "surface", "accent", "hint", "bind"].forEach(function (key) {
      if (p[key] != null && typeof p[key] !== "object") { p[key] = String(p[key]); }
    });
    ["min", "max"].forEach(function (key) {
      var n = numberOrNull(p[key]);
      p[key] = n == null ? DEFAULTS[key] : n;
    });
    var d = numberOrNull(p.decimals);
    p.decimals = d == null ? DEFAULTS.decimals : Math.max(0, Math.min(3, Math.round(d)));
    ["warnHigh", "alarmHigh"].forEach(function (key) {
      p[key] = numberOrNull(p[key]);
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
    if (q.get("chrome") != null && /^(0|false|no|off)$/i.test(String(q.get("chrome")))) {
      out.surface = "none";
    }
    return out;
  }

  function mergeProps(raw) {
    return normalizeProps(Object.assign({}, DEFAULTS, query, raw || {}));
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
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

  function liveHint(values) {
    if (values.hint != null && typeof values.hint !== "object" && String(values.hint) !== "") {
      return String(values.hint);
    }
    return "";
  }

  function toneFor(p, value) {
    if (value == null) { return "normal"; }
    if (p.alarmHigh != null && value >= p.alarmHigh) { return "alarm"; }
    if (p.warnHigh != null && value >= p.warnHigh) { return "warn"; }
    var accent = String(p.accent == null ? "auto" : p.accent).trim().toLowerCase();
    if (accent === "warn" || accent === "amber" || accent === "yellow") { return "warn"; }
    if (accent === "alarm" || accent === "red" || accent === "danger") { return "alarm"; }
    if (accent === "green" || accent === "emerald" || accent === "success") { return "green"; }
    return "normal";
  }

  function applyCustomAccent(fill, p, tone) {
    fill.style.background = "";
    if (tone !== "normal") { return; }
    var accent = String(p.accent == null ? "" : p.accent).trim();
    if (/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/i.test(accent)) {
      fill.style.background = accent;
    }
  }

  function render() {
    var card = document.querySelector(".progress-card");
    var titleEl = document.getElementById("title");
    var valEl = document.getElementById("val");
    var hintEl = document.getElementById("hint");
    var trackEl = document.querySelector(".progress-track");
    var fillEl = document.getElementById("fill");
    if (!card || !titleEl || !valEl || !hintEl || !trackEl || !fillEl) { return; }
    var p = state.props;
    var waiting = state.mode === "waiting";
    var min = p.min;
    var max = p.max;
    if (max <= min) { max = min + 1; }
    var value = waiting ? null : state.value;
    var raw = value == null ? null : clamp(value, min, max);
    var share = raw == null ? 0 : clamp((raw - min) / (max - min), 0, 1);
    var text = raw == null ? "—" : (share * 100).toFixed(p.decimals) + (p.unit != null ? p.unit : "");
    var hint = waiting ? "—" : state.hint;
    var tone = waiting ? "normal" : toneFor(p, value);
    var sig = JSON.stringify([state.mode, p.title, text, hint, share, tone, p.surface, p.card, p.accent]);
    if (sig === state.signature) { return; }
    state.signature = sig;

    titleEl.textContent = p.title != null ? p.title : "";
    valEl.textContent = text;
    hintEl.textContent = hint;
    hintEl.style.display = hint.length > 0 ? "" : "none";
    fillEl.style.width = (share * 100).toFixed(1) + "%";
    trackEl.style.visibility = raw == null ? "hidden" : "";
    if (raw == null) { trackEl.removeAttribute("aria-valuenow"); }
    else { trackEl.setAttribute("aria-valuenow", String(Math.round(share * 1000) / 10)); }
    trackEl.setAttribute("aria-valuetext", text);

    card.classList.remove("tone-normal", "tone-warn", "tone-alarm", "tone-green");
    card.classList.add("tone-" + tone);
    card.classList.toggle("no-surface", p.surface === "none" || p.surface === "plain" || p.surface === "flat" || p.surface === "transparent");
    card.classList.toggle("is-waiting", waiting);
    card.dataset.mode = state.mode;
    card.dataset.value = raw == null ? "" : String(raw);
    card.setAttribute("aria-busy", waiting ? "true" : "false");
    applyCustomAccent(fillEl, p, tone);
  }

  function showDemo(raw) {
    var p = mergeProps(raw);
    state.mode = "edit";
    state.props = p;
    state.value = numberOrNull(p.value);
    state.hint = p.hint != null ? String(p.hint) : "";
    render();
  }

  function showLive(raw, scene) {
    var p = mergeProps(raw);
    var values = scene && scene.values && typeof scene.values === "object" ? scene.values : {};
    state.mode = "live";
    state.props = p;
    state.value = liveValue(p, values);
    state.hint = liveHint(values);
    render();
  }

  function showWaiting() {
    state.mode = "waiting";
    state.props = Object.assign({}, baseProps);
    state.value = null;
    state.hint = "—";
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
