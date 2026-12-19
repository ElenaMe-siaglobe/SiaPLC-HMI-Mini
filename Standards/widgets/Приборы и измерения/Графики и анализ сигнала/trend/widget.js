/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
// Тренд: ломаная по массиву чисел из props.value / props.values / props[bind] / scene.values[bind].
// Масштаб — min…max, если оба заданы, иначе автоматически по массиву. Без данных — «—».
(function () {
  "use strict";

  var root = document.getElementById("wb");
  var titleEl = document.getElementById("title");
  var stage = document.getElementById("stage");
  var line = document.getElementById("line");
  var emptyEl = document.getElementById("empty");
  var DEMO = { title: "Тренд температуры", unit: "°C", min: 0, max: 100, decimals: 1, values: [24.6, 28.3, 31.8, 36.5, 42.1, 48.6, 55.4, 61.8, 66.2, 69.5, 72.4, 75.1, 77.3, 76.8, 74.2, 70.5, 66.3, 61.9, 57.6, 53.2, 49.8, 46.4, 43.1, 39.8] };
  var DEFAULT_BIND = "temp";

  function isObject(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function nonEmpty(v) { return typeof v === "string" && v.trim() ? v.trim() : ""; }
  function editorIsLive() {
    try {
      var parent = window.parent;
      if (!parent || parent === window) return false;
      var toggle = parent.document && parent.document.getElementById("edit-mode-toggle");
      return !!(toggle && toggle.checked === false);
    } catch (error) { return false; }
  }
  function number(v, fallback) {
    if (typeof v === "number") return isFinite(v) ? v : fallback;
    if (typeof v !== "string") return fallback;
    var s = v.trim();
    if (!s || s === "—" || s === "--") return fallback;
    var n = Number(s.replace(/\s+/g, "").replace(",", "."));
    return isFinite(n) ? n : fallback;
  }
  function clamp01(n) { return Math.max(0, Math.min(1, n)); }
  function digits(v, fallback) { return Math.max(0, Math.min(3, Math.round(number(v, fallback)))); }
  function formatNumber(n, decimals) { return n.toFixed(digits(decimals, 1)).replace(".", ","); }

  function rawArray(value) {
    var source = value;
    if (typeof source === "number" && isFinite(source)) return [source];
    if (typeof source === "string") {
      var s = source.trim();
      if (!s || s === "—" || s === "--") return [];
      if (s.charAt(0) === "[" || s.charAt(0) === "{") {
        try { source = JSON.parse(s); } catch (error) { return []; }
      } else {
        source = s.split(/[,;|\s]+/);
      }
    }
    return Array.isArray(source) ? source : [];
  }
  function numbers(value) {
    var source = rawArray(value), out = [];
    for (var i = 0; i < source.length; i++) {
      var entry = isObject(source[i]) ? source[i].value : source[i];
      var n = number(entry, null);
      if (n != null) out.push(n);
    }
    return out;
  }

  function viewProps(props) {
    var scene = isObject(props.scene) ? props.scene : null;
    var all = scene ? (isObject(scene.values) ? scene.values : props) : null;
    var bind = nonEmpty(props.bind) || nonEmpty(props.tag) || nonEmpty(props.source);
    var hint = bind || DEFAULT_BIND;
    var forcedLive = editorIsLive();
    var live = !!scene || forcedLive || !!(bind && has(props, bind));
    var have = false, raw;
    if (scene) {
      if (bind && has(props, bind)) { raw = props[bind]; have = true; }
      else if (all && hint && has(all, hint)) { raw = all[hint]; have = true; }
      else if (bind) { raw = undefined; }
      else if (Array.isArray(props.values)) { raw = props.values; have = true; }
      else if (has(props, "value")) { raw = props.value; have = true; }
    } else if (bind && has(props, bind)) {
      raw = props[bind]; have = true;
    }
    return { live: live, have: have, raw: raw, input: props, cfg: Object.assign({}, DEMO, props) };
  }

  function render(view) {
    var cfg = view.cfg;
    var title = cfg.title == null ? DEMO.title : String(cfg.title);
    var unit = cfg.unit == null ? "" : String(cfg.unit);
    var decimals = digits(cfg.decimals, 1);
    var data;
    if (view.have) data = numbers(view.raw);
    else if (!view.live) {
      var staticSource = has(view.input, "values") ? view.input.values : (has(view.input, "value") ? view.input.value : DEMO.values);
      data = numbers(staticSource);
    } else data = [];
    titleEl.textContent = title;
    titleEl.hidden = !title;
    if (!data.length) {
      root.classList.add("is-missing");
      stage.hidden = true;
      emptyEl.hidden = false;
      line.setAttribute("points", "");
      stage.setAttribute("aria-label", (title ? title + ": " : "") + "нет данных");
      root.setAttribute("aria-label", (title ? title + ": " : "") + "нет данных");
      return;
    }
    root.classList.remove("is-missing");
    emptyEl.hidden = true;
    stage.hidden = false;
    var lo = number(cfg.min, null);
    var hi = number(cfg.max, null);
    var fixed = lo != null && hi != null && hi > lo;
    if (!fixed) {
      lo = Math.min.apply(null, data);
      hi = Math.max.apply(null, data);
      if (!(hi > lo)) { lo -= 1; hi += 1; }
    }
    var points = [];
    if (data.length === 1) {
      var only = 94 - clamp01((data[0] - lo) / (hi - lo)) * 88;
      points.push("0 " + only.toFixed(2), "100 " + only.toFixed(2));
    } else {
      for (var i = 0; i < data.length; i++) {
        var x = i / (data.length - 1) * 100;
        var y = 94 - clamp01((data[i] - lo) / (hi - lo)) * 88;
        points.push(x.toFixed(2) + " " + y.toFixed(2));
      }
    }
    line.setAttribute("points", points.join(" "));
    var last = data.length - 1;
    var summary = (title ? title + ": " : "") + "точек " + data.length + ", первое " + formatNumber(data[0], decimals) + (unit ? " " + unit : "") + ", последнее " + formatNumber(data[last], decimals) + (unit ? " " + unit : "");
    stage.setAttribute("aria-label", summary);
    root.setAttribute("aria-label", summary);
  }

  window.addEventListener("message", function (event) {
    var message = event && event.data;
    if (!message || message.source !== "sia-scene" || message.type !== "values") return;
    render(viewProps(isObject(message.values) ? message.values : {}));
  });

  if (window.parent === window) {
    render({ live: false, have: false, raw: undefined, input: {}, cfg: Object.assign({}, DEMO) });
  } else {
    render({ live: true, have: false, raw: undefined, input: {}, cfg: Object.assign({}, DEMO) });
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (error) {}
  }
})();
