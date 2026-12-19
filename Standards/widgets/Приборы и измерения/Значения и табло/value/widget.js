/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
// Значение: число или текст из props.value / props.bind / scene.values[bind].
// Демо рисуется только в edit-режиме или в автономном предпросмотре.
(function () {
  "use strict";

  var root = document.getElementById("wb");
  var titleEl = document.getElementById("title");
  var valueEl = document.getElementById("value");
  var unitEl = document.getElementById("unit");
  var DEMO = { title: "Влажность", value: 55, unit: "%", decimals: 0 };
  var DEFAULT_BIND = "value";
  var received = false;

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
  function digits(v, fallback) {
    var n = Number(v);
    return isFinite(n) ? Math.max(0, Math.min(3, Math.round(n))) : fallback;
  }
  function asNumber(v) {
    if (typeof v === "number") return isFinite(v) ? v : null;
    if (typeof v !== "string") return null;
    var s = v.trim();
    if (!s || s === "—" || s === "--") return null;
    var normalized = s.replace(/\s+/g, "").replace(",", ".");
    if (!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(normalized)) return null;
    var n = Number(normalized);
    return isFinite(n) ? n : null;
  }
  function formatNumber(n, decimals) {
    var d = digits(decimals, 0);
    return n.toFixed(d).replace(".", ",");
  }

  // Что пришло: edit-demo, старое live-сообщение (props[bind]) или scene.values.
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
      // live.js кладёт props[bind] уже после чтения состояния — это самый свежий снимок.
      if (bind && has(props, bind)) { raw = props[bind]; have = true; }
      else if (all && hint && has(all, hint)) { raw = all[hint]; have = true; }
      else if (bind) { raw = undefined; }
      else if (has(props, "value")) { raw = props.value; have = true; }
    } else if (bind && has(props, bind)) {
      raw = props[bind]; have = true;
    } else if (!live) {
      raw = has(props, "value") ? props.value : DEMO.value; have = true;
    }
    return { live: live, have: have, raw: raw, cfg: Object.assign({}, DEMO, props) };
  }

  function render(view) {
    var cfg = view.cfg;
    var title = cfg.title == null ? DEMO.title : String(cfg.title);
    var unit = cfg.unit == null ? "" : String(cfg.unit);
    var raw = view.have ? view.raw : undefined;
    var missing = raw == null || (typeof raw === "string" && (!raw.trim() || raw.trim() === "—" || raw.trim() === "--"));
    var number = missing ? null : asNumber(raw);
    var text;
    if (missing) text = "—";
    else if (number != null) text = formatNumber(number, cfg.decimals);
    else if (typeof raw === "boolean") text = raw ? "ДА" : "НЕТ";
    else text = String(raw);

    titleEl.textContent = title;
    titleEl.hidden = !title;
    valueEl.textContent = text;
    unitEl.textContent = unit;
    unitEl.hidden = missing || !unit;
    root.classList.toggle("is-missing", missing);
    root.classList.toggle("is-text", !missing && number == null);
    root.setAttribute("aria-label", (title ? title + ": " : "") + text + (!missing && unit ? " " + unit : ""));
  }

  function onMessage(event) {
    var message = event && event.data;
    if (!message || message.source !== "sia-scene" || message.type !== "values") return;
    received = true;
    render(viewProps(isObject(message.values) ? message.values : {}));
  }

  window.addEventListener("message", onMessage);

  if (window.parent === window) {
    render({ live: false, have: true, raw: DEMO.value, cfg: Object.assign({}, DEMO) });
  } else {
    // До первого сообщения панели — нейтральное «—», без демо-числа.
    render({ live: true, have: false, raw: undefined, cfg: Object.assign({}, DEMO) });
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (error) {}
  }
  void received;
})();
