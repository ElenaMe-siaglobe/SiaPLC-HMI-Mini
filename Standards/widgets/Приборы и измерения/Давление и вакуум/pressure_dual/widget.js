/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
// Манометр (вакуум, двойная шкала): внешняя шкала в unit, внутренняя — unit / 10.
// Живое значение приходит из props.bind / props.value / scene.values[bind].
// Демо-значение 3.9 показывается только в edit-режиме и автономном предпросмотре.
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var root = document.getElementById("wb");
  var DEMO = { title: "ВАКУУМ / ДАВЛЕНИЕ", model: "VG-250", unit: "бар", unit2: "МПа", min: -1, max: 9, warnHigh: 7.5, decimals: 1, face: "SIA · VG-250", value: 3.9 };
  var DEFAULT_BIND = "press";

  function isObject(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function nonEmpty(v) { return typeof v === "string" && v.trim() ? v.trim() : ""; }
  function editorIsLive() {
    try {
      var parent = window.parent;
      if (!parent || parent === window) return false;
      var toggle = parent.document && parent.document.getElementById("edit-mode-toggle");
      return !!(toggle && toggle.checked === false);
    } catch (error) { return false; }
  }
  function number(v, fallback) {
    if (typeof v === "number") return isFinite(v) ? v : fallback;
    if (typeof v !== "string") return fallback;
    var s = v.trim();
    if (!s || s === "—" || s === "--") return fallback;
    var n = Number(s.replace(/\s+/g, "").replace(",", "."));
    return isFinite(n) ? n : fallback;
  }
  function digits(v, fallback) { return Math.max(0, Math.min(3, Math.round(number(v, fallback)))); }
  function firstNumber() {
    for (var i = 0; i < arguments.length; i++) {
      var n = number(arguments[i], null);
      if (n != null) return n;
    }
    return null;
  }
  function formatNumber(n, decimals) { return n.toFixed(digits(decimals, 1)).replace(".", ","); }
  function formatChip(n, decimals) { return formatNumber(n, decimals).replace("-", "−"); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function svg(tag, attrs) { var el = document.createElementNS(NS, tag); for (var k in attrs) { if (has(attrs, k)) el.setAttribute(k, attrs[k]); } return el; }

  function makeVac(cfg) {
    cfg = cfg || {};
    var vmin = number(cfg.min, DEMO.min);
    var vmax = number(cfg.max, DEMO.max);
    if (!(vmax > vmin)) vmax = vmin + 1;
    var unit = cfg.unit == null ? DEMO.unit : String(cfg.unit);
    var unit2 = cfg.unit2 == null ? DEMO.unit2 : String(cfg.unit2);
    var alarm = firstNumber(cfg.alarmHigh, cfg.warnHigh, cfg.alarm);
    if (alarm == null) alarm = DEMO.warnHigh;
    var decimals = digits(cfg.decimals, DEMO.decimals);
    var cx = 100, cy = 100;
    function pol(r, a) { var t = a * Math.PI / 180; return [cx + r * Math.sin(t), cy - r * Math.cos(t)]; }
    function arc(r, a0, a1) { var p0 = pol(r, a0), p1 = pol(r, a1), large = (a1 - a0) > 180 ? 1 : 0; return "M" + p0[0].toFixed(2) + " " + p0[1].toFixed(2) + " A" + r + " " + r + " 0 " + large + " 1 " + p1[0].toFixed(2) + " " + p1[1].toFixed(2); }
    function ang(v) { return -125 + ((v - vmin) / (vmax - vmin)) * 250; }

    var wrap = document.createElement("div"); wrap.className = "pgw";
    var head = document.createElement("div"); head.className = "mhead";
    var headTitle = document.createElement("span"); headTitle.className = "mtitle"; headTitle.textContent = cfg.title != null ? String(cfg.title) : DEMO.title;
    var headModel = document.createElement("span"); headModel.className = "mmod"; headModel.textContent = cfg.model != null ? String(cfg.model) : DEMO.model;
    head.appendChild(headTitle); head.appendChild(headModel); wrap.appendChild(head);

    var s = svg("svg", { viewBox: "0 0 200 200", "class": "vdial", "aria-hidden": "true" });
    var defs = svg("defs", {});
    function lg(id, stops, x1, y1, x2, y2) { var g = svg("linearGradient", { id: id, x1: x1, y1: y1, x2: x2, y2: y2 }); stops.forEach(function (st) { g.appendChild(svg("stop", { offset: st[0], "stop-color": st[1] })); }); defs.appendChild(g); }
    function rg(id, stops, gcx, gcy, r) { var g = svg("radialGradient", { id: id, cx: gcx, cy: gcy, r: r }); stops.forEach(function (st) { g.appendChild(svg("stop", { offset: st[0], "stop-color": st[1] })); }); defs.appendChild(g); }
    lg("vgBez", [["0%", "#4a5568"], ["30%", "#2b3547"], ["55%", "#10161f"], ["82%", "#38445a"], ["100%", "#161d2a"]], "0%", "0%", "100%", "100%");
    rg("vgFace", [["0%", "#18243f"], ["70%", "#101a30"], ["100%", "#0a1224"]], "50%", "36%", "78%");
    rg("vgHub", [["0%", "#f8fafc"], ["55%", "#cdd6e2"], ["100%", "#475569"]], "35%", "32%", "75%");
    lg("vgGlare", [["0%", "rgba(255,255,255,.45)"], ["60%", "rgba(255,255,255,.1)"], ["100%", "rgba(255,255,255,0)"]], "0%", "0%", "0%", "100%");
    s.appendChild(defs);
    s.appendChild(svg("circle", { cx: cx, cy: cy, r: 96, "class": "vbezel" }));
    s.appendChild(svg("circle", { cx: cx, cy: cy, r: 85, "class": "vface" }));

    var vacuumEnd = Math.min(0, vmax);
    var hasVacuum = vmin < vacuumEnd;
    var hasAlarm = alarm > vmin && alarm < vmax;
    if (hasVacuum) s.appendChild(svg("path", { d: arc(82, ang(vmin), ang(vacuumEnd)), "class": "vzone vz-b" }));
    if (hasAlarm) s.appendChild(svg("path", { d: arc(82, ang(alarm), ang(vmax)), "class": "vzone vz-r" }));

    var N = 10;
    for (var i = 0; i <= N; i++) {
      var vv = vmin + (vmax - vmin) * i / N, a = ang(vv);
      var o1 = pol(78, a), o2 = pol(66, a);
      s.appendChild(svg("line", { x1: o1[0].toFixed(2), y1: o1[1].toFixed(2), x2: o2[0].toFixed(2), y2: o2[1].toFixed(2), "class": "vtickM" }));
      if (i < N) { var a2 = ang(vv + (vmax - vmin) / (2 * N)); var m1 = pol(78, a2), m2 = pol(73, a2); s.appendChild(svg("line", { x1: m1[0].toFixed(2), y1: m1[1].toFixed(2), x2: m2[0].toFixed(2), y2: m2[1].toFixed(2), "class": "vtickm" })); }
      var tp = pol(55, a); var tx = svg("text", { x: tp[0].toFixed(2), y: tp[1].toFixed(2), "class": "vnum", "text-anchor": "middle", "dominant-baseline": "middle" }); tx.textContent = String(Math.round(vv)); s.appendChild(tx);
    }
    for (var b = vmin; b <= vmax + 1e-9; b += 2) {
      var ab = ang(b);
      var i1 = pol(44, ab), i2 = pol(50, ab);
      s.appendChild(svg("line", { x1: i1[0].toFixed(2), y1: i1[1].toFixed(2), x2: i2[0].toFixed(2), y2: i2[1].toFixed(2), "class": "vticki" }));
      var tp2 = pol(36, ab); var tx2 = svg("text", { x: tp2[0].toFixed(2), y: tp2[1].toFixed(2), "class": "vnum2", "text-anchor": "middle", "dominant-baseline": "middle" }); tx2.textContent = (b / 10).toFixed(1); s.appendChild(tx2);
    }
    function zlab(txt, angle, cls) {
      var p = pol(60, angle); var rot = (angle < 0) ? (angle + 90) : (angle - 90);
      var t = svg("text", { x: p[0].toFixed(2), y: p[1].toFixed(2), "class": "vzonetxt " + cls, "text-anchor": "middle", "dominant-baseline": "middle", transform: "rotate(" + rot.toFixed(1) + " " + p[0].toFixed(2) + " " + p[1].toFixed(2) + ")" });
      t.textContent = txt; s.appendChild(t);
    }
    if (hasVacuum) zlab("ВАКУУМ", ang((vmin + vacuumEnd) / 2), "b");
    if (hasAlarm) zlab("АВАРИЯ", ang((alarm + vmax) / 2), "r");

    var tu = svg("text", { x: cx, y: 124, "class": "vlab", "text-anchor": "middle" }); tu.textContent = unit.toUpperCase(); s.appendChild(tu);
    var tu2 = svg("text", { x: cx, y: 138, "class": "vlab2", "text-anchor": "middle" }); tu2.textContent = unit2.toUpperCase(); s.appendChild(tu2);
    var tb = svg("text", { x: cx, y: 152, "class": "vbrand2", "text-anchor": "middle" }); tb.textContent = cfg.face != null ? String(cfg.face) : DEMO.face; s.appendChild(tb);
    var g = svg("g", { "class": "vneedle" });
    g.appendChild(svg("polygon", { points: "100,36 97.8,104 102.2,104" }));
    g.appendChild(svg("polygon", { points: "98,102 102,102 100,118" }));
    s.appendChild(g);
    s.appendChild(svg("circle", { cx: cx, cy: cy, r: 7, "class": "vhub" }));
    function screw(k) {
      var a = (45 + 90 * k) * Math.PI / 180; var px = cx + 90 * Math.sin(a), py = cy - 90 * Math.cos(a);
      s.appendChild(svg("circle", { cx: px.toFixed(2), cy: py.toFixed(2), r: 3.2, "class": "vscrew" }));
      var sa = a + 0.65; var dx = 1.9 * Math.sin(sa), dy = -1.9 * Math.cos(sa);
      s.appendChild(svg("line", { x1: (px - dx).toFixed(2), y1: (py - dy).toFixed(2), x2: (px + dx).toFixed(2), y2: (py + dy).toFixed(2), "class": "vslot" }));
    }
    [0, 1, 2, 3].forEach(screw);
    s.appendChild(svg("ellipse", { cx: 74, cy: 70, rx: 52, ry: 27, "class": "vglare", transform: "rotate(-24 74 70)" }));
    wrap.appendChild(s);

    var val = document.createElement("div"); val.className = "vval";
    val.innerHTML = '<span class="dv">—</span><span class="u">' + esc(unit) + '</span>';
    wrap.appendChild(val);
    var sub = document.createElement("div"); sub.className = "vsub"; sub.textContent = "—"; wrap.appendChild(sub);
    var chips = document.createElement("div"); chips.className = "vchips";
    var chipVac = document.createElement("span"); chipVac.className = "vchip vac"; chipVac.textContent = "ВАКУУМ " + formatChip(vmin, decimals) + "…" + formatChip(vacuumEnd, decimals); chipVac.hidden = !hasVacuum;
    var chipAlm = document.createElement("span"); chipAlm.className = "vchip alm"; chipAlm.textContent = "АВАРИЯ >" + formatChip(alarm, decimals); chipAlm.hidden = !hasAlarm;
    chips.appendChild(chipVac); chips.appendChild(chipAlm); wrap.appendChild(chips);
    var lab = document.createElement("div"); lab.className = "dlab";
    lab.textContent = nonEmpty(cfg.label) ? String(cfg.label) : (formatChip(vmin, digits(vmin % 1 === 0 ? 0 : 1)) + " … " + formatChip(vmax, digits(vmax % 1 === 0 ? 0 : 1)) + " " + unit + " / " + unit2);
    wrap.appendChild(lab);
    var dv = val.querySelector(".dv"), uv = val.querySelector(".u");

    function set(v) {
      var n = number(v, null);
      if (n == null) {
        wrap.classList.add("is-missing");
        dv.textContent = "—"; dv.style.color = ""; uv.textContent = unit; sub.textContent = "—";
        return;
      }
      wrap.classList.remove("is-missing");
      var f = (n - vmin) / (vmax - vmin); f = Math.max(0, Math.min(1, f));
      g.setAttribute("transform", "rotate(" + (-125 + f * 250).toFixed(2) + " " + cx + " " + cy + ")");
      dv.textContent = (n >= 0 ? "+" : "−") + Math.abs(n).toFixed(decimals).replace(".", ",");
      dv.style.color = (n < 0) ? "#7dd3fc" : (n > alarm) ? "#f87171" : "#e2e8f0";
      uv.textContent = unit;
      var secondary = n / 10;
      sub.textContent = (secondary >= 0 ? "+" : "−") + Math.abs(secondary).toFixed(2).replace(".", ",") + " " + unit2;
    }
    set(null);
    return { el: wrap, set: set };
  }

  function viewProps(props) {
    var scene = isObject(props.scene) ? props.scene : null;
    var all = scene ? (isObject(scene.values) ? scene.values : props) : null;
    var bind = nonEmpty(props.bind) || nonEmpty(props.tag) || nonEmpty(props.source);
    var hint = bind || DEFAULT_BIND;
    var forcedLive = editorIsLive();
    var live = !!scene || forcedLive || !!(bind && has(props, bind));
    var have = false;
    var raw;
    if (scene) {
      if (bind && has(props, bind)) { raw = props[bind]; have = true; }
      else if (all && hint && has(all, hint)) { raw = all[hint]; have = true; }
      else if (bind) { raw = undefined; }
      else if (has(props, "value")) { raw = props.value; have = true; }
    } else if (bind && has(props, bind)) {
      raw = props[bind]; have = true;
    } else if (!live) {
      raw = has(props, "value") ? props.value : DEMO.value; have = true;
    }
    return { live: live, have: have, raw: raw, cfg: Object.assign({}, DEMO, props) };
  }

  var gauge = null, built = "";
  function signature(cfg) {
    return [cfg.title, cfg.model, cfg.min, cfg.max, cfg.warnHigh, cfg.alarmHigh, cfg.alarm, cfg.unit, cfg.unit2, cfg.decimals, cfg.face, cfg.label].join("|");
  }
  function render(view) {
    var cfg = view.cfg;
    var sig = signature(cfg);
    if (!gauge || sig !== built) {
      if (gauge && gauge.el && gauge.el.parentNode) gauge.el.parentNode.removeChild(gauge.el);
      gauge = makeVac(cfg);
      built = sig;
      root.appendChild(gauge.el);
    }
    gauge.set(view.have ? number(view.raw, null) : null);
  }

  window.addEventListener("message", function (event) {
    var message = event && event.data;
    if (!message || message.source !== "sia-scene" || message.type !== "values") return;
    render(viewProps(isObject(message.values) ? message.values : {}));
  });

  if (window.parent === window) {
    render({ live: false, have: true, raw: DEMO.value, cfg: Object.assign({}, DEMO) });
  } else {
    render({ live: true, have: false, raw: undefined, cfg: Object.assign({}, DEMO) });
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (error) {}
  }
})();
