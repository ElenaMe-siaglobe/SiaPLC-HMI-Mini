/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Журнал HMI: события приходят из scene.log; до первого пакета данных демо не показывается. */
(function () {
  "use strict";

  var DEFAULTS = {
    title: "Журнал",
    note: "последние 6",
    limit: 6,
    card: true,
    background: true
  };
  var DEMO = {
    type: "hmi_log",
    title: "Журнал",
    note: "последние 6",
    limit: 6,
    card: true,
    background: true,
    entries: [
      { time: "18:39:53", level: "info", text: "Данные программы берутся из project.ir.json" },
      { time: "18:39:53", level: "info", text: "Демо-сервер запущен · Автоклав · ESP32-S3-DevKitC-1 N16R8" }
    ]
  };
  var CONFIG_KEYS = Object.keys(DEFAULTS);

  var model = {
    embedded: window.parent !== window,
    mode: "pending",
    config: null,
    queryConfig: {},
    scene: null,
    editProps: {},
    lastSig: ""
  };

  function isObj(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }
  function own(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }
  function clone(value) {
    try { return JSON.parse(JSON.stringify(value)); } catch (error) { return value; }
  }
  function merge(base, extra) {
    var out = {};
    Object.keys(base || {}).forEach(function (key) { out[key] = clone(base[key]); });
    if (isObj(extra)) {
      Object.keys(extra).forEach(function (key) { out[key] = clone(extra[key]); });
    }
    return out;
  }
  function pickConfig(source) {
    var out = {};
    if (!isObj(source)) { return out; }
    CONFIG_KEYS.forEach(function (key) {
      if (own(source, key) && source[key] !== undefined && source[key] !== null) { out[key] = clone(source[key]); }
    });
    return out;
  }
  function parseQueryConfig(defaults) {
    var out = {};
    try {
      var query = new URLSearchParams(window.location.search || "");
      Object.keys(defaults).forEach(function (key) {
        if (!query.has(key)) { return; }
        var raw = query.get(key);
        var example = defaults[key];
        if (typeof example === "boolean") {
          out[key] = !(raw === "" || raw === "0" || /^(false|off|no)$/i.test(raw));
        } else if (typeof example === "number") {
          var number = Number(String(raw).replace(",", "."));
          if (isFinite(number)) { out[key] = number; }
        } else if (isObj(example)) {
          try { out[key] = JSON.parse(raw); } catch (error) { /* необязательный query-параметр */ }
        } else {
          out[key] = raw;
        }
      });
    } catch (error) { /* старый браузер без URLSearchParams */ }
    return out;
  }
  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function off(value) {
    if (value == null) { return false; }
    var text = String(value).toLowerCase();
    return text === "0" || text === "false" || text === "no" || text === "off";
  }
  function normalizeConfig(config) {
    var out = merge(DEFAULTS, config);
    out.title = out.title == null ? "" : String(out.title);
    out.note = out.note == null ? "" : String(out.note);
    var limit = Number(out.limit);
    out.limit = isFinite(limit) && limit > 0 ? Math.min(500, Math.floor(limit)) : 6;
    out.card = !off(out.card);
    out.background = !off(out.background);
    return out;
  }
  function normalizeScene(raw) {
    var source = isObj(raw) ? raw : {};
    return {
      values: isObj(source.values) ? source.values : {},
      log: Array.isArray(source.log) ? source.log : [],
      presets: Array.isArray(source.presets) ? source.presets : [],
      queue: Array.isArray(source.queue) ? source.queue : [],
      settings: isObj(source.settings) ? source.settings : {},
      bench: isObj(source.bench) ? source.bench : {},
      ui: isObj(source.ui) ? source.ui : {}
    };
  }
  function looksLikeScene(props) {
    if (isObj(props.scene)) { return true; }
    if (isObj(props.values)) { return true; }
    return own(props, "log") || own(props, "presets") || own(props, "queue") ||
      own(props, "settings") || own(props, "bench") || own(props, "ui");
  }
  function readEntries(entries) {
    if (Array.isArray(entries)) { return entries; }
    if (typeof entries === "string" && entries.trim()) {
      try {
        var parsed = JSON.parse(entries);
        return Array.isArray(parsed) ? parsed : [];
      } catch (error) { return []; }
    }
    return [];
  }
  function normalizeEntry(entry) {
    if (entry == null) { return { time: "", level: "info", text: "" }; }
    if (typeof entry !== "object") { return { time: "", level: "info", text: String(entry) }; }
    var level = String(entry.level || "info").toLowerCase();
    if (level === "warning") { level = "warn"; }
    if (level === "bad" || level === "fault" || level === "error") { level = "error"; }
    if (level === "success" || level === "ok") { level = "ok"; }
    if (level !== "warn" && level !== "error" && level !== "ok") { level = "info"; }
    var text = entry.text;
    if (text == null) { text = entry.message; }
    if (text == null) { text = entry.msg; }
    if (text == null) { text = entry.line; }
    if (text == null) {
      try { text = JSON.stringify(entry); } catch (error) { text = String(entry); }
    }
    return {
      time: entry.time != null ? entry.time : (entry.at != null ? entry.at : (entry.ts != null ? entry.ts : "")),
      level: level,
      text: text
    };
  }
  function renderRows(entries, limit, pending) {
    if (pending) { return '<li class="log-row log-empty">—</li>'; }
    var shown = entries.slice(0, Math.max(1, limit || 6));
    if (!shown.length) { return '<li class="log-row log-empty">Событий пока нет</li>'; }
    return shown.map(function (entry) {
      var row = normalizeEntry(entry);
      return '<li class="log-row ' + row.level + '">' +
        '<span class="log-time">' + esc(row.time) + "</span>" +
        '<span class="log-level">' + esc(row.level) + "</span>" +
        '<span class="log-text">' + esc(row.text) + "</span>" +
        "</li>";
    }).join("");
  }
  function render() {
    var title = document.getElementById("title");
    var note = document.getElementById("note");
    var list = document.getElementById("entries");
    var card = document.querySelector(".log-card");
    if (!list) { return; }

    var cfg = model.config || normalizeConfig(pickConfig(model.queryConfig));
    var entries = [];
    var pending = model.mode === "pending";
    if (model.mode === "live" && model.scene) {
      if (Array.isArray(model.scene.log)) { entries = model.scene.log; }
      else if (model.scene.values && Array.isArray(model.scene.values.log)) { entries = model.scene.values.log; }
    } else if (model.mode === "edit") {
      var demo = merge(DEMO, model.editProps || {});
      cfg = normalizeConfig(merge(cfg, pickConfig(demo)));
      entries = readEntries(demo.entries);
    } else if (!model.embedded) {
      var standalone = merge(DEMO, {});
      cfg = normalizeConfig(merge(cfg, pickConfig(standalone)));
      entries = readEntries(standalone.entries);
    }

    var sig = JSON.stringify([cfg.title, cfg.note, cfg.limit, cfg.card, cfg.background,
      pending, entries, model.mode]);
    if (sig !== model.lastSig) {
      model.lastSig = sig;
      if (title) { title.textContent = cfg.title || "Журнал"; }
      if (note) { note.textContent = cfg.note || ""; }
      list.innerHTML = renderRows(entries, cfg.limit, pending);
    }
    if (card) { card.classList.toggle("no-card", !cfg.card); }
    document.body.classList.toggle("no-background", !cfg.background);
  }
  function onMessage(event) {
    var message = event.data;
    if (!message || message.source !== "sia-scene" || message.type !== "values") { return; }
    var props = isObj(message.values) ? message.values : {};
    var live = looksLikeScene(props);
    var configBase = merge(DEFAULTS, pickConfig(model.queryConfig));
    if (live) {
      var rawScene = isObj(props.scene) ? props.scene : props;
      var nextScene = normalizeScene(rawScene);
      if (model.mode !== "live") { model.lastSig = ""; }
      model.mode = "live";
      model.scene = nextScene;
      model.config = normalizeConfig(merge(configBase, pickConfig(props)));
    } else {
      model.mode = "edit";
      model.scene = null;
      model.editProps = clone(props);
      model.config = normalizeConfig(merge(configBase, pickConfig(props)));
      model.lastSig = "";
    }
    render();
  }
  function start() {
    model.queryConfig = parseQueryConfig(DEFAULTS);
    model.config = normalizeConfig(merge(DEFAULTS, pickConfig(model.queryConfig)));
    model.mode = model.embedded ? "pending" : "edit";
    window.addEventListener("message", onMessage);
    render();
    if (model.embedded) {
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (error) { /* родитель недоступен */ }
    }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); }
  else { start(); }
})();
