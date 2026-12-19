/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Счётчик ±step. Значение читается из bind (fallback value), меняется кнопками −/+,
   колесом мыши и стрелками; изменение отправляет action setNumber с payload {key, value}. */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    title: "Уставка", value: 22, min: 0, max: 100, step: 1, decimals: 0, unit: "°C",
    bind: "setpoint", targetKey: "", action: "setNumber", disabled: false
  };
  var live = null;
  var mode = "boot";
  var messageSeen = false;
  var cur = 0;
  var prevIncoming = null;
  var wheelTimer = 0;
  var rootEl = null, titleEl = null, valueEl = null, minusEl = null, plusEl = null;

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
  function key() { return String(cfg.targetKey || cfg.bind || ""); }
  function disabled() { return !isOff(cfg.disabled); }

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

  function render() {
    if (!titleEl) return;
    var l = limits();
    var unit = cfg.unit == null ? "" : String(cfg.unit);
    titleEl.textContent = cfg.title == null ? "" : String(cfg.title);
    valueEl.textContent = fmt(cur) + (unit ? " " + unit : "");
    minusEl.disabled = disabled() || cur <= l.min + 1e-9;
    plusEl.disabled = disabled() || cur >= l.max - 1e-9;
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function send() {
    post(String(cfg.action || "setNumber"), { key: key(), value: cur });
  }
  function bump(direction) {
    if (disabled()) return;
    var l = limits();
    var v = norm(cur + direction * l.step);
    if (v === cur) { render(); return; }
    cur = v;
    render();
    send();
  }

  function onKeyDown(event) {
    var dir = 0;
    switch (event.key) {
      case "ArrowUp": case "ArrowRight": dir = 1; break;
      case "ArrowDown": case "ArrowLeft": dir = -1; break;
      case "Home": if (!disabled()) { var l = limits(); if (l.min !== cur) { cur = l.min; render(); send(); } } event.preventDefault(); return;
      case "End": if (!disabled()) { var e = limits(); if (e.max !== cur) { cur = e.max; render(); send(); } } event.preventDefault(); return;
      default: return;
    }
    event.preventDefault();
    bump(dir);
  }
  function onWheel(event) {
    if (disabled()) return;
    event.preventDefault();
    var l = limits();
    var v = norm(cur + (event.deltaY < 0 ? 1 : -1) * l.step);
    if (v === cur) return;
    cur = v;
    render();
    if (wheelTimer) clearTimeout(wheelTimer);
    wheelTimer = setTimeout(function () { wheelTimer = 0; send(); }, 250);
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
      cur = norm(raw);
    }
    render();
  }

  function start() {
    rootEl = document.getElementById("root");
    titleEl = document.getElementById("title");
    valueEl = document.getElementById("value");
    minusEl = document.getElementById("minus");
    plusEl = document.getElementById("plus");

    minusEl.addEventListener("click", function () { bump(-1); });
    plusEl.addEventListener("click", function () { bump(1); });
    rootEl.addEventListener("keydown", onKeyDown);
    rootEl.addEventListener("wheel", onWheel, { passive: false });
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
    ["title", "value", "min", "max", "step", "decimals", "unit", "bind", "targetKey", "action", "disabled"].forEach(function (k) {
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
