/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
// Столбики (чарт): только входной массив чисел, без случайных измерений и без таймера.
// Источник: props.value / props.values / props[bind] / scene.values[bind].
(function () {
  "use strict";

  var root = document.getElementById("wb");
  var titleEl = document.getElementById("title");
  var chart = document.getElementById("chart");
  var emptyEl = document.getElementById("empty");
  var DEMO = { title: "Нагрузка", unit: "", min: 0, max: null, decimals: 0, bars: [30, 55, 40, 70, 60, 45, 80, 50, 35, 65, 55, 75] };
  var DEFAULT_BIND = "chart";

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
  function digits(v, fallback) { return Math.max(0, Math.min(3, Math.round(number(v, fallback)))); }
  function formatNumber(n, decimals) { return n.toFixed(digits(decimals, 0)).replace(".", ","); }
  function clamp01(n) { return Math.max(0, Math.min(1, n)); }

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
    var unit = cfg.unit == null ? "" : String(cfg.unit);
    var decimals = digits(cfg.decimals, 0);
    var data;
    if (view.have) data = numbers(view.raw);
    else if (!view.live) {
      var staticSource = has(view.input, "bars") ? view.input.bars : (has(view.input, "value") ? view.input.value : DEMO.bars);
      data = numbers(staticSource);
    } else data = [];
    titleEl.textContent = title;
    titleEl.hidden = !title;
    while (chart.firstChild) chart.removeChild(chart.firstChild);
    if (!data.length) {
      root.classList.add("is-missing");
      chart.hidden = true;
      emptyEl.hidden = false;
      chart.setAttribute("aria-label", (title ? title + ": " : "") + "нет данных");
      root.setAttribute("aria-label", (title ? title + ": " : "") + "нет данных");
      return;
    }
    root.classList.remove("is-missing");
    emptyEl.hidden = true;
    chart.hidden = false;
    var min = number(cfg.min, 0);
    var declaredMax = number(cfg.max, null);
    var top = declaredMax != null && declaredMax > min ? declaredMax : Math.max.apply(null, data.concat([min]));
    if (!(top > min)) top = min + 1;
    var parts = [];
    for (var i = 0; i < data.length; i++) {
      var bar = document.createElement("span");
      bar.className = "cb";
      bar.style.height = (clamp01((data[i] - min) / (top - min)) * 100).toFixed(2) + "%";
      bar.title = String(i + 1) + ": " + formatNumber(data[i], decimals) + (unit ? " " + unit : "");
      chart.appendChild(bar);
      parts.push(formatNumber(data[i], decimals));
    }
    var summary = (title ? title + ": " : "") + parts.join(", ") + (unit ? " " + unit : "");
    chart.setAttribute("aria-label", summary);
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
