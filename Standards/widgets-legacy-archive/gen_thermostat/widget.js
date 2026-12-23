/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Круглый термостат: текущая температура (bind) на дуге + заданная уставка (setBind).
   Уставку меняют перетаскиванием по кольцу, кнопками −/+, колесом и стрелками;
   изменение отправляет action setNumber с payload {key: targetKey || setBind, value}. */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    title: "Термостат", bind: "temperature", setBind: "setpoint", targetKey: "", cur: 24.5, set: 22,
    min: 0, max: 100, step: 1, decimals: 1, unit: "°C", action: "setNumber", disabled: false
  };
  var live = null;
  var mode = "boot";
  var messageSeen = false;
  var curVal = NaN;
  var setVal = NaN;
  var prevSig = null;
  var dragging = false;
  var dragStartSet = NaN;
  var wheelTimer = 0;
  var rootEl = null, titleEl = null, dialEl = null, curArc = null, setMark = null,
      curValEl = null, setValEl = null, minusEl = null, plusEl = null;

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
    var dec = num(cfg.decimals, 1);
    dec = Math.max(0, Math.min(4, Math.round(dec)));
    return { min: mn, max: mx, step: st, dec: dec };
  }
  function round(v, dec) { var f = Math.pow(10, dec); return Math.round(v * f) / f; }
  function norm(v) {
    var l = limits();
    var n = num(v, NaN);
    if (!isFinite(n)) return NaN;
    n = Math.min(l.max, Math.max(l.min, n));
    n = l.min + Math.round((n - l.min) / l.step) * l.step;
    n = Math.min(l.max, Math.max(l.min, n));
    return round(n, l.dec);
  }
  function fmt(v) {
    if (!isFinite(v)) return "—";
    var l = limits();
    var s = Number(v).toFixed(l.dec);
    if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
    return s.replace(".", ",");
  }
  function writeKey() { return String(cfg.targetKey || cfg.setBind || cfg.bind || ""); }
  function disabled() { return !isOff(cfg.disabled); }

  function readCurRaw() {
    if (mode === "live") {
      var b = String(cfg.bind || "");
      if (b) {
        if (has(cfg, b)) return cfg[b];
        if (live && has(live, b)) return live[b];
        return undefined;
      }
      if (live && has(live, "value")) return live.value;
      return cfg.value;
    }
    return cfg.cur;
  }
  function readSetRaw() {
    if (mode === "live") {
      var sb = String(cfg.setBind || "");
      if (sb) {
        if (live && has(live, sb)) return live[sb];
        return undefined;
      }
      var k = String(cfg.targetKey || "");
      if (k) {
        if (live && has(live, k)) return live[k];
        return undefined;
      }
      return cfg.value;
    }
    return cfg.set != null ? cfg.set : cfg.value;
  }

  function render() {
    if (!titleEl) return;
    var l = limits();
    var unit = cfg.unit == null ? "" : String(cfg.unit);
    titleEl.textContent = cfg.title == null ? "" : String(cfg.title);

    curValEl.textContent = isFinite(curVal) ? fmt(curVal) + unit : "—";
    setValEl.textContent = isFinite(setVal) ? fmt(setVal) + (unit ? " " + unit : "") : "—";

    var fcur = isFinite(curVal) ? (curVal - l.min) / (l.max - l.min) : 0;
    if (!isFinite(fcur)) fcur = 0;
    fcur = Math.max(0, Math.min(1, fcur));
    curArc.style.strokeDashoffset = String(100 - fcur * 100);

    if (isFinite(setVal)) {
      var fset = Math.max(0, Math.min(1, (setVal - l.min) / (l.max - l.min)));
      setMark.setAttribute("visibility", "visible");
      setMark.setAttribute("transform", "rotate(" + (-135 + fset * 270).toFixed(2) + " 80 80)");
    } else {
      setMark.setAttribute("visibility", "hidden");
    }

    dialEl.setAttribute("aria-valuemin", String(l.min));
    dialEl.setAttribute("aria-valuemax", String(l.max));
    dialEl.setAttribute("aria-valuenow", isFinite(setVal) ? String(setVal) : "");
    dialEl.setAttribute("aria-valuetext", isFinite(setVal) ? fmt(setVal) + unit : "нет уставки");
    dialEl.setAttribute("aria-label", (titleEl.textContent || "Термостат") + " · задано");
    dialEl.setAttribute("aria-disabled", disabled() ? "true" : "false");
    minusEl.disabled = disabled() || !isFinite(setVal) || setVal <= l.min + 1e-9;
    plusEl.disabled = disabled() || !isFinite(setVal) || setVal >= l.max - 1e-9;
    rootEl.classList.toggle("dragging", dragging);
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function sendSet() {
    if (!isFinite(setVal)) return;
    post(String(cfg.action || "setNumber"), { key: writeKey(), value: setVal });
  }
  function commit(v) {
    v = norm(v);
    if (!isFinite(v) || v === setVal) return false;
    setVal = v;
    render();
    return true;
  }
  function bump(direction) {
    if (disabled()) return;
    var l = limits();
    var base = isFinite(setVal) ? setVal : l.min;
    if (commit(base + direction * l.step)) sendSet();
  }

  function angleFromEvent(event) {
    var rect = dialEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    var dx = event.clientX - (rect.left + rect.width / 2);
    var dy = event.clientY - (rect.top + rect.height / 2);
    if (Math.abs(dx) < 0.0001 && Math.abs(dy) < 0.0001) return null;
    var deg = Math.atan2(dy, dx) * 180 / Math.PI;
    var rel = ((deg - 135) % 360 + 360) % 360;
    if (rel > 270) rel = rel > 315 ? 0 : 270;
    return rel / 270;
  }
  function onPointerDown(event) {
    if (disabled()) return;
    if (event.button != null && event.button !== 0) return;
    var frac = angleFromEvent(event);
    if (frac === null) return;
    dragging = true;
    dragStartSet = setVal;
    try { dialEl.setPointerCapture(event.pointerId); } catch (e) {}
    try { dialEl.focus({ preventScroll: true }); } catch (e) {}
    var l = limits();
    commit(l.min + frac * (l.max - l.min));
    render();
    event.preventDefault();
  }
  function onPointerMove(event) {
    if (!dragging) return;
    var frac = angleFromEvent(event);
    if (frac === null) return;
    var l = limits();
    commit(l.min + frac * (l.max - l.min));
  }
  function endDrag(event, cancel) {
    if (!dragging) return;
    try { dialEl.releasePointerCapture(event.pointerId); } catch (e) {}
    var moved = setVal !== dragStartSet;
    if (cancel) setVal = dragStartSet;
    dragging = false;
    render();
    if (moved && !cancel) sendSet();
  }
  function onWheel(event) {
    if (disabled()) return;
    event.preventDefault();
    var l = limits();
    var base = isFinite(setVal) ? setVal : l.min;
    if (!commit(base + (event.deltaY < 0 ? 1 : -1) * l.step)) return;
    if (wheelTimer) clearTimeout(wheelTimer);
    wheelTimer = setTimeout(function () { wheelTimer = 0; sendSet(); }, 250);
  }
  function onKeyDown(event) {
    if (disabled()) return;
    var l = limits();
    var base = isFinite(setVal) ? setVal : l.min;
    var v;
    switch (event.key) {
      case "ArrowUp": case "ArrowRight": v = base + l.step; break;
      case "ArrowDown": case "ArrowLeft": v = base - l.step; break;
      case "PageUp": v = base + l.step * 10; break;
      case "PageDown": v = base - l.step * 10; break;
      case "Home": v = l.min; break;
      case "End": v = l.max; break;
      default: return;
    }
    event.preventDefault();
    if (commit(v)) sendSet();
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

    var curRaw = readCurRaw();
    var setRaw = readSetRaw();
    var sig = String(curRaw) + "|" + String(setRaw);
    if (prevSig === null || prevSig !== sig) {
      prevSig = sig;
      if (curRaw !== undefined) {
        var c = num(curRaw, NaN);
        if (isFinite(c)) curVal = c; else if (mode === "live") curVal = NaN;
      } else if (mode === "live") curVal = NaN;
      if (!dragging) {
        if (setRaw !== undefined) setVal = norm(setRaw);
        else if (mode === "live") setVal = NaN;
      }
    }
    render();
  }

  function start() {
    rootEl = document.getElementById("root");
    titleEl = document.getElementById("title");
    dialEl = document.getElementById("dial");
    curArc = document.getElementById("curArc");
    setMark = document.getElementById("setMark");
    curValEl = document.getElementById("curVal");
    setValEl = document.getElementById("setVal");
    minusEl = document.getElementById("minus");
    plusEl = document.getElementById("plus");

    dialEl.addEventListener("pointerdown", onPointerDown);
    dialEl.addEventListener("pointermove", onPointerMove);
    dialEl.addEventListener("pointerup", function (e) { endDrag(e, false); });
    dialEl.addEventListener("pointercancel", function (e) { endDrag(e, true); });
    dialEl.addEventListener("wheel", onWheel, { passive: false });
    dialEl.addEventListener("keydown", onKeyDown);
    minusEl.addEventListener("click", function () { bump(-1); });
    plusEl.addEventListener("click", function () { bump(1); });
    window.addEventListener("message", onMessage);

    curVal = num(cfg.cur, NaN);
    setVal = norm(cfg.set != null ? cfg.set : cfg.value);
    if (embedded) {
      render(); // boot: скрыт до первого пакета значений
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }

    mode = "standalone";
    var query = new URLSearchParams(window.location.search || "");
    var queryHas = {};
    ["title", "bind", "setBind", "targetKey", "cur", "set", "min", "max", "step", "decimals", "unit", "action", "disabled"].forEach(function (k) {
      if (query.get(k) != null) { cfg[k] = query.get(k); queryHas[k] = true; }
    });
    curVal = num(cfg.cur, NaN);
    setVal = norm(cfg.set != null ? cfg.set : cfg.value);
    render();
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      var p = (w && (w.params || w.demo)) || {};
      Object.keys(p).forEach(function (k) { if (!queryHas[k] && !messageSeen) cfg[k] = p[k]; });
      curVal = num(cfg.cur, NaN);
      setVal = norm(cfg.set != null ? cfg.set : cfg.value);
      render();
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
