/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Этапы процесса: список этапов из props, активный — из scene.values[bind] (по умолчанию stage).
   В редакторе — demo current; в live без активного этапа подсветка не выдумывается. */
(function () {
  "use strict";

  var DEFAULTS = {"stages":"Ожидание|Продувка|Нагрев|Стерилизация|Готово","ids":"","current":"0","fault":false,"wrap":false,"card":true,"background":true,"bind":"stage"};
  var DEMO = {"type":"stage_timeline","stages":"Ожидание|Продувка|Нагрев|Стерилизация|Готово","ids":"","current":"0","fault":false,"wrap":false,"card":true,"background":true,"bind":"stage"};
  var STAGE_ALIASES = {
    "idle": ["ожидание", "idle", "wait", "waiting"],
    "waiting": ["ожидание", "waiting", "idle"],
    "purge": ["продувка", "purge"],
    "heat": ["нагрев", "heat", "heating"],
    "sterilize": ["стерилизация", "sterilize", "sterilization", "выдержка", "hold"],
    "hold": ["выдержка", "hold", "стерилизация", "sterilize"],
    "cool": ["охлаждение", "cool", "cooling"],
    "done": ["готово", "done", "finish", "finished", "завершение"],
    "fault": ["авария", "fault", "error"]
  };

  var isEmbedded = !!(window.__siaEmbedded || window.parent !== window);
  var query = readQuery();
  var baseProps = normalizeProps(Object.assign({}, DEFAULTS, query));
  var state = {
    mode: isEmbedded ? "waiting" : "edit",
    props: Object.assign({}, baseProps),
    current: null,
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

  function normalizeProps(raw) {
    var p = Object.assign({}, raw || {});
    ["fault", "wrap", "card", "background"].forEach(function (key) {
      if (p[key] !== undefined) { p[key] = boolValue(p[key], DEFAULTS[key]); }
    });
    ["stages", "ids", "current", "bind"].forEach(function (key) {
      if (p[key] != null && typeof p[key] !== "object") { p[key] = String(p[key]); }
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

  function splitList(value) {
    if (Array.isArray(value)) {
      return value.map(function (v) { return String(v == null ? "" : v).trim(); }).filter(Boolean);
    }
    return String(value == null ? "" : value)
      .split(/[|,]/)
      .map(function (part) { return part.replace(/^\s+|\s+$/g, ""); })
      .filter(function (part) { return part.length > 0; });
  }

  function labelsFor(value) {
    var text = String(value == null ? "" : value).trim().toLowerCase();
    if (!text) { return []; }
    var list = STAGE_ALIASES[text] ? STAGE_ALIASES[text].slice() : [];
    if (list.indexOf(text) < 0) { list.push(text); }
    return list;
  }

  function currentIndex(stages, ids, current) {
    var value = String(current == null ? "" : current).trim();
    if (!value) { return -1; }
    if (/^\d+$/.test(value)) {
      var number = parseInt(value, 10);
      return number >= 0 && number < stages.length ? number : -1;
    }
    var lowered = value.toLowerCase();
    var idList = splitList(ids);
    for (var i = 0; i < idList.length; i++) {
      if (idList[i].toLowerCase() === lowered) { return i < stages.length ? i : -1; }
    }
    for (var j = 0; j < stages.length; j++) {
      if (stages[j].toLowerCase() === lowered) { return j; }
    }
    var aliases = labelsFor(value);
    for (var k = 0; k < stages.length; k++) {
      if (aliases.indexOf(stages[k].toLowerCase()) >= 0) { return k; }
    }
    return -1;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function build(stages, active) {
    return stages.map(function (label, index) {
      var cls = index < active ? "done" : index === active ? "active" : "future";
      return '<div class="step ' + cls + '"' + (index === active ? ' aria-current="step"' : "") +
        '><i class="dot"></i><span title="' + escapeHtml(label) + '">' + escapeHtml(label) + "</span></div>";
    }).join("");
  }

  function liveActive(p, values) {
    var bind = String(p.bind == null ? "" : p.bind).trim();
    if (bind && values[bind] != null && values[bind] !== "") { return values[bind]; }
    if (values.stage != null && values.stage !== "") { return values.stage; }
    if (values.current != null && values.current !== "") { return values.current; }
    return null;
  }

  function render() {
    var card = document.getElementById("wb");
    var box = document.getElementById("steps");
    if (!card || !box) { return; }
    var p = state.props;
    var waiting = state.mode === "waiting";
    var stages = splitList(p.stages);
    var active = waiting ? -1 : currentIndex(stages, p.ids, state.current);
    var activeLabel = active >= 0 ? stages[active] : "";
    var sig = JSON.stringify([state.mode, stages, active, p.fault, p.wrap, p.card, p.background]);
    if (sig === state.signature) { return; }
    state.signature = sig;

    if (waiting) {
      box.innerHTML = '<span class="stage-empty" aria-hidden="true">—</span>';
    } else if (!stages.length) {
      box.innerHTML = '<span class="stage-empty">—</span>';
    } else {
      box.innerHTML = build(stages, active);
    }
    box.classList.toggle("wrap", p.wrap === true);
    card.classList.toggle("fault", p.fault === true);
    card.classList.toggle("no-card", p.card === false);
    card.classList.toggle("no-background", p.background === false);
    card.classList.toggle("is-waiting", waiting);
    card.dataset.mode = state.mode;
    card.dataset.active = activeLabel;
    card.setAttribute("aria-busy", waiting ? "true" : "false");
    document.body.classList.toggle("no-background", p.background === false);
  }

  function showDemo(raw) {
    var p = mergeProps(raw);
    state.mode = "edit";
    state.props = p;
    state.current = p.current;
    render();
  }

  function showLive(raw, scene) {
    var p = mergeProps(raw);
    var values = scene && scene.values && typeof scene.values === "object" ? scene.values : {};
    var active = liveActive(p, values);
    state.mode = "live";
    state.props = p;
    state.props.fault = p.fault === true || boolValue(values.fault, false) === true ||
      (active != null && String(active).trim().toLowerCase() === "fault");
    state.current = active;
    render();
  }

  function showWaiting() {
    state.mode = "waiting";
    state.props = Object.assign({}, baseProps);
    state.current = null;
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
