/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* valve v1.1.0 — мнемоника клапана.
   Контракт панели: после установки обработчика — window.parent.postMessage({source:"sia-widget",type:"ready"},"*").
   Приём: e.data.source === "sia-scene" && e.data.type === "values":
     props = m.values || {}; scene = props.scene || { values: props };
   В edit приходит только props (демо, без потока по умолчанию); в live — props + scene.values (реальные значения).
   Поток и зелёный цвет включаются ТОЛЬКО при открытом клапане.
   Состояние: props.bind → scene.values[bind] (bool: открыт/закрыт; число: положение min…max), иначе active / running / on / value.
   Нет данных → «НЕТ ДАННЫХ». Числовое положение задаёт и подпись (ЗАКРЫТ / ЧАСТИЧНО / ОТКРЫТ), и поворот маховика. */
(function () {
  "use strict";

  var DEFAULTS = { title: "Клапан V1", bind: "valve", unit: "%", decimals: 0, min: 0, max: 100 };

  function assign(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (src && typeof src === "object") {
        for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
      }
    }
    return target;
  }
  function isObj(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function num(v, fb) {
    if (typeof v === "number") return isFinite(v) ? v : fb;
    if (v == null || v === "") return fb;
    var n = Number(String(v).trim().replace(",", "."));
    return isFinite(n) ? n : fb;
  }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function text(v, fb) { return v == null ? fb : String(v); }

  /* true/false/1/0/on/off/вкл/выкл… → {known, on, numeric}; всё остальное — «нет данных». */
  function classify(raw) {
    if (raw === true) return { known: true, on: true, numeric: null };
    if (raw === false) return { known: true, on: false, numeric: null };
    if (typeof raw === "number") {
      if (!isFinite(raw)) return { known: false };
      return { known: true, on: raw > 0, numeric: raw };
    }
    if (typeof raw === "string") {
      var s = raw.trim().toLowerCase().replace(",", ".");
      if (s === "") return { known: false };
      if (s === "true" || s === "1" || s === "on" || s === "yes" || s === "да" || s === "вкл" || s === "включено" || s === "нагрев" || s === "работа" || s === "открыт" || s === "открыто" || s === "open" || s === "running") return { known: true, on: true, numeric: null };
      if (s === "false" || s === "0" || s === "off" || s === "no" || s === "нет" || s === "выкл" || s === "выключено" || s === "стоп" || s === "закрыт" || s === "закрыто" || s === "closed" || s === "stop") return { known: true, on: false, numeric: null };
      if (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) { var n = parseFloat(s); return { known: true, on: n > 0, numeric: n }; }
    }
    return { known: false };
  }

  function pickState(values, bindKey) {
    // Явная привязка bind — единственный источник состояния: если ключа нет в данных, это «НЕТ ДАННЫХ»,
    // а не активность из случайно совпавшего общего поля (active/value и т.п.).
    if (bindKey) {
      if (!own(values, bindKey)) return { known: false };
      var raw = values[bindKey];
      if (raw === undefined || raw === null || raw === "") return { known: false };
      var c = classify(raw);
      return c.known ? c : { known: false };
    }
    var keys = ["active", "running", "on", "value"];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (!own(values, k)) continue;
      var v = values[k];
      if (v === undefined || v === null || v === "") continue;
      var r = classify(v);
      if (r.known) return r;
    }
    return { known: false };
  }

  var base = assign({}, DEFAULTS); // параметры (props): конфиг панели или edit-демо
  var values = base;               // props + scene.values в live; props в edit
  var seenMessage = false;
  var queryHas = {};
  var els = {};

  function fmt(n, dec) {
    var d = clamp(Math.round(num(dec, 1)), 0, 3);
    return num(n, NaN).toFixed(d);
  }

  function render() {
    if (!els.card) return;
    var v = values || base;
    els.title.textContent = text(v.title, text(base.title, DEFAULTS.title));
    var bindKey = text(base.bind, DEFAULTS.bind).trim();
    var st = pickState(v, bindKey);
    var frac = 0;
    if (st.known) {
      if (st.numeric !== null) {
        var mn = num(v.min, DEFAULTS.min), mx = num(v.max, DEFAULTS.max);
        frac = (mx > mn) ? clamp((st.numeric - mn) / (mx - mn), 0, 1) : (st.numeric > 0 ? 1 : 0);
      } else {
        frac = st.on ? 1 : 0;
      }
    }
    var open = !!(st.known && frac > 0);
    var closed = !!(st.known && frac <= 0);
    els.card.classList.toggle("on", open);
    els.card.classList.toggle("off", closed);
    els.card.setAttribute("data-state", st.known ? (open ? "on" : "off") : "unknown");
    els.state.textContent = !st.known ? "НЕТ ДАННЫХ" : (closed ? "ЗАКРЫТ" : (frac >= 0.999 ? "ОТКРЫТ" : "ЧАСТИЧНО"));
    els.card.style.setProperty("--open", frac.toFixed(3));
    els.card.style.setProperty("--flowDur", (2.0 - 1.3 * frac).toFixed(2) + "s");
    if (els.wheel) els.wheel.style.transform = "rotate(" + (frac * 90).toFixed(1) + "deg)";
    if (st.known && st.numeric !== null && isFinite(st.numeric)) {
      els.value.textContent = fmt(st.numeric, v.decimals);
      els.unit.textContent = text(v.unit, "");
      els.readout.hidden = false;
    } else {
      els.value.textContent = "";
      els.unit.textContent = "";
      els.readout.hidden = true;
    }
  }

  function applyMessage(props, scene) {
    base = assign({}, DEFAULTS, props);
    values = assign({}, base, isObj(scene.values) ? scene.values : {});
    render();
  }

  function onMessage(event) {
    var m = event.data;
    if (!m || m.source !== "sia-scene" || m.type !== "values") return;
    seenMessage = true;
    var props = isObj(m.values) ? m.values : {};
    var scene = isObj(props.scene) ? props.scene : { values: props };
    applyMessage(props, scene);
  }

  function applyQuery() {
    var q = new URLSearchParams(window.location.search || "");
    ["title", "bind", "unit", "decimals", "min", "max"].forEach(function (k) {
      if (q.get(k) != null) { base[k] = q.get(k); queryHas[k] = true; }
    });
    values = base;
  }

  function run() {
    els.card = document.getElementById("card");
    els.title = document.getElementById("title");
    els.state = document.getElementById("state");
    els.readout = document.getElementById("readout");
    els.value = document.getElementById("value");
    els.unit = document.getElementById("unit");
    els.wheel = document.getElementById("wheel");
    if (!els.card) return;

    applyQuery();
    render();

    window.addEventListener("message", onMessage);
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}

    var embedded = !!(window.__siaEmbedded || window.parent !== window);
    if (!embedded) {
      fetch("widget.json", { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (w) {
          if (seenMessage) return; // поздний ответ не затирает живые данные
          var p = (w && w.params) || {};
          Object.keys(p).forEach(function (k) { if (!queryHas[k]) base[k] = p[k]; });
          if (values === base) render();
        })
        .catch(function () {});
    }
  }

  if (document.readyState !== "loading") run();
  else document.addEventListener("DOMContentLoaded", run);
})();
