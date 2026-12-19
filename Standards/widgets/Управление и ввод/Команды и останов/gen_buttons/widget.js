/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Ряд командных кнопок. Каждая кнопка отправляет свой action {key, value}; строки
   ПУСК/СТОП/СБРОС получают ключи start/stop/reset и action из params.action (pulse).
   bind читает активную кнопку (индекс, ключ или подпись) для подсветки. */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    title: "Команды", items: ["ПУСК", "СТОП", "СБРОС"], action: "pulse",
    bind: "", columns: 3, confirm: false, disabled: false
  };
  var live = null;
  var mode = "boot";
  var messageSeen = false;
  var activeIndex = -1;
  var prevIncoming = null;
  var armedIndex = -1;
  var armedTimer = 0;
  var lastSignature = "";
  var titleEl = null, rowEl = null;
  var buttonEls = [];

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

  function autoKey(label) {
    var t = String(label == null ? "" : label).trim().toLowerCase();
    if (/^(пуск|старт|start|go|вкл|on)$/.test(t)) return "start";
    if (/^(стоп|stop|выкл|off)$/.test(t)) return "stop";
    if (/^(сброс|reset)$/.test(t)) return "reset";
    return t.replace(/\s+/g, "_");
  }
  function autoKind(label) {
    var t = String(label == null ? "" : label).trim().toLowerCase();
    if (/стоп|stop|авар|выкл|off/.test(t)) return "danger";
    if (/пуск|старт|start|откр|нагрев|вкл|on|go/.test(t)) return "go";
    return "";
  }
  function parseItems(raw, defaultAction) {
    var list = [];
    if (Array.isArray(raw)) list = raw;
    else if (raw != null) list = String(raw).split(/[|,]/).map(function (s) { return s.trim(); }).filter(Boolean);
    return list.map(function (entry) {
      var item = (entry && typeof entry === "object") ? entry : { label: entry };
      var label = item.label != null ? String(item.label) : String(item.id != null ? item.id : "");
      return {
        label: label,
        action: String(item.action != null ? item.action : (defaultAction || "pulse")),
        key: String(item.key != null ? item.key : (item.targetKey != null ? item.targetKey : autoKey(label))),
        value: item.value != null ? item.value : 1,
        kind: String(item.kind != null ? item.kind : autoKind(label)).replace(/[^a-z0-9_-]/gi, ""),
        confirm: item.confirm != null ? item.confirm : cfg.confirm
      };
    });
  }
  function itemsSignature(items) {
    return JSON.stringify([cfg.title, cfg.columns, items]);
  }

  function resolveActive(raw) {
    if (raw == null || raw === "") return -1;
    if (typeof raw === "number" && isFinite(raw)) return (raw >= 0 && raw < buttonEls.length && raw % 1 === 0) ? raw : (function () {
      var idx = Math.round(raw); return (idx >= 0 && idx < buttonEls.length) ? idx : -1;
    })();
    var s = String(raw).trim();
    if (/^\d+$/.test(s)) { var i = parseInt(s, 10); if (i >= 0 && i < buttonEls.length) return i; }
    var low = s.toLowerCase();
    for (var j = 0; j < buttonEls.length; j++) {
      if (buttonEls[j].dataset.key.toLowerCase() === low || buttonEls[j].textContent.trim().toLowerCase() === low) return j;
    }
    return -1;
  }

  function highlight() {
    buttonEls.forEach(function (b, i) {
      b.classList.toggle("on", i === activeIndex);
      b.classList.toggle("armed", i === armedIndex);
      b.setAttribute("aria-pressed", i === activeIndex ? "true" : "false");
    });
  }

  function disarm() {
    armedIndex = -1;
    if (armedTimer) { clearTimeout(armedTimer); armedTimer = 0; }
  }

  function sendItem(item) {
    post(item.action || String(cfg.action || "pulse"), { key: item.key || "", value: item.value });
  }

  function build(items) {
    var sig = itemsSignature(items);
    if (sig === lastSignature && rowEl.childNodes.length) return;
    lastSignature = sig;
    disarm();
    activeIndex = -1;
    prevIncoming = null;
    titleEl.textContent = cfg.title == null ? "" : String(cfg.title);
    var cols = Number(cfg.columns);
    if (!isFinite(cols) || cols < 1) cols = Math.max(1, items.length);
    cols = Math.min(12, Math.max(1, Math.round(cols)));
    rowEl.style.setProperty("--cols", String(cols));
    rowEl.innerHTML = "";
    buttonEls = [];
    if (!items.length) {
      var empty = document.createElement("div");
      empty.className = "gb-empty";
      empty.textContent = "нет команд";
      rowEl.appendChild(empty);
      return;
    }
    items.forEach(function (item, index) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "gb-btn" + (item.kind ? " " + item.kind : "");
      b.textContent = item.label;
      b.dataset.key = item.key;
      b.title = (item.action || "pulse") + (item.key ? " · " + item.key : "") + " = " + String(item.value);
      b.addEventListener("click", function () {
        if (!isOff(cfg.disabled)) return; // disabled = true/1/"1" → нажатие заблокировано
        if (!isOff(item.confirm)) {
          if (armedIndex !== index) {
            armedIndex = index;
            highlight();
            if (armedTimer) clearTimeout(armedTimer);
            armedTimer = setTimeout(function () { armedIndex = -1; armedTimer = 0; highlight(); }, 4000);
            return;
          }
          disarm();
        }
        activeIndex = index;
        highlight();
        sendItem(item);
      });
      rowEl.appendChild(b);
      buttonEls.push(b);
    });
  }

  function apply() {
    var items = parseItems(cfg.items, cfg.action);
    build(items);
    if (mode === "live" && cfg.bind && live && has(live, cfg.bind)) {
      var raw = live[cfg.bind];
      var rawKey = String(raw == null ? "" : raw);
      if (prevIncoming === null || prevIncoming !== rawKey) {
        prevIncoming = rawKey;
        activeIndex = resolveActive(raw);
      }
    }
    // в editor/standalone подсвечиваем нажатую локально кнопку (activeIndex)
    buttonEls.forEach(function (b, i) {
      b.disabled = !isOff(cfg.disabled);
      b.classList.toggle("on", i === activeIndex);
      b.classList.toggle("armed", i === armedIndex);
    });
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
    apply();
  }

  function start() {
    titleEl = document.getElementById("title");
    rowEl = document.getElementById("row");
    window.addEventListener("message", onMessage);

    if (embedded) {
      apply(); // boot: скрыт до первого пакета значений
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }

    mode = "standalone";
    var query = new URLSearchParams(window.location.search || "");
    var queryHas = {};
    ["title", "items", "action", "bind", "columns", "confirm", "disabled"].forEach(function (key) {
      if (query.get(key) != null) { cfg[key] = query.get(key); queryHas[key] = true; }
    });
    apply();
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      var p = (w && (w.params || w.demo)) || {};
      Object.keys(p).forEach(function (key) { if (!queryHas[key] && !messageSeen) cfg[key] = p[key]; });
      apply();
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
