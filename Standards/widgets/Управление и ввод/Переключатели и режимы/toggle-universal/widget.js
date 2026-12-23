/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* Тумблер Universal: плитка независимых булевых тумблеров.
   В embedded-режиме ждёт первый sia-scene:values и только потом показывает DOM.
   Каждый items[i].key — отдельный ключ hmi.web_switch; команда action=set адресуется ему. */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var DEFAULT_ITEMS = [
    { id: "toggle-1", key: "switch_1", label: "Тумблер 1", value: false },
    { id: "toggle-2", key: "switch_2", label: "Тумблер 2", value: false },
    { id: "toggle-3", key: "switch_3", label: "Тумблер 3", value: false },
    { id: "toggle-4", key: "switch_4", label: "Тумблер 4", value: false }
  ];
  var DEFAULTS = {
    title: "Тумблеры",
    columns: 2,
    items: DEFAULT_ITEMS,
    colorOn: "#34D399",
    colorOff: "auto",
    background: true,
    themeMode: "auto",
    disabled: false
  };
  var CONFIG_KEYS = ["title", "columns", "items", "colorOn", "colorOff", "background", "themeMode", "disabled"];
  var PENDING_TTL = 1800;
  var MIN_CELL = 132;
  var GRID_GAP = 12;

  var cfg = clone(DEFAULTS);
  var items = [];
  var rowRefs = [];
  var renderedSignature = "";
  var mode = "boot";
  var liveMode = false;
  var liveRaw = null;
  var hostAppearance = "";
  var pending = Object.create(null);
  var messageSeen = false;
  var rootEl = null, titleEl = null, listEl = null;
  var resizeObserver = null;

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function own(obj, key) { return !!obj && Object.prototype.hasOwnProperty.call(obj, key); }
  function trim(value) { return value == null ? "" : String(value).trim(); }
  function isOff(value) {
    if (value === false || value === 0 || value == null) return true;
    return /^(0|false|no|off|выкл|нет)$/i.test(trim(value));
  }
  function truthy(value) {
    if (value === true || value === 1) return true;
    if (value === false || value === 0 || value == null) return false;
    var s = trim(value).toLowerCase();
    return !(s === "" || s === "0" || s === "false" || s === "off" || s === "no" || s === "выкл" || s === "—" || s === "-");
  }
  function boolVal(value, fallback) {
    if (typeof value === "boolean") return value;
    if (value === 1 || value === 0) return value === 1;
    if (typeof value === "string") {
      if (/^(1|true|on|yes|да)$/i.test(value.trim())) return true;
      if (/^(0|false|off|no|нет)$/i.test(value.trim())) return false;
    }
    return fallback;
  }
  function normalizeAppearance(value) {
    var s = trim(value).toLowerCase();
    if (s === "dark" || s === "тёмная" || s === "темная") return "dark";
    if (s === "light" || s === "светлая") return "light";
    return "";
  }
  function normalizeKey(value) { return trim(value).replace(/\s+/g, ""); }

  function normalizeItems(raw) {
    var list = raw;
    if (typeof raw === "string") {
      var s = raw.trim();
      if (s.charAt(0) === "[") {
        try { list = JSON.parse(s); } catch (e) { list = []; }
      } else if (s) {
        list = s.split(/\r?\n|;/).map(function (line) {
          var part = line.split("=");
          var k = trim(part.shift());
          return { key: k, label: trim(part.join("=")) || k };
        }).filter(function (entry) { return !!entry.key || !!entry.label; });
      } else {
        list = [];
      }
    }
    if (!Array.isArray(list)) list = clone(DEFAULT_ITEMS);
    var out = [];
    var usedIds = Object.create(null);
    for (var i = 0; i < list.length && out.length < 64; i++) {
      var src = list[i];
      var id = "", key = "", label = "", value = false;
      if (typeof src === "string") {
        var bits = src.split("=");
        key = normalizeKey(bits.shift());
        label = trim(bits.join("=")) || key;
      } else if (src && typeof src === "object") {
        id = trim(src.id);
        key = normalizeKey(src.key);
        label = trim(src.label);
        value = truthy(src.value);
      } else {
        continue;
      }
      if (!id) {
        var serial = i + 1;
        id = "toggle-" + serial;
        while (usedIds[id]) { serial += 1; id = "toggle-" + serial; }
      }
      while (usedIds[id]) { id += "_"; }
      usedIds[id] = true;
      if (!label) label = key || ("Тумблер " + (i + 1));
      out.push({ id: id, key: key, label: label, value: value });
    }
    return out;
  }

  function mergeConfig(props) {
    if (!props || typeof props !== "object") return;
    CONFIG_KEYS.forEach(function (key) {
      if (own(props, key)) cfg[key] = props[key];
    });
    cfg.title = trim(cfg.title);
    cfg.columns = Math.max(1, Math.min(4, Math.round(Number(cfg.columns) || 2)));
    cfg.colorOn = trim(cfg.colorOn) || DEFAULTS.colorOn;
    cfg.colorOff = trim(cfg.colorOff) || "auto";
    cfg.background = boolVal(cfg.background, true);
    cfg.disabled = boolVal(cfg.disabled, false);
    var tm = trim(cfg.themeMode).toLowerCase();
    cfg.themeMode = (tm === "dark" || tm === "light") ? tm : "auto";
    cfg.items = normalizeItems(cfg.items);
  }

  function targetAppearance() {
    if (cfg.themeMode === "dark" || cfg.themeMode === "light") return cfg.themeMode;
    if (hostAppearance === "dark" || hostAppearance === "light") return hostAppearance;
    return cfg.background ? "dark" : "light";
  }

  function readLiveValue(key) {
    if (!liveRaw || !key) return undefined;
    if (own(liveRaw, key)) return liveRaw[key];
    return undefined;
  }

  function currentState(item) {
    if (liveMode && item.key) {
      var p = pending[item.key];
      if (p && (Date.now() - p.at) < PENDING_TTL) return p.value;
      var raw = readLiveValue(item.key);
      if (raw === undefined) return null;
      return truthy(raw);
    }
    return truthy(item.value);
  }

  function prunePending() {
    var now = Date.now();
    Object.keys(pending).forEach(function (key) {
      var p = pending[key];
      var raw = readLiveValue(key);
      if (raw !== undefined && truthy(raw) === p.value) {
        delete pending[key];
      } else if ((now - p.at) > PENDING_TTL) {
        delete pending[key];
      }
    });
  }

  function post(action, payload) {
    try {
      window.parent.postMessage({
        source: "sia-widget",
        type: "action",
        action: action,
        payload: payload || {}
      }, "*");
    } catch (e) { /* родитель недоступен */ }
  }

  function applyRoot() {
    if (!rootEl) return;
    var appearance = targetAppearance();
    rootEl.classList.toggle("tu--light", appearance === "light");
    rootEl.classList.toggle("tu--dark", appearance !== "light");
    rootEl.classList.toggle("tu--card", !!cfg.background);
    rootEl.style.setProperty("--tu-accent", cfg.colorOn);
    if (cfg.colorOff && cfg.colorOff.toLowerCase() !== "auto") {
      rootEl.style.setProperty("--tu-off", cfg.colorOff);
    } else {
      rootEl.style.removeProperty("--tu-off");
    }
    var title = cfg.title || "";
    if (titleEl) {
      titleEl.textContent = title;
      titleEl.hidden = !title;
    }
    rootEl.setAttribute("aria-label", title || "Тумблеры");
  }

  function applyColumns() {
    if (!listEl || !rootEl) return;
    var requested = Math.max(1, Math.min(4, Math.round(Number(cfg.columns) || 2)));
    var width = listEl.clientWidth || Math.max(0, rootEl.clientWidth - 24);
    var fit = requested;
    if (width > 0) fit = Math.floor((width + GRID_GAP) / (MIN_CELL + GRID_GAP));
    fit = Math.max(1, Math.min(requested, fit, Math.max(1, items.length)));
    listEl.style.setProperty("--tu-cols", String(fit));
  }

  function rebuildRows() {
    if (!listEl) return;
    listEl.textContent = "";
    rowRefs = [];
    items.forEach(function (item, index) {
      var row = document.createElement("button");
      row.type = "button";
      row.className = "tu-row";
      row.setAttribute("role", "switch");
      row.setAttribute("aria-checked", "false");
      row.setAttribute("aria-label", item.label || item.key || "Тумблер");
      row.dataset.key = item.key || "";
      row.dataset.index = String(index);
      var track = document.createElement("span");
      track.className = "tu-track";
      track.setAttribute("aria-hidden", "true");
      var knob = document.createElement("span");
      knob.className = "tu-knob";
      track.appendChild(knob);
      var caption = document.createElement("span");
      caption.className = "tu-label";
      caption.textContent = item.label || item.key || ("Тумблер " + (index + 1));
      row.appendChild(track);
      row.appendChild(caption);
      row.addEventListener("click", function () { activate(item.key); });
      listEl.appendChild(row);
      rowRefs.push({ item: item, row: row, caption: caption, track: track });
    });
    renderedSignature = JSON.stringify(items);
  }

  function updateStates() {
    rowRefs.forEach(function (ref) {
      var item = ref.item;
      var state = currentState(item);
      var blocked = !!cfg.disabled || !item.key || (liveMode && state === null);
      ref.row.disabled = blocked;
      ref.row.setAttribute("aria-checked", state === true ? "true" : "false");
      ref.row.setAttribute("aria-label", item.label || item.key || "Тумблер");
      ref.caption.textContent = item.label || item.key || "Тумблер";
    });
  }

  function render() {
    if (!rootEl) return;
    var signature = JSON.stringify(items);
    if (signature !== renderedSignature) rebuildRows();
    applyRoot();
    applyColumns();
    updateStates();
  }

  function reveal() {
    if (!document.body.classList.contains("sia-wait")) return;
    document.body.classList.remove("sia-wait");
    try {
      requestAnimationFrame(function () {
        if (rootEl) rootEl.classList.add("tu--animate");
        applyColumns();
      });
    } catch (e) { /* старый движок */ }
  }

  function activate(key) {
    if (!key || cfg.disabled) return;
    if (liveMode && readLiveValue(key) === undefined) return;
    var item = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].key === key) { item = items[i]; break; }
    }
    if (!item) return;
    var current = currentState(item);
    if (current === null) return;
    var next = !current;
    if (liveMode) {
      pending[key] = { value: next, at: Date.now() };
      updateStates();
      post("set", { key: item.key, value: next ? 1 : 0 });
    } else {
      // В редакторе и standalone команды не отправляются: это только предпросмотр.
      item.value = next;
      updateStates();
    }
  }

  function onMessage(event) {
    var msg = event.data;
    if (!msg || msg.source !== "sia-scene" || msg.type !== "values") return;
    var props = msg.values;
    if (!props || typeof props !== "object") return;
    var scene = props.scene;
    var hasLive = !!(scene && typeof scene === "object" && scene.values && typeof scene.values === "object");

    mergeConfig(props);
    items = cfg.items.slice();
    var hint = props.themeAppearance;
    if (!hint && scene && scene.ui && typeof scene.ui === "object") hint = scene.ui.appearance;
    if (!hint && scene && typeof scene === "object") hint = scene.appearance;
    hostAppearance = normalizeAppearance(hint) || hostAppearance;
    liveMode = hasLive;
    liveRaw = hasLive ? ((scene.liveValues && typeof scene.liveValues === "object") ? scene.liveValues : scene.values) : null;
    mode = hasLive ? "live" : "edit";
    if (liveMode) prunePending(); else pending = Object.create(null);
    messageSeen = true;
    render();
    reveal();
  }

  function standaloneQueryProps() {
    var query = new URLSearchParams(window.location.search || "");
    var props = {};
    CONFIG_KEYS.forEach(function (key) {
      if (query.get(key) != null) props[key] = query.get(key);
    });
    if (query.get("themeAppearance") != null) props.themeAppearance = query.get("themeAppearance");
    return props;
  }

  function start() {
    rootEl = document.getElementById("root");
    titleEl = document.getElementById("title");
    listEl = document.getElementById("list");
    window.addEventListener("message", onMessage);
    if (typeof ResizeObserver !== "undefined" && rootEl) {
      resizeObserver = new ResizeObserver(function () { applyColumns(); });
      resizeObserver.observe(rootEl);
    }
    window.addEventListener("resize", applyColumns);

    if (embedded) {
      // Никаких заглушек до первого пакета: контейнер скрыт классом body.sia-wait.
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }

    mode = "standalone";
    mergeConfig(standaloneQueryProps());
    items = cfg.items.slice();
    liveMode = false;
    liveRaw = null;
    messageSeen = true;
    render();
    reveal();
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      if (!w || messageSeen === false) return;
      var defaults = (w && (w.params || w.demo)) || {};
      var query = standaloneQueryProps();
      CONFIG_KEYS.forEach(function (key) {
        if (!own(query, key) && own(defaults, key)) cfg[key] = defaults[key];
      });
      mergeConfig(cfg);
      items = cfg.items.slice();
      render();
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
