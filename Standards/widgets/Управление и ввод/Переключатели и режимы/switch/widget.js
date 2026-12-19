/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Тумблер ВКЛ/ВЫКЛ по булеву ключу (targetKey || bind || tag). Клик отправляет action
   toggle (live.js сам превращает его в set с вычисленным value) с payload {key, value: 0|1}.
   Если action = set — значение уже вычислено виджетом и отправляется как есть. */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    title: "Нагреватель", bind: "heater", tag: "", targetKey: "", action: "toggle",
    value: false, disabled: false, textOn: "ВКЛ", textOff: "ВЫКЛ"
  };
  var live = null;
  var mode = "boot";
  var messageSeen = false;
  var on = false;
  var prevIncoming = null;
  var rootEl = null, titleEl = null, stateEl = null, toggleEl = null;

  function has(obj, key) { return !!obj && Object.prototype.hasOwnProperty.call(obj, key); }
  function isOff(v) {
    if (v === false || v === 0 || v == null) return true;
    return /^(0|false|no|off|выкл)$/i.test(String(v).trim());
  }
  function truthy(v) {
    if (v === true || v === 1) return true;
    if (v === false || v === 0 || v == null) return false;
    var s = String(v).trim().toLowerCase();
    if (s === "" || s === "0" || s === "false" || s === "off" || s === "no" || s === "выкл" || s === "—" || s === "-") return false;
    return true;
  }
  function post(action, payload) {
    try {
      window.parent.postMessage({
        source: "sia-widget", type: "action", action: action, payload: payload || {}
      }, "*");
    } catch (e) {}
  }
  function key() { return String(cfg.targetKey || cfg.bind || cfg.tag || ""); }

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
      if (live && has(live, "on")) return live.on;
      return undefined;
    }
    if (has(cfg, "value")) return cfg.value;
    return cfg.on;
  }

  function render() {
    if (!titleEl) return;
    titleEl.textContent = cfg.title == null ? "" : String(cfg.title);
    stateEl.textContent = on ? String(cfg.textOn == null ? "ВКЛ" : cfg.textOn) : String(cfg.textOff == null ? "ВЫКЛ" : cfg.textOff);
    toggleEl.classList.toggle("on", on);
    toggleEl.setAttribute("aria-checked", on ? "true" : "false");
    toggleEl.disabled = !isOff(cfg.disabled);
    rootEl.classList.toggle("on", on);
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function toggle() {
    if (!isOff(cfg.disabled)) return;
    on = !on;
    render();
    var action = String(cfg.action || "toggle");
    post(action, { key: key(), value: on ? 1 : 0 });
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
      on = truthy(raw);
    }
    render();
  }

  function start() {
    rootEl = document.getElementById("root");
    titleEl = document.getElementById("title");
    stateEl = document.getElementById("state");
    toggleEl = document.getElementById("toggle");
    if (toggleEl) toggleEl.addEventListener("click", toggle);
    window.addEventListener("message", onMessage);

    if (embedded) {
      render(); // boot: скрыт до первого пакета значений
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }

    mode = "standalone";
    var query = new URLSearchParams(window.location.search || "");
    var queryHas = {};
    ["title", "bind", "tag", "targetKey", "action", "value", "on", "disabled", "textOn", "textOff"].forEach(function (k) {
      if (query.get(k) != null) { cfg[k] = query.get(k); queryHas[k] = true; }
    });
    on = truthy(incomingRaw());
    render();
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      var p = (w && (w.params || w.demo)) || {};
      Object.keys(p).forEach(function (k) { if (!queryHas[k] && !messageSeen) cfg[k] = p[k]; });
      on = truthy(incomingRaw());
      render();
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
