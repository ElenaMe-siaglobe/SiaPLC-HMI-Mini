/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Параметры HMI: scene.params / scene.ui.status.table.rows / scene.values (в live только реальные данные). */
(function () {
  "use strict";

  var DEFAULTS = {
    title: "Параметры",
    source: "IR · live",
    card: true,
    background: true
  };
  var DEMO = {
    type: "hmi_params",
    title: "Параметры",
    source: "IR · live",
    card: true,
    background: true,
    rows: [
      { label: "Температура", value: "22,0 °C", norm: "по уставке", status: "норма", tone: "ok" },
      { label: "Цель программы", value: "121 °C", norm: "по программе", status: "—", tone: "muted" },
      { label: "Этап", value: "Ожидание", norm: "IDLE → DONE", status: "ожидание", tone: "muted" },
      { label: "Нагрев", value: "выключен", norm: "по гистерезису", status: "выключен", tone: "muted" },
      { label: "Реле", value: "выкл", norm: "импульсный выход", status: "выкл", tone: "muted" },
      { label: "Датчик NTC", value: "NTC исправен", norm: "исправен", status: "исправен", tone: "ok" },
      { label: "WiFi", value: "STA · DHCP", norm: "STA или AP", status: "STA", tone: "ok" },
      { label: "Защита", value: "норма", norm: "≤ 140 °C", status: "норма", tone: "ok" }
    ]
  };
  var CONFIG_KEYS = Object.keys(DEFAULTS).concat(["rows"]);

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
    out.source = out.source == null ? "" : String(out.source);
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
      ui: isObj(source.ui) ? source.ui : {},
      params: source.params
    };
  }
  function looksLikeScene(props) {
    if (isObj(props.scene)) { return true; }
    if (isObj(props.values)) { return true; }
    return own(props, "log") || own(props, "presets") || own(props, "queue") ||
      own(props, "settings") || own(props, "bench") || own(props, "ui");
  }
  function normalizeTone(value) {
    var tone = String(value == null ? "" : value).toLowerCase();
    if (tone === "ok" || tone === "good" || tone === "normal" || tone === "success") { return "ok"; }
    if (tone === "warn" || tone === "warning") { return "warn"; }
    if (tone === "bad" || tone === "error" || tone === "fault" || tone === "alarm") { return "bad"; }
    return "muted";
  }
  function formatValue(raw, def) {
    if (raw == null) { return "—"; }
    var kind = String(def && (def.kind || def.format) || "").toLowerCase();
    var isBoolKind = kind === "bool" || kind === "boolean";
    if (typeof raw === "boolean" || isBoolKind) {
      if (typeof raw === "string") {
        var lower = raw.trim().toLowerCase();
        if (lower === "true" || lower === "1" || lower === "да") { raw = true; }
        else if (lower === "false" || lower === "0" || lower === "нет") { raw = false; }
        else { return raw; }
      }
      if (typeof raw === "boolean") {
        if (def && (def.on != null || def.off != null)) {
          return raw ? (def.on != null ? String(def.on) : "да") : (def.off != null ? String(def.off) : "нет");
        }
        return raw ? "да" : "нет";
      }
    }
    if (isObj(raw)) {
      try { return JSON.stringify(raw); } catch (error) { return String(raw); }
    }
    var numeric = typeof raw === "number";
    var text = String(raw);
    if (!numeric && (kind === "num" || kind === "range" || kind === "number" || kind === "integer" ||
        (def && (def.unit || def.decimals != null)))) {
      var normalized = text.trim().replace(",", ".");
      if (normalized !== "" && isFinite(Number(normalized))) { numeric = true; text = normalized; }
    }
    if (numeric) {
      var number = Number(text);
      if (isFinite(number)) {
        var decimals = def && def.decimals != null && isFinite(Number(def.decimals)) ? Math.max(0, Number(def.decimals)) : null;
        if (decimals != null) { text = number.toFixed(decimals); }
        else if (kind === "integer") { text = String(Math.round(number)); }
        else { text = String(number); }
        text = text.replace(".", ",");
      }
    }
    if (def && def.unit) { return text + " " + String(def.unit); }
    return text;
  }
  function statusFromTone(tone, raw) {
    if (raw == null) { return "—"; }
    if (tone === "ok") { return "норма"; }
    if (tone === "warn") { return "внимание"; }
    if (tone === "bad") { return "авария"; }
    return "—";
  }
  function resolveRow(def, scene) {
    var row = isObj(def) ? def : { label: String(def == null ? "" : def) };
    var values = isObj(scene.values) ? scene.values : {};
    var key = row.tag || row.key || row.id || row.bind || "";
    var hasRaw = !!key && own(values, key);
    var raw = hasRaw ? values[key] : undefined;
    var hasStatic = own(row, "value");
    var value = hasRaw ? formatValue(raw, row) : (hasStatic ? formatValue(row.value, row) : "—");

    var toneRaw = row.tone;
    if (row.toneTag && own(values, row.toneTag)) { toneRaw = values[row.toneTag]; }
    var tone = normalizeTone(toneRaw);

    var status;
    if (row.statusTag && own(values, row.statusTag)) { status = values[row.statusTag]; }
    else if (row.status != null) { status = row.status; }
    else if (hasRaw) { status = statusFromTone(tone, raw); }
    else { status = hasStatic ? statusFromTone(tone, row.value) : "—"; }

    var norm = row.norm != null ? row.norm : "";
    return {
      label: row.label != null ? row.label : (row.name != null ? row.name : key),
      value: value,
      norm: norm,
      status: status == null ? "—" : status,
      tone: tone
    };
  }
  function resolveParamsContainer(params, scene) {
    if (Array.isArray(params)) {
      return params.map(function (item) { return resolveRow(item, scene); });
    }
    if (isObj(params)) {
      if (Array.isArray(params.rows)) {
        return params.rows.map(function (item) { return resolveRow(item, scene); });
      }
      var rows = [];
      Object.keys(params).forEach(function (key) {
        var item = params[key];
        if (isObj(item)) {
          var row = merge(item, {});
          if (row.label == null) { row.label = key; }
          rows.push(resolveRow(row, scene));
        } else {
          rows.push({
            label: key,
            value: formatValue(item, {}),
            norm: "",
            status: item == null ? "—" : "—",
            tone: "muted"
          });
        }
      });
      return rows;
    }
    return [];
  }
  function liveRows(scene, config) {
    var values = isObj(scene.values) ? scene.values : {};
    if (Array.isArray(config.rows) && config.rows.length) {
      return config.rows.map(function (row) { return resolveRow(row, scene); });
    }
    var ui = isObj(scene.ui) ? scene.ui : {};
    var uiRows = ui.status && ui.status.table && Array.isArray(ui.status.table.rows)
      ? ui.status.table.rows : null;
    if (uiRows && uiRows.length) {
      return uiRows.map(function (row) { return resolveRow(row, scene); }).filter(function (row) {
        return !row.hidden;
      });
    }
    if (scene.params != null) { return resolveParamsContainer(scene.params, scene); }
    if (values.params != null) { return resolveParamsContainer(values.params, scene); }

    var rows = [];
    Object.keys(values).forEach(function (key) {
      if (CONFIG_KEYS.indexOf(key) >= 0) { return; }
      if (key === "params" || /(Tone|Status|Text)$/.test(key)) { return; }
      var raw = values[key];
      if (raw == null || typeof raw === "object") { return; }
      rows.push({
        label: key,
        value: formatValue(raw, typeof raw === "number" && raw % 1 !== 0 ? { decimals: 1 } : {}),
        norm: "",
        status: "—",
        tone: "muted"
      });
    });
    return rows;
  }
  function renderRows(rows, pending) {
    if (pending || !rows.length) {
      return '<tr><td class="params-empty" colspan="4">' + (pending ? "—" : "нет данных") + "</td></tr>";
    }
    return rows.map(function (row) {
      var tone = normalizeTone(row.tone);
      return "<tr>" +
        "<td>" + esc(row.label) + "</td>" +
        '<td class="value">' + esc(row.value) + "</td>" +
        "<td>" + esc(row.norm) + "</td>" +
        '<td class="status ' + tone + '">' + esc(row.status) + "</td>" +
        "</tr>";
    }).join("");
  }
  function render() {
    var title = document.getElementById("title");
    var source = document.getElementById("source");
    var body = document.getElementById("rows");
    var card = document.querySelector(".params-card");
    if (!body) { return; }

    var cfg = model.config || normalizeConfig(pickConfig(model.queryConfig));
    var rows = [];
    var pending = model.mode === "pending";
    var live = model.mode === "live" && !!model.scene;

    if (live) {
      rows = liveRows(model.scene, cfg);
    } else if (model.mode === "edit") {
      var demo = merge(DEMO, model.editProps || {});
      cfg = normalizeConfig(merge(cfg, pickConfig(demo)));
      rows = Array.isArray(demo.rows) ? demo.rows : [];
    }

    var sig = JSON.stringify([cfg.title, cfg.source, cfg.card, cfg.background, pending, rows]);
    if (sig !== model.lastSig) {
      model.lastSig = sig;
      if (title) { title.textContent = cfg.title || "Параметры"; }
      if (source) { source.textContent = cfg.source || ""; }
      body.innerHTML = renderRows(rows, pending);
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
