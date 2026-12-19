/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* Авария (звонок) — active только из live-значения (props.bind / legacy props.tag) или статического props.active.
   Клик по карточке (если задан ackKey) отправляет action:'pulse' с payload {key: ackKey}. */
(function () {
  "use strict";

  var EMBEDDED = !!(window.__siaEmbedded || window.parent !== window);
  var DEFAULTS = { title: "Авария", bind: "", active: false, ackKey: "", color: "#ef4444" };
  var state = { props: DEFAULTS, live: DEFAULTS, hasScene: false };
  var gotMessage = false;

  function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }

  function truthy(v) {
    if (v === true || v === 1) return true;
    if (v === false || v === 0 || v == null) return false;
    var s = String(v).trim().toLowerCase();
    return s === "1" || s === "true" || s === "on" || s === "yes" || s === "вкл";
  }

  function bindKey(p) {
    var b = p.bind != null ? String(p.bind).trim() : "";
    if (b) return b;
    var t = p.tag != null ? String(p.tag).trim() : "";
    return t;
  }

  function resolve(p, live, hasScene) {
    var key = bindKey(p);
    if (key && has(live, key)) {
      var raw = live[key];
      if (raw === undefined || raw === null || raw === "") return { known: false, on: false };
      return { known: true, on: truthy(raw) };
    }
    if (hasScene) return { known: false, on: false };
    var fallback = has(p, "active") ? p.active : (has(p, "value") ? p.value : (has(p, "on") ? p.on : undefined));
    if (fallback === undefined || fallback === null || fallback === "") return { known: false, on: false };
    return { known: true, on: truthy(fallback) };
  }

  function ackKeyOf(p) {
    var k = p.ackKey != null ? String(p.ackKey).trim() : "";
    if (k) return k;
    var t = p.targetKey != null ? String(p.targetKey).trim() : "";
    return t;
  }

  function render() {
    var p = state.props;
    var card = document.getElementById("card");
    if (!card) return;
    var r = resolve(p, state.live, state.hasScene);
    var color = p.color != null && String(p.color) !== "" ? String(p.color) : DEFAULTS.color;
    card.style.setProperty("--c", color);
    card.setAttribute("data-state", !r.known ? "unknown" : (r.on ? "on" : "off"));

    var title = document.getElementById("title");
    if (title) title.textContent = p.title != null && String(p.title) !== "" ? String(p.title) : DEFAULTS.title;
    var label = document.getElementById("state");
    if (label) label.textContent = !r.known ? "—" : (r.on ? "АВАРИЯ" : "НОРМА");

    var key = ackKeyOf(p);
    var ack = document.getElementById("ack");
    card.classList.toggle("ackable", !!key);
    if (key) {
      card.setAttribute("tabindex", "0");
      card.setAttribute("title", "Квитировать: " + key);
      if (ack) { ack.hidden = false; ack.textContent = "Квитировать · нажмите"; }
    } else {
      card.removeAttribute("tabindex");
      card.removeAttribute("title");
      if (ack) ack.hidden = true;
    }
  }

  function sendAck() {
    var key = ackKeyOf(state.props);
    if (!key || !EMBEDDED) return;
    try {
      window.parent.postMessage({
        source: "sia-widget",
        type: "action",
        action: "pulse",
        payload: { key: key }
      }, "*");
    } catch (e) {}
  }

  function accept(raw) {
    var props = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    var hasScene = !!(props.scene && typeof props.scene === "object" && props.scene.values && typeof props.scene.values === "object");
    state.props = props;
    state.live = hasScene ? props.scene.values : props;
    state.hasScene = hasScene;
    render();
  }

  function boot() {
    render();
    var card = document.getElementById("card");
    if (card) {
      card.addEventListener("click", sendAck);
      card.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
          event.preventDefault();
          sendAck();
        }
      });
    }
    window.addEventListener("message", function (event) {
      var m = event.data;
      if (!m || m.source !== "sia-scene" || m.type !== "values") return;
      gotMessage = true;
      accept(m.values);
    });
    if (EMBEDDED) {
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }
    fetch("widget.json", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (w) {
        if (gotMessage) return;
        var p = (w && (w.params || w.demo)) || {};
        var merged = {};
        Object.keys(DEFAULTS).forEach(function (k) { merged[k] = has(p, k) ? p[k] : DEFAULTS[k]; });
        Object.keys(p).forEach(function (k) { merged[k] = p[k]; });
        state.props = merged;
        state.live = merged;
        state.hasScene = false;
        render();
      })
      .catch(function () {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
