/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Ползунок уставки. Значение читается из bind (fallback value), при отпускании
   отправляется action setNumber с payload {key, value}. Пока идёт перетаскивание,
   входящие значения не мешают. */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    title: "Уставка", value: 22, min: 0, max: 100, step: 1, unit: "°C", decimals: 0,
    bind: "setpoint", tag: "", targetKey: "", action: "setNumber", disabled: false
  };
  var live = null;
  var mode = "boot";
  var messageSeen = false;
  var cur = 0;
  var prevIncoming = null;
  var dragging = false;
  var rootEl = null, titleEl = null, outEl = null, rangeEl = null;

  function has(obj, key) { return !!obj && Object.prototype.hasOwnProperty.call(obj, key); }
  function isOff(v) {
    if (v === false || v === 0 || v == null) return true;
    return /^(0|false|no|off|выкл)$/i.test(String(v).trim());
  }
  function post(action, payload) {
    try {
      window.parent.postMessage({
        source: "sia-widget", type: "action", action: action, payload: payload || {}
      }, "*");
    } catch (e) {}
  }
  function num(v, fallback) {
    var n = Number(String(v == null ? "" : v).replace(",", "."));
    return isFinite(n) ? n : fallback;
  }
  function limits() {
    var mn = num(cfg.min, 0);
    var mx = num(cfg.max, 100);
    var st = num(cfg.step, 1);
    if (!(st > 0)) st = 1;
    if (mx <= mn) mx = mn + st;
    var dec = num(cfg.decimals, 0);
    dec = Math.max(0, Math.min(6, Math.round(dec)));
    return { min: mn, max: mx, step: st, dec: dec };
  }
  function round(v, dec) { var f = Math.pow(10, dec); return Math.round(v * f) / f; }
  function norm(v) {
    var l = limits();
    var n = num(v, l.min);
    n = Math.min(l.max, Math.max(l.min, n));
    n = l.min + Math.round((n - l.min) / l.step) * l.step;
    n = Math.min(l.max, Math.max(l.min, n));
    return round(n, l.dec);
  }
  function fmt(v) { var l = limits(); return Number(v).toFixed(l.dec).replace(".", ","); }
  function key() { return String(cfg.targetKey || cfg.bind || cfg.tag || ""); }

  function incomingRaw() {
    if (mode === "live") {
      var b = String(cfg.bind || "");
      if (b) {
        // liveProps кладёт сырое живое значение под ключ bind (undefined — значения нет)
        if (has(cfg, b)) return cfg[b];
        if (live && has(live, b)) return live[b];
        return undefined;
      }
      if (live && has(live, "value")) return live.value;
      return cfg.value;
    }
    return cfg.value;
  }

  function readout() {
    if (!outEl) return;
    var unit = cfg.unit == null ? "" : String(cfg.unit);
    outEl.textContent = fmt(cur) + (unit ? " " + unit : "");
  }

  function render() {
    if (!titleEl) return;
    var l = limits();
    titleEl.textContent = cfg.title == null ? "" : String(cfg.title);
    rangeEl.min = String(l.min);
    rangeEl.max = String(l.max);
    rangeEl.step = String(l.step);
    rangeEl.disabled = !isOff(cfg.disabled);
    rangeEl.setAttribute("aria-label", titleEl.textContent || "Уставка");
    if (!dragging) rangeEl.value = String(cur);
    readout();
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function send() {
    post(String(cfg.action || "setNumber"), { key: key(), value: cur });
  }

  function onInput() {
    dragging = true;
    cur = norm(rangeEl.value);
    readout();
  }
  function onChange() {
    dragging = false;
    cur = norm(rangeEl.value);
    render();
    send();
  }
  function release() {
    if (!dragging) return;
    setTimeout(function () { dragging = false; }, 0);
  }

  function onMessage(event) {
    var msg = event.data;
    if (!msg || msg.source !== "sia-scene" || msg.type !== "values") return;
    var props = msg.values || {};
    var scene = props.scene;
    var isLive = !!(scene && typeof scene === "object" && scene.values && typeof scene.values === "object");
    Object.keys(props).forEach(function (k) { if (k !== "scene") cfg[k] = props[k]; });
    live = isLive ? scene.values : null;
    mode = isLive ? "live" : "edit";
    messageSeen = true;
    var raw = incomingRaw();
    var rawKey = String(raw == null ? "" : raw);
    if (prevIncoming === null || prevIncoming !== rawKey) {
      prevIncoming = rawKey;
      if (!dragging) cur = norm(raw);
    }
    render();
  }

  function start() {
    rootEl = document.getElementById("root");
    titleEl = document.getElementById("title");
    outEl = document.getElementById("value");
    rangeEl = document.getElementById("range");
    rangeEl.addEventListener("pointerdown", function () { dragging = true; });
    rangeEl.addEventListener("input", onInput);
    rangeEl.addEventListener("change", onChange);
    rangeEl.addEventListener("pointerup", release);
    rangeEl.addEventListener("pointercancel", release);
    rangeEl.addEventListener("blur", release);
    window.addEventListener("message", onMessage);

    cur = norm(cfg.value);
    if (embedded) {
      render(); // boot: скрыт до первого пакета значений
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }

    mode = "standalone";
    var query = new URLSearchParams(window.location.search || "");
    var queryHas = {};
    ["title", "value", "min", "max", "step", "unit", "decimals", "bind", "tag", "targetKey", "action", "disabled"].forEach(function (k) {
      if (query.get(k) != null) { cfg[k] = query.get(k); queryHas[k] = true; }
    });
    cur = norm(cfg.value);
    render();
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      var p = (w && (w.params || w.demo)) || {};
      Object.keys(p).forEach(function (k) { if (!queryHas[k] && !messageSeen) cfg[k] = p[k]; });
      cur = norm(cfg.value);
      render();
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
