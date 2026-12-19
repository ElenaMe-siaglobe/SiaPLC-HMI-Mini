/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Виртуальный стик. Перетаскивание точки по площадке задаёт x/y в диапазоне −1…1;
   при отпускании отправляются два action setNumber (key: bindX и bindY, value: x/y).
   Живые значения читаются из scene.values[bindX] и scene.values[bindY]. */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    title: "Стик", bindX: "joy_x", bindY: "joy_y", x: 0, y: 0,
    decimals: 2, action: "setNumber", disabled: false
  };
  var live = null;
  var mode = "boot";
  var messageSeen = false;
  var x = 0, y = 0;
  var prevSig = null;
  var dragging = false;
  var dragStartX = 0, dragStartY = 0;
  var moved = false;
  var rootEl = null, titleEl = null, padEl = null, dotEl = null, readX = null, readY = null;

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
  function decs() {
    var d = num(cfg.decimals, 2);
    return Math.max(0, Math.min(4, Math.round(d)));
  }
  function round(v) { var f = Math.pow(10, decs()); return Math.round(v * f) / f; }
  function clamp(v) { return Math.max(-1, Math.min(1, v)); }
  function disabled() { return !isOff(cfg.disabled); }
  function fmt(v) {
    var d = decs();
    var a = Math.abs(v).toFixed(d);
    if (v > 0) return "+" + a;
    if (v < 0) return "−" + a;
    return a;
  }

  function place() {
    if (!dotEl) return;
    dotEl.style.left = (50 + x * 42) + "%";
    dotEl.style.top = (50 + y * 42) + "%";
    readX.textContent = fmt(x);
    readY.textContent = fmt(y);
    padEl.setAttribute("aria-label", (cfg.title ? String(cfg.title) + " · " : "Джойстик · ") + "X " + fmt(x) + ", Y " + fmt(y));
  }
  function render() {
    if (!titleEl) return;
    titleEl.textContent = cfg.title == null ? "" : String(cfg.title);
    padEl.classList.toggle("dragging", dragging);
    place();
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function send() {
    var action = String(cfg.action || "setNumber");
    var kx = String(cfg.bindX || "");
    var ky = String(cfg.bindY || "");
    if (kx) post(action, { key: kx, value: x });
    if (ky) post(action, { key: ky, value: y });
  }

  function pointFromEvent(event) {
    var rect = padEl.getBoundingClientRect();
    var size = Math.min(rect.width, rect.height);
    if (!(size > 0)) return null;
    var radius = size * 0.42;
    var dx = (event.clientX - (rect.left + rect.width / 2)) / radius;
    var dy = (event.clientY - (rect.top + rect.height / 2)) / radius;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len > 1) { dx /= len; dy /= len; }
    return { x: round(clamp(dx)), y: round(clamp(dy)) };
  }
  function applyPoint(p) {
    if (!p) return;
    if (p.x !== x || p.y !== y) moved = true;
    x = p.x; y = p.y;
    place();
  }
  function onPointerDown(event) {
    if (disabled()) return;
    if (event.button != null && event.button !== 0) return;
    dragging = true;
    dragStartX = x; dragStartY = y; moved = false;
    try { padEl.setPointerCapture(event.pointerId); } catch (e) {}
    try { padEl.focus({ preventScroll: true }); } catch (e) {}
    applyPoint(pointFromEvent(event));
    render();
    event.preventDefault();
  }
  function onPointerMove(event) {
    if (!dragging) return;
    applyPoint(pointFromEvent(event));
  }
  function endDrag(event, cancel) {
    if (!dragging) return;
    try { padEl.releasePointerCapture(event.pointerId); } catch (e) {}
    if (cancel) { x = dragStartX; y = dragStartY; moved = false; }
    dragging = false;
    render();
    if (moved && !cancel) send();
  }
  function reset() {
    if (disabled()) return;
    if (x === 0 && y === 0) return;
    x = 0; y = 0;
    place();
    send();
  }
  function onKeyDown(event) {
    if (disabled()) return;
    var step = 0.1;
    var nx = x, ny = y;
    switch (event.key) {
      case "ArrowLeft": nx -= step; break;
      case "ArrowRight": nx += step; break;
      case "ArrowUp": ny -= step; break;
      case "ArrowDown": ny += step; break;
      case "Home": nx = 0; ny = 0; break;
      default: return;
    }
    event.preventDefault();
    nx = round(clamp(nx)); ny = round(clamp(ny));
    if (nx === x && ny === y) return;
    x = nx; y = ny;
    place();
    send();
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

    var rx, ry;
    if (mode === "live") {
      rx = cfg.bindX ? (has(cfg, cfg.bindX) ? cfg[cfg.bindX] : (live && has(live, cfg.bindX) ? live[cfg.bindX] : undefined)) : undefined;
      ry = cfg.bindY ? (has(cfg, cfg.bindY) ? cfg[cfg.bindY] : (live && has(live, cfg.bindY) ? live[cfg.bindY] : undefined)) : undefined;
    } else {
      rx = cfg.x; ry = cfg.y;
    }
    var sig = String(rx) + "|" + String(ry);
    if (prevSig === null || prevSig !== sig) {
      prevSig = sig;
      if (!dragging) {
        if (rx !== undefined) x = round(clamp(num(rx, x)));
        if (ry !== undefined) y = round(clamp(num(ry, y)));
      }
    }
    render();
  }

  function start() {
    rootEl = document.getElementById("root");
    titleEl = document.getElementById("title");
    padEl = document.getElementById("pad");
    dotEl = document.getElementById("dot");
    readX = document.getElementById("readX");
    readY = document.getElementById("readY");

    padEl.addEventListener("pointerdown", onPointerDown);
    padEl.addEventListener("pointermove", onPointerMove);
    padEl.addEventListener("pointerup", function (e) { endDrag(e, false); });
    padEl.addEventListener("pointercancel", function (e) { endDrag(e, true); });
    padEl.addEventListener("dblclick", reset);
    padEl.addEventListener("keydown", onKeyDown);
    window.addEventListener("message", onMessage);

    x = round(clamp(num(cfg.x, 0)));
    y = round(clamp(num(cfg.y, 0)));
    if (embedded) {
      render(); // boot: скрыт до первого пакета значений
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }

    mode = "standalone";
    var query = new URLSearchParams(window.location.search || "");
    var queryHas = {};
    ["title", "bindX", "bindY", "x", "y", "decimals", "action", "disabled"].forEach(function (k) {
      if (query.get(k) != null) { cfg[k] = query.get(k); queryHas[k] = true; }
    });
    x = round(clamp(num(cfg.x, 0)));
    y = round(clamp(num(cfg.y, 0)));
    render();
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      var p = (w && (w.params || w.demo)) || {};
      Object.keys(p).forEach(function (k) { if (!queryHas[k] && !messageSeen) cfg[k] = p[k]; });
      x = round(clamp(num(cfg.x, 0)));
      y = round(clamp(num(cfg.y, 0)));
      render();
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
