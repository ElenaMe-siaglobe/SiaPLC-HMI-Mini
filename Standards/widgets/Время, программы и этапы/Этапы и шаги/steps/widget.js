/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Шаги программы: таблица шагов/очереди из scene.queue, scene.steps или шагов активного пресета.
   Текущий шаг — по bind (по умолчанию stage) или явному полю currentStep/stepIndex.
   По клику действие отправляется только если задан params.action (setNumber/pulse). */
(function () {
  "use strict";

  var DEFAULTS = {"title":"Шаги программы","current":2,"bind":"stage","source":"auto","action":"","targetKey":"stepNo","card":true,"background":true};
  var DEMO_ROWS = [
    {"desc": "Нажмите «ПУСК»", "name": "Ожидание"},
    {"desc": "До температуры", "name": "Нагрев"},
    {"desc": "Держим температуру", "name": "Выдержка"},
    {"desc": "Остывание", "name": "Завершение"}
  ];
  var DEMO = {
    "type": "steps",
    "tag": "step",
    "title": "Шаги программы",
    "current": 2,
    "bind": "stage",
    "source": "auto",
    "action": "",
    "targetKey": "stepNo",
    "card": true,
    "background": true,
    "rows": DEMO_ROWS
  };
  var STEP_TYPES = ["purge", "heat", "hold", "cool", "idle", "done"];
  var TYPE_LABELS = {
    "purge": "Продувка",
    "heat": "Нагрев",
    "hold": "Выдержка",
    "cool": "Охлаждение",
    "idle": "Ожидание",
    "done": "Готово",
    "finish": "Завершение"
  };
  var STAGE_ALIASES = {
    "idle": ["ожидание", "idle", "wait", "waiting"],
    "waiting": ["ожидание", "waiting", "idle"],
    "purge": ["продувка", "purge"],
    "heat": ["нагрев", "heat", "heating"],
    "sterilize": ["стерилизация", "sterilize", "sterilization", "выдержка", "hold"],
    "hold": ["выдержка", "hold", "стерилизация", "sterilize"],
    "cool": ["охлаждение", "cool", "cooling"],
    "done": ["готово", "done", "finish", "finished", "завершение"],
    "fault": ["авария", "fault", "error"]
  };

  var isEmbedded = !!(window.__siaEmbedded || window.parent !== window);
  var query = readQuery();
  var baseProps = normalizeProps(Object.assign({}, DEFAULTS, query));
  var state = {
    mode: isEmbedded ? "waiting" : "edit",
    props: Object.assign({}, baseProps),
    rows: [],
    activeIndex: -1,
    kind: "steps",
    fault: false,
    signature: ""
  };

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
    ["title", "bind", "source", "action", "targetKey"].forEach(function (key) {
      if (p[key] != null && typeof p[key] !== "object") { p[key] = String(p[key]); }
    });
    if (p.current === undefined) { p.current = DEFAULTS.current; }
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
    if (q.get("rows") != null) { out.rows = q.get("rows"); }
    if (q.get("chrome") != null && /^(0|false|no|off)$/i.test(String(q.get("chrome")))) {
      out.card = false;
      out.background = false;
    }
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

  function firstValue() {
    for (var i = 0; i < arguments.length; i++) {
      var v = arguments[i];
      if (v != null && v !== "") { return v; }
    }
    return null;
  }

  function fmtDuration(seconds) {
    var n = numberOrNull(seconds);
    if (n == null || n < 0) { return ""; }
    n = Math.round(n);
    if (n < 60) { return n + " с"; }
    var m = Math.floor(n / 60);
    var s = n % 60;
    return s === 0 ? m + " мин" : m + " мин " + s + " с";
  }

  function findPreset(presets, id) {
    if (id == null) { return null; }
    for (var i = 0; i < presets.length; i++) {
      if (presets[i] && String(presets[i].id) === String(id)) { return presets[i]; }
    }
    return null;
  }

  function programSummary(program) {
    var temp = firstValue(program.temperatureText, program.temperature);
    if (temp == null) {
      var t = firstValue(program.temperatureC, program.tempC, program.targetC, program.target);
      if (t != null) { temp = String(t) + " °C"; }
    }
    var duration = firstValue(program.durationText, program.duration);
    if (duration == null) {
      var sec = firstValue(program.durationSeconds, program.durationSec, program.holdSeconds);
      if (sec != null) { duration = fmtDuration(sec); }
    }
    if (temp != null || duration != null) {
      return [temp, duration].filter(function (v) { return v != null && v !== ""; }).map(String).join(" · ");
    }
    var steps = readArray(program.steps);
    if (!steps.length) { return ""; }
    var parts = [];
    for (var i = 0; i < steps.length; i++) {
      var step = steps[i];
      if (!step || typeof step !== "object" || step.enabled === false) { continue; }
      if (step.type === "heat" && step.targetC != null) { parts.push("нагрев " + step.targetC + " °C"); }
      if (step.type === "hold" && step.seconds != null) { parts.push(fmtDuration(step.seconds)); }
      if (step.type === "purge") { parts.push("продувка"); }
      if (step.type === "cool") { parts.push("охлаждение"); }
    }
    return parts.join(" · ");
  }

  function stepName(step) {
    var name = firstValue(step.name, step.title, step.label, step.text);
    if (name != null) { return String(name); }
    var type = String(firstValue(step.type, step.kind, "")).toLowerCase();
    return TYPE_LABELS[type] || (type || "Шаг");
  }

  function stepDesc(step) {
    var desc = firstValue(step.desc, step.description, step.hint, step.detail);
    if (desc != null) { return String(desc); }
    var parts = [];
    if (step.targetC != null && numberOrNull(step.targetC) !== null && Number(step.targetC) !== 0) {
      parts.push(step.targetC + " °C");
    } else if (step.targetC != null && Number(step.targetC) === 0 && (step.type === "hold" || step.type === "cool")) {
      /* targetC=0 у выдержки — приборная деталь, не показываем как температуру */
    }
    if (step.seconds != null && Number(step.seconds) > 0) { parts.push(fmtDuration(step.seconds)); }
    if (step.doorSafeC != null && Number(step.doorSafeC) > 0) { parts.push("дверь ≤ " + step.doorSafeC + " °C"); }
    if (!parts.length && step.enabled === false) { parts.push("выключено"); }
    return parts.join(" · ");
  }

  function aliasesFor() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      var v = arguments[i];
      if (v == null) { continue; }
      var text = String(v).trim().toLowerCase();
      if (text && out.indexOf(text) < 0) { out.push(text); }
    }
    return out;
  }

  function programRow(item, reference, index) {
    var merged = reference ? Object.assign({}, reference, item) : item;
    var name = firstValue(item.name, item.title, item.label, reference && reference.name,
      item.programId, item.presetId, item.id, "Программа " + (index + 1));
    var desc = firstValue(item.desc, item.description, item.hint, programSummary(merged));
    var no = firstValue(item.no, item.position, item.number, reference && reference.no, index + 1);
    return {
      name: String(name),
      desc: desc == null ? "" : String(desc),
      status: String(firstValue(item.status, item.statusText, item.stateText, item.state, "") || ""),
      no: no == null ? String(index + 1) : String(no),
      id: String(firstValue(item.id, item.programId, item.presetId, "")),
      aliases: aliasesFor(name, item.id, item.programId, item.presetId, merged.type),
      activeFlag: item.active === true,
      raw: merged
    };
  }

  function stepRow(step, index) {
    var name = stepName(step);
    var no = firstValue(step.no, step.position, step.number, index + 1);
    var type = String(firstValue(step.type, step.kind, "")).toLowerCase();
    return {
      name: name,
      desc: stepDesc(step),
      status: String(firstValue(step.status, step.statusText, step.stateText, step.state, "") || ""),
      no: no == null ? String(index + 1) : String(no),
      id: String(firstValue(step.id, step.key, "")),
      aliases: aliasesFor(name, type, step.id, step.key, step.label),
      activeFlag: step.active === true,
      raw: step
    };
  }

  function normalizeRows(rawRows, presets, kind) {
    var rows = [];
    rawRows.forEach(function (raw, index) {
      if (raw && typeof raw === "object") {
        var type = String(firstValue(raw.type, raw.kind, "")).toLowerCase();
        var refId = firstValue(raw.programId, raw.presetId);
        if (refId == null && STEP_TYPES.indexOf(type) < 0 && (kind === "queue" || kind === "programs" || raw.steps != null)) {
          refId = raw.id;
        }
        var ref = findPreset(presets, refId);
        var looksProgram = !!ref || raw.programId != null || raw.presetId != null || Array.isArray(raw.steps) ||
          (kind === "queue" && STEP_TYPES.indexOf(type) < 0);
        rows.push(looksProgram ? programRow(raw, ref, index) : stepRow(raw, index));
      } else if (raw != null) {
        var text = String(raw);
        var preset = findPreset(presets, text);
        if (preset) {
          rows.push(programRow(preset, preset, index));
        } else {
          rows.push({
            name: text,
            desc: "",
            status: "",
            no: String(index + 1),
            id: text,
            aliases: aliasesFor(text),
            activeFlag: false,
            raw: raw
          });
        }
      }
    });
    return rows;
  }

  function stageAliases(value) {
    var text = String(value == null ? "" : value).trim().toLowerCase();
    if (!text) { return []; }
    var list = STAGE_ALIASES[text] ? STAGE_ALIASES[text].slice() : [];
    if (list.indexOf(text) < 0) { list.push(text); }
    return list;
  }

  function activeRowIndex(rows, candidate) {
    if (candidate == null || candidate === "") { return -1; }
    var text = String(candidate).trim().toLowerCase();
    if (!text) { return -1; }
    if (/^\d+$/.test(text)) {
      var n = parseInt(text, 10);
      if (n === 0) { return rows.length ? 0 : -1; }
      if (n >= 1 && n <= rows.length) { return n - 1; }
    }
    var i;
    for (i = 0; i < rows.length; i++) {
      if (rows[i].aliases.indexOf(text) >= 0) { return i; }
    }
    var aliases = stageAliases(candidate);
    for (i = 0; i < rows.length; i++) {
      for (var j = 0; j < aliases.length; j++) {
        if (rows[i].aliases.indexOf(aliases[j]) >= 0) { return i; }
      }
    }
    return -1;
  }

  function liveActive(p, values) {
    var bind = String(p.bind == null ? "" : p.bind).trim();
    if (bind && values[bind] != null && typeof values[bind] !== "object" && values[bind] !== "") {
      return values[bind];
    }
    var candidates = ["currentStep", "stepIndex", "stepNo", "step", "stage"];
    for (var i = 0; i < candidates.length; i++) {
      var key = candidates[i];
      if (values[key] != null && typeof values[key] !== "object" && values[key] !== "") {
        return values[key];
      }
    }
    return null;
  }

  function chooseLiveRows(p, scene) {
    var values = scene && scene.values && typeof scene.values === "object" ? scene.values : {};
    var presets = readArray(scene && scene.presets);
    if (!presets.length) { presets = readArray(values.presets); }
    var queue = readArray(scene && scene.queue);
    if (!queue.length) { queue = readArray(values.queue); }
    var sceneSteps = readArray(scene && scene.steps);
    if (!sceneSteps.length) { sceneSteps = readArray(values.steps); }
    var source = String(p.source == null ? "auto" : p.source).trim().toLowerCase();
    var bind = String(p.bind == null ? "" : p.bind).trim();
    var boundSteps = bind ? readArray(values[bind]) : [];
    var activePreset = null;
    var activeId = firstValue(values.activePreset, values.activeProgramId);
    if (activeId != null) { activePreset = findPreset(presets, activeId); }
    if (!activePreset) {
      for (var i = 0; i < presets.length; i++) {
        if (presets[i] && presets[i].active === true) { activePreset = presets[i]; break; }
      }
    }
    var presetSteps = activePreset ? readArray(activePreset.steps) : [];
    var raw = [];
    var kind = "steps";

    if (source === "queue") {
      raw = queue;
      kind = "queue";
    } else if (source === "steps" || source === "bind") {
      raw = boundSteps.length ? boundSteps : sceneSteps;
      kind = "steps";
    } else if (source === "preset" || source === "presetsteps" || source === "activepreset") {
      raw = presetSteps;
      kind = "steps";
    } else if (boundSteps.length) {
      raw = boundSteps;
      kind = "steps";
    } else if (sceneSteps.length) {
      raw = sceneSteps;
      kind = "steps";
    } else if (queue.length) {
      raw = queue;
      kind = "queue";
    } else if (presetSteps.length) {
      raw = presetSteps;
      kind = "steps";
    }

    return {
      values: values,
      presets: presets,
      kind: kind,
      rows: normalizeRows(raw, presets, kind)
    };
  }

  function pluralSteps(n) {
    var n100 = Math.abs(n) % 100;
    var n10 = n100 % 10;
    if (n100 >= 11 && n100 <= 14) { return "шагов"; }
    if (n10 === 1) { return "шаг"; }
    if (n10 >= 2 && n10 <= 4) { return "шага"; }
    return "шагов";
  }

  function render() {
    var card = document.getElementById("wb");
    var title = document.getElementById("title");
    var note = document.getElementById("note");
    var body = document.getElementById("rows");
    if (!card || !title || !note || !body) { return; }
    var p = state.props;
    var waiting = state.mode === "waiting";
    var noteText = waiting ? "—" : (state.rows.length + " " + pluralSteps(state.rows.length));
    var sig = JSON.stringify([
      state.mode,
      p.title,
      noteText,
      state.activeIndex,
      state.kind,
      state.fault,
      p.card,
      p.background,
      p.action,
      state.rows.map(function (row) { return [row.no, row.name, row.desc, row.status, row.id]; })
    ]);
    if (sig === state.signature) { return; }
    state.signature = sig;

    title.textContent = p.title != null ? p.title : "";
    note.textContent = noteText;
    card.classList.toggle("no-card", p.card === false);
    card.classList.toggle("no-background", p.background === false);
    card.classList.toggle("is-waiting", waiting);
    card.classList.toggle("fault", state.fault === true);
    card.dataset.mode = state.mode;
    card.dataset.active = state.activeIndex >= 0 && state.rows[state.activeIndex] ? state.rows[state.activeIndex].name : "";
    card.dataset.rows = String(state.rows.length);
    card.setAttribute("aria-busy", waiting ? "true" : "false");
    document.body.classList.toggle("no-background", p.background === false);

    var actionable = String(p.action == null ? "" : p.action).trim() !== "";
    body.classList.toggle("actionable", actionable && !waiting && state.rows.length > 0);
    if (waiting) {
      body.innerHTML = '<tr class="steps-empty"><td colspan="3" aria-hidden="true">—</td></tr>';
      return;
    }
    if (!state.rows.length) {
      body.innerHTML = '<tr class="steps-empty"><td colspan="3">' + (state.mode === "live" ? "Нет шагов" : "—") + "</td></tr>";
      return;
    }
    var fallback = state.kind === "queue" ? "в очереди" : "ждёт";
    body.innerHTML = state.rows.map(function (row, index) {
      var current = index === state.activeIndex || (state.activeIndex < 0 && row.activeFlag);
      var status = row.status;
      if (!status) { status = current ? "сейчас" : fallback; }
      var mark = (current ? "▶" : "•") + row.no;
      return '<tr class="step-row' + (current ? " cur" : "") + '" data-index="' + index + '"' +
        (current ? ' aria-current="step"' : "") + '>' +
        '<td class="stp">' + escapeHtml(mark) + "</td>" +
        '<td class="stx"><div class="sname" title="' + escapeHtml(row.name) + '">' + escapeHtml(row.name) + "</div>" +
        (row.desc ? '<div class="sdesc">' + escapeHtml(row.desc) + "</div>" : "") + "</td>" +
        '<td class="sts">' + escapeHtml(status) + "</td>" +
        "</tr>";
    }).join("");
  }

  function showDemo(rawProps) {
    var p = mergeProps(rawProps);
    state.mode = "edit";
    state.props = p;
    var rawRows = rawProps && rawProps.rows != null ? rawProps.rows : (p.rows != null ? p.rows : DEMO.rows);
    state.rows = normalizeRows(readArray(rawRows), [], "steps");
    state.activeIndex = activeRowIndex(state.rows, p.current);
    state.kind = "steps";
    state.fault = false;
    render();
  }

  function showLive(rawProps, scene) {
    var p = mergeProps(rawProps);
    var chosen = chooseLiveRows(p, scene);
    var candidate = liveActive(p, chosen.values);
    state.mode = "live";
    state.props = p;
    state.rows = chosen.rows;
    state.activeIndex = activeRowIndex(state.rows, candidate);
    if (state.activeIndex < 0) {
      for (var i = 0; i < state.rows.length; i++) {
        if (state.rows[i].activeFlag) { state.activeIndex = i; break; }
      }
    }
    state.kind = chosen.kind;
    state.fault = candidate != null && String(candidate).trim().toLowerCase() === "fault";
    render();
  }

  function showWaiting() {
    state.mode = "waiting";
    state.props = Object.assign({}, baseProps);
    state.rows = [];
    state.activeIndex = -1;
    state.kind = "steps";
    state.fault = false;
    render();
  }

  function postAction(row, index) {
    var p = state.props;
    var action = String(p.action == null ? "" : p.action).trim();
    if (!action) { return; }
    var numeric = numberOrNull(row.no);
    if (numeric == null) { numeric = index + 1; }
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          source: "sia-widget",
          type: "action",
          action: action,
          payload: { key: String(p.targetKey == null ? "" : p.targetKey), value: numeric, index: index }
        }, "*");
      }
    } catch (e) { /* родитель недоступен */ }
  }

  function bindClicks() {
    var body = document.getElementById("rows");
    if (!body) { return; }
    body.addEventListener("click", function (event) {
      var target = event.target;
      var row = target && target.closest ? target.closest(".step-row") : null;
      if (!row) { return; }
      var index = Number(row.getAttribute("data-index"));
      var item = state.rows[index];
      if (item) { postAction(item, index); }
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

    if (isEmbedded) { showWaiting(); } else { showDemo(query); }
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
  }

  if (document.readyState !== "loading") { begin(); }
  else { document.addEventListener("DOMContentLoaded", begin); }
})();
