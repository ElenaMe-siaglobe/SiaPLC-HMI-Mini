/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
// Столбчатая диаграмма: статические items для edit/demo либо массив значений
// props.value / props.values / props[bind] / scene.values[bind] в live-режиме.
// Подписи и цвета: labels/categories и colors (или items/палитра). Без данных — «—».
(function () {
  "use strict";

  var root = document.getElementById("wb");
  var titleEl = document.getElementById("title");
  var barsEl = document.getElementById("bars");
  var emptyEl = document.getElementById("empty");
  var DEFAULT_ITEMS = [
    { label: "Работа", value: 6, color: "#22c55e" },
    { label: "Простой", value: 2, color: "#f59e0b" },
    { label: "Авария", value: 1, color: "#ef4444" }
  ];
  var DEMO = { title: "Смена", unit: "", min: 0, max: null, decimals: 0, labels: ["Работа", "Простой", "Авария"], colors: ["#22c55e", "#f59e0b", "#ef4444"], items: DEFAULT_ITEMS };
  var PALETTE = ["#22c55e", "#f59e0b", "#ef4444", "#38bdf8", "#a78bfa", "#14b8a6"];
  var DEFAULT_BIND = "bars";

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
  function stringArray(v) {
    if (Array.isArray(v)) return v.map(function (x) { return x == null ? "" : String(x); });
    if (typeof v === "string" && v.trim()) return v.split("|").map(function (x) { return x.trim(); });
    return [];
  }

  function viewProps(props) {
    var scene = isObject(props.scene) ? props.scene : null;
    var all = scene ? (isObject(scene.values) ? scene.values : props) : null;
    var bind = nonEmpty(props.bind) || nonEmpty(props.tag) || nonEmpty(props.source);
    var hint = bind || DEFAULT_BIND;
    var forcedLive = editorIsLive();
    var live = !!scene || forcedLive || !!(bind && has(props, bind));
    var have = false;
    var raw;
    if (scene) {
      if (bind && has(props, bind)) { raw = props[bind]; have = true; }
      else if (all && hint && has(all, hint)) { raw = all[hint]; have = true; }
      else if (bind) { raw = undefined; }
      else if (Array.isArray(props.values)) { raw = props.values; have = true; }
      else if (has(props, "value")) { raw = props.value; have = true; }
    } else if (bind && has(props, bind)) {
      raw = props[bind]; have = true;
    } else if (!live && (Array.isArray(props.value) || Array.isArray(props.values))) {
      raw = Array.isArray(props.values) ? props.values : props.value; have = true;
    }
    return { live: live, have: have, raw: raw, input: props, cfg: Object.assign({}, DEMO, props) };
  }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function el(tag, cls, text) { var node = document.createElement(tag); if (cls) node.className = cls; if (text != null) node.textContent = text; return node; }

  function render(view) {
    var cfg = view.cfg;
    var title = cfg.title == null ? DEMO.title : String(cfg.title);
    var unit = cfg.unit == null ? "" : String(cfg.unit);
    var min = number(cfg.min, 0);
    var declaredMax = number(cfg.max, null);
    titleEl.textContent = title;
    titleEl.hidden = !title;
    clear(barsEl);
    var source = view.have ? rawArray(view.raw) : (!view.live ? rawArray(has(view.input, "items") ? view.input.items : DEMO.items) : []);
    var entries = [];
    for (var i = 0; i < source.length; i++) {
      var item = source[i];
      var isItem = isObject(item);
      var value = number(isItem ? item.value : item, null);
      if (value == null) continue;
      entries.push({ value: value, label: isItem && item.label != null ? String(item.label) : "", color: isItem && nonEmpty(item.color) ? String(item.color).trim() : "" });
    }
    if (!entries.length) {
      root.classList.add("is-missing");
      barsEl.hidden = true;
      emptyEl.hidden = false;
      emptyEl.textContent = "—";
      barsEl.setAttribute("aria-label", (title ? title + ": " : "") + "нет данных");
      root.setAttribute("aria-label", (title ? title + ": " : "") + "нет данных");
      return;
    }
    root.classList.remove("is-missing");
    emptyEl.hidden = true;
    barsEl.hidden = false;
    var labels = stringArray(cfg.labels);
    var colors = stringArray(cfg.colors);
    var templates = (Array.isArray(cfg.items) ? cfg.items : DEFAULT_ITEMS).filter(isObject);
    var values = entries.map(function (item) { return item.value; });
    var top = declaredMax != null && declaredMax > min ? declaredMax : Math.max.apply(null, values.concat([min]));
    if (!(top > min)) top = min + 1;
    var decimals = digits(cfg.decimals, 0);
    for (var j = 0; j < entries.length; j++) {
      var entry = entries[j];
      var column = el("div", "bcol");
      var text = formatNumber(entry.value, decimals) + (unit ? " " + unit : "");
      column.appendChild(el("div", "bval", text));
      var track = el("div", "btrack");
      var fill = el("i", "bfill");
      fill.style.height = (clamp01((entry.value - min) / (top - min)) * 100).toFixed(2) + "%";
      var color = entry.color;
      if (!color && colors.length === entries.length) color = nonEmpty(colors[j]) ? colors[j] : "";
      if (!color && templates.length === entries.length && templates[j] && nonEmpty(templates[j].color)) color = String(templates[j].color).trim();
      if (!color) color = PALETTE[j % PALETTE.length];
      fill.style.background = color;
      track.appendChild(fill);
      column.appendChild(track);
      var label = entry.label;
      if (!label && labels.length === entries.length) label = labels[j];
      if (!label && templates.length === entries.length && templates[j] && templates[j].label != null) label = String(templates[j].label);
      if (!label) label = String(j + 1);
      column.appendChild(el("div", "blab", label));
      barsEl.appendChild(column);
    }
    var summary = title ? title + ": " : "";
    summary += entries.map(function (e, idx) { return (e.label || labels[idx] || String(idx + 1)) + " " + formatNumber(e.value, decimals) + (unit ? " " + unit : ""); }).join(", ");
    barsEl.setAttribute("aria-label", summary);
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
