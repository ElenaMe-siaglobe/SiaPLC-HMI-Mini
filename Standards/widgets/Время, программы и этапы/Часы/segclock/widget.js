/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* 7-сегментные часы с крупными секундами: время из scene.values[bind] (time/deviceTime).
   В редакторе и demo — локальные часы; в live до первого scene/без значения — «—». */
(function () {
  "use strict";

  var DEFAULTS = {"format":"HH:MM:SS","seconds":"auto","blink":true,"color":"#ffd166","title":"Часы (секунды большие)","bind":"time","card":true,"background":true};
  var DEMO = {"type":"segclock","format":"HH:MM:SS","seconds":"auto","blink":true,"color":"#ffd166","title":"Часы (секунды большие)","bind":"time","card":true,"background":true};
  var SEG_MAP = {
    "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd",
    "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg", "-": "g", " ": ""
  };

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

  function safeColor(value) {
    var text = String(value == null ? "" : value).trim();
    if (/^#[0-9a-f]{3,8}$/i.test(text) || /^[a-z]+$/i.test(text) || /^rgba?\([\d\s.,%]+\)$/i.test(text)) { return text; }
    return DEFAULTS.color;
  }

  function normalizeProps(raw) {
    var p = Object.assign({}, raw || {});
    ["blink", "card", "background"].forEach(function (key) {
      if (p[key] !== undefined) { p[key] = boolValue(p[key], DEFAULTS[key]); }
    });
    ["format", "seconds", "title", "bind"].forEach(function (key) {
      if (p[key] != null && typeof p[key] !== "object") { p[key] = String(p[key]); }
    });
    if (p.color !== undefined) { p.color = safeColor(p.color); }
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
    if (/^[+-]?\d+(?:[.,]\d+)?$/.test(text)) { return parseClock(Number(text.replace(",", "."))); }
    if (/[-T]/.test(text)) {
      var parsedDate = new Date(text);
      if (!isNaN(parsedDate.getTime())) { return fromDate(parsedDate); }
    }
    return null;
  }

  function wantsSeconds(p, parsed) {
    if (!parsed || !parsed.hasSeconds) { return false; }
    var pref = String(p.seconds == null ? "auto" : p.seconds).trim().toLowerCase();
    if (pref === "no" || pref === "false" || pref === "0" || pref === "off" || pref === "нет") { return false; }
    if (pref === "yes" || pref === "true" || pref === "1" || pref === "on" || pref === "да") { return true; }
    return /S/i.test(String(p.format == null ? DEFAULTS.format : p.format));
  }

  function cell(ch) {
    if (ch === ":") { return '<div class="seg-digit seg-colon"></div>'; }
    if (ch === ".") { return '<div class="seg-digit seg-dot"></div>'; }
    var lit = SEG_MAP[ch] != null ? SEG_MAP[ch] : SEG_MAP[String(ch).toUpperCase()] || "";
    var bars = "";
    ["a", "b", "c", "d", "e", "f", "g"].forEach(function (s) {
      bars += '<i class="seg-bar seg-' + s + (lit.indexOf(s) >= 0 ? " on" : "") + '"></i>';
    });
    return '<div class="seg-digit">' + bars + "</div>";
  }

  function cells(str) {
    return String(str || "").split("").map(cell).join("");
  }

  function fitSize(host, showSeconds) {
    var w = host.clientWidth || 0;
    var h = host.clientHeight || 0;
    if (w <= 0 || h <= 0) { return 46; }
    var units = showSeconds ? 7.6 : 5.0;
    var byWidth = (w - 30) / units;
    var byHeight = (h - 20) / 1.7;
    var px = Math.floor(Math.min(byWidth, byHeight));
    if (px < 20) { px = 20; }
    if (px > 240) { px = 240; }
    return px;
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
    var host = document.getElementById("wb");
    var titleEl = document.getElementById("title");
    var clockEl = document.getElementById("clock");
    if (!host || !titleEl || !clockEl) { return; }
    var p = state.props;
    var waiting = state.mode === "waiting";
    var parsed = waiting ? null : state.parsed;
    var withSeconds = wantsSeconds(p, parsed);
    var px = fitSize(clockEl, withSeconds);
    var timeText = parsed ? pad2(parsed.h) + ":" + pad2(parsed.m) + (withSeconds ? ":" + pad2(parsed.s) : "") : "";
    var sig = JSON.stringify([state.mode, p.title, p.color, p.blink, p.card, p.background, px, timeText, withSeconds]);
    if (sig === state.signature) { return; }
    state.signature = sig;

    titleEl.textContent = p.title != null ? p.title : "";
    titleEl.style.display = p.title != null && String(p.title) !== "" ? "" : "none";
    host.classList.toggle("no-card", p.card === false);
    host.classList.toggle("no-background", p.background === false);
    host.classList.toggle("is-waiting", waiting || !parsed);
    host.dataset.mode = state.mode;
    host.dataset.time = timeText;
    host.setAttribute("aria-busy", waiting ? "true" : "false");
    clockEl.setAttribute("aria-label", timeText ? "Время " + timeText : "Время недоступно");
    document.body.classList.toggle("no-background", p.background === false);

    if (!parsed) {
      if (clockEl.dataset.rendered !== "empty") {
        clockEl.dataset.rendered = "empty";
        clockEl.innerHTML = '<div class="seg-empty">—</div>';
      }
      return;
    }
    var pxRound = Math.round(px);
    var wrapStyle = "display:inline-flex;flex-wrap:nowrap;align-items:center;justify-content:center;" +
      "gap:calc(var(--seg-w, 46px) * .20);margin:0 auto;max-width:none;" +
      "--seg-color:" + p.color + ";--seg-w:" + pxRound + "px;--seg-h:" + Math.round(pxRound * 1.7) + "px";
    var big = cells(pad2(parsed.h) + ":" + pad2(parsed.m));
    var inner = "";
    if (withSeconds) {
      inner = '<div class="seg-display" style="flex:0 0 auto">' + big +
        '<span class="seg-ss">' + cells(pad2(parsed.s)) + "</span></div>";
    } else {
      inner = '<div class="seg-display" style="flex:0 0 auto">' + big + "</div>";
    }
    var html = '<div class="seg-wrap' + (p.blink ? " seg-blink" : "") + '" style="' + wrapStyle + '">' + inner + "</div>";
    if (clockEl.dataset.rendered !== html) {
      clockEl.dataset.rendered = html;
      clockEl.innerHTML = html;
    }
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
    window.addEventListener("resize", function () { if (state.mode !== "waiting") { state.signature = ""; render(); } });

    if (isEmbedded) { showWaiting(); } else { showDemo(query); }
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    setInterval(tick, 250);
    setTimeout(function () { state.signature = ""; render(); }, 50);
  }

  if (document.readyState !== "loading") { begin(); }
  else { document.addEventListener("DOMContentLoaded", begin); }
})();
