/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Универсальный список: берёт массив из scene (presets/queue/log/values.*) или props.items; действия — type:action. */
(function () {
  "use strict";

  var DEFAULT_COLUMNS = [
    { key: "name", label: "Название" },
    { key: "temperatureText", label: "Температура" },
    { key: "durationText", label: "Время" },
    { key: "active", label: "Выбрана" }
  ];
  var DEFAULTS = {
    title: "Программы",
    source: "presets",
    columns: DEFAULT_COLUMNS,
    actions: [],
    rowActions: [],
    rowAction: "selectPreset",
    limit: 0,
    card: true,
    background: true
  };
  var DEMO = {
    type: "list",
    title: "Программы",
    source: "presets",
    columns: DEFAULT_COLUMNS,
    actions: [],
    rowActions: [],
    rowAction: "selectPreset",
    limit: 0,
    card: true,
    background: true,
    rows: [
      { name: "Стандартная", temperatureText: "121 °C", durationText: "20 мин", active: true },
      { name: "Щадящая", temperatureText: "105 °C", durationText: "30 мин", active: false }
    ]
  };
  var CONFIG_KEYS = Object.keys(DEFAULTS).concat(["items", "rows"]);

  var model = {
    embedded: window.parent !== window,
    mode: "pending",
    config: null,
    queryConfig: {},
    scene: null,
    editProps: {},
    sourceExplicit: false,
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
        } else if (example !== null && typeof example === "object") {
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
  function normalizeColumns(columns) {
    var list = columns;
    if (typeof list === "string") {
      var text = list.trim();
      if (text.charAt(0) === "[") {
        try { list = JSON.parse(text); } catch (error) { list = text.split(","); }
      } else {
        list = text.split(",");
      }
    }
    if (!Array.isArray(list)) { return []; }
    var out = [];
    list.forEach(function (column) {
      if (column == null) { return; }
      if (typeof column === "string" || typeof column === "number") {
        var key = String(column).trim();
        if (key) { out.push({ key: key, label: key }); }
        return;
      }
      if (!isObj(column)) { return; }
      var columnKey = column.key != null ? column.key : (column.field != null ? column.field : column.id);
      if (columnKey == null || String(columnKey).trim() === "") { return; }
      out.push({
        key: String(columnKey),
        label: column.label != null ? String(column.label) : String(columnKey)
      });
    });
    return out;
  }
  function normalizeActions(actions) {
    if (!Array.isArray(actions)) { return []; }
    var out = [];
    actions.forEach(function (item) {
      if (typeof item === "string") {
        var single = item.trim();
        if (single) { out.push({ action: single, label: single, payload: {} }); }
        return;
      }
      if (!isObj(item)) { return; }
      var actionName = item.action != null ? item.action : (item.name != null ? item.name : item.type);
      if (actionName == null || String(actionName).trim() === "") { return; }
      out.push({
        action: String(actionName).trim(),
        label: item.label != null ? String(item.label) : String(actionName),
        payload: isObj(item.payload) ? clone(item.payload) : {}
      });
    });
    return out;
  }
  function isLegacyActions(actions) {
    return Array.isArray(actions) && actions.length === 1 && isObj(actions[0]) &&
      String(actions[0].action || "") === "add" && String(actions[0].label || "") === "➕";
  }
  function isLegacyRowActions(actions) {
    if (!Array.isArray(actions) || actions.length !== 2) { return false; }
    var names = actions.map(function (item) { return isObj(item) ? String(item.action || "") : ""; });
    return names.indexOf("edit") >= 0 && names.indexOf("del") >= 0;
  }
  function isLegacyColumns(columns) {
    if (!Array.isArray(columns) || columns.length !== 4) { return false; }
    var keys = columns.map(function (column) { return isObj(column) ? String(column.key || "") : String(column); });
    return keys[0] === "name" && keys[1] === "on" && keys[2] === "hi" && keys[3] === "tmr";
  }
  function normalizeConfig(config) {
    var raw = isObj(config) ? config : {};
    var out = merge(DEFAULTS, raw);
    out.title = out.title == null ? "" : String(out.title);
    out.source = out.source == null ? "presets" : String(out.source);
    // Старый демо-набор из widget-extra (add/edit/del) не является командами HMI.
    if (isLegacyActions(raw.actions) && isLegacyRowActions(raw.rowActions)) {
      out.actions = [];
      out.rowActions = [];
      delete out.rows;
      delete out.items;
    }
    out.actions = normalizeActions(out.actions);
    out.rowActions = normalizeActions(out.rowActions);
    out.columns = normalizeColumns(out.columns);
    if (isLegacyColumns(out.columns)) { out.columns = clone(DEFAULT_COLUMNS); }
    out.rowAction = out.rowAction == null ? "" : String(out.rowAction);
    var limit = Number(out.limit);
    out.limit = isFinite(limit) && limit > 0 ? Math.min(500, Math.floor(limit)) : 0;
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
  function readPath(root, path) {
    if (!path) { return undefined; }
    var parts = String(path).split(".");
    var current = root;
    for (var i = 0; i < parts.length; i++) {
      if (current == null || typeof current !== "object" || !own(current, parts[i])) { return undefined; }
      current = current[parts[i]];
    }
    return current;
  }
  function readArray(scene, source, config) {
    var key = String(source == null ? "" : source).trim();
    if (!key && !model.sourceExplicit && Array.isArray(config.items)) { return config.items; }
    if (key === "items") { return Array.isArray(config.items) ? config.items : []; }
    if (key === "rows") { return Array.isArray(config.rows) ? config.rows : []; }
    if (!model.sourceExplicit && Array.isArray(config.items)) { return config.items; }
    if (!key) { key = "presets"; }
    var found = readPath(scene, key);
    if (!Array.isArray(found) && isObj(scene.values)) {
      found = readPath(scene.values, key);
      if (!Array.isArray(found) && own(scene.values, key)) { found = scene.values[key]; }
    }
    return Array.isArray(found) ? found : [];
  }
  function toRecord(item) {
    if (isObj(item) && isObj(item.record)) { return item.record; }
    if (isObj(item)) { return item; }
    if (item == null) { return {}; }
    return { value: item };
  }
  function cellText(value) {
    if (value == null) { return "—"; }
    if (typeof value === "boolean") { return value ? "да" : "нет"; }
    if (typeof value === "object") {
      try { return JSON.stringify(value); } catch (error) { return String(value); }
    }
    return String(value);
  }
  function columnsFor(config, rows) {
    if (config.columns && config.columns.length) { return config.columns; }
    if (!rows.length || !isObj(rows[0])) { return []; }
    return Object.keys(rows[0]).slice(0, 12).map(function (key) { return { key: key, label: key }; });
  }
  function postAction(action, payload) {
    if (!action) { return; }
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          source: "sia-widget",
          type: "action",
          action: String(action),
          payload: payload && typeof payload === "object" ? payload : {}
        }, "*");
      }
    } catch (error) { /* родитель недоступен */ }
  }
  function sendRowAction(actionConfig, record, index) {
    if (!actionConfig || !actionConfig.action) { return; }
    var payload = clone(actionConfig.payload || {});
    if (isObj(record) && record.id != null) { payload.id = record.id; }
    payload.row = record;
    payload.index = index;
    postAction(actionConfig.action, payload);
  }
  function bindRows(rows, offset, config) {
    var body = document.getElementById("body");
    if (!body) { return; }
    var trs = body.querySelectorAll("tr.list-row");
    for (var i = 0; i < trs.length; i++) {
      (function (tr) {
        var shownIndex = Number(tr.getAttribute("data-index"));
        var sourceIndex = offset + shownIndex;
        var record = rows[shownIndex];
        if (!record) { return; }
        tr.addEventListener("click", function (event) {
          if (event.target && event.target.closest && event.target.closest("button")) { return; }
          if (!config.rowAction) { return; }
          sendRowAction({ action: config.rowAction, payload: {} }, record, sourceIndex);
        });
        tr.addEventListener("keydown", function (event) {
          if (event.key !== "Enter" && event.key !== " ") { return; }
          if (event.target && event.target.closest && event.target.closest("button")) { return; }
          if (!config.rowAction) { return; }
          event.preventDefault();
          sendRowAction({ action: config.rowAction, payload: {} }, record, sourceIndex);
        });
        tr.querySelectorAll("[data-row-action]").forEach(function (button) {
          button.addEventListener("click", function (event) {
            event.stopPropagation();
            var actionIndex = Number(button.getAttribute("data-row-action"));
            var action = config.rowActions[actionIndex];
            if (action) { sendRowAction(action, record, sourceIndex); }
          });
        });
      })(trs[i]);
    }
  }
  function render() {
    var titleNode = document.getElementById("title");
    var countNode = document.getElementById("count");
    var toolbarNode = document.getElementById("toolbar");
    var headNode = document.getElementById("head");
    var bodyNode = document.getElementById("body");
    var emptyNode = document.getElementById("empty");
    var card = document.querySelector(".list-card");
    if (!bodyNode) { return; }

    var cfg = model.config || normalizeConfig(pickConfig(model.queryConfig));
    var pending = model.mode === "pending";
    var rawRows = [];
    if (model.mode === "live" && model.scene) {
      rawRows = readArray(model.scene, cfg.source, cfg);
    } else if (model.mode === "edit") {
      var rawEdit = model.editProps || {};
      var legacyEdit = isLegacyActions(rawEdit.actions) && isLegacyRowActions(rawEdit.rowActions);
      var demo = merge(DEMO, pickConfig(rawEdit));
      if (legacyEdit) { demo.rows = clone(DEMO.rows); }
      cfg = normalizeConfig(merge(cfg, pickConfig(demo)));
      rawRows = Array.isArray(demo.rows) ? demo.rows : [];
    }
    var allRows = rawRows.map(toRecord);
    var offset = 0;
    var rows = allRows;
    if (cfg.limit > 0 && rows.length > cfg.limit) { rows = rows.slice(0, cfg.limit); }
    var columns = columnsFor(cfg, rows);
    var sig = JSON.stringify([cfg.title, cfg.card, cfg.background, cfg.actions, cfg.rowActions,
      cfg.rowAction, columns, pending, model.mode, offset, rows]);

    if (sig !== model.lastSig) {
      model.lastSig = sig;
      if (titleNode) { titleNode.textContent = cfg.title || "Список"; }
      if (countNode) { countNode.textContent = pending ? "" : String(rows.length); }
      if (toolbarNode) {
        toolbarNode.innerHTML = pending ? "" : cfg.actions.map(function (action, index) {
          return '<button type="button" class="list-btn" data-toolbar-action="' + index + '">' +
            esc(action.label) + "</button>";
        }).join("");
        toolbarNode.hidden = !toolbarNode.innerHTML;
        toolbarNode.querySelectorAll("[data-toolbar-action]").forEach(function (button) {
          button.addEventListener("click", function () {
            var action = cfg.actions[Number(button.getAttribute("data-toolbar-action"))];
            if (action) { postAction(action.action, clone(action.payload || {})); }
          });
        });
      }
      var rowActionCount = pending ? 0 : cfg.rowActions.length;
      if (headNode) {
        headNode.innerHTML = "<tr>" + columns.map(function (column) {
          return "<th>" + esc(column.label) + "</th>";
        }).join("") + (rowActionCount ? '<th class="list-actions-head"></th>' : "") + "</tr>";
      }
      if (bodyNode) {
        bodyNode.innerHTML = rows.map(function (record, index) {
          var cells = columns.map(function (column) {
            var value = record && own(record, column.key) ? record[column.key] : readPath(record, column.key);
            return "<td>" + esc(cellText(value)) + "</td>";
          }).join("");
          var actions = cfg.rowActions.map(function (action, actionIndex) {
            return '<button type="button" class="list-btn list-btn-mini" data-row-action="' + actionIndex +
              '" title="' + esc(action.label) + '">' + esc(action.label) + "</button>";
          }).join("");
          var clickable = cfg.rowAction && record && record.id != null;
          return '<tr class="list-row' + (clickable ? " is-clickable" : "") + '" data-index="' + index + '"' +
            (clickable ? ' tabindex="0"' : "") + ">" + cells +
            (rowActionCount ? '<td class="list-row-actions">' + actions + "</td>" : "") + "</tr>";
        }).join("");
      }
      if (emptyNode) {
        var emptyText = pending ? "—" : (!rows.length ? "Нет данных" : (!columns.length ? "Нет колонок" : ""));
        emptyNode.hidden = !emptyText;
        emptyNode.textContent = emptyText;
      }
      if (rows.length && columns.length) { bindRows(rows, offset, cfg); }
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
    model.sourceExplicit = own(model.queryConfig, "source") || own(props, "source");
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
    model.sourceExplicit = own(model.queryConfig, "source");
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
