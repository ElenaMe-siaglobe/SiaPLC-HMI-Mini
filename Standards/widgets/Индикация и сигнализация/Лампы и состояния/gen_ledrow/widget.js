/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* Ряд светодиодов — реальные биты регистра из live-значения: число-маска (bit0 — первый), массив, строка «1010…». Без случайной анимации. */
(function () {
  "use strict";

  var EMBEDDED = !!(window.__siaEmbedded || window.parent !== window);
  var DEFAULTS = {
    title: "Индикация", bind: "", value: 0, count: 8,
    colorOn: "#7ee0a1", colorOff: "#22304f"
  };
  var state = { props: DEFAULTS, live: DEFAULTS, hasScene: false };
  var gotMessage = false;
  var signature = "";
  var dots = [];

  function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }

  function truthy(v) {
    if (v === true || v === 1) return true;
    if (v === false || v === 0 || v == null) return false;
    var s = String(v).trim().toLowerCase();
    return s === "1" || s === "true" || s === "on" || s === "yes" || s === "вкл";
  }

  function bindKey(p) {
    var b = p.bind != null ? String(p.bind).trim() : "";
    if (b) return b;
    var t = p.tag != null ? String(p.tag).trim() : "";
    return t;
  }

  function parseBits(raw, baseCount) {
    if (raw === undefined || raw === null || raw === "") return { known: false, bits: [], count: baseCount };
    var out = [];
    if (Array.isArray(raw)) {
      if (!raw.length) return { known: false, bits: [], count: baseCount };
      out = raw.slice(0, 32).map(truthy);
      return { known: true, bits: out, count: Math.max(baseCount, out.length) };
    }
    if (typeof raw === "boolean") return { known: true, bits: [raw], count: baseCount };
    if (typeof raw === "number") {
      if (!isFinite(raw)) return { known: false, bits: [], count: baseCount };
      var n = Math.floor(Math.abs(raw));
      for (var i = 0; i < baseCount; i++) out.push(Math.floor(n / Math.pow(2, i)) % 2 === 1);
      return { known: true, bits: out, count: baseCount };
    }
    var s = String(raw).trim();
    if (!s) return { known: false, bits: [], count: baseCount };
    if (/^[01]+$/.test(s)) {
      out = s.slice(0, 32).split("").map(function (ch) { return ch === "1"; });
    } else {
      out = s.slice(0, 256).split(/[\s,;|]+/).filter(Boolean).slice(0, 32).map(truthy);
    }
    for (var j = out.length; j < baseCount; j++) out.push(false);
    return { known: out.length > 0, bits: out, count: baseCount };
  }

  function ensureRow(count) {
    if (String(count) === signature) return;
    signature = String(count);
    var row = document.getElementById("row");
    if (!row) return;
    row.textContent = "";
    dots = [];
    for (var i = 0; i < count; i++) {
      var d = document.createElement("span");
      d.className = "led";
      d.setAttribute("role", "img");
      d.setAttribute("aria-label", "Светодиод " + (i + 1) + ": выкл");
      row.appendChild(d);
      dots.push(d);
    }
  }

  function render() {
    var p = state.props;
    var card = document.getElementById("card");
    if (!card) return;
    var num = parseInt(p.count, 10);
    var baseCount = num > 0 ? Math.min(32, num) : DEFAULTS.count;

    var key = bindKey(p);
    var raw, known;
    if (key && has(state.live, key)) {
      raw = state.live[key]; known = raw !== undefined && raw !== null;
    } else if (state.hasScene) {
      raw = undefined; known = false;
    } else if (has(p, "value")) {
      raw = p.value; known = raw !== undefined && raw !== null;
    } else { raw = undefined; known = false; }

    var parsed = known ? parseBits(raw, baseCount) : { known: false, bits: [], count: baseCount };
    ensureRow(parsed.count);
    var onCount = 0;
    for (var i = 0; i < dots.length; i++) {
      var on = i < parsed.bits.length && parsed.bits[i] === true;
      if (on) onCount++;
      dots[i].classList.toggle("on", on);
      dots[i].setAttribute("aria-label", "Светодиод " + (i + 1) + ": " + (on ? "вкл" : "выкл"));
    }
    card.setAttribute("data-state", !parsed.known ? "unknown" : (onCount > 0 ? "on" : "off"));

    var colorOn = p.colorOn != null && String(p.colorOn) !== "" ? String(p.colorOn) : DEFAULTS.colorOn;
    var colorOff = p.colorOff != null && String(p.colorOff) !== "" ? String(p.colorOff) : DEFAULTS.colorOff;
    card.style.setProperty("--on", colorOn);
    card.style.setProperty("--off", colorOff);
    var title = document.getElementById("title");
    if (title) title.textContent = p.title != null && String(p.title) !== "" ? String(p.title) : DEFAULTS.title;
  }

  function accept(raw) {
    var props = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    var hasScene = !!(props.scene && typeof props.scene === "object" && props.scene.values && typeof props.scene.values === "object");
    state.props = props;
    state.live = hasScene ? props.scene.values : props;
    state.hasScene = hasScene;
    render();
  }

  function boot() {
    render();
    window.addEventListener("message", function (event) {
      var m = event.data;
      if (!m || m.source !== "sia-scene" || m.type !== "values") return;
      gotMessage = true;
      accept(m.values);
    });
    if (EMBEDDED) {
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }
    fetch("widget.json", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (w) {
        if (gotMessage) return;
        var p = (w && (w.params || w.demo)) || {};
        var merged = {};
        Object.keys(DEFAULTS).forEach(function (k) { merged[k] = has(p, k) ? p[k] : DEFAULTS[k]; });
        Object.keys(p).forEach(function (k) { merged[k] = p[k]; });
        state.props = merged;
        state.live = merged;
        state.hasScene = false;
        render();
      })
      .catch(function () {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
