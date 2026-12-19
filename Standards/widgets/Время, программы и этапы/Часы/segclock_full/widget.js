/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Полные 7-сегментные часы: 24/12 ч, секунды, дата и статистика.
   В live время берётся из scene.values[bind] (time/deviceTime), дата/статистика — из scene.values.
   В редакторе и demo — локальные часы. В live недостающие поля показываются как «—», не выдумываются. */
(function () {
  "use strict";

  var DEFAULTS = {"title":"Часы 7-сег (полные)","format":"24h","seconds":true,"seconds_small":false,"blink":true,"theme":"amber","show_date":true,"show_stats":true,"bind":"time","card":true,"background":true};
  var DEMO = {"type":"segclock_full","title":"Часы 7-сег (полные)","format":"24h","seconds":true,"seconds_small":false,"blink":true,"theme":"amber","show_date":true,"show_stats":true,"bind":"time","card":true,"background":true};
  var SEG_MAP = {
    "0": "abcdef", "1": "bc", "2": "abdeg", "3": "abcdg", "4": "bcfg", "5": "acdfg",
    "6": "acdefg", "7": "abc", "8": "abcdefg", "9": "abcdfg", "-": "g", " ": ""
  };
  var THEMES = {
    amber: { on: "#ffb648", off: "#2b1c08", glow: "rgba(255, 182, 72, 0.55)" },
    green: { on: "#54ff7d", off: "#0d2a16", glow: "rgba(84, 255, 125, 0.55)" },
    ice: { on: "#5ad1ff", off: "#0c2430", glow: "rgba(90, 209, 255, 0.55)" },
    red: { on: "#ff5a4e", off: "#30100d", glow: "rgba(255, 90, 78, 0.55)" },
    violet: { on: "#c98bff", off: "#241333", glow: "rgba(201, 139, 255, 0.55)" }
  };
  var DOW = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];
  var MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня",
    "июля", "августа", "сентября", "октября", "ноября", "декабря"];

  var isEmbedded = !!(window.__siaEmbedded || window.parent !== window);
  var query = readQuery();
  var baseProps = normalizeProps(Object.assign({}, DEFAULTS, query));
  var state = {
    mode: isEmbedded ? "waiting" : "edit",
    props: Object.assign({}, baseProps),
    parsed: null,
    meta: { date: "—", dow: "", unix: "—", tz: "—", offset: "—" },
    signature: ""
  };
  var digits = [];
  var els = {};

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
    ["seconds", "seconds_small", "blink", "show_date", "show_stats", "card", "background"].forEach(function (key) {
      if (p[key] !== undefined) { p[key] = boolValue(p[key], DEFAULTS[key]); }
    });
    ["title", "format", "theme", "bind"].forEach(function (key) {
      if (p[key] != null && typeof p[key] !== "object") { p[key] = String(p[key]); }
    });
    if (!THEMES[String(p.theme || "").toLowerCase()]) { p.theme = DEFAULTS.theme; }
    else { p.theme = String(p.theme).toLowerCase(); }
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

  function parseDayDate(text) {
    var match = /^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})$/.exec(String(text == null ? "" : text).trim());
    if (!match) { return null; }
    var date = new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
    return isNaN(date.getTime()) ? null : date;
  }

  function demoMeta() {
    var now = new Date();
    var tz = "—";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "—"; } catch (e) {}
    var off = -now.getTimezoneOffset();
    var sign = off >= 0 ? "+" : "-";
    var abs = Math.abs(off);
    return {
      date: now.getDate() + " " + MONTHS[now.getMonth()] + " " + now.getFullYear(),
      dow: DOW[now.getDay()],
      unix: String(Math.floor(now.getTime() / 1000)),
      tz: tz,
      offset: "UTC" + sign + Math.floor(abs / 60) + ":" + pad2(abs % 60)
    };
  }

  function firstScalar() {
    for (var i = 0; i < arguments.length; i++) {
      var v = arguments[i];
      if (v != null && typeof v !== "object" && v !== "") { return v; }
    }
    return null;
  }

  function liveMeta(values) {
    var date = firstScalar(values.date, values.dateText);
    var dow = firstScalar(values.weekday, values.dayOfWeek);
    if (dow == null && date != null) {
      var d = parseDayDate(date);
      if (d) { dow = DOW[d.getDay()]; }
    }
    var unix = firstScalar(values.unix, values.timestamp, values.unixTime);
    var tz = firstScalar(values.timezone, values.tz, values.timeZone);
    var offset = firstScalar(values.utcOffset, values.offset, values.timezoneOffset);
    return {
      date: date == null ? "—" : String(date),
      dow: dow == null ? "" : String(dow),
      unix: unix == null ? "—" : String(unix),
      tz: tz == null ? "—" : String(tz),
      offset: offset == null ? "—" : String(offset)
    };
  }

  function setupDigits() {
    digits = Array.prototype.map.call(document.querySelectorAll(".digit"), function (el) {
      var segs = {};
      "abcdefg".split("").forEach(function (name) {
        var seg = document.createElement("i");
        seg.className = "seg s-" + name;
        el.appendChild(seg);
        segs[name] = seg;
      });
      return segs;
    });
  }

  function setDigit(segs, ch) {
    var lit = SEG_MAP[ch] != null ? SEG_MAP[ch] : "";
    "abcdefg".split("").forEach(function (name) {
      segs[name].classList.toggle("on", lit.indexOf(name) >= 0);
    });
  }

  function applyTheme(name) {
    var theme = THEMES[String(name || "").toLowerCase()] || THEMES.amber;
    var root = document.documentElement.style;
    root.setProperty("--on", theme.on);
    root.setProperty("--off", theme.off);
    root.setProperty("--glow", theme.glow);
  }

  function computeShowSeconds(p, parsed) {
    return !!(parsed && parsed.hasSeconds && p.seconds !== false);
  }

  function render() {
    if (!els.wb) { return; }
    var p = state.props;
    var waiting = state.mode === "waiting";
    var parsed = waiting ? null : state.parsed;
    var showSec = computeShowSeconds(p, parsed);
    var h24 = !/(12|ampm)/i.test(String(p.format == null ? "24h" : p.format));
    var h = parsed ? parsed.h : 0;
    var meridiem = "";
    var hh = "  ";
    if (parsed) {
      if (!h24) {
        meridiem = h >= 12 ? "PM" : "AM";
        h = h % 12 || 12;
        hh = h < 10 ? " " + h : String(h);
      } else {
        hh = pad2(h);
      }
    }
    var chars = (parsed ? hh + pad2(parsed.m) + (showSec ? pad2(parsed.s) : "") : "").padEnd(6, " ");
    var colonOn = !!parsed && (!p.blink || !showSec || parsed.s % 2 === 0);
    var timeText = parsed ? pad2(parsed.h) + ":" + pad2(parsed.m) + (parsed.hasSeconds ? ":" + pad2(parsed.s) : "") : "";
    var sig = JSON.stringify([
      state.mode, p.title, p.format, p.seconds, p.seconds_small, p.blink, p.theme,
      p.show_date, p.show_stats, p.card, p.background, chars, colonOn, timeText,
      state.meta.date, state.meta.dow, state.meta.unix, state.meta.tz, state.meta.offset
    ]);
    if (sig === state.signature) { return; }
    state.signature = sig;

    applyTheme(p.theme);
    els.title.textContent = p.title != null ? p.title : "";
    els.title.classList.toggle("gone", p.title == null || String(p.title) === "");
    for (var i = 0; i < digits.length; i++) { setDigit(digits[i], chars.charAt(i)); }
    els.display.classList.toggle("small-sec", p.seconds_small === true && showSec);
    els.display.dataset.time = timeText;
    els.c1.classList.toggle("on", colonOn);
    els.gss.classList.toggle("gone", !showSec);
    els.ampm.classList.toggle("gone", h24);
    els.am.classList.toggle("lit", p.format && !h24 && meridiem.indexOf("AM") >= 0);
    els.pm.classList.toggle("lit", p.format && !h24 && meridiem.indexOf("PM") >= 0);

    els.dateRow.classList.toggle("gone", p.show_date === false);
    els.dow.textContent = state.meta.dow;
    els.date.textContent = state.meta.date;
    els.panel.classList.toggle("gone", p.show_stats === false);
    els.unix.textContent = state.meta.unix;
    els.tz.textContent = state.meta.tz;
    els.offset.textContent = state.meta.offset;

    els.wb.classList.toggle("no-card", p.card === false);
    els.wb.classList.toggle("no-background", p.background === false);
    els.wb.classList.toggle("is-waiting", waiting);
    els.wb.dataset.mode = state.mode;
    els.wb.dataset.time = timeText;
    els.wb.setAttribute("aria-busy", waiting ? "true" : "false");
    document.body.classList.toggle("no-background", p.background === false);
  }

  function showDemo(raw) {
    var p = mergeProps(raw);
    state.mode = "edit";
    state.props = p;
    state.parsed = fromDate(new Date());
    state.meta = demoMeta();
    render();
  }

  function showLive(raw, scene) {
    var p = mergeProps(raw);
    var values = scene && scene.values && typeof scene.values === "object" ? scene.values : {};
    state.mode = "live";
    state.props = p;
    state.parsed = liveTimeValue(p, values);
    state.meta = liveMeta(values);
    render();
  }

  function showWaiting() {
    state.mode = "waiting";
    state.props = Object.assign({}, baseProps);
    state.parsed = null;
    state.meta = { date: "—", dow: "", unix: "—", tz: "—", offset: "—" };
    render();
  }

  function tick() {
    if (state.mode === "edit") {
      state.parsed = fromDate(new Date());
      state.meta = demoMeta();
      render();
    }
  }

  function begin() {
    els = {
      wb: document.getElementById("wb"),
      display: document.getElementById("display"),
      c1: document.getElementById("c1"),
      gss: document.getElementById("g-ss"),
      ampm: document.getElementById("ampm"),
      am: document.querySelector('[data-ampm="am"]'),
      pm: document.querySelector('[data-ampm="pm"]'),
      dow: document.getElementById("dow"),
      date: document.getElementById("date"),
      dateRow: document.querySelector(".date-row"),
      panel: document.getElementById("stats"),
      unix: document.getElementById("unix"),
      tz: document.getElementById("tz"),
      offset: document.getElementById("offset"),
      title: document.getElementById("title")
    };
    setupDigits();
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
