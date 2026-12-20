/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* WiFi (состояние): только чтение статуса из scene.values / scene.settings. Пароли не читаются и не показываются. */
(function () {
  "use strict";

  var DEFAULTS = {
    title: "WiFi",
    note: "",
    card: true,
    background: true,
    sensitive: true
  };
  var DEMO = {
    type: "hmi_wifi",
    title: "WiFi",
    note: "демо",
    card: true,
    background: true,
    rows: [
      { id: "mode", label: "Режим", value: "STA", tone: "ok" },
      { id: "ssid", label: "Сеть", value: "—", tone: "muted" },
      { id: "ip", label: "Адрес", value: "DHCP", tone: "muted" },
      { id: "rssi", label: "Сигнал", value: "—", tone: "muted" },
      { id: "fallback", label: "Резерв AP", value: "—", tone: "muted" }
    ]
  };
  var ROW_LABELS = {
    mode: "Режим",
    ssid: "Сеть",
    ip: "Адрес",
    rssi: "Сигнал",
    fallback: "Резерв AP"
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
    out.card = !off(out.card);
    out.background = !off(out.background);
    out.sensitive = out.sensitive !== false && !off(out.sensitive);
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
  function isTrue(value) {
    return value === true || value === 1 || value === "1" || String(value).toLowerCase() === "true";
  }
  function text(value) {
    if (value == null) { return ""; }
    if (typeof value === "boolean") { return value ? "да" : "нет"; }
    return String(value).trim();
  }
  function firstText() {
    for (var i = 0; i < arguments.length; i++) {
      var value = text(arguments[i]);
      if (value !== "") { return value; }
    }
    return "";
  }
  function fmtRssi(value) {
    if (value === "" || value == null) { return ""; }
    var number = Number(String(value).replace(",", "."));
    if (!isFinite(number)) { return String(value); }
    var rounded = Math.round(number * 10) / 10;
    return String(rounded).replace(".", ",") + " dBm";
  }
  function liveRows(scene) {
    var v = scene.values || {};
    var s = scene.settings || {};
    var mode = firstText(v.wifiStatus, v.wifiMode);
    if (!mode) {
      if (isTrue(v.staConnected)) { mode = "STA"; }
      else if (isTrue(v.apActive)) { mode = "AP"; }
      else if (v.wifi === false) { mode = "нет связи"; }
    }
    if (!mode) {
      var wifiText = firstText(v.wifiText);
      var head = wifiText.split("·")[0].trim().toUpperCase();
      if (head === "STA" || head === "AP") { mode = head; }
    }
    mode = mode || "—";
    var upper = mode.toUpperCase();
    var connected = isTrue(v.staConnected) || upper.indexOf("STA") === 0;
    var ap = isTrue(v.apActive) || upper.indexOf("AP") === 0;

    // Читаем только имя сети. Пароли (wifi.staPassword / wifi.apPassword / web.password) не трогаем.
    var ssid = "";
    if (connected) {
      ssid = firstText(v.wifiSsid, v.ssid, v.staSsid, s["wifi.staSsid"], s["wifi.staSSID"]);
    } else if (ap) {
      ssid = firstText(v.apSsid, v.ssid, v.wifiSsid, s["wifi.apSsid"]);
    }
    if (!ssid) {
      ssid = firstText(v.wifiSsid, v.ssid);
    }
    ssid = ssid || "—";

    var ip = firstText(v.ip);
    if (!ip) {
      var wifiText2 = firstText(v.wifiText);
      var chunks = wifiText2.split("·");
      var tail = chunks.length > 1 ? chunks[chunks.length - 1].trim() : "";
      if (/^(\d{1,3}\.){3}\d{1,3}$/.test(tail) || (tail.indexOf(":") >= 0 && /[0-9a-f]/i.test(tail))) { ip = tail; }
    }
    ip = ip || "—";

    var rssiText = "—";
    if ((connected || (v.staConnected == null && upper.indexOf("STA") === 0)) && v.rssi != null && v.rssi !== "") {
      rssiText = fmtRssi(v.rssi) || "—";
    }

    var fallback = "—";
    if (ap) {
      fallback = "активна";
    } else {
      var fallbackMs = s["wifi.fallbackMs"];
      if (fallbackMs == null) { fallbackMs = v.wifiFallbackMs; }
      if (fallbackMs == null) { fallbackMs = v.fallbackMs; }
      if (fallbackMs != null && fallbackMs !== "" && isFinite(Number(fallbackMs))) {
        var seconds = Math.round(Number(fallbackMs) / 1000);
        fallback = "через " + Math.max(0, seconds) + " с";
      }
    }

    var rssiNumber = Number(rssiText.replace(",", ".").replace(" dBm", ""));
    var rssiTone = "muted";
    if (rssiText !== "—" && isFinite(rssiNumber)) {
      rssiTone = rssiNumber > -67 ? "ok" : rssiNumber > -78 ? "warn" : "bad";
    }
    var modeTone = upper.indexOf("STA") === 0 ? "ok" : upper.indexOf("AP") === 0 ? "warn" :
      (mode === "—" ? "muted" : "bad");

    var rows = [
      { id: "mode", label: ROW_LABELS.mode, value: mode, tone: modeTone },
      { id: "ssid", label: ROW_LABELS.ssid, value: ssid, tone: ssid === "—" ? "muted" : "ok" },
      { id: "ip", label: ROW_LABELS.ip, value: ip, tone: ip === "—" ? "muted" : "ok" },
      { id: "rssi", label: ROW_LABELS.rssi, value: rssiText, tone: rssiTone },
      { id: "fallback", label: ROW_LABELS.fallback, value: fallback, tone: ap ? "warn" : "muted" }
    ];
    var note = firstText(v.wifiText) || (mode !== "—" ? mode + (ip !== "—" ? " · " + ip : "") : "нет связи");
    return { rows: rows, note: note };
  }
  function pendingRows() {
    return ["mode", "ssid", "ip", "rssi", "fallback"].map(function (id) {
      return { id: id, label: ROW_LABELS[id], value: "—", tone: "muted" };
    });
  }
  function renderRows(rows) {
    return rows.map(function (row) {
      var tone = row.tone || "muted";
      return '<div class="wifi-row" data-row="' + esc(row.id) + '">' +
        '<span class="wifi-label">' + esc(row.label) + "</span>" +
        '<span class="wifi-value ' + esc(tone) + '">' + esc(row.value) + "</span>" +
        "</div>";
    }).join("");
  }
  function render() {
    var title = document.getElementById("title");
    var note = document.getElementById("note");
    var host = document.getElementById("rows");
    var card = document.querySelector(".wifi-card");
    if (!host) { return; }

    var cfg = model.config || normalizeConfig(pickConfig(model.queryConfig));
    var rows = pendingRows();
    var noteText = cfg.note || "";
    var pending = model.mode === "pending";

    if (model.mode === "live" && model.scene) {
      var live = liveRows(model.scene);
      rows = live.rows;
      noteText = live.note;
    } else if (model.mode === "edit") {
      var demo = merge(DEMO, model.editProps || {});
      cfg = normalizeConfig(merge(cfg, pickConfig(demo)));
      rows = Array.isArray(demo.rows) && demo.rows.length ? demo.rows : DEMO.rows;
      noteText = cfg.note || demo.note || "демо";
    }

    var sig = JSON.stringify([cfg.title, cfg.card, cfg.background, cfg.sensitive, pending, noteText, rows]);
    if (sig !== model.lastSig) {
      model.lastSig = sig;
      if (title) { title.textContent = cfg.title || "WiFi"; }
      if (note) { note.textContent = noteText; }
      host.innerHTML = renderRows(rows);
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
