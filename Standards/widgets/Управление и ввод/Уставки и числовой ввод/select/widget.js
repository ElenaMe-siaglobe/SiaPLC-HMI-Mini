/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Выпадающий список. Живое значение читается из bind (targetKey || bind || name) и
   сопоставляется с options по значению, подписи или номеру. Выбор отправляет action mode
   с payload {key, value: index, index, label}; для action != mode value = значение опции. */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    title: "Режим", name: "mode", bind: "mode", targetKey: "", options: ["Авто", "Ручной"],
    value: "Авто", action: "mode", disabled: false
  };
  var live = null;
  var mode = "boot";
  var messageSeen = false;
  var options = [];
  var selectedIndex = -1;
  var prevIncoming = null;
  var lastSignature = "";
  var rootEl = null, titleEl = null, selectEl = null;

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

  function parseOptions(raw) {
    var list = Array.isArray(raw) ? raw : String(raw == null ? "" : raw).split(/[|,]/).map(function (s) { return s.trim(); });
    var out = [];
    list.forEach(function (entry) {
      if (entry == null) return;
      if (typeof entry === "object") {
        var label = entry.label != null ? entry.label : (entry.name != null ? entry.name : (entry.text != null ? entry.text : entry.value));
        if (label == null) return;
        out.push({ label: String(label), value: entry.value != null ? String(entry.value) : String(label) });
        return;
      }
      var text = String(entry).trim();
      if (text === "") return;
      var pos = text.indexOf(":");
      if (pos > 0) out.push({ value: text.slice(0, pos).trim(), label: text.slice(pos + 1).trim() || text.slice(0, pos).trim() });
      else out.push({ label: text, value: text });
    });
    return out;
  }

  function resolveIndex(raw) {
    if (raw == null || raw === "") return -1;
    var s = String(raw).trim();
    if (s === "") return -1;
    for (var i = 0; i < options.length; i++) if (options[i].value === s) return i;
    var low = s.toLowerCase();
    for (var j = 0; j < options.length; j++) if (options[j].label.toLowerCase() === low) return j;
    if (typeof raw === "number" && isFinite(raw) && Math.round(raw) === raw && raw >= 0 && raw < options.length) return raw;
    if (/^\d+$/.test(s)) {
      var n = parseInt(s, 10);
      if (n >= 0 && n < options.length) return n;
    }
    return -1;
  }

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

  function buildOptions() {
    var sig = JSON.stringify(options);
    if (sig === lastSignature && selectEl.childNodes.length) return;
    lastSignature = sig;
    selectEl.innerHTML = "";
    var ph = document.createElement("option");
    ph.value = "";
    ph.textContent = "—";
    selectEl.appendChild(ph);
    options.forEach(function (opt, index) {
      var o = document.createElement("option");
      o.value = String(index);
      o.textContent = opt.label;
      selectEl.appendChild(o);
    });
  }

  function render() {
    if (!titleEl) return;
    titleEl.textContent = cfg.title == null ? "" : String(cfg.title);
    document.body.classList.toggle("sia-wait", mode === "boot");
    selectEl.disabled = !isOff(cfg.disabled);
    selectEl.setAttribute("aria-label", titleEl.textContent || "Выбор");
    buildOptions();
    selectEl.value = selectedIndex >= 0 ? String(selectedIndex) : "";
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

    var nextOptions = parseOptions(cfg.options);
    if (JSON.stringify(nextOptions) !== JSON.stringify(options)) {
      options = nextOptions;
      prevIncoming = null;
    }
    var raw = incomingRaw();
    if (mode === "live" && (raw === "—" || raw === "-")) raw = undefined;
    var rawKey = raw === undefined ? "\u0000" : String(raw);
    if (prevIncoming === null || prevIncoming !== rawKey) {
      prevIncoming = rawKey;
      selectedIndex = resolveIndex(raw);
    }
    render();
  }

  function onChange() {
    var idx = Number(selectEl.value);
    if (selectEl.value === "" || !isFinite(idx) || idx < 0 || idx >= options.length) return;
    selectedIndex = idx;
    var opt = options[idx];
    var action = String(cfg.action || "mode");
    var payload;
    if (action === "mode") payload = { key: key(), value: idx, index: idx, label: opt.label };
    else payload = { key: key(), value: opt.value, index: idx, label: opt.label };
    post(action, payload);
  }

  function start() {
    rootEl = document.getElementById("root");
    titleEl = document.getElementById("title");
    selectEl = document.getElementById("select");
    selectEl.addEventListener("change", onChange);
    window.addEventListener("message", onMessage);

    options = parseOptions(cfg.options);
    selectedIndex = resolveIndex(cfg.value);
    render();
    if (embedded) {
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }

    mode = "standalone";
    var query = new URLSearchParams(window.location.search || "");
    var queryHas = {};
    ["title", "name", "bind", "targetKey", "options", "value", "action", "disabled"].forEach(function (k) {
      if (query.get(k) != null) { cfg[k] = query.get(k); queryHas[k] = true; }
    });
    options = parseOptions(cfg.options);
    selectedIndex = resolveIndex(cfg.value);
    render();
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      var p = (w && (w.params || w.demo)) || {};
      Object.keys(p).forEach(function (k) { if (!queryHas[k] && !messageSeen) cfg[k] = p[k]; });
      var next = parseOptions(cfg.options);
      if (JSON.stringify(next) !== JSON.stringify(options)) { options = next; }
      selectedIndex = resolveIndex(cfg.value);
      render();
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
