/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* gen_hud v1.1.0 — HUD-вектор (декоративный эффект, не измерение).
   Контракт панели: после установки обработчика — window.parent.postMessage({source:"sia-widget",type:"ready"},"*").
   Приём: e.data.source === "sia-scene" && e.data.type === "values":
     props = m.values || {}; scene = props.scene || { values: props };
   В edit приходит только props (демо-параметры); в live — props + scene.values (реальные значения).
   Управление: value (число из bind → scene.values[bind], иначе параметр value) задаёт отклонение точки от центра в диапазоне min…max
   и показываемое число; intensity 0…1 — яркость свечения; speed — скорость вращения луча/точки; active=false — пауза.
   Вращение точки декоративное; случайного шума и случайных чисел нет. Нет значения → «—», точка в центре скрыта. */
(function () {
  "use strict";

  var DEFAULTS = {
    title: "Перегрузка",
    value: 1.8,
    min: 0,
    max: 5,
    unit: "G",
    decimals: 1,
    active: true,
    intensity: 0.7,
    speed: 1,
    bind: ""
  };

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
  function boolOr(v, fb) {
    if (typeof v === "boolean") return v;
    if (typeof v === "number") return isFinite(v) ? v !== 0 : fb;
    if (typeof v === "string") {
      var s = v.trim().toLowerCase();
      if (s === "true" || s === "1" || s === "on" || s === "yes" || s === "да" || s === "вкл") return true;
      if (s === "false" || s === "0" || s === "off" || s === "no" || s === "нет" || s === "выкл") return false;
    }
    return fb;
  }

  var base = assign({}, DEFAULTS); // параметры (props): конфиг панели или edit-демо
  var values = base;               // props + scene.values в live; props в edit
  var seenMessage = false;
  var isLive = false;              // true — сообщение со scene (live); false — edit-демо из props
  var queryHas = {};
  var els = {};
  var cur = { known: false, norm: 0, active: false, speed: 1 };
  var angle = 0.7;

  function fmt(n, dec) {
    var d = clamp(Math.round(num(dec, 1)), 0, 3);
    return num(n, NaN).toFixed(d);
  }

  function placeDot() {
    if (!els.dot) return;
    var r = cur.known ? (8 + cur.norm * 32) : 0;
    els.dot.style.left = (50 + Math.cos(angle) * r).toFixed(2) + "%";
    els.dot.style.top = (50 + Math.sin(angle) * r).toFixed(2) + "%";
  }

  function render() {
    if (!els.card) return;
    var v = values || base;
    els.title.textContent = text(v.title, text(base.title, DEFAULTS.title));
    var bind = text(base.bind, DEFAULTS.bind).trim();
    var raw = null;
    if (isLive && bind) {
      // Live с явной привязкой: только реальное значение ключа; нет ключа — «—», без подстановки демо-числа.
      if (own(v, bind) && v[bind] !== undefined && v[bind] !== null && v[bind] !== "") raw = v[bind];
    } else if (v.value !== undefined && v.value !== null && v.value !== "") {
      // bind пуст (значение из параметра value) или edit-демо без scene.
      raw = v.value;
    }
    var val = raw === null ? null : num(raw, null);
    var known = val !== null;
    var min = num(v.min, DEFAULTS.min), max = num(v.max, DEFAULTS.max);
    var range = max - min;
    var norm = known && range > 0 ? clamp((val - min) / range, 0, 1) : 0;
    var intensity = clamp(num(v.intensity, num(base.intensity, DEFAULTS.intensity)), 0, 1);
    var speed = clamp(num(v.speed, num(base.speed, DEFAULTS.speed)), 0, 5);
    var active = boolOr(v.active, boolOr(base.active, DEFAULTS.active));
    var moving = active && speed > 0;
    var glow = intensity * (known ? (0.25 + 0.75 * norm) : 0.15);

    cur.known = known;
    cur.norm = norm;
    cur.active = moving;
    cur.speed = speed;

    els.card.style.setProperty("--glow", glow.toFixed(3));
    els.card.style.setProperty("--play", moving ? "running" : "paused");
    els.card.style.setProperty("--dur", (4 / Math.max(speed, 0.05)).toFixed(2) + "s");
    els.card.style.setProperty("--pulse-dur", (1.8 / Math.max(speed, 0.05)).toFixed(2) + "s");
    els.card.classList.toggle("paused", !moving);
    els.card.classList.toggle("idle", !active);
    els.card.classList.toggle("has-value", known);
    els.card.setAttribute("data-state", !active ? "off" : (known ? "on" : "nodata"));

    placeDot();

    if (known) {
      els.value.textContent = fmt(val, v.decimals);
      els.unit.textContent = text(v.unit, "");
    } else {
      els.value.textContent = "—";
      els.unit.textContent = "";
    }
  }

  function frame(t) {
    if (!last) last = t;
    var dt = Math.min(0.1, Math.max(0, (t - last) / 1000));
    last = t;
    if (cur.active && cur.speed > 0) angle += dt * cur.speed * 1.6;
    placeDot();
    window.requestAnimationFrame(frame);
  }
  var last = 0;

  function applyMessage(props, scene, live) {
    base = assign({}, DEFAULTS, props);
    values = assign({}, base, isObj(scene.values) ? scene.values : {});
    isLive = !!live;
    render();
  }

  function onMessage(event) {
    var m = event.data;
    if (!m || m.source !== "sia-scene" || m.type !== "values") return;
    seenMessage = true;
    var props = isObj(m.values) ? m.values : {};
    var hasScene = isObj(props.scene);
    var scene = hasScene ? props.scene : { values: props };
    applyMessage(props, scene, hasScene);
  }

  function applyQuery() {
    var q = new URLSearchParams(window.location.search || "");
    ["title", "value", "min", "max", "unit", "decimals", "active", "intensity", "speed", "bind"].forEach(function (k) {
      if (q.get(k) != null) { base[k] = q.get(k); queryHas[k] = true; }
    });
    values = base;
  }

  function run() {
    els.card = document.getElementById("card");
    els.title = document.getElementById("title");
    els.value = document.getElementById("value");
    els.unit = document.getElementById("unit");
    els.dot = document.getElementById("dot");
    if (!els.card) return;

    applyQuery();
    render();

    window.addEventListener("message", onMessage);
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}

    if (window.requestAnimationFrame) window.requestAnimationFrame(frame);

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
