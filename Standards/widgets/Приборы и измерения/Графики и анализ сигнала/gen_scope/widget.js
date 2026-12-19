/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
// Осциллограф: осциллограмма по массиву отсчётов, без random и без бегущей генерации.
// Источник: props.value / props.values / props[bind] / scene.values[bind]; min/max — optional fixed scale.
(function () {
  "use strict";

  var root = document.getElementById("wb");
  var titleEl = document.getElementById("title");
  var scope = document.getElementById("scope");
  var wave = document.getElementById("wave");
  var emptyEl = document.getElementById("empty");
  var DEMO = { title: "Сигнал", min: null, max: null, values: [0.14, 0.58, 0.77, 0.71, 0.61, 0.61, 0.6, 0.38, -0.08, -0.54, -0.72, -0.63, -0.5, -0.46, -0.45, -0.25, 0.16, 0.55, 0.67, 0.5, 0.26, 0.15, 0.09, -0.12, -0.51, -0.86, -0.93, -0.69, -0.38, -0.2, -0.1, 0.11, 0.49, 0.83, 0.88, 0.63, 0.29, 0.1, 0.03, -0.12, -0.41, -0.67, -0.66, -0.34, 0.06, 0.28, 0.35, 0.45] };
  var DEFAULT_BIND = "scope";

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
  function labelNumber(n) { return String(Math.round(n * 1000000) / 1000000).replace(".", ","); }

  function rawArray(value) {
    var source = value;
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
      scope.hidden = true;
      emptyEl.hidden = false;
      wave.setAttribute("d", "");
      scope.setAttribute("aria-label", (title ? title + ": " : "") + "нет данных");
      root.setAttribute("aria-label", (title ? title + ": " : "") + "нет данных");
      return;
    }
    root.classList.remove("is-missing");
    emptyEl.hidden = true;
    scope.hidden = false;
    var lo = number(cfg.min, null);
    var hi = number(cfg.max, null);
    var fixed = lo != null && hi != null && hi > lo;
    if (!fixed) {
      lo = Math.min.apply(null, data);
      hi = Math.max.apply(null, data);
      if (!(hi > lo)) { lo -= 1; hi += 1; }
    }
    var d = "";
    if (data.length === 1) {
      var only = 84 - clamp01((data[0] - lo) / (hi - lo)) * 72;
      d = "M0 " + only.toFixed(2) + " L240 " + only.toFixed(2);
    } else {
      for (var i = 0; i < data.length; i++) {
        var x = i / (data.length - 1) * 240;
        var y = 84 - clamp01((data[i] - lo) / (hi - lo)) * 72;
        d += (i === 0 ? "M" : " L") + x.toFixed(2) + " " + y.toFixed(2);
      }
    }
    wave.setAttribute("d", d);
    var summary = (title ? title + ": " : "") + "отсчётов " + data.length + ", min " + labelNumber(Math.min.apply(null, data)) + ", max " + labelNumber(Math.max.apply(null, data));
    scope.setAttribute("aria-label", summary);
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
