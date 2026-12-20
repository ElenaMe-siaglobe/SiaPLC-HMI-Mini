/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Универсальная форма редактирования: поля из props.fields, значения из scene.settings/values, submit.action. */
(function () {
  "use strict";

  var DEFAULT_FIELDS = [
    { name: "filter.alpha", label: "Фильтр α", type: "number", value: "0.25", min: 0.01, max: 1, step: 0.01 },
    { name: "hysteresis.lowerOffsetC", label: "Гистерезис: нижний, °C", type: "number", value: "1", half: true, min: 0, max: 50, step: 0.5 },
    { name: "hysteresis.upperOffsetC", label: "Гистерезис: верхний, °C", type: "number", value: "1", half: true, min: 0, max: 50, step: 0.5 },
    { name: "purge.targetC", label: "Продувка до, °C", type: "number", value: "100", half: true, min: 0, max: 140, step: 1 },
    { name: "purge.holdSeconds", label: "Выдержка продувки, с", type: "number", value: "30", half: true, min: 0, max: 3600, step: 1 },
    { name: "safety.maxTemperatureC", label: "Максимум температуры, °C", type: "number", value: "140", min: 0, max: 200, step: 1 }
  ];
  var DEFAULTS = {
    title: "Форма",
    note: "",
    source: "settings",
    fields: DEFAULT_FIELDS,
    submit: { label: "Сохранить", action: "settings.save", cancel: { label: "Отмена" } },
    card: true,
    background: true
  };
  var DEMO = {
    type: "form",
    title: "Форма",
    note: "демо",
    source: "settings",
    fields: DEFAULT_FIELDS,
    submit: { label: "Сохранить", action: "settings.save", cancel: { label: "Отмена" } },
    card: true,
    background: true
  };
  var CONFIG_KEYS = ["title", "note", "source", "fields", "submit", "card", "background"];

  var model = {
    embedded: window.parent !== window,
    mode: "pending",
    config: null,
    queryConfig: {},
    scene: null,
    editProps: {},
    fieldsByName: {},
    dirty: {},
    pending: null,
    pendingTimer: 0,
    status: { text: "", tone: "" },
    structureKey: ""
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
  function isLegacyFields(fields) {
    if (!Array.isArray(fields) || fields.length !== 5) { return false; }
    var names = fields.map(function (field) { return isObj(field) ? String(field.name || "") : ""; });
    return names.join(",") === "name,on,hi,lo,tm";
  }
  function normalizeConfig(config) {
    var raw = isObj(config) ? config : {};
    var legacy = isLegacyFields(raw.fields);
    var out = merge(DEFAULTS, raw);
    out.title = out.title == null ? "" : String(out.title);
    out.note = out.note == null ? "" : String(out.note);
    out.source = out.source == null || out.source === "" ? "settings" : String(out.source);
    if (legacy) {
      out.fields = clone(DEFAULT_FIELDS);
      if (out.title === "Программа") { out.title = DEFAULTS.title; }
    }
    if (!Array.isArray(out.fields)) { out.fields = clone(DEFAULT_FIELDS); }
    var submit = isObj(out.submit) ? clone(out.submit) : {};
    if (submit.action == null || submit.action === "" || submit.action === "save") { submit.action = "settings.save"; }
    submit.action = String(submit.action);
    if (submit.label == null) { submit.label = "Сохранить"; }
    if (submit.cancel === false) { submit.cancel = null; }
    else if (submit.cancel == null) { submit.cancel = { label: "Отмена" }; }
    else if (isObj(submit.cancel)) {
      submit.cancel = { label: submit.cancel.label != null ? String(submit.cancel.label) : "Отмена" };
    } else { submit.cancel = { label: String(submit.cancel) }; }
    out.submit = submit;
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
      params: isObj(source.params) ? source.params : null
    };
  }
  function looksLikeScene(props) {
    if (isObj(props.scene)) { return true; }
    if (isObj(props.values)) { return true; }
    return own(props, "log") || own(props, "presets") || own(props, "queue") ||
      own(props, "settings") || own(props, "bench") || own(props, "ui");
  }
  function normalizeFields(fields) {
    if (!Array.isArray(fields)) { return []; }
    var out = [];
    fields.forEach(function (item, index) {
      if (!isObj(item)) { return; }
      var name = item.name != null ? item.name : (item.id != null ? item.id : (item.key != null ? item.key : "field" + index));
      name = String(name);
      if (!name) { return; }
      var type = String(item.type || "text").toLowerCase();
      if (type === "boolean" || type === "checkbox" || type === "switch") { type = "bool"; }
      if (type === "integer" || type === "float") { type = "number"; }
      if (type === "secret") { type = "password"; }
      if (["text", "number", "bool", "select", "password", "textarea"].indexOf(type) < 0) { type = "text"; }
      function numberOrNull(value) {
        if (value == null || value === "") { return null; }
        var number = Number(value);
        return isFinite(number) ? number : null;
      }
      out.push({
        name: name,
        label: item.label != null ? String(item.label) : (item.title != null ? String(item.title) : name),
        type: type,
        value: own(item, "value") ? item.value : null,
        options: normalizeOptions(item.options),
        min: numberOrNull(item.min),
        max: numberOrNull(item.max),
        step: numberOrNull(item.step),
        unit: item.unit != null ? String(item.unit) : "",
        placeholder: item.placeholder != null ? String(item.placeholder) : "",
        hint: item.hint != null ? String(item.hint) : "",
        half: item.half === true,
        required: item.required === true,
        readonly: item.readonly === true || item.disabled === true
      });
    });
    return out;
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
  function resolveLiveField(field, scene, config) {
    var explicit = field.source || "";
    if (explicit && explicit.indexOf(".") >= 0) {
      var direct = readPath(scene, explicit);
      if (direct !== undefined) { return { found: true, value: direct }; }
    }
    var key = explicit || config.source || "settings";
    var bags = [readPath(scene, key)];
    if (key === "settings") { bags.push(scene.values); }
    else if (key === "values") { bags.push(scene.settings); }
    for (var i = 0; i < bags.length; i++) {
      var bag = bags[i];
      if (isObj(bag) && own(bag, field.name)) { return { found: true, value: bag[field.name] }; }
    }
    return { found: false, value: undefined };
  }
  function currentValue(field, config) {
    if (model.mode === "live" && model.scene) {
      var resolved = resolveLiveField(field, model.scene, config);
      return resolved.found ? resolved.value : null;
    }
    return field.value;
  }
  function setInputValue(input, field, value) {
    if (!input) { return; }
    if (field.type === "bool") {
      input.checked = value === true || value === 1 || value === "1" || String(value).toLowerCase() === "true" || value === "да";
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
  function fieldHtml(field, index, config) {
    var inputId = "form-field-" + index;
    var value = currentValue(field, config);
    var attrs = 'id="' + inputId + '" data-field="' + esc(field.name) + '" data-type="' + esc(field.type) + '"';
    if (field.required) { attrs += " required"; }
    if (field.readonly) { attrs += " readonly disabled"; }
    attrs += ' autocomplete="off"';
    var control;
    if (field.type === "select") {
      var current = value == null ? "" : String(value);
      var options = field.options.slice();
      var hasCurrent = options.some(function (option) { return option.value === current; });
      if (current !== "" && !hasCurrent) { options.unshift({ value: current, label: current }); }
      control = "<select " + attrs + ">" + options.map(function (option) {
        return '<option value="' + esc(option.value) + '"' + (option.value === current ? " selected" : "") + ">" +
          esc(option.label) + "</option>";
      }).join("") + "</select>";
    } else if (field.type === "bool") {
      var checked = value === true || value === 1 || value === "1" || String(value).toLowerCase() === "true" || value === "да";
      control = '<input ' + attrs + ' type="checkbox"' + (checked ? " checked" : "") + ">";
    } else if (field.type === "textarea") {
      control = "<textarea " + attrs + ' rows="2"' +
        (field.placeholder ? ' placeholder="' + esc(field.placeholder) + '"' : "") + ">" +
        esc(value == null ? "" : String(value)) + "</textarea>";
    } else {
      var inputType = field.type === "number" ? "number" : (field.type === "password" ? "password" : "text");
      var extra = "";
      if (field.type === "number") {
        extra += ' inputmode="decimal"';
        if (field.min != null) { extra += ' min="' + esc(field.min) + '"'; }
        if (field.max != null) { extra += ' max="' + esc(field.max) + '"'; }
        if (field.step != null) { extra += ' step="' + esc(field.step) + '"'; }
      }
      var textValue = value == null ? "" : String(value);
      if (field.type === "number") { textValue = textValue.replace(",", "."); }
      if (field.placeholder) { extra += ' placeholder="' + esc(field.placeholder) + '"'; }
      control = '<input ' + attrs + ' type="' + inputType + '"' + extra + ' value="' + esc(textValue) + '">';
    }
    return '<div class="form-field' + (field.half ? " half" : "") + '">' +
      '<label for="' + inputId + '">' + esc(field.label) + "</label>" +
      '<div class="form-control">' + control +
      (field.unit ? '<span class="form-unit">' + esc(field.unit) + "</span>" : "") + "</div>" +
      (field.hint ? '<span class="form-hint">' + esc(field.hint) + "</span>" : "") +
      "</div>";
  }
  function structureKey(fields) {
    return JSON.stringify(fields.map(function (field) {
      return [field.name, field.label, field.type, field.options, field.min, field.max, field.step,
        field.unit, field.placeholder, field.hint, field.half, field.required, field.readonly];
    }));
  }
  function setStatus(text, tone) {
    model.status = { text: text || "", tone: tone || "" };
    var node = document.getElementById("status");
    if (node) {
      node.textContent = model.status.text;
      node.className = "form-status " + model.status.tone;
    }
  }
  function inputFor(name) {
    var inputs = document.querySelectorAll("[data-field]");
    for (var i = 0; i < inputs.length; i++) {
      if (inputs[i].getAttribute("data-field") === name) { return inputs[i]; }
    }
    return null;
  }
  function markDirty(name) {
    model.dirty[name] = true;
    if (model.pending) {
      model.pending = null;
      if (model.pendingTimer) { clearTimeout(model.pendingTimer); model.pendingTimer = 0; }
    }
    setStatus("Есть изменения", "");
  }
  function bindInputs() {
    var inputs = document.querySelectorAll("[data-field]");
    for (var i = 0; i < inputs.length; i++) {
      (function (input) {
        var name = input.getAttribute("data-field");
        var handler = function () { markDirty(name); };
        input.addEventListener("input", handler);
        input.addEventListener("change", handler);
      })(inputs[i]);
    }
  }
  function collectValues(fields) {
    var inputs = document.querySelectorAll("[data-field]");
    var values = {};
    var errors = [];
    for (var i = 0; i < inputs.length; i++) {
      var input = inputs[i];
      var name = input.getAttribute("data-field");
      var field = model.fieldsByName[name];
      if (!field) { continue; }
      if (field.readonly) { continue; }
      if (field.type === "bool") { values[name] = !!input.checked; continue; }
      var raw = String(input.value == null ? "" : input.value);
      if (field.type === "number") {
        var text = raw.trim().replace(",", ".");
        if (text === "") {
          if (field.required) { errors.push(field.label || name); }
          continue;
        }
        var number = Number(text);
        if (!isFinite(number)) { errors.push(field.label || name); continue; }
        if ((field.min != null && number < field.min - 1e-9) ||
            (field.max != null && number > field.max + 1e-9)) {
          errors.push(field.label || name);
          continue;
        }
        values[name] = number;
      } else {
        if (field.required && !raw.trim()) { errors.push(field.label || name); continue; }
        values[name] = raw;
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
    var config = model.config;
    var fields = normalizeFields(config.fields);
    var confirmed = model.pending.keys.every(function (name) {
      var field = null;
      for (var i = 0; i < fields.length; i++) { if (fields[i].name === name) { field = fields[i]; break; } }
      if (!field) { return false; }
      var resolved = resolveLiveField(field, model.scene, config);
      return resolved.found && sameValue(resolved.value, model.pending.values[name]);
    });
    if (confirmed) {
      model.pending.keys.forEach(function (key) { delete model.dirty[key]; });
      model.pending = null;
      if (model.pendingTimer) { clearTimeout(model.pendingTimer); model.pendingTimer = 0; }
      setStatus("Сохранено", "ok");
    }
  }
  function submitForm() {
    if (model.mode === "pending") { return; }
    var config = model.config || DEFAULTS;
    var fields = normalizeFields(config.fields);
    var collected = collectValues(fields);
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
    var submit = config.submit || {};
    var action = String(submit.action || "settings.save");
    if (action === "save") { action = "settings.save"; }
    var payload = clone(isObj(submit.payload) ? submit.payload : {});
    keys.forEach(function (key) { payload[key] = values[key]; });
    payload.values = clone(values);
    model.pending = { values: clone(values), keys: keys, at: Date.now(), action: action };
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
          action: action,
          payload: payload
        }, "*");
        sent = true;
      }
    } catch (error) { sent = false; }
    setStatus(sent ? "Отправлено…" : "Не удалось отправить", sent ? "" : "bad");
    if (!sent) { model.pending = null; }
  }
  function updateInputs(fields, config) {
    model.fieldsByName = {};
    fields.forEach(function (field) {
      model.fieldsByName[field.name] = field;
      var input = inputFor(field.name);
      if (!input) { return; }
      if (model.dirty[field.name] || document.activeElement === input) { return; }
      setInputValue(input, field, currentValue(field, config));
    });
  }
  function render() {
    var title = document.getElementById("title");
    var note = document.getElementById("note");
    var host = document.getElementById("fields");
    var card = document.querySelector(".form-card");
    var submitBtn = document.getElementById("submit");
    var cancelBtn = document.getElementById("cancel");
    if (!host) { return; }

    var cfg = model.config || normalizeConfig(pickConfig(model.queryConfig));
    var pending = model.mode === "pending";
    var fields = [];
    if (model.mode === "edit") {
      var demo = merge(DEMO, model.editProps || {});
      cfg = normalizeConfig(merge(cfg, pickConfig(demo)));
      fields = normalizeFields(cfg.fields);
    } else if (model.mode === "live") {
      fields = normalizeFields(cfg.fields);
    }

    var key = structureKey(fields);
    if (key !== model.structureKey) {
      model.structureKey = key;
      host.innerHTML = pending ? '<div class="form-empty">—</div>' :
        fields.map(function (field, index) { return fieldHtml(field, index, cfg); }).join("");
      if (!pending) { bindInputs(); }
    }
    updateInputs(pending ? [] : fields, cfg);
    if (title) { title.textContent = cfg.title || "Форма"; }
    if (note) { note.textContent = cfg.note || ""; }
    if (card) { card.classList.toggle("no-card", !cfg.card); }
    document.body.classList.toggle("no-background", !cfg.background);
    if (submitBtn) {
      submitBtn.textContent = cfg.submit && cfg.submit.label ? cfg.submit.label : "Сохранить";
      submitBtn.disabled = pending || !fields.length;
    }
    if (cancelBtn) {
      var cancel = cfg.submit && cfg.submit.cancel;
      cancelBtn.hidden = pending || !cancel;
      cancelBtn.textContent = cancel && cancel.label ? cancel.label : "Отмена";
    }
    var statusNode = document.getElementById("status");
    if (statusNode && statusNode.textContent !== model.status.text) {
      statusNode.textContent = model.status.text;
      statusNode.className = "form-status " + model.status.tone;
    }
  }
  function resetInteraction() {
    model.dirty = {};
    model.pending = null;
    if (model.pendingTimer) { clearTimeout(model.pendingTimer); model.pendingTimer = 0; }
    setStatus("", "");
    model.structureKey = "";
  }
  function revertFields() {
    model.dirty = {};
    model.pending = null;
    if (model.pendingTimer) { clearTimeout(model.pendingTimer); model.pendingTimer = 0; }
    setStatus("", "");
    var cfg = model.config || DEFAULTS;
    var fields = normalizeFields(cfg.fields);
    updateInputs(fields, cfg);
  }
  function onMessage(event) {
    var message = event.data;
    if (!message || message.source !== "sia-scene" || message.type !== "values") { return; }
    var props = isObj(message.values) ? message.values : {};
    var live = looksLikeScene(props);
    var configBase = merge(DEFAULTS, pickConfig(model.queryConfig));
    var nextMode = live ? "live" : "edit";
    if (model.mode !== nextMode) { resetInteraction(); }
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
    }
    render();
  }
  function start() {
    model.queryConfig = parseQueryConfig(DEFAULTS);
    model.config = normalizeConfig(merge(DEFAULTS, pickConfig(model.queryConfig)));
    model.mode = model.embedded ? "pending" : "edit";
    window.addEventListener("message", onMessage);
    var submitBtn = document.getElementById("submit");
    var cancelBtn = document.getElementById("cancel");
    if (submitBtn) { submitBtn.addEventListener("click", submitForm); }
    if (cancelBtn) { cancelBtn.addEventListener("click", revertFields); }
    render();
    if (model.embedded) {
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (error) { /* родитель недоступен */ }
    }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); }
  else { start(); }
})();
