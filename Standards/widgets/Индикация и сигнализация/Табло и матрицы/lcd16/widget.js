/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* LCD 16×2 — две строки по 16 символов из live-значений:
   props.bind / props.bind2 — ключи scene.values для строк; props.line1 / props.line2 — шаблоны с {ключами};
   props.text — две строки через | или перевод строки. Нет данных — «—». */
(function () {
  "use strict";

  var EMBEDDED = !!(window.__siaEmbedded || window.parent !== window);
  var DEFAULTS = {
    title: "", bind: "", bind2: "", line1: "", line2: "", text: "", color: "#7ee0a1"
  };
  var state = { props: DEFAULTS, live: DEFAULTS, hasScene: false };
  var gotMessage = false;
  var CHARS = 16;

  function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }

  function display(v) {
    if (v == null) return "";
    if (typeof v === "number") {
      if (!isFinite(v)) return "";
      return String(Math.round(v * 1e6) / 1e6);
    }
    if (typeof v === "boolean") return v ? "1" : "0";
    if (typeof v === "object") {
      if (v.text != null) return String(v.text);
      if (v.value != null) return display(v.value);
      if (v.name != null) return String(v.name);
      try { return JSON.stringify(v); } catch (e) { return ""; }
    }
    return String(v);
  }

  function fill(template, live) {
    return String(template == null ? "" : template).replace(/\{([^{}]+)\}/g, function (m, name) {
      var key = name.trim();
      if (has(live, key) && live[key] != null && live[key] !== "") return display(live[key]);
      return "—";
    });
  }

  function fit(text) {
    var s = String(text == null ? "" : text).replace(/\r/g, " ").replace(/\n/g, " ").replace(/\t/g, " ");
    if (s.length > CHARS) s = s.slice(0, CHARS);
    while (s.length < CHARS) s += " ";
    return s;
  }

  function bound(p, live, key) {
    if (!key) return null;
    if (has(live, key) && live[key] != null && live[key] !== "") return display(live[key]);
    return null;
  }

  function render() {
    var p = state.props;
    var card = document.getElementById("card");
    if (!card) return;
    var live = state.live || {};

    var t1 = p.line1 != null ? String(p.line1) : "";
    var t2 = p.line2 != null ? String(p.line2) : "";
    var combined = p.text != null ? String(p.text) : "";
    if (combined) {
      var rows = combined.replace(/\\n/g, "\n").split(/\r?\n|\|/);
      if (!t1 && rows[0] != null) t1 = rows[0];
      if (!t2 && rows[1] != null) t2 = rows[1];
    }

    var b1 = p.bind != null ? String(p.bind).trim() : "";
    var b2 = p.bind2 != null ? String(p.bind2).trim() : "";
    var r1 = bound(p, live, b1);
    var r2 = bound(p, live, b2);

    if (r1 !== null && /\n|\|/.test(r1) && r2 === null) {
      var parts = r1.split(/\r?\n|\|/);
      r1 = parts[0];
      r2 = parts[1] != null ? parts[1] : "";
    }
    if (r1 === null) r1 = t1 ? fill(t1, live) : "";
    if (r2 === null) r2 = t2 ? fill(t2, live) : "";

    var unknown = !r1 && !r2;
    if (unknown) { r1 = "—"; r2 = "—"; }

    var row1 = document.getElementById("line1");
    var row2 = document.getElementById("line2");
    if (row1) row1.textContent = fit(r1);
    if (row2) row2.textContent = fit(r2);

    var color = p.color != null && String(p.color) !== "" ? String(p.color) : DEFAULTS.color;
    card.style.setProperty("--lcd-color", color);
    card.setAttribute("data-state", unknown ? "unknown" : "live");
    card.setAttribute("aria-label", "LCD 16×2: " + String(r1).trim() + " / " + String(r2).trim());

    var title = document.getElementById("title");
    if (title) {
      var titleText = p.title != null ? String(p.title) : "";
      if (titleText) { title.hidden = false; title.textContent = titleText; }
      else { title.hidden = true; title.textContent = ""; }
    }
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
