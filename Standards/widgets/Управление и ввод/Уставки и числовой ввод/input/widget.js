/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Поле ввода текста/числа. Живое значение читается из bind (targetKey || bind || name)
   и показывается в поле, пока оператор его не редактирует. Enter или уход из поля
   отправляет action set (params.action) с payload {key, value}. */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    name: "name", title: "Имя", bind: "name", targetKey: "", value: "",
    placeholder: "", inputType: "text", action: "set", disabled: false
  };
  var live = null;
  var mode = "boot";
  var messageSeen = false;
  var cur = "";
  var prevIncoming = null;
  var lastSent = null;
  var rootEl = null, titleEl = null, inputEl = null;

  function has(obj, key) { return !!obj && Object.prototype.hasOwnProperty.call(obj, key); }
  function isOff(v) {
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
  function key() { return String(cfg.targetKey || cfg.bind || cfg.name || ""); }
  function textOf(v) { return v == null ? "" : String(v); }

  function incomingRaw() {
    if (mode === "live") {
      var b = String(cfg.bind || "");
      if (b) {
        if (has(cfg, b)) return cfg[b];
        if (live && has(live, b)) return live[b];
        return "";
      }
      var k = key();
      if (k && live && has(live, k)) return live[k];
      if (live && has(live, "value")) return live.value;
      return "";
    }
    return cfg.value;
  }

  function render() {
    if (!titleEl) return;
    titleEl.textContent = cfg.title == null ? "" : String(cfg.title);
    var type = String(cfg.inputType || "text").toLowerCase();
    inputEl.type = (type === "number" || type === "password") ? type : "text";
    if (inputEl.type === "number") inputEl.setAttribute("inputmode", "decimal"); else inputEl.removeAttribute("inputmode");
    inputEl.placeholder = cfg.placeholder == null ? "" : String(cfg.placeholder);
    inputEl.disabled = !isOff(cfg.disabled);
    inputEl.setAttribute("aria-label", titleEl.textContent || "Поле ввода");
    if (document.activeElement !== inputEl) inputEl.value = cur;
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function send() {
    var raw = inputEl.value;
    var value = raw;
    if (inputEl.type === "number") {
      var n = Number(String(raw).replace(",", "."));
      if (raw.trim() === "" || !isFinite(n)) return;
      value = n;
    }
    lastSent = String(raw);
    post(String(cfg.action || "set"), { key: key(), value: value });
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
    // «—» из liveProps означает «значения нет» — поле остаётся пустым.
    if (mode === "live" && (raw === "—" || raw === "-")) raw = "";
    var rawKey = textOf(raw);
    if (prevIncoming === null || prevIncoming !== rawKey) {
      prevIncoming = rawKey;
      if (document.activeElement !== inputEl) {
        cur = rawKey;
      }
    }
    render();
  }

  function start() {
    rootEl = document.getElementById("root");
    titleEl = document.getElementById("title");
    inputEl = document.getElementById("value");
    inputEl.addEventListener("change", send);
    inputEl.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        if (inputEl.value !== textOf(prevIncoming)) { inputEl.blur(); }
      } else if (event.key === "Escape") {
        inputEl.value = cur;
        inputEl.blur();
      }
    });
    window.addEventListener("message", onMessage);

    cur = textOf(cfg.value);
    render();
    if (embedded) {
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }

    mode = "standalone";
    var query = new URLSearchParams(window.location.search || "");
    var queryHas = {};
    ["name", "title", "bind", "targetKey", "value", "placeholder", "inputType", "action", "disabled"].forEach(function (k) {
      if (query.get(k) != null) { cfg[k] = query.get(k); queryHas[k] = true; }
    });
    cur = textOf(cfg.value);
    render();
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      var p = (w && (w.params || w.demo)) || {};
      Object.keys(p).forEach(function (k) { if (!queryHas[k] && !messageSeen) cfg[k] = p[k]; });
      cur = textOf(cfg.value);
      render();
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
