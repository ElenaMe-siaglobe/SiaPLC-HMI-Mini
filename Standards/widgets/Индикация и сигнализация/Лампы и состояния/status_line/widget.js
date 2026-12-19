/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* Строка состояния из нескольких live-значений.
   props.text — шаблон с подстановками {имя_из_scene.values}; props.bind — ключ одного значения;
   props.bindTone — ключ тона (ok/warn/bad/idle/ready). Тон auto считается по готовой строке. */
(function () {
  "use strict";

  var EMBEDDED = !!(window.__siaEmbedded || window.parent !== window);
  var DEFAULTS = {
    text: "", tone: "auto", dot: true, align: "left", wrap: false,
    card: true, background: true, bind: "", bindTone: ""
  };
  var state = { props: DEFAULTS, live: DEFAULTS, hasScene: false };
  var gotMessage = false;

  var BAD = /(авар|неисправ|ошибк|сбой|заблокир|перегрев|стоп|fault|alarm|error|stop|fail)/i;
  var WARN = /(продувк|нагрев|выход на|стерилиз|выдержк|осталось|вниман|ожидан|пауза|warn|wait|pause)/i;
  var OK = /(завершен|готово|выполнена|норма|ok|done)/i;
  var READY = /(готов к пуску|готов|ready)/i;
  var TONES = { idle: 1, ready: 1, warn: 1, ok: 1, bad: 1 };

  function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }

  function isOff(value) {
    if (value === false || value === 0) return true;
    if (value == null || value === "") return false;
    var text = String(value).toLowerCase();
    return text === "0" || text === "false" || text === "no" || text === "off";
  }

  function displayText(v) {
    if (v == null) return "—";
    if (typeof v === "number") {
      if (!isFinite(v)) return "—";
      return String(Math.round(v * 1e6) / 1e6);
    }
    if (typeof v === "boolean") return v ? "1" : "0";
    if (typeof v === "object") {
      if (v.text != null) return String(v.text);
      if (v.value != null) return displayText(v.value);
      if (v.name != null) return String(v.name);
      try { return JSON.stringify(v); } catch (e) { return "—"; }
    }
    return String(v);
  }

  function fillTemplate(template, live) {
    return String(template == null ? "" : template).replace(/\{([^{}]+)\}/g, function (m, name) {
      var key = name.trim();
      if (has(live, key) && live[key] != null && live[key] !== "") return displayText(live[key]);
      return "—";
    });
  }

  function resolveText(p, live, hasScene) {
    var bind = p.bind != null ? String(p.bind).trim() : "";
    if (bind && has(live, bind) && live[bind] != null && live[bind] !== "") return displayText(live[bind]);
    var template = p.text != null ? String(p.text) : "";
    if (!template.trim() && bind) template = "{" + bind + "}";
    if (!template.trim()) return "—";
    // В live-режиме (пришёл scene) статический текст без {ключей} — не данные:
    // не показываем демо-строку как настоящее состояние.
    if (hasScene && !/\{[^{}]+\}/.test(template)) return "—";
    return fillTemplate(template, live);
  }

  function autoTone(text) {
    var value = String(text || "");
    if (!value || value === "—") return "idle";
    if (BAD.test(value)) return "bad";
    if (WARN.test(value)) return "warn";
    if (OK.test(value)) return "ok";
    if (READY.test(value)) return "ready";
    return "idle";
  }

  function resolveTone(p, live, text) {
    var bindTone = p.bindTone != null ? String(p.bindTone).trim() : "";
    if (bindTone && has(live, bindTone)) {
      var t = String(live[bindTone] == null ? "" : live[bindTone]).toLowerCase();
      if (TONES[t]) return t;
    }
    var tone = String(p.tone == null ? "auto" : p.tone).toLowerCase();
    if (tone && tone !== "auto" && TONES[tone]) return tone;
    if (tone === "normal") return "idle";
    return autoTone(text);
  }

  function renderText(text) {
    var host = document.getElementById("text");
    if (!host) return;
    host.textContent = "";
    var parts = String(text == null ? "" : text).split("·");
    var first = true;
    parts.forEach(function (part) {
      var value = part.replace(/^\s+|\s+$/g, "");
      if (!value) return;
      if (!first) {
        var sep = document.createElement("span");
        sep.className = "sep";
        sep.textContent = "·";
        host.appendChild(sep);
      }
      if (first) {
        var b = document.createElement("b");
        b.textContent = value;
        host.appendChild(b);
        first = false;
      } else {
        host.appendChild(document.createTextNode(value));
      }
    });
    if (first) host.textContent = "—";
  }

  function render() {
    var p = state.props;
    var card = document.querySelector(".status-card");
    var dot = document.getElementById("dot");
    var textNode = document.getElementById("text");
    if (!card) return;

    var text = resolveText(p, state.live, state.hasScene);
    var tone = resolveTone(p, state.live, text);
    renderText(text);
    if (textNode) textNode.classList.toggle("wrap", p.wrap === true);
    if (dot) dot.classList.toggle("hidden", p.dot === false);

    card.classList.remove("tone-idle", "tone-ready", "tone-warn", "tone-ok", "tone-bad");
    card.classList.add("tone-" + tone);
    card.classList.remove("align-center", "align-right");
    var align = String(p.align || "left").toLowerCase();
    if (align === "center") card.classList.add("align-center");
    if (align === "right") card.classList.add("align-right");
    card.classList.toggle("no-card", p.card === false);
    document.body.classList.toggle("no-background", p.background === false);
    card.setAttribute("data-tone", tone);
    card.setAttribute("data-state", text === "—" ? "unknown" : "live");
  }

  function accept(raw) {
    var props = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    var hasScene = !!(props.scene && typeof props.scene === "object" && props.scene.values && typeof props.scene.values === "object");
    state.props = props;
    state.live = hasScene ? props.scene.values : props;
    state.hasScene = hasScene;
    render();
  }

  function boot() {
    render();
    window.addEventListener("message", function (event) {
      var m = event.data;
      if (!m || m.source !== "sia-scene" || m.type !== "values") return;
      gotMessage = true;
      accept(m.values);
    });
    if (EMBEDDED) {
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      return;
    }
    fetch("widget.json", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (w) {
        if (gotMessage) return;
        var p = (w && (w.params || w.demo)) || {};
        var merged = {};
        Object.keys(DEFAULTS).forEach(function (k) { merged[k] = has(p, k) ? p[k] : DEFAULTS[k]; });
        Object.keys(p).forEach(function (k) { merged[k] = p[k]; });
        state.props = merged;
        state.live = merged;
        state.hasScene = false;
        render();
      })
      .catch(function () {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
