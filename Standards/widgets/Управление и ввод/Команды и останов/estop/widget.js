/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Аварийный останов. Подтверждённое нажатие:
   1) каждому ключу из tags отправляется action set {key, value: 0};
   2) затем основной action (по умолчанию stop) с payload {key: targetKey, value: 1}.
   confirm = true — защита от случайного касания (второй клик в течение confirmMs). */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    title: "⚠ АВАРИЙНЫЙ СТОП", action: "stop", targetKey: "", bind: "",
    tags: [], confirm: true, confirmMs: 4000, disabled: false
  };
  var live = null;
  var mode = "boot";
  var messageSeen = false;
  var armed = false;
  var armedTimer = 0;
  var btn = null, labelEl = null, subEl = null;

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
  function tagList() {
    var raw = cfg.tags;
    if (Array.isArray(raw)) return raw.map(function (x) { return String(x == null ? "" : x).trim(); }).filter(Boolean);
    return String(raw == null ? "" : raw).split(/[|,;\s]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function confirmMs() {
    var n = Number(cfg.confirmMs);
    return isFinite(n) && n >= 500 ? n : 4000;
  }

  function render() {
    if (!btn) return;
    var title = cfg.title == null ? "⚠ АВАРИЙНЫЙ СТОП" : String(cfg.title);
    labelEl.textContent = armed ? "ПОДТВЕРДИТЕ ОСТАНОВ" : title;
    var fault = false;
    if (mode === "live" && cfg.bind && live && has(live, cfg.bind)) fault = !isOff(live[cfg.bind]);
    btn.className = "estop-btn" + (armed ? " armed" : "") + (fault ? " is-fault" : "");
    btn.disabled = !isOff(cfg.disabled);
    if (armed) subEl.textContent = "нажмите ещё раз · " + Math.round(confirmMs() / 1000) + " с";
    else subEl.textContent = cfg.hint == null ? "" : String(cfg.hint);
    btn.setAttribute("aria-pressed", fault ? "true" : "false");
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function disarm() {
    armed = false;
    if (armedTimer) { clearTimeout(armedTimer); armedTimer = 0; }
  }

  function fire() {
    tagList().forEach(function (tag) { post("set", { key: tag, value: 0 }); });
    var action = String(cfg.action == null ? "" : cfg.action).trim();
    if (action) post(action, { key: String(cfg.targetKey || ""), value: 1 });
  }

  function onClick() {
    if (!btn || btn.disabled) return;
    if (!isOff(cfg.confirm)) {
      if (!armed) {
        armed = true;
        render();
        if (armedTimer) clearTimeout(armedTimer);
        armedTimer = setTimeout(function () { armed = false; armedTimer = 0; render(); }, confirmMs());
        return;
      }
      disarm();
      render();
    }
    fire();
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
    // новый пакет от пульта снимает незавершённое подтверждение
    disarm();
    render();
  }

  function applyQuery(query, queryHas) {
    ["title", "action", "targetKey", "bind", "tags", "confirm", "confirmMs", "disabled", "hint"].forEach(function (key) {
      if (query.get(key) != null) { cfg[key] = query.get(key); queryHas[key] = true; }
    });
  }

  function start() {
    btn = document.getElementById("estop");
    labelEl = document.getElementById("label");
    subEl = document.getElementById("sub");
    if (btn) btn.addEventListener("click", onClick);
    window.addEventListener("message", onMessage);

    if (embedded) {
      render(); // boot: скрыт до первого пакета значений
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }

    mode = "standalone";
    var query = new URLSearchParams(window.location.search || "");
    var queryHas = {};
    applyQuery(query, queryHas);
    render();
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      var p = (w && (w.params || w.demo)) || {};
      Object.keys(p).forEach(function (key) { if (!queryHas[key] && !messageSeen) cfg[key] = p[key]; });
      render();
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
