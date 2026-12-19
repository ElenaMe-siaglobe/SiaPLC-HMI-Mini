/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* SiaPLC-HMI-Mini · row · 1.1.0 · честный HMI-контейнер нескольких элементов в одном ряду.
   Контракт: после установки обработчиков шлём родителю ready.
   Приём sia-scene:values → props = values, scene = props.scene || {values: props}.
   Дети описываются в props.items (или props.rows) массивом описаний и рисуются
   нативно внутри этого iframe (без вложенных iframe). Значения детей по bind
   берутся из scene.values[bind]. Кнопки шлют родителю sia-widget:action. */
(function () {
  "use strict";

  // Должно совпадать с widget.json → params (проверяется smoke-тестом).
  var DEFAULTS = {"items":[{"type":"button","title":"A1","action":"a1"},{"type":"button","title":"A2","action":"a2"}],"gap":10,"wrap":true,"justify":"start"};
  var MAX_DEPTH = 4;

  var root = document.getElementById("rowRoot");
  var list = document.getElementById("items");
  var emptyNode = document.getElementById("empty");
  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var current = null;
  var previewing = false;
  var lastSignature = null;

  // ── общие помощники ────────────────────────────────────────────────────
  function trim(v) { return v == null ? "" : String(v).trim(); }

  function firstText(listOfValues) {
    for (var i = 0; i < listOfValues.length; i++) {
      var v = listOfValues[i];
      if (v !== undefined && v !== null && String(v) !== "") { return String(v); }
    }
    return "";
  }

  function formatValue(v) {
    if (v === undefined || v === null) { return ""; }
    if (typeof v === "object") {
      try { return JSON.stringify(v); } catch (e) { return String(v); }
    }
    if (typeof v === "boolean") { return v ? "да" : "нет"; }
    return String(v);
  }

  function numberText(v, decimals) {
    if (decimals === undefined || decimals === null || decimals === "") { return formatValue(v); }
    var n = typeof v === "number" ? v : parseFloat(String(v).replace(",", "."));
    var d = Math.round(Number(decimals));
    if (!isFinite(n) || !isFinite(d)) { return formatValue(v); }
    d = Math.max(0, Math.min(4, d));
    return n.toFixed(d).replace(".", ",");
  }

  function toNumber(v, fallback) {
    var n = parseFloat(String(v == null ? "" : v).replace(",", "."));
    return isFinite(n) ? n : fallback;
  }

  function flag(v, fallback) {
    if (v === undefined || v === null || v === "") { return fallback; }
    if (v === true || v === 1) { return true; }
    if (v === false || v === 0) { return false; }
    var s = String(v).toLowerCase();
    if (s === "0" || s === "false" || s === "no" || s === "off") { return false; }
    if (s === "1" || s === "true" || s === "yes" || s === "on") { return true; }
    return fallback;
  }

  function isOnValue(v) {
    if (v === undefined || v === null) { return false; }
    if (v === true || v === 1) { return true; }
    if (v === false || v === 0) { return false; }
    var s = String(v).trim().toLowerCase();
    if (s === "" || s === "0" || s === "false" || s === "no" || s === "off" || s === "нет" || s === "выкл") { return false; }
    return true;
  }

  var BOOLISH = /^(true|false|on|off|yes|no|1|0|вкл|выкл|да|нет)$/i;

  var TONES = { normal: 1, muted: 1, accent: 1, ok: 1, warn: 1, bad: 1 };
  var TONE_ALIASES = {
    info: "accent", primary: "accent",
    success: "ok", good: "ok",
    warning: "warn",
    error: "bad", alarm: "bad", danger: "bad",
    secondary: "muted", dim: "muted"
  };

  function normTone(v) {
    var t = trim(v).toLowerCase();
    if (TONES[t]) { return t; }
    if (TONE_ALIASES[t]) { return TONE_ALIASES[t]; }
    return "normal";
  }

  function normJustify(v) {
    var j = trim(v).toLowerCase();
    if (j === "center") { return "center"; }
    if (j === "end" || j === "right") { return "end"; }
    if (j === "between" || j === "space-between") { return "between"; }
    return "start";
  }

  function cssWidth(v, fallback) {
    if (v === undefined || v === null || v === "") { return fallback; }
    if (typeof v === "number") { return (isFinite(v) && v >= 0 ? v : 100) + "px"; }
    var s = trim(v);
    if (/^[0-9]+(\.[0-9]+)?$/.test(s)) { return s + "px"; }
    if (/^[0-9]+(\.[0-9]+)?(px|%|em|rem|vw|vh|ch)$/i.test(s)) { return s; }
    return fallback;
  }

  function cssColor(v, fallback) {
    if (typeof v !== "string") { return fallback; }
    var s = v.trim();
    if (!s) { return fallback; }
    try {
      if (window.CSS && CSS.supports && !CSS.supports("color", s)) { return fallback; }
    } catch (e) { /* невалидный цвет просто не применится браузером */ }
    return s;
  }

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    return node;
  }

  function putText(node, text) {
    if (text === "") {
      node.textContent = "—";
      node.classList.add("ri-empty");
    } else {
      node.textContent = text;
      node.classList.remove("ri-empty");
    }
  }

  function putTone(node, tone) {
    if (tone !== undefined && tone !== null && trim(tone) !== "") { node.setAttribute("data-tone", normTone(tone)); }
  }

  // ── данные ─────────────────────────────────────────────────────────────
  function normalizeList(raw) {
    if (raw === undefined || raw === null) { return []; }
    if (typeof raw === "string") {
      var s = raw.trim();
      if (!s) { return []; }
      try { raw = JSON.parse(s); } catch (e) { return []; }
    }
    return Array.isArray(raw) ? raw : [];
  }

  function itemsOf(source) {
    if (!source || typeof source !== "object" || Array.isArray(source)) { return []; }
    var raw = (source.items !== undefined && source.items !== null) ? source.items : source.rows;
    return normalizeList(raw);
  }

  // Значение дочернего элемента: bind → scene.values[bind] (в live отсутствие
  // значения даёт честное «—», в редакторе допускается демо из item.value).
  function itemValue(item) {
    var bind = trim(item.bind);
    if (bind && current) {
      var values = current.sceneValues || {};
      if (Object.prototype.hasOwnProperty.call(values, bind)) {
        var bound = values[bind];
        if (bound !== undefined && bound !== null) { return { has: true, value: bound }; }
      }
      if (current.live) { return { has: false, value: undefined }; }
    }
    if (item.value !== undefined && item.value !== null) { return { has: true, value: item.value }; }
    return { has: false, value: undefined };
  }

  function staticOrBoundText(item, keys) {
    var r = itemValue(item);
    if (r.has) {
      var t = formatValue(r.value);
      if (t !== "") { return t; }
    }
    if (current.live && trim(item.bind)) { return ""; }
    var listOfValues = [];
    for (var i = 0; i < keys.length; i++) { listOfValues.push(item[keys[i]]); }
    return firstText(listOfValues);
  }

  // ── рендер дочерних элементов ──────────────────────────────────────────
  function renderTextItem(item) {
    var text = staticOrBoundText(item, ["text", "title", "label"]);
    var node = el("span", "ri-text");
    putText(node, text);
    putTone(node, item.tone);
    var size = trim(item.size).toLowerCase();
    if (size === "sm" || size === "md" || size === "lg" || size === "xl") { node.setAttribute("data-size", size); }
    return node;
  }

  function renderCardItem(item) {
    var text = staticOrBoundText(item, ["text", "title", "label"]);
    var node = el("span", "ri-card");
    if (trim(item.orientation).toLowerCase() === "horizontal") { node.classList.add("ri-card-h"); }
    putText(node, text);
    putTone(node, item.tone);
    return node;
  }

  function buildValueBlock(label, valueText, unit, tone) {
    var box = el("span", "ri-value");
    if (label) {
      var cap = el("span", "ri-value-label");
      cap.textContent = label;
      box.appendChild(cap);
    }
    var main = el("span", "ri-value-main");
    var val = el("span", "ri-value-text");
    putText(val, valueText);
    main.appendChild(val);
    if (unit !== undefined && unit !== null && String(unit) !== "" && valueText !== "") {
      var u = el("span", "ri-unit");
      u.textContent = String(unit);
      main.appendChild(u);
    }
    box.appendChild(main);
    putTone(box, tone);
    return box;
  }

  function renderValueItem(item) {
    var r = itemValue(item);
    var label = firstText([item.label, item.title, item.name]);
    var text = "";
    if (r.has) { text = numberText(r.value, item.decimals); }
    else if (!(current.live && trim(item.bind))) { text = firstText([item.text]); }
    return buildValueBlock(label, text, item.unit, item.tone);
  }

  function renderStatusItem(item) {
    var r = itemValue(item);
    var label = firstText([item.label, item.title]);
    var stateText = "";
    var on = false;
    var hasValue = false;
    if (r.has) {
      var v = r.value;
      hasValue = true;
      if (typeof v === "boolean" || BOOLISH.test(String(v).trim())) {
        on = isOnValue(v);
        stateText = on ? (item.onText || "ВКЛ") : (item.offText || "ВЫКЛ");
      } else {
        stateText = formatValue(v);
        on = String(v).trim() !== "";
      }
    } else if (!(current.live && trim(item.bind))) {
      stateText = firstText([item.state, item.text]);
      if (stateText) { hasValue = true; on = flag(item.on, isOnValue(stateText)); }
    }
    var node = el("span", "ri-status");
    if (on) { node.classList.add("on"); }
    putTone(node, item.tone);
    var dot = el("i", "ri-dot");
    dot.setAttribute("aria-hidden", "true");
    node.appendChild(dot);
    if (label) {
      var cap = el("span", "ri-status-label");
      cap.textContent = label;
      node.appendChild(cap);
    }
    var state = el("span", "ri-status-text");
    putText(state, hasValue ? stateText : "");
    node.appendChild(state);
    return node;
  }

  function renderButtonItem(item, index) {
    var kind = trim(item.kind || item.variant || "").toLowerCase();
    if (kind === "secondary") { kind = "ghost"; }
    if (kind !== "danger" && kind !== "ghost") { kind = "primary"; }
    var btn = el("button", "ri-btn ri-" + kind);
    btn.type = "button";
    btn.textContent = firstText([item.label, item.title, item.text]) || "Кнопка";
    var action = trim(item.action) || "pulse";
    var key = trim(item.targetKey || item.bind || item.key || "");
    btn.setAttribute("data-action", action);
    var disabled = flag(item.disabled, false);
    if (!disabled && item.can && current) {
      var canValue = (current.sceneValues || {})[item.can];
      if (canValue !== undefined && canValue !== null) { disabled = !isOnValue(canValue); }
    }
    btn.disabled = disabled;
    btn.addEventListener("click", function () {
      if (btn.disabled) { return; }
      try {
        window.parent.postMessage({
          source: "sia-widget",
          type: "action",
          action: action,
          payload: { key: key }
        }, "*");
      } catch (e) {}
    });
    return btn;
  }

  function renderDividerItem(item) {
    var node = el("span", "ri-divider");
    var thickness = Math.max(1, Math.min(16, toNumber(item.thickness, 1)));
    node.style.height = thickness + "px";
    node.style.backgroundColor = cssColor(item.color, "#2b3d61");
    if (item.width !== undefined && item.width !== null && item.width !== "") {
      node.style.flex = "0 0 auto";
      node.style.width = cssWidth(item.width, "100%");
    }
    return node;
  }

  function renderGenericItem(item) {
    var r = itemValue(item);
    var label = firstText([item.label, item.title, item.name]);
    if (label || r.has) {
      var text = r.has ? numberText(r.value, item.decimals) : "";
      if (text === "" && !(current.live && trim(item.bind))) { text = firstText([item.text]); }
      return buildValueBlock(label, text, item.unit, item.tone);
    }
    var node = el("span", "ri-json");
    var shown = "";
    try { shown = JSON.stringify(item); } catch (e) { shown = String(item); }
    if (!shown) { shown = "{…}"; }
    node.textContent = shown.length > 160 ? shown.slice(0, 157) + "…" : shown;
    return node;
  }

  function appendChildren(container, items, depth) {
    for (var i = 0; i < items.length; i++) {
      var node = renderItem(items[i], i, depth);
      if (node) { container.appendChild(node); }
    }
  }

  function renderGroup(items, depth) {
    var group = el("div", "ri-group");
    appendChildren(group, items, depth);
    return group;
  }

  function renderItem(raw, index, depth) {
    if (raw === null || raw === undefined) { return null; }
    if (typeof raw === "string" || typeof raw === "number" || typeof raw === "boolean") {
      var simple = el("span", "ri-text");
      putText(simple, formatValue(raw));
      return simple;
    }
    if (Array.isArray(raw)) {
      if (depth >= MAX_DEPTH) { return null; }
      return renderGroup(raw, depth + 1);
    }
    if (typeof raw !== "object") { return null; }

    var type = trim(raw.type).toLowerCase();
    var node = null;
    if (type === "text" || type === "label" || type === "title" || type === "caption") {
      node = renderTextItem(raw);
    } else if (type === "text_card" || type === "card" || type === "badge" || type === "pill") {
      node = renderCardItem(raw);
    } else if (type === "value" || type === "info_value" || type === "number" || type === "numeric") {
      node = renderValueItem(raw);
    } else if (type === "status" || type === "status_lamp" || type === "status_line" || type === "lamp" || type === "state") {
      node = renderStatusItem(raw);
    } else if (type === "button" || type === "action_button" || type === "btn") {
      node = renderButtonItem(raw, index);
    } else if (type === "divider" || type === "separator" || type === "hr") {
      node = renderDividerItem(raw);
    } else if (type === "row" || type === "group") {
      if (depth >= MAX_DEPTH) { return null; }
      node = renderGroup(itemsOf(raw), depth + 1);
    } else {
      node = renderGenericItem(raw);
    }
    if (node && type) { node.setAttribute("data-item-type", type); }
    return node;
  }

  // ── сигнатура, чтобы не пересобирать DOM на каждый тик без изменений ───
  function collectBinds(raw, out, depth) {
    if (depth > 8 || raw === null || raw === undefined || typeof raw !== "object") { return; }
    if (Array.isArray(raw)) {
      for (var i = 0; i < raw.length; i++) { collectBinds(raw[i], out, depth + 1); }
      return;
    }
    var b = trim(raw.bind);
    if (b) { out.push(b); }
    if (raw.items !== undefined) { collectBinds(normalizeList(raw.items), out, depth + 1); }
    if (raw.rows !== undefined) { collectBinds(normalizeList(raw.rows), out, depth + 1); }
  }

  function makeSignature(props, items) {
    var binds = [];
    collectBinds(items, binds, 0);
    var picked = {};
    for (var i = 0; i < binds.length; i++) {
      var k = binds[i];
      picked[k] = current.sceneValues ? current.sceneValues[k] : undefined;
    }
    try {
      return JSON.stringify({
        live: current.live,
        items: items,
        gap: props.gap,
        wrap: props.wrap,
        justify: props.justify !== undefined ? props.justify : props.align,
        picked: picked
      });
    } catch (e) {
      return null;
    }
  }

  function render() {
    if (!root || !list || !current) { return; }
    var p = current.props || {};
    var items = itemsOf({ items: p.items, rows: p.rows });
    var sig = makeSignature(p, items);
    var mustRebuild = (sig === null) || (sig !== lastSignature);
    if (mustRebuild) {
      var frag = document.createDocumentFragment();
      var count = 0;
      for (var i = 0; i < items.length; i++) {
        var node = renderItem(items[i], i, 0);
        if (node) { frag.appendChild(node); count++; }
      }
      while (list.firstChild) { list.removeChild(list.firstChild); }
      list.appendChild(frag);
      if (emptyNode) { emptyNode.hidden = count !== 0; }
      root.setAttribute("data-state", count === 0 ? "empty" : "ready");
      lastSignature = sig;
    }
    var gap = Math.max(0, Math.min(64, toNumber(p.gap, DEFAULTS.gap)));
    list.style.gap = gap + "px";
    root.setAttribute("data-wrap", flag(p.wrap, DEFAULTS.wrap) ? "true" : "false");
    root.setAttribute("data-justify", normJustify(p.justify !== undefined ? p.justify : p.align));
  }

  window.addEventListener("message", function (event) {
    var msg = event.data;
    if (!msg || msg.source !== "sia-scene" || msg.type !== "values") { return; }
    var raw = msg.values;
    var props;
    if (Array.isArray(raw)) { props = { items: raw }; }
    else { props = (raw && typeof raw === "object") ? raw : {}; }
    var hasScene = !!(props.scene && typeof props.scene === "object");
    var scene = hasScene ? props.scene : { values: props };
    var sceneValues = (scene.values && typeof scene.values === "object") ? scene.values : {};
    current = { props: props, sceneValues: sceneValues, live: hasScene };
    previewing = false;
    render();
  });

  // ready — только после установки обработчика values.
  try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}

  if (embedded) {
    // До первого sia-scene:values ряд пустой и невидимый (data-state="pending").
    return;
  }

  // Автономный предпросмотр widget.html: widget.json → params, затем query.
  var query = new URLSearchParams(window.location.search || "");

  function loadPreview(widget) {
    var base = {};
    for (var k in DEFAULTS) { if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) { base[k] = DEFAULTS[k]; } }
    var params = (widget && (widget.params || widget.demo)) || {};
    for (k in params) {
      if (Object.prototype.hasOwnProperty.call(params, k) && params[k] !== undefined) { base[k] = params[k]; }
    }
    ["gap", "wrap", "justify"].forEach(function (key) {
      if (query.get(key) != null) { base[key] = query.get(key); }
    });
    ["items", "rows"].forEach(function (key) {
      if (query.get(key) != null) {
        try { base[key] = JSON.parse(query.get(key)); } catch (e) { /* некорректный JSON в query игнорируем */ }
      }
    });
    current = { props: base, sceneValues: base, live: false };
    lastSignature = null;
    render();
  }

  previewing = true;
  loadPreview(null);
  fetch("widget.json", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (w) { if (previewing) { loadPreview(w); } })
    .catch(function () { /* встроенные DEFAULTS уже показаны */ });
})();
