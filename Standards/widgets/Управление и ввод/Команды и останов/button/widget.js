/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета. В srcdoc-встраивании (панель/HMI) widget.json
   запрашивать нельзя — относительный URL уходит в корень и даёт 404;
   параметры приходят сообщением из панели. */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({
      ok: false,
      json: function () { return Promise.resolve({}); }
    });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Кнопка команды. Клик отправляет action (по умолчанию pulse) с payload {key,value:1};
   при заполненном target (или action = navigate) — action navigate с полем page.
   В live значение ключа bind подсвечивает кнопку как активную. */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    title: "▶ ПУСК", action: "pulse", targetKey: "", bind: "",
    target: "", kind: "primary", disabled: false, confirm: false
  };
  var live = null;          // scene.values в живом режиме; null — параметры панели (редактор)
  var mode = "boot";        // boot | edit | live | standalone
  var messageSeen = false;
  var armed = false;
  var armedTimer = 0;
  var btn = null;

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

  function render() {
    if (!btn) return;
    btn.textContent = cfg.title == null ? "Кнопка" : String(cfg.title);
    var kind = String(cfg.kind || "primary").replace(/[^a-z0-9_-]/gi, "") || "ghost";
    btn.className = "cmd kind-" + kind + (armed ? " armed" : "");
    btn.disabled = !isOff(cfg.disabled);
    var on = false;
    if (mode === "live" && cfg.bind && live && has(live, cfg.bind)) on = !isOff(live[cfg.bind]);
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function disarm() {
    armed = false;
    if (armedTimer) { clearTimeout(armedTimer); armedTimer = 0; }
  }

  function fire() {
    var action = String(cfg.action || "pulse").trim() || "pulse";
    var target = cfg.target == null ? "" : String(cfg.target).trim();
    if (action.toLowerCase() === "navigate" || target) {
      var page = target || String(cfg.page == null ? "" : cfg.page).trim();
      if (!page) return;
      post("navigate", { key: "page", page: page, value: page });
      return;
    }
    post(action, { key: String(cfg.targetKey || cfg.bind || ""), value: 1 });
  }

  function onClick() {
    if (!btn || btn.disabled) return;
    if (!isOff(cfg.confirm)) {
      if (!armed) {
        armed = true;
        render();
        if (armedTimer) clearTimeout(armedTimer);
        armedTimer = setTimeout(function () { armed = false; armedTimer = 0; render(); }, 4000);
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
    disarm();
    render();
  }

  function start() {
    btn = document.getElementById("cmd");
    if (btn) {
      btn.addEventListener("click", onClick);
    }
    window.addEventListener("message", onMessage);

    if (embedded) {
      render(); // mode = boot: до первого пакета значений кнопка скрыта
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }

    // Автономное открытие widget.html — демо-превью из widget.json.
    mode = "standalone";
    render();
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    var query = new URLSearchParams(window.location.search || "");
    var queryHas = {};
    ["title", "action", "targetKey", "bind", "target", "kind", "disabled", "confirm"].forEach(function (key) {
      if (query.get(key) != null) { cfg[key] = query.get(key); queryHas[key] = true; }
    });
    render();
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      var p = (w && (w.params || w.demo)) || {};
      Object.keys(p).forEach(function (key) { if (!queryHas[key] && !messageSeen) cfg[key] = p[key]; });
      render();
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
