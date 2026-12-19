/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* Ряд ламп (светофор) — три реальных бита из live-значения: массив, строка «101», число-маска (bit0 — красный, bit1 — жёлтый, bit2 — зелёный). */
(function () {
  "use strict";

  var EMBEDDED = !!(window.__siaEmbedded || window.parent !== window);
  var DEFAULTS = {
    title: "Светофор", bind: "", value: 0, labels: "",
    colors: "#ef4444,#eab308,#22c55e"
  };
  var state = { props: DEFAULTS, live: DEFAULTS, hasScene: false };
  var gotMessage = false;
  var lamps = [];
  var builtColors = "";
  var builtLabels = "";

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

  function splitList(text) {
    if (text == null) return [];
    return String(text).split(/[,;|]/).map(function (s) { return s.trim(); });
  }

  function parseBits(raw) {
    if (raw === undefined || raw === null || raw === "") return { known: false, bits: [false, false, false] };
    var out;
    if (Array.isArray(raw)) {
      if (!raw.length) return { known: false, bits: [false, false, false] };
      out = raw.slice(0, 3).map(truthy);
    } else if (typeof raw === "boolean") {
      out = [raw, false, false];
    } else if (typeof raw === "number") {
      if (!isFinite(raw)) return { known: false, bits: [false, false, false] };
      var n = Math.floor(Math.abs(raw));
      out = [n % 2 === 1, Math.floor(n / 2) % 2 === 1, Math.floor(n / 4) % 2 === 1];
    } else {
      var s = String(raw).trim();
      if (!s) return { known: false, bits: [false, false, false] };
      out = /^[01]+$/.test(s)
        ? s.split("").slice(0, 3).map(function (ch) { return ch === "1"; })
        : s.split(/[\s,;|]+/).filter(Boolean).slice(0, 3).map(truthy);
    }
    while (out.length < 3) out.push(false);
    return { known: true, bits: out };
  }

  function ensureLamps(colors, labels) {
    var sig = colors.join("|") + "##" + labels.join("|");
    if (sig === builtColors + "##" + builtLabels) return;
    builtColors = colors.join("|");
    builtLabels = labels.join("|");
    var row = document.getElementById("row");
    if (!row) return;
    row.textContent = "";
    lamps = [];
    for (var i = 0; i < 3; i++) {
      var item = document.createElement("span");
      item.className = "traffic-lamp";
      var dot = document.createElement("span");
      dot.className = "traffic-dot";
      item.appendChild(dot);
      var cap = document.createElement("span");
      cap.className = "traffic-cap";
      cap.textContent = labels[i] || "";
      item.appendChild(cap);
      item.style.setProperty("--c", colors[i] || ["#ef4444", "#eab308", "#22c55e"][i]);
      row.appendChild(item);
      lamps.push(item);
    }
  }

  function render() {
    var p = state.props;
    var card = document.getElementById("card");
    if (!card) return;
    var labels = splitList(p.labels);
    var colors = splitList(p.colors);
    for (var c = 0; c < 3; c++) {
      if (!colors[c]) colors[c] = ["#ef4444", "#eab308", "#22c55e"][c];
      if (labels[c] === undefined) labels[c] = "";
    }
    ensureLamps(colors, labels);

    var key = bindKey(p);
    var raw;
    var known;
    if (key && has(state.live, key)) {
      raw = state.live[key];
      known = raw !== undefined && raw !== null;
    } else if (state.hasScene) {
      raw = undefined; known = false;
    } else if (has(p, "value")) {
      raw = p.value; known = raw !== undefined && raw !== null;
    } else {
      raw = undefined; known = false;
    }
    var parsed = known ? parseBits(raw) : { known: false, bits: [false, false, false] };
    var onCount = 0;
    for (var i = 0; i < lamps.length; i++) {
      var on = parsed.bits[i] === true;
      if (on) onCount++;
      lamps[i].classList.toggle("on", on);
      var name = labels[i] || ["Красный", "Жёлтый", "Зелёный"][i];
      lamps[i].setAttribute("aria-label", name + ": " + (on ? "вкл" : "выкл"));
    }
    card.setAttribute("data-state", !parsed.known ? "unknown" : (onCount > 0 ? "on" : "off"));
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
