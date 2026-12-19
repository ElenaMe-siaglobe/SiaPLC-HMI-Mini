/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Плашка уставки: подпись, число, единица. Живое значение читается из bind
   (targetKey || bind) и подсвечивается по порогам warnHigh/alarmHigh.
   editable = true — клик открывает ввод, Enter/blur отправляет action setNumber. */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    label: "Цель", value: 22, unit: "°C", decimals: 0, card: true, background: true,
    min: 0, max: 100, warnHigh: null, alarmHigh: null, surface: "card", accent: "auto",
    bind: "setpoint", targetKey: "", editable: false, action: "setNumber"
  };
  var live = null;
  var mode = "boot";
  var messageSeen = false;
  var value = NaN;
  var prevRaw = null;
  var editing = false;
  var rootEl = null, labelEl = null, rowEl = null, valueEl = null, unitEl = null, editEl = null;

  function has(obj, key) { return !!obj && Object.prototype.hasOwnProperty.call(obj, key); }
  function off(v) {
    if (v === false || v === 0 || v == null) return true;
    return /^(0|false|no|off)$/i.test(String(v).trim());
  }
  function post(action, payload) {
    try {
      window.parent.postMessage({
        source: "sia-widget", type: "action", action: action, payload: payload || {}
      }, "*");
    } catch (e) {}
  }
  function toNum(v) {
    if (v === null || v === undefined) return NaN;
    var s = String(v).trim().replace(",", ".");
    if (s === "" || s === "—" || s === "-") return NaN;
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }
  function decs() {
    var d = toNum(cfg.decimals);
    if (!isFinite(d)) d = 0;
    return Math.max(0, Math.min(4, Math.round(d)));
  }
  function fmt(v) { return Number(v).toFixed(decs()).replace(".", ","); }
  function limitMin() { return has(cfg, "min") ? toNum(cfg.min) : NaN; }
  function limitMax() { return has(cfg, "max") ? toNum(cfg.max) : NaN; }
  function clampLimits(v) {
    var mn = limitMin(), mx = limitMax();
    if (isFinite(mn)) v = Math.max(mn, v);
    if (isFinite(mx)) v = Math.min(mx, v);
    return v;
  }
  function threshold(name) {
    var v = toNum(cfg[name]);
    return isFinite(v) ? v : NaN;
  }
  function isEditable() { return !off(cfg.editable); }
  function key() { return String(cfg.targetKey || cfg.bind || ""); }

  function incomingRaw() {
    if (mode === "live") {
      var b = String(cfg.bind || "");
      if (b) {
        if (has(cfg, b)) return cfg[b];
        if (live && has(live, b)) return live[b];
        return undefined;
      }
      var k = key();
      if (k && live && has(live, k)) return live[k];
      if (live && has(live, "value")) return live.value;
      return undefined;
    }
    return cfg.value;
  }

  function render() {
    if (!labelEl) return;
    var card = cfg.card !== false && !off(cfg.card);
    var surface = String(cfg.surface == null ? "" : cfg.surface).toLowerCase();
    if (surface === "flat" || surface === "none" || surface === "transparent") card = false;

    labelEl.textContent = cfg.label == null ? "Цель" : String(cfg.label);
    unitEl.textContent = cfg.unit == null ? "" : String(cfg.unit);
    valueEl.textContent = isFinite(value) ? fmt(value) : "—";
    rootEl.classList.toggle("no-card", !card);
    rootEl.classList.toggle("editable", isEditable() && !editing);
    document.body.classList.toggle("no-background", cfg.background === false || String(cfg.background) === "0" || String(cfg.background) === "false");

    var alarmAt = threshold("alarmHigh");
    var warnAt = threshold("warnHigh");
    var alarm = isFinite(alarmAt) && isFinite(value) && value >= alarmAt;
    var warn = !alarm && isFinite(warnAt) && isFinite(value) && value >= warnAt;
    rootEl.classList.toggle("is-alarm", alarm);
    rootEl.classList.toggle("is-warn", warn);

    var accent = String(cfg.accent == null ? "auto" : cfg.accent).trim();
    if (accent === "" || accent === "auto") rootEl.style.removeProperty("--tv-accent");
    else rootEl.style.setProperty("--tv-accent", accent);

    rowEl.hidden = editing;
    editEl.hidden = !editing;
    if (editing) {
      editEl.disabled = false;
    } else {
      editEl.disabled = true;
    }
    rootEl.setAttribute("aria-label", (labelEl.textContent || "Цель") + " " + valueEl.textContent + " " + unitEl.textContent);
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function send(v) {
    post(String(cfg.action || "setNumber"), { key: key(), value: v });
  }
  function startEdit() {
    if (!isEditable() || editing) return;
    editing = true;
    editEl.value = isFinite(value) ? String(value) : "";
    render();
    try { editEl.focus(); editEl.select(); } catch (e) {}
  }
  function commit() {
    if (!editing) return;
    editing = false;
    var n = toNum(editEl.value);
    if (isFinite(n)) {
      n = clampLimits(n);
      if (n !== value) { value = n; send(n); }
    }
    render();
  }
  function cancel() {
    if (!editing) return;
    editing = false;
    render();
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
    var rawKey = raw === undefined ? "\u0000" : String(raw);
    if (prevRaw === null || prevRaw !== rawKey) {
      prevRaw = rawKey;
      if (!editing) value = toNum(raw);
    }
    render();
  }

  function start() {
    rootEl = document.getElementById("wb");
    labelEl = document.getElementById("label");
    rowEl = document.getElementById("row");
    valueEl = document.getElementById("value");
    unitEl = document.getElementById("unit");
    editEl = document.getElementById("edit");

    rootEl.addEventListener("click", function () { if (!editing) startEdit(); });
    editEl.addEventListener("keydown", function (event) {
      if (event.key === "Enter") { event.preventDefault(); commit(); }
      else if (event.key === "Escape") { event.preventDefault(); cancel(); }
    });
    editEl.addEventListener("blur", function () { commit(); });
    window.addEventListener("message", onMessage);

    value = toNum(cfg.value);
    if (embedded) {
      render(); // boot: скрыта до первого пакета значений
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }

    mode = "standalone";
    var query = new URLSearchParams(window.location.search || "");
    var queryHas = {};
    ["label", "value", "unit", "decimals", "card", "background", "min", "max", "warnHigh", "alarmHigh", "surface", "accent", "bind", "targetKey", "editable", "action"].forEach(function (k) {
      if (query.get(k) != null) { cfg[k] = query.get(k); queryHas[k] = true; }
    });
    value = toNum(cfg.value);
    render();
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      var p = (w && (w.params || w.demo)) || {};
      Object.keys(p).forEach(function (k) { if (!queryHas[k] && !messageSeen) cfg[k] = p[k]; });
      value = toNum(cfg.value);
      render();
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
