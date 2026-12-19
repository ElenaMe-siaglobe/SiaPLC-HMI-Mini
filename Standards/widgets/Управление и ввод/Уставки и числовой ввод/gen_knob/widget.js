/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Круглая ручка-регулятор. Значение читается из bind (fallback value), меняется
   вертикальным перетаскиванием, колесом и стрелками; изменение отправляется
   action setNumber с payload {key, value}. */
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
  var dragging = false;
  var drag = null;
  var wheelTimer = 0;
  var rootEl = null, titleEl = null, dialEl = null, fillEl = null, markEl = null, valueEl = null, unitEl = null;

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
    titleEl.textContent = cfg.title == null ? "" : String(cfg.title);
    unitEl.textContent = cfg.unit == null ? "" : String(cfg.unit);
    valueEl.textContent = fmt(cur);
    var f = (cur - l.min) / (l.max - l.min);
    if (!isFinite(f)) f = 0;
    f = Math.max(0, Math.min(1, f));
    fillEl.style.strokeDashoffset = String(100 - f * 100);
    markEl.setAttribute("transform", "rotate(" + (-135 + f * 270).toFixed(2) + " 60 60)");
    dialEl.setAttribute("aria-valuemin", String(l.min));
    dialEl.setAttribute("aria-valuemax", String(l.max));
    dialEl.setAttribute("aria-valuenow", String(cur));
    dialEl.setAttribute("aria-valuetext", fmt(cur) + (cfg.unit ? " " + cfg.unit : ""));
    dialEl.setAttribute("aria-label", titleEl.textContent || "Регулятор");
    dialEl.setAttribute("aria-disabled", disabled() ? "true" : "false");
    rootEl.classList.toggle("dragging", dragging);
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function send() {
    post(String(cfg.action || "setNumber"), { key: key(), value: cur });
  }
  function commit(v) {
    if (v === cur) return false;
    cur = v;
    render();
    return true;
  }

  function onPointerDown(event) {
    if (disabled()) return;
    if (event.button != null && event.button !== 0) return;
    drag = { id: event.pointerId, y: event.clientY, start: cur };
    dragging = true;
    try { dialEl.setPointerCapture(event.pointerId); } catch (e) {}
    render();
    try { dialEl.focus({ preventScroll: true }); } catch (e) {}
    event.preventDefault();
  }
  function onPointerMove(event) {
    if (!drag || event.pointerId !== drag.id) return;
    var l = limits();
    var span = l.max - l.min;
    var dy = drag.y - event.clientY;
    // полный диапазон — на 160 px вертикального хода
    var raw = drag.start + (dy / 160) * span;
    commit(norm(raw));
  }
  function endDrag(event, cancel) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    try { dialEl.releasePointerCapture(drag.id); } catch (e) {}
    var moved = cur !== drag.start;
    if (cancel) cur = drag.start;
    drag = null;
    dragging = false;
    render();
    if (moved && !cancel) send();
  }
  function onWheel(event) {
    if (disabled()) return;
    event.preventDefault();
    var l = limits();
    var dir = event.deltaY < 0 ? 1 : -1;
    if (!commit(norm(cur + dir * l.step))) return;
    if (wheelTimer) clearTimeout(wheelTimer);
    wheelTimer = setTimeout(function () { wheelTimer = 0; send(); }, 250);
  }
  function onKeyDown(event) {
    if (disabled()) return;
    var l = limits();
    var v = cur;
    switch (event.key) {
      case "ArrowUp": case "ArrowRight": v = norm(cur + l.step); break;
      case "ArrowDown": case "ArrowLeft": v = norm(cur - l.step); break;
      case "PageUp": v = norm(cur + l.step * 10); break;
      case "PageDown": v = norm(cur - l.step * 10); break;
      case "Home": v = l.min; break;
      case "End": v = l.max; break;
      default: return;
    }
    event.preventDefault();
    if (commit(v)) send();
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
    dialEl = document.getElementById("dial");
    fillEl = document.getElementById("fill");
    markEl = document.getElementById("mark");
    valueEl = document.getElementById("value");
    unitEl = document.getElementById("unit");

    dialEl.addEventListener("pointerdown", onPointerDown);
    dialEl.addEventListener("pointermove", onPointerMove);
    dialEl.addEventListener("pointerup", function (e) { endDrag(e, false); });
    dialEl.addEventListener("pointercancel", function (e) { endDrag(e, true); });
    dialEl.addEventListener("lostpointercapture", function (e) { if (drag) endDrag(e, false); });
    dialEl.addEventListener("wheel", onWheel, { passive: false });
    dialEl.addEventListener("keydown", onKeyDown);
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
