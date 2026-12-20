/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Программы: список пресетов/очереди из scene, выбор — действием sia-widget/action.
   В редакторе (values без scene) рисуется demo. В live до первого scene показывается «—». */
(function () {
  "use strict";

  var DEFAULTS = {"title":"Программы","note":"10 программ","active":"p3","source":"auto","bind":"activePreset","action":"selectPreset","targetKey":"programNo","card":true,"background":true};
  var DEMO = {
    "type": "program_list",
    "title": "Программы",
    "note": "10 программ",
    "active": "p3",
    "source": "auto",
    "bind": "activePreset",
    "action": "selectPreset",
    "targetKey": "programNo",
    "card": true,
    "background": true,
    "items": [
      {"id":"p1","no":1,"name":"Стандарт 121/20","temperature":"121 °C","duration":"20 мин"},
      {"id":"p2","no":2,"name":"Стандарт 121/30","temperature":"121 °C","duration":"30 мин"},
      {"id":"p3","no":3,"name":"Стандарт 121/40","temperature":"121 °C","duration":"40 мин"},
      {"id":"p4","no":4,"name":"Быстрый 134/4","temperature":"134 °C","duration":"4 мин"},
      {"id":"p5","no":5,"name":"Быстрый 134/18","temperature":"134 °C","duration":"18 мин"},
      {"id":"p6","no":6,"name":"Щадящий 115/30","temperature":"115 °C","duration":"30 мин"},
      {"id":"p7","no":7,"name":"Щадящий 110/60","temperature":"110 °C","duration":"60 мин"},
      {"id":"p8","no":8,"name":"Низкий 105/60","temperature":"105 °C","duration":"60 мин"},
      {"id":"p9","no":9,"name":"Низкий 100/30","temperature":"100 °C","duration":"30 мин"},
      {"id":"p10","no":10,"name":"Долгий 121/60","temperature":"121 °C","duration":"60 мин"}
    ]
  };

  var isEmbedded = !!(window.__siaEmbedded || window.parent !== window);
  var query = readQuery();
  var baseProps = normalizeProps(Object.assign({}, DEFAULTS, query));
  var state = {
    mode: isEmbedded ? "waiting" : "edit",
    props: Object.assign({}, baseProps),
    items: [],
    activeValue: null,
    signature: ""
  };

  function isOff(value) {
    if (value == null) { return false; }
    var text = String(value).toLowerCase();
    return text === "0" || text === "false" || text === "no" || text === "off";
  }

  function boolValue(value, fallback) {
    if (value === true || value === false) { return value; }
    if (typeof value === "number") { return value !== 0; }
    if (typeof value === "string") {
      var t = value.trim().toLowerCase();
      if (t === "1" || t === "true" || t === "yes" || t === "on" || t === "да") { return true; }
      if (t === "0" || t === "false" || t === "no" || t === "off" || t === "нет") { return false; }
    }
    return fallback;
  }

  function numberOrNull(value) {
    if (value == null || value === "") { return null; }
    if (typeof value === "number") { return isFinite(value) ? value : null; }
    var text = String(value).trim().replace(",", ".");
    if (!text) { return null; }
    var n = Number(text);
    return isFinite(n) ? n : null;
  }

  function normalizeProps(raw) {
    var p = Object.assign({}, raw || {});
    ["card", "background"].forEach(function (key) {
      if (p[key] !== undefined) { p[key] = boolValue(p[key], DEFAULTS[key]); }
    });
    ["title", "note", "active", "source", "bind", "action", "targetKey"].forEach(function (key) {
      if (p[key] != null && typeof p[key] !== "object") { p[key] = String(p[key]); }
    });
    return p;
  }

  function readQuery() {
    var out = {};
    var q;
    try { q = new URLSearchParams(window.location.search || ""); } catch (e) { return out; }
    Object.keys(DEFAULTS).forEach(function (key) {
      if (q.get(key) != null) { out[key] = q.get(key); }
    });
    if (q.get("bg") != null) { out.background = q.get("bg"); }
    if (q.get("items") != null) { out.items = q.get("items"); }
    if (isOff(q.get("chrome"))) { out.card = false; out.background = false; }
    return out;
  }

  function mergeProps(raw) {
    return normalizeProps(Object.assign({}, DEFAULTS, query, raw || {}));
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function readArray(raw) {
    if (Array.isArray(raw)) { return raw; }
    if (typeof raw === "string" && raw.trim()) {
      try {
        var parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) { return []; }
    }
    return [];
  }

  function findPreset(presets, id) {
    if (id == null) { return null; }
    for (var i = 0; i < presets.length; i++) {
      if (String(presets[i] && presets[i].id) === String(id)) { return presets[i]; }
    }
    return null;
  }

  function fmtDuration(seconds) {
    if (seconds == null || seconds === "") { return ""; }
    var n = numberOrNull(seconds);
    if (n == null || n < 0) { return String(seconds); }
    n = Math.round(n);
    if (n < 60) { return n + " с"; }
    var m = Math.floor(n / 60);
    var s = n % 60;
    return s === 0 ? m + " мин" : m + " мин " + s + " с";
  }

  function firstValue() {
    for (var i = 0; i < arguments.length; i++) {
      var v = arguments[i];
      if (v != null && v !== "") { return v; }
    }
    return null;
  }

  function metaText(item) {
    var temp = firstValue(item.temperatureText, item.temperature, item.targetText);
    if (temp == null) {
      var t = firstValue(item.temperatureC, item.tempC, item.targetC, item.target, item.temp);
      if (t != null) { temp = String(t) + " °C"; }
    }
    if (temp == null && Array.isArray(item.steps)) {
      for (var i = 0; i < item.steps.length; i++) {
        var step = item.steps[i];
        if (step && (step.type === "heat" || step.type === "hold") && step.targetC != null && Number(step.targetC) > 0) {
          temp = String(step.targetC) + " °C";
          break;
        }
      }
    }

    var duration = firstValue(item.durationText, item.duration, item.timeText);
    if (duration == null) {
      var sec = firstValue(item.durationSeconds, item.durationSec, item.holdSeconds, item.seconds);
      if (sec != null) { duration = fmtDuration(sec); }
    }
    if (duration == null && Array.isArray(item.steps)) {
      for (var j = 0; j < item.steps.length; j++) {
        var s = item.steps[j];
        if (s && s.type === "hold" && s.seconds != null) { duration = fmtDuration(s.seconds); break; }
      }
    }
    return [temp, duration].filter(function (v) { return v != null && v !== ""; }).map(String).join(" · ");
  }

  function normalizeItems(rawItems, presets, kind) {
    return rawItems.map(function (raw, index) {
      var item;
      if (raw && typeof raw === "object") {
        item = Object.assign({}, raw);
      } else {
        item = { id: raw == null ? "" : String(raw) };
      }
      var refId = firstValue(item.programId, item.presetId, item.id);
      var ref = findPreset(presets, refId);
      if (ref) { item = Object.assign({}, ref, item); }

      var id = firstValue(item.id, item.programId, item.presetId);
      var no = firstValue(item.no, item.number, item.position, index + 1);
      var name = firstValue(item.name, item.title, item.label, id, "Программа " + (index + 1));
      var meta = metaText(item);
      if (!meta && item.steps == null && item.desc != null) { meta = String(item.desc); }
      return {
        id: id == null ? "" : String(id),
        no: no == null ? String(index + 1) : String(no),
        name: String(name),
        meta: meta,
        activeFlag: item.active === true,
        raw: item
      };
    });
  }

  function liveItemSets(scene) {
    var values = scene && scene.values && typeof scene.values === "object" ? scene.values : {};
    var presets = readArray(scene && scene.presets);
    var queue = readArray(scene && scene.queue);
    if (!presets.length) { presets = readArray(values.presets); }
    if (!queue.length) { queue = readArray(values.queue); }
    return { presets: presets, queue: queue, values: values };
  }

  function chooseLive(p, scene) {
    var sets = liveItemSets(scene);
    var source = String(p.source == null ? "auto" : p.source).trim().toLowerCase();
    var kind;
    var raw;
    if (source === "queue") {
      kind = "queue";
      raw = sets.queue;
    } else if (source === "presets" || source === "preset") {
      kind = "presets";
      raw = sets.presets;
    } else if (sets.presets.length) {
      kind = "presets";
      raw = sets.presets;
    } else {
      kind = "queue";
      raw = sets.queue;
    }
    return {
      values: sets.values,
      presets: sets.presets,
      kind: kind,
      items: normalizeItems(raw, sets.presets, kind)
    };
  }

  function resolveActiveValue(p, values, items) {
    var bind = String(p.bind == null ? "" : p.bind).trim();
    if (bind && values[bind] != null && values[bind] !== "") { return values[bind]; }
    if (values.activePreset != null && values.activePreset !== "") { return values.activePreset; }
    if (values.activeProgramId != null && values.activeProgramId !== "") { return values.activeProgramId; }
    for (var i = 0; i < items.length; i++) {
      if (items[i].activeFlag) { return items[i].id || items[i].no; }
    }
    return null;
  }

  function itemIsActive(item, index, active) {
    if (active == null || active === "") { return false; }
    var a = String(active).trim().toLowerCase();
    if (String(item.id).trim().toLowerCase() === a) { return true; }
    if (String(item.no).trim().toLowerCase() === a) { return true; }
    if (index + 1 === Number(a)) { return true; }
    return false;
  }

  function pluralPrograms(n) {
    var n100 = Math.abs(n) % 100;
    var n10 = n100 % 10;
    if (n100 >= 11 && n100 <= 14) { return "программ"; }
    if (n10 === 1) { return "программа"; }
    if (n10 >= 2 && n10 <= 4) { return "программы"; }
    return "программ";
  }

  function countNote(p, count, mode) {
    if (mode === "live") {
      if (p.note != null && String(p.note) !== "" && String(p.note) !== DEFAULTS.note) { return String(p.note); }
      return count + " " + pluralPrograms(count);
    }
    return p.note != null ? String(p.note) : (count + " " + pluralPrograms(count));
  }

  function render() {
    var card = document.getElementById("wb");
    var title = document.getElementById("title");
    var note = document.getElementById("note");
    var list = document.getElementById("list");
    if (!card || !title || !note || !list) { return; }
    var p = state.props;
    var waiting = state.mode === "waiting";
    var activeNote = waiting ? "—" : countNote(p, state.items.length, state.mode);
    var sig = JSON.stringify({
      mode: state.mode,
      title: p.title,
      note: activeNote,
      card: p.card,
      background: p.background,
      active: state.activeValue,
      items: state.items.map(function (item) {
        return [item.id, item.no, item.name, item.meta];
      })
    });
    if (sig === state.signature) { return; }
    state.signature = sig;

    title.textContent = p.title || "";
    note.textContent = activeNote;
    card.classList.toggle("no-card", p.card === false);
    card.classList.toggle("no-background", p.background === false);
    card.classList.toggle("is-waiting", waiting);
    card.dataset.mode = state.mode;
    card.setAttribute("aria-busy", waiting ? "true" : "false");
    document.body.classList.toggle("no-background", p.background === false);

    if (waiting) {
      list.innerHTML = '<li class="program-empty" aria-hidden="true">—</li>';
      return;
    }
    if (!state.items.length) {
      list.innerHTML = '<li class="program-empty">' + (state.mode === "live" ? "Нет программ" : "—") + "</li>";
      return;
    }
    list.innerHTML = state.items.map(function (item, index) {
      var active = itemIsActive(item, index, state.activeValue);
      return '<li class="program-item">' +
        '<button type="button" class="program-row' + (active ? " active" : "") + '" data-index="' + index +
        '" data-id="' + escapeHtml(item.id) + '"' + (active ? ' aria-current="true"' : "") + '>' +
        '<span class="program-no">' + escapeHtml(item.no) + "</span>" +
        '<span class="program-name" title="' + escapeHtml(item.name) + '">' + escapeHtml(item.name) + "</span>" +
        '<span class="program-meta">' + escapeHtml(item.meta) + "</span>" +
        "</button></li>";
    }).join("");
  }

  function showDemo(raw) {
    var p = mergeProps(raw);
    state.mode = "edit";
    state.props = p;
    var rawItems = raw && raw.items != null ? raw.items : (p.items != null ? p.items : DEMO.items);
    var presets = rawItems === DEMO.items ? DEMO.items : [];
    state.items = normalizeItems(readArray(rawItems), presets, "presets");
    state.activeValue = p.active != null && p.active !== "" ? p.active : null;
    render();
  }

  function showLive(raw, scene) {
    var p = mergeProps(raw);
    var chosen = chooseLive(p, scene);
    state.mode = "live";
    state.props = p;
    state.items = chosen.items;
    state.activeValue = resolveActiveValue(p, chosen.values, state.items);
    render();
  }

  function showWaiting() {
    state.mode = "waiting";
    state.props = Object.assign({}, baseProps);
    state.items = [];
    state.activeValue = null;
    render();
  }

  function postAction(item, index) {
    var p = state.props;
    var action = String(p.action == null ? "" : p.action).trim();
    if (!action) { return; }
    var numeric = numberOrNull(item.no);
    if (numeric == null) { numeric = index + 1; }
    var key = String(p.targetKey == null ? "" : p.targetKey).trim();
    var payload;
    if (action.toLowerCase() === "selectpreset") {
      var id = item.id !== "" ? item.id : String(numeric);
      payload = { id: id, key: key || id, value: numeric, index: index };
    } else {
      payload = { key: key, value: numeric, index: index };
      if (item.id !== "") { payload.id = item.id; }
    }
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ source: "sia-widget", type: "action", action: action, payload: payload }, "*");
      }
    } catch (e) { /* родитель недоступен */ }
  }

  function bindClicks() {
    var list = document.getElementById("list");
    if (!list) { return; }
    list.addEventListener("click", function (event) {
      var target = event.target;
      var row = target && target.closest ? target.closest(".program-row") : null;
      if (!row) { return; }
      var index = Number(row.getAttribute("data-index"));
      var item = state.items[index];
      if (!item) { return; }
      postAction(item, index);
    });
  }

  function begin() {
    bindClicks();
    window.addEventListener("message", function (event) {
      var message = event && event.data;
      if (!message || message.source !== "sia-scene" || message.type !== "values") { return; }
      var raw = message.values && typeof message.values === "object" ? message.values : {};
      if (raw.scene && typeof raw.scene === "object") {
        showLive(raw, raw.scene);
      } else {
        showDemo(raw);
      }
    });

    if (isEmbedded) {
      showWaiting();
    } else {
      showDemo(query);
    }

    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
  }

  if (document.readyState !== "loading") { begin(); }
  else { document.addEventListener("DOMContentLoaded", begin); }
})();
