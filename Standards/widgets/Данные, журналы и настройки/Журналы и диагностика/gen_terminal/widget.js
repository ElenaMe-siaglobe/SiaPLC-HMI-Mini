/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Терминал: строки и события только из scene.log / scene.values (без генератора случайных строк). */
(function () {
  "use strict";

  var DEFAULTS = {
    title: "Терминал",
    limit: 200,
    card: true,
    background: true
  };
  var DEMO = {
    type: "gen_terminal",
    title: "Терминал",
    limit: 200,
    card: true,
    background: true,
    lines: [
      "[OK] запуск системы",
      "[OK] опрос датчиков"
    ]
  };
  var CONFIG_KEYS = Object.keys(DEFAULTS).concat(["lines"]);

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
    var limit = Number(out.limit);
    out.limit = isFinite(limit) && limit > 0 ? Math.min(2000, Math.floor(limit)) : 200;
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
  function levelOf(entry) {
    if (!entry || typeof entry !== "object") { return ""; }
    var level = String(entry.level || "").toLowerCase();
    if (level === "warning") { level = "warn"; }
    if (level === "bad" || level === "error" || level === "fault") { level = "error"; }
    if (level === "success" || level === "ok") { level = "ok"; }
    if (level !== "warn" && level !== "error" && level !== "ok") { return "info"; }
    return level;
  }
  function lineInfo(entry) {
    if (entry == null) { return { text: "", level: "" }; }
    if (typeof entry !== "object") { return { text: String(entry), level: "" }; }
    var level = levelOf(entry);
    var text = entry.text;
    if (text == null) { text = entry.message; }
    if (text == null) { text = entry.msg; }
    if (text == null) { text = entry.line; }
    var time = entry.time != null ? entry.time : (entry.at != null ? entry.at : (entry.ts != null ? entry.ts : ""));
    var tag = level === "error" ? "ERR" : level === "warn" ? "WARN" : level === "ok" ? "OK" : "";
    var prefix = "";
    if (time !== "") { prefix += String(time) + " "; }
    if (tag) { prefix += "[" + tag + "] "; }
    if (text == null) {
      try { text = JSON.stringify(entry); } catch (error) { text = String(entry); }
    }
    return { text: prefix + String(text), level: level };
  }
  function renderLines(lines, pending) {
    if (pending) { return '<div class="term-line term-empty">—</div>'; }
    if (!lines.length) { return '<div class="term-line term-empty">Журнал пуст</div>'; }
    return lines.map(function (line) {
      var info = lineInfo(line);
      var cls = info.level ? " tone-" + info.level : "";
      return '<div class="term-line' + cls + '">' + esc(info.text) + "</div>";
    }).join("");
  }
  function render() {
    var title = document.getElementById("title");
    var count = document.getElementById("count");
    var host = document.getElementById("lines");
    var card = document.querySelector(".term-card");
    if (!host) { return; }

    var cfg = model.config || normalizeConfig(pickConfig(model.queryConfig));
    var lines = [];
    var pending = model.mode === "pending";
    var isLive = model.mode === "live" && !!model.scene;

    if (isLive) {
      var values = model.scene.values || {};
      if (Array.isArray(model.scene.log) && model.scene.log.length) {
        lines = model.scene.log.slice(0, cfg.limit).reverse();
      } else if (Array.isArray(values.log)) {
        lines = values.log.slice(0, cfg.limit).reverse();
      } else if (Array.isArray(values.terminal)) {
        lines = values.terminal.slice(0, cfg.limit).reverse();
      } else if (Array.isArray(values.lines)) {
        lines = values.lines.slice(0, cfg.limit).reverse();
      }
    } else if (model.mode === "edit") {
      var demo = merge(DEMO, model.editProps || {});
      cfg = normalizeConfig(merge(cfg, pickConfig(demo)));
      if (Array.isArray(demo.lines)) { lines = demo.lines; }
      else if (typeof demo.lines === "string") {
        try { lines = JSON.parse(demo.lines); } catch (error) { lines = []; }
      }
      if (!Array.isArray(lines)) { lines = []; }
    }

    var sig = JSON.stringify([cfg.title, cfg.limit, cfg.card, cfg.background, pending, isLive, lines]);
    if (title) { title.textContent = cfg.title || "Терминал"; }
    if (count) {
      count.textContent = pending ? "" : (isLive ? "записей: " + lines.length : "демо");
    }
    if (sig !== model.lastSig) {
      model.lastSig = sig;
      host.innerHTML = renderLines(lines, pending);
      host.scrollTop = host.scrollHeight;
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
      model.mode = "live";
      model.scene = normalizeScene(rawScene);
      model.config = normalizeConfig(merge(configBase, pickConfig(props)));
      model.lastSig = "";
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
