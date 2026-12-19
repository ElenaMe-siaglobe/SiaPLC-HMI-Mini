/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* Состояние (статус) — текст/код из live-значения (props.bind / legacy props.tag) → цвет плашки:
   авария/стоп → красный, ожидание/нагрев → жёлтый, иное непустое → зелёный. Пусто/нет значения → «—». */
(function () {
  "use strict";

  var EMBEDDED = !!(window.__siaEmbedded || window.parent !== window);
  var DEFAULTS = { title: "Состояние", bind: "", value: "", tone: "auto" };
  var state = { props: DEFAULTS, live: DEFAULTS, hasScene: false };
  var gotMessage = false;

  var BAD = /(авар|тревог|неисправ|ошибк|сбой|заблокир|перегрев|стоп|fault|alarm|error|stop|fail)/i;
  var WARN = /(предупр|вниман|ожидан|пауза|нагрев|продувк|выход на|стерилиз|выдержк|осталось|warn|wait|pause|heat|hold)/i;
  var READY = /(готов к пуску|готов)/i;
  var TONES = { idle: 1, ready: 1, warn: 1, ok: 1, bad: 1 };

  function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }

  function bindKey(p) {
    var b = p.bind != null ? String(p.bind).trim() : "";
    if (b) return b;
    var t = p.tag != null ? String(p.tag).trim() : "";
    return t;
  }

  function displayText(v) {
    if (v === true) return "ВКЛ";
    if (v === false) return "ВЫКЛ";
    if (v == null) return "";
    if (typeof v === "number") {
      if (!isFinite(v)) return "";
      return String(Math.round(v * 1e6) / 1e6);
    }
    if (typeof v === "object") {
      if (v.text != null) return String(v.text);
      if (v.value != null) return displayText(v.value);
      if (v.name != null) return String(v.name);
      try { return JSON.stringify(v); } catch (e) { return ""; }
    }
    return String(v);
  }

  function autoTone(text) {
    var value = String(text || "");
    if (!value || value === "—") return "idle";
    if (BAD.test(value)) return "bad";
    if (WARN.test(value)) return "warn";
    if (READY.test(value)) return "ready";
    return "ok";
  }

  function resolve(p, live, hasScene) {
    var key = bindKey(p);
    if (key && has(live, key)) return { known: true, raw: live[key] };
    if (hasScene) return { known: false, raw: undefined };
    if (has(p, "value")) return { known: true, raw: p.value };
    return { known: false, raw: undefined };
  }

  function render() {
    var p = state.props;
    var card = document.getElementById("card");
    if (!card) return;
    var r = resolve(p, state.live, state.hasScene);
    var text = r.known ? displayText(r.raw) : "";
    var unknown = !r.known || text === "" || text === "—";
    if (unknown) text = "—";

    var tone = String(p.tone == null ? "auto" : p.tone).toLowerCase();
    if (!tone || tone === "auto" || !TONES[tone]) tone = unknown ? "idle" : autoTone(text);
    // если значение неизвестно, не показываем «зелёный» от статического текста
    if (unknown) tone = "idle";

    card.setAttribute("data-tone", tone);
    card.setAttribute("data-state", unknown ? "unknown" : "live");
    var title = document.getElementById("title");
    if (title) title.textContent = p.title != null && String(p.title) !== "" ? String(p.title) : DEFAULTS.title;
    var label = document.getElementById("state");
    if (label) label.textContent = text;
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
