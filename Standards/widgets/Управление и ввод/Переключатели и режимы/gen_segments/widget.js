/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Сегментный переключатель режимов. Активный сегмент читается из bind (число/подпись),
   клик отправляет action mode с payload {key, value: index, index, label}. */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    title: "Режим", items: ["Авто", "Ручной", "Стоп"], value: 0,
    bind: "mode", targetKey: "", action: "mode", disabled: false
  };
  var live = null;
  var mode = "boot";
  var messageSeen = false;
  var items = [];
  var activeIndex = 0;
  var prevIncoming = null;
  var buttons = [];
  var titleEl = null, rowEl = null;
  var lastSignature = "";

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

  function parseItems(raw) {
    var list = Array.isArray(raw) ? raw : String(raw == null ? "" : raw).split(/[|,]/).map(function (s) { return s.trim(); });
    return list.filter(function (x) { return x != null && String(x).trim() !== ""; }).map(function (entry) {
      if (entry && typeof entry === "object") return String(entry.label != null ? entry.label : (entry.name != null ? entry.name : entry.id));
      return String(entry).trim();
    });
  }

  function resolveIndex(raw) {
    if (raw == null || raw === "") return -1;
    if (raw === true) return Math.min(1, items.length - 1);
    if (raw === false) return 0;
    if (typeof raw === "number" && isFinite(raw)) {
      var n = Math.round(raw);
      if (Math.abs(raw - n) < 1e-9 && n >= 0 && n < items.length) return n;
      return -1;
    }
    var s = String(raw).trim();
    if (s === "") return -1;
    if (/^\d+$/.test(s)) {
      var i = parseInt(s, 10);
      if (i >= 0 && i < items.length) return i;
    }
    var low = s.toLowerCase();
    for (var k = 0; k < items.length; k++) if (items[k].toLowerCase() === low) return k;
    // булевы/суточные алиасы для пары ДЕНЬ/НОЧЬ
    if (/^(true|on|1|day|день|да)$/i.test(s)) return Math.min(1, items.length - 1);
    if (/^(false|off|0|night|ночь|нет)$/i.test(s)) return 0;
    return -1;
  }

  function incomingRaw() {
    if (mode === "live") {
      if (cfg.bind) {
        if (has(cfg, cfg.bind)) return cfg[cfg.bind];
        if (live && has(live, cfg.bind)) return live[cfg.bind];
        return undefined;
      }
      if (live && has(live, "value")) return live.value;
      return cfg.value;
    }
    return cfg.value;
  }

  function highlight() {
    buttons.forEach(function (b, i) {
      var on = i === activeIndex;
      b.classList.toggle("on", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
      b.disabled = !isOff(cfg.disabled);
    });
  }

  function sendIndex(index) {
    if (index < 0 || index >= items.length) return;
    activeIndex = index;
    highlight();
    post(String(cfg.action || "mode"), {
      key: String(cfg.targetKey || cfg.bind || ""),
      value: index, index: index, label: items[index]
    });
  }

  function build() {
    var sig = JSON.stringify([cfg.title, items]);
    if (sig === lastSignature && rowEl.childNodes.length) {
      titleEl.textContent = cfg.title == null ? "" : String(cfg.title);
      return;
    }
    lastSignature = sig;
    titleEl.textContent = cfg.title == null ? "" : String(cfg.title);
    rowEl.innerHTML = "";
    buttons = [];
    items.forEach(function (label, index) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "seg";
      b.setAttribute("role", "radio");
      b.textContent = label;
      b.addEventListener("click", function () { if (isOff(cfg.disabled)) sendIndex(index); });
      b.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        if (!isOff(cfg.disabled)) return;
        var next = (index + (event.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
        sendIndex(next);
        if (buttons[next]) buttons[next].focus();
      });
      rowEl.appendChild(b);
      buttons.push(b);
    });
  }

  function apply() {
    build();
    var raw = incomingRaw();
    var key = String(raw == null ? "" : raw) + "|" + String(items.length);
    if (prevIncoming === null || prevIncoming !== key) {
      prevIncoming = key;
      activeIndex = resolveIndex(raw);
    }
    if (activeIndex >= items.length) activeIndex = -1;
    highlight();
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function onMessage(event) {
    var msg = event.data;
    if (!msg || msg.source !== "sia-scene" || msg.type !== "values") return;
    var props = msg.values || {};
    var scene = props.scene;
    var isLive = !!(scene && typeof scene === "object" && scene.values && typeof scene.values === "object");
    Object.keys(props).forEach(function (key) { if (key !== "scene") cfg[key] = props[key]; });
    live = isLive ? scene.values : null;
    mode = isLive ? "live" : "edit";
    messageSeen = true;
    var nextItems = parseItems(cfg.items);
    if (JSON.stringify(nextItems) !== JSON.stringify(items)) { items = nextItems; prevIncoming = null; }
    apply();
  }

  function start() {
    titleEl = document.getElementById("title");
    rowEl = document.getElementById("row");
    window.addEventListener("message", onMessage);

    if (embedded) {
      items = parseItems(cfg.items);
      build();
      apply(); // boot: скрыт до первого пакета значений
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }

    mode = "standalone";
    var query = new URLSearchParams(window.location.search || "");
    var queryHas = {};
    ["title", "items", "value", "bind", "targetKey", "action", "disabled"].forEach(function (key) {
      if (query.get(key) != null) { cfg[key] = query.get(key); queryHas[key] = true; }
    });
    items = parseItems(cfg.items);
    prevIncoming = null;
    apply();
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      var p = (w && (w.params || w.demo)) || {};
      Object.keys(p).forEach(function (key) { if (!queryHas[key] && !messageSeen) cfg[key] = p[key]; });
      var next = parseItems(cfg.items);
      if (JSON.stringify(next) !== JSON.stringify(items)) { items = next; prevIncoming = null; }
      apply();
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
