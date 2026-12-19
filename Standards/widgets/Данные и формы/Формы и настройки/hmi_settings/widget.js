/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Настройки HMI: значения из scene.settings, сохранение — action settings.save с payload {values}. */
(function () {
  "use strict";

  var DEFAULT_GROUPS = [
    {
      title: "Регулирование",
      fields: [
        { id: "filter.alpha", label: "Фильтр α", unit: "", value: 0.25, type: "number", min: 0.01, max: 1, step: 0.01 },
        { id: "hysteresis.lowerOffsetC", label: "Гистерезис: нижний", unit: "°C", value: 1, type: "number", min: 0, max: 50, step: 0.5 },
        { id: "hysteresis.upperOffsetC", label: "Гистерезис: верхний", unit: "°C", value: 1, type: "number", min: 0, max: 50, step: 0.5 },
        { id: "relay.pulseOnMs", label: "Импульс: включение", unit: "мс", value: 400, type: "number", min: 100, max: 10000, step: 100 },
        { id: "relay.pulseOffMs", label: "Импульс: пауза", unit: "мс", value: 600, type: "number", min: 100, max: 10000, step: 100 },
        { id: "calibration.offsetC", label: "Калибровка", unit: "°C", value: 0, type: "number", min: -10, max: 10, step: 0.1 }
      ]
    },
    {
      title: "Продувка",
      fields: [
        { id: "purge.targetC", label: "Продувка до", unit: "°C", value: 100, type: "number", min: 0, max: 140, step: 1 },
        { id: "purge.holdSeconds", label: "Выдержка продувки", unit: "с", value: 30, type: "number", min: 0, max: 3600, step: 1 }
      ]
    },
    {
      title: "Безопасность",
      fields: [
        { id: "safety.maxTemperatureC", label: "Максимум температуры", unit: "°C", value: 140, type: "number", min: 0, max: 200, step: 1 }
      ]
    }
  ];
  var DEFAULTS = {
    title: "Настройки",
    note: "сохраняются в HMI",
    card: true,
    background: true,
    groups: DEFAULT_GROUPS
  };
  var DEMO = {
    type: "hmi_settings",
    title: "Настройки",
    note: "сохраняются в HMI",
    card: true,
    background: true,
    groups: DEFAULT_GROUPS
  };
  var CONFIG_KEYS = ["title", "note", "card", "background", "groups"];

  var model = {
    embedded: window.parent !== window,
    mode: "pending",
    config: null,
    queryConfig: {},
    scene: null,
    editProps: {},
    explicitGroups: false,
    structureKey: "",
    fieldsById: {},
    dirty: {},
    pending: null,
    pendingTimer: 0,
    status: { text: "", tone: "" }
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
  function normalizeConfig(config) {
    var out = merge(DEFAULTS, config);
    out.title = out.title == null ? "" : String(out.title);
    out.note = out.note == null ? "" : String(out.note);
    out.card = !off(out.card);
    out.background = !off(out.background);
    if (!Array.isArray(out.groups)) { out.groups = clone(DEFAULT_GROUPS); }
    return out;
  }
  function normalizeScene(raw) {
    var source = isObj(raw) ? raw : {};
    var ui = isObj(source.ui) ? source.ui : {};
    var schema = Array.isArray(source.settingsSchema) ? source.settingsSchema :
      (Array.isArray(ui.settingsSchema) ? ui.settingsSchema : null);
    return {
      values: isObj(source.values) ? source.values : {},
      log: Array.isArray(source.log) ? source.log : [],
      presets: Array.isArray(source.presets) ? source.presets : [],
      queue: Array.isArray(source.queue) ? source.queue : [],
      settings: isObj(source.settings) ? source.settings : {},
      bench: isObj(source.bench) ? source.bench : {},
      ui: ui,
      settingsSchema: schema
    };
  }
  function looksLikeScene(props) {
    if (isObj(props.scene)) { return true; }
    if (isObj(props.values)) { return true; }
    return own(props, "log") || own(props, "presets") || own(props, "queue") ||
      own(props, "settings") || own(props, "bench") || own(props, "ui");
  }
  function normalizeOptions(options) {
    var list = options;
    if (typeof list === "string") { list = list.split(/[|,]/); }
    if (!Array.isArray(list)) { return []; }
    return list.map(function (option) {
      if (isObj(option)) {
        var value = option.value != null ? option.value : (option.id != null ? option.id : option.label);
        return { value: String(value == null ? "" : value), label: String(option.label != null ? option.label : value) };
      }
      return { value: String(option), label: String(option) };
    });
  }
  function normalizeField(field, index) {
    var source = isObj(field) ? field : {};
    var id = source.id != null ? source.id : (source.tag != null ? source.tag : (source.key != null ? source.key : "field" + index));
    id = String(id);
    var type = String(source.type || "").toLowerCase();
    if (type === "integer") { type = "number"; }
    if (type === "boolean" || type === "checkbox") { type = "bool"; }
    if (!type) {
      if (typeof source.value === "boolean") { type = "bool"; }
      else if (Array.isArray(source.options) && source.options.length) { type = "select"; }
      else if (typeof source.value === "number") { type = "number"; }
      else { type = "text"; }
    }
    if (["number", "bool", "select", "text", "password", "textarea"].indexOf(type) < 0) { type = "text"; }
    function numberOrNull(value) {
      if (value == null || value === "") { return null; }
      var number = Number(value);
      return isFinite(number) ? number : null;
    }
    return {
      id: id,
      label: source.label != null ? String(source.label) : (source.name != null ? String(source.name) : id),
      unit: source.unit != null ? String(source.unit) : "",
      type: type,
      value: own(source, "value") ? source.value : null,
      options: normalizeOptions(source.options),
      min: numberOrNull(source.min),
      max: numberOrNull(source.max),
      step: numberOrNull(source.step),
      hint: source.hint != null ? String(source.hint) : "",
      required: source.required === true
    };
  }
  function normalizeGroups(groups) {
    if (!Array.isArray(groups)) { return []; }
    var out = [];
    groups.forEach(function (group) {
      if (!isObj(group) || !Array.isArray(group.fields)) { return; }
      var fields = [];
      group.fields.forEach(function (field, index) {
        if (!isObj(field)) { return; }
        fields.push(normalizeField(field, index));
      });
      if (fields.length) {
        out.push({ title: group.title != null ? String(group.title) : "", fields: fields });
      }
    });
    return out;
  }
  function uiGroups() {
    var scene = model.scene || {};
    var ui = isObj(scene.ui) ? scene.ui : {};
    var groups = ui.settings && Array.isArray(ui.settings.groups) ? ui.settings.groups : null;
    if (groups && groups.length) { return groups; }
    if (Array.isArray(scene.settingsSchema) && scene.settingsSchema.length) {
      return [{ title: "Параметры устройства", fields: scene.settingsSchema }];
    }
    return null;
  }
  function currentGroups() {
    var cfg = model.config || DEFAULTS;
    if (model.mode === "pending") { return []; }
    if (model.mode === "live") {
      var fromUi = uiGroups();
      if (fromUi) { return normalizeGroups(fromUi); }
      return normalizeGroups(cfg.groups);
    }
    return normalizeGroups(cfg.groups);
  }
  function currentValue(field) {
    if (model.mode === "live" && model.scene && isObj(model.scene.settings) &&
        own(model.scene.settings, field.id)) {
      return model.scene.settings[field.id];
    }
    return field.value;
  }
  function setInputValue(input, field, value) {
    if (!input) { return; }
    if (field.type === "bool") {
      var flag = value === true || value === 1 || value === "1" || String(value).toLowerCase() === "true" || value === "да";
      input.checked = flag;
      return;
    }
    var text = value == null ? "" : String(value);
    if (field.type === "number") { text = text.replace(",", "."); }
    if (field.type === "select") {
      var exists = false;
      for (var i = 0; i < input.options.length; i++) {
        if (input.options[i].value === text) { exists = true; break; }
      }
      if (!exists && text !== "") {
        var option = document.createElement("option");
        option.value = text;
        option.textContent = text;
        input.appendChild(option);
      }
    }
    input.value = text;
  }
  function fieldHtml(field, groupIndex, fieldIndex) {
    var inputId = "f-" + groupIndex + "-" + fieldIndex;
    var attrs = 'id="' + inputId + '" data-setting="' + esc(field.id) + '" data-type="' + esc(field.type) + '"';
    if (field.required) { attrs += ' required'; }
    attrs += ' autocomplete="off"';
    var value = currentValue(field);
    var control = "";
    if (field.type === "select") {
      var current = value == null ? "" : String(value);
      var options = field.options.slice();
      var hasCurrent = options.some(function (option) { return option.value === current; });
      if (current !== "" && !hasCurrent) { options.unshift({ value: current, label: current }); }
      control = '<select ' + attrs + '>' + options.map(function (option) {
        return '<option value="' + esc(option.value) + '"' + (option.value === current ? " selected" : "") + ">" +
          esc(option.label) + "</option>";
      }).join("") + "</select>";
    } else if (field.type === "bool") {
      var checked = value === true || value === 1 || value === "1" || String(value).toLowerCase() === "true" || value === "да";
      control = '<input ' + attrs + ' type="checkbox"' + (checked ? " checked" : "") + ">";
    } else {
      var inputType = field.type === "number" ? "number" : (field.type === "password" ? "password" : "text");
      var extra = "";
      if (field.type === "number") {
        extra += ' inputmode="decimal"';
        if (field.min != null) { extra += ' min="' + esc(field.min) + '"'; }
        if (field.max != null) { extra += ' max="' + esc(field.max) + '"'; }
        if (field.step != null) { extra += ' step="' + esc(field.step) + '"'; }
      }
      var text = value == null ? "" : String(value);
      if (field.type === "number") { text = text.replace(",", "."); }
      control = '<input ' + attrs + ' type="' + inputType + '"' + extra + ' value="' + esc(text) + '">';
    }
    return '<div class="settings-field' + (field.type === "bool" ? " is-bool" : "") + '">' +
      '<label for="' + inputId + '">' + esc(field.label) + "</label>" +
      control +
      '<span class="settings-unit">' + esc(field.unit || "") + "</span>" +
      (field.hint ? '<span class="settings-hint">' + esc(field.hint) + "</span>" : "") +
      "</div>";
  }
  function renderGroupsHtml(groups) {
    if (!groups.length) { return '<div class="settings-empty">—</div>'; }
    return groups.map(function (group, groupIndex) {
      var fields = group.fields.map(function (field, fieldIndex) {
        return fieldHtml(field, groupIndex, fieldIndex);
      }).join("");
      return '<div class="settings-group">' +
        (group.title ? '<div class="settings-group-title">' + esc(group.title) + "</div>" : "") +
        fields + "</div>";
    }).join("");
  }
  function structureKey(groups) {
    return JSON.stringify(groups.map(function (group) {
      return {
        title: group.title,
        fields: group.fields.map(function (field) {
          return [field.id, field.label, field.unit, field.type, field.options, field.min, field.max,
            field.step, field.hint, field.required];
        })
      };
    }));
  }
  function setStatus(text, tone) {
    model.status = { text: text || "", tone: tone || "" };
    var node = document.getElementById("status");
    if (node) {
      node.textContent = model.status.text;
      node.className = "settings-status " + model.status.tone;
    }
  }
  function inputFor(id) {
    var inputs = document.querySelectorAll("[data-setting]");
    for (var i = 0; i < inputs.length; i++) {
      if (inputs[i].getAttribute("data-setting") === id) { return inputs[i]; }
    }
    return null;
  }
  function markDirty(id) {
    model.dirty[id] = true;
    if (model.pending) {
      model.pending = null;
      if (model.pendingTimer) { clearTimeout(model.pendingTimer); model.pendingTimer = 0; }
    }
    setStatus("Есть изменения", "");
  }
  function bindInputs() {
    var inputs = document.querySelectorAll("[data-setting]");
    for (var i = 0; i < inputs.length; i++) {
      (function (input) {
        var id = input.getAttribute("data-setting");
        var handler = function () { markDirty(id); };
        input.addEventListener("input", handler);
        input.addEventListener("change", handler);
      })(inputs[i]);
    }
  }
  function collectValues() {
    var inputs = document.querySelectorAll("[data-setting]");
    var values = {};
    var errors = [];
    for (var i = 0; i < inputs.length; i++) {
      var input = inputs[i];
      var id = input.getAttribute("data-setting");
      var field = model.fieldsById[id];
      if (!field) { continue; }
      if (field.type === "bool") { values[id] = !!input.checked; continue; }
      var raw = String(input.value == null ? "" : input.value);
      if (field.type === "number") {
        var text = raw.trim().replace(",", ".");
        if (text === "") {
          if (field.required) { errors.push(field.label || id); }
          continue;
        }
        var number = Number(text);
        if (!isFinite(number)) { errors.push(field.label || id); continue; }
        if ((field.min != null && number < field.min - 1e-9) ||
            (field.max != null && number > field.max + 1e-9)) {
          errors.push(field.label || id);
          continue;
        }
        values[id] = number;
      } else {
        if (field.required && !raw.trim()) { errors.push(field.label || id); continue; }
        values[id] = raw;
      }
    }
    return { values: values, errors: errors };
  }
  function sameValue(a, b) {
    if (typeof a === "boolean" || typeof b === "boolean") {
      var flagA = a === true || a === 1 || a === "1" || String(a).toLowerCase() === "true";
      var flagB = b === true || b === 1 || b === "1" || String(b).toLowerCase() === "true";
      return flagA === flagB;
    }
    var numA = Number(String(a).replace(",", "."));
    var numB = Number(String(b).replace(",", "."));
    if (isFinite(numA) && isFinite(numB) && String(a).trim() !== "" && String(b).trim() !== "") {
      return Math.abs(numA - numB) < 1e-9;
    }
    return String(a) === String(b);
  }
  function checkPending() {
    if (!model.pending || !model.scene || model.mode !== "live") { return; }
    var settings = model.scene.settings || {};
    var keys = model.pending.keys;
    var confirmed = keys.every(function (key) {
      return own(settings, key) && sameValue(settings[key], model.pending.values[key]);
    });
    if (confirmed) {
      keys.forEach(function (key) { delete model.dirty[key]; });
      model.pending = null;
      if (model.pendingTimer) { clearTimeout(model.pendingTimer); model.pendingTimer = 0; }
      setStatus("Сохранено", "ok");
    }
  }
  function save() {
    var collected = collectValues();
    if (collected.errors.length) {
      setStatus("Проверьте: " + collected.errors.join(", "), "bad");
      return;
    }
    var values = collected.values;
    var keys = Object.keys(values);
    if (!keys.length) {
      setStatus("Нет значений для сохранения", "bad");
      return;
    }
    model.pending = { values: clone(values), keys: keys, at: Date.now() };
    if (model.pendingTimer) { clearTimeout(model.pendingTimer); }
    model.pendingTimer = setTimeout(function () {
      model.pendingTimer = 0;
      if (model.pending) { setStatus("Не подтверждено · проверьте связь", "bad"); }
    }, 5000);
    var sent = false;
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          source: "sia-widget",
          type: "action",
          action: "settings.save",
          payload: { values: values }
        }, "*");
        sent = true;
      }
    } catch (error) { sent = false; }
    setStatus(sent ? "Отправлено…" : "Не удалось отправить", sent ? "" : "bad");
    if (!sent) { model.pending = null; }
  }
  function updateInputs(groups) {
    model.fieldsById = {};
    groups.forEach(function (group) {
      group.fields.forEach(function (field) {
        model.fieldsById[field.id] = field;
        var input = inputFor(field.id);
        if (!input) { return; }
        if (model.dirty[field.id] || document.activeElement === input) { return; }
        setInputValue(input, field, currentValue(field));
      });
    });
  }
  function render() {
    var title = document.getElementById("title");
    var note = document.getElementById("note");
    var host = document.getElementById("groups");
    var card = document.querySelector(".settings-card");
    var saveBtn = document.getElementById("save");
    if (!host) { return; }

    var cfg = model.config || normalizeConfig(pickConfig(model.queryConfig));
    var pending = model.mode === "pending";
    var groups = currentGroups();
    if (model.mode === "edit") {
      var demo = merge(DEMO, model.editProps || {});
      // В редакторе демо-группы обязательны, даже если старый профиль не передал groups.
      groups = normalizeGroups(Array.isArray(demo.groups) && demo.groups.length ? demo.groups : DEMO.groups);
      cfg = normalizeConfig(merge(cfg, pickConfig(demo)));
    }
    var key = structureKey(groups);
    if (key !== model.structureKey) {
      model.structureKey = key;
      host.innerHTML = pending ? '<div class="settings-empty">—</div>' : renderGroupsHtml(groups);
      if (!pending) { bindInputs(); }
    }
    updateInputs(pending ? [] : groups);
    if (title) { title.textContent = cfg.title || "Настройки"; }
    if (note) { note.textContent = cfg.note || ""; }
    if (card) { card.classList.toggle("no-card", !cfg.card); }
    document.body.classList.toggle("no-background", !cfg.background);
    if (saveBtn) { saveBtn.disabled = pending || !groups.length; }
    var statusNode = document.getElementById("status");
    if (statusNode && statusNode.textContent !== model.status.text) {
      statusNode.textContent = model.status.text;
      statusNode.className = "settings-status " + model.status.tone;
    }
  }
  function resetInteraction() {
    model.dirty = {};
    model.pending = null;
    if (model.pendingTimer) { clearTimeout(model.pendingTimer); model.pendingTimer = 0; }
    setStatus("", "");
    model.structureKey = "";
  }
  function onMessage(event) {
    var message = event.data;
    if (!message || message.source !== "sia-scene" || message.type !== "values") { return; }
    var props = isObj(message.values) ? message.values : {};
    var live = looksLikeScene(props);
    var configBase = merge(DEFAULTS, pickConfig(model.queryConfig));
    var nextMode = live ? "live" : "edit";
    if (model.mode !== nextMode) { resetInteraction(); }
    model.explicitGroups = own(model.queryConfig, "groups") || own(props, "groups");
    if (live) {
      var rawScene = isObj(props.scene) ? props.scene : props;
      model.mode = "live";
      model.scene = normalizeScene(rawScene);
      model.config = normalizeConfig(merge(configBase, pickConfig(props)));
      checkPending();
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
    model.explicitGroups = own(model.queryConfig, "groups");
    model.mode = model.embedded ? "pending" : "edit";
    window.addEventListener("message", onMessage);
    var saveBtn = document.getElementById("save");
    if (saveBtn) { saveBtn.addEventListener("click", save); }
    render();
    if (model.embedded) {
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (error) { /* родитель недоступен */ }
    }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); }
  else { start(); }
})();
