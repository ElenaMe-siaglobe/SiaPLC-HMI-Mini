/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* Цифровое табло 7-сег — настоящее семисегментное число из live-значения (props.bind / legacy props.tag).
   До первого значения и без источника — прочерки; без счётчика и случайных чисел. */
(function () {
  "use strict";

  var EMBEDDED = !!(window.__siaEmbedded || window.parent !== window);
  var DEFAULTS = {
    title: "Счётчик", bind: "", value: "", digits: 4, unit: "",
    color: "#ff8b5a", decimals: 0, pad: true
  };
  var state = { props: DEFAULTS, live: DEFAULTS, hasScene: false };
  var gotMessage = false;

  var SEG = {
    "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc",
    "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg",
    "-": "g", "_": "d", " ": "", ".": null,
    "A": "abcefg", "B": "cdefg", "C": "adef", "D": "bcdeg", "E": "afged", "F": "afge",
    "G": "afgcd", "H": "bcefg", "I": "bc", "J": "bcd", "K": "abcefg", "L": "def",
    "M": "abcefg", "N": "abceg", "O": "abcdef", "P": "abefg", "Q": "abcdef", "R": "eg",
    "S": "afgcd", "T": "defg", "U": "bcdef", "V": "cdeg", "W": "bcdef", "X": "bcefg",
    "Y": "bcdfg", "Z": "abged", "a": "abcefg", "b": "cdefg", "c": "deg", "d": "bcdeg",
    "e": "afged", "f": "afge", "g": "afgcd", "h": "bcefg", "i": "bc", "j": "bcd",
    "k": "abcefg", "l": "def", "m": "abcefg", "n": "ceg", "o": "cdeg", "p": "abefg",
    "q": "abcdef", "r": "eg", "s": "afgcd", "t": "defg", "u": "bcdef", "v": "cdeg",
    "w": "bcdef", "x": "bcefg", "y": "bcdfg", "z": "abged"
  };
  var SEGS = ["a", "b", "c", "d", "e", "f", "g"];
  var RECTS = {
    a: [20, 10, 60, 14], b: [75, 20, 14, 64], c: [75, 96, 14, 64], d: [20, 156, 60, 14],
    e: [11, 96, 14, 64], f: [11, 20, 14, 64], g: [20, 83, 60, 14]
  };
  var CELL_W = 100, CELL_H = 180, GAP = 18, DOT_W = 44;
  var NS = "http://www.w3.org/2000/svg";

  function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }

  function bindKey(p) {
    var b = p.bind != null ? String(p.bind).trim() : "";
    if (b) return b;
    var t = p.tag != null ? String(p.tag).trim() : "";
    return t;
  }

  function intOf(v, fallback, min, max) {
    var n = parseInt(v, 10);
    if (!isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function rawOf(p, live, hasScene) {
    var key = bindKey(p);
    if (key && has(live, key)) {
      var v = live[key];
      if (v === undefined || v === null || v === "") return undefined;
      if (typeof v === "object") return v.value != null ? v.value : (v.text != null ? v.text : undefined);
      return v;
    }
    if (hasScene) return undefined;
    if (has(p, "value")) return p.value === "" || p.value === null ? undefined : p.value;
    return undefined;
  }

  function padZeros(str, digits) {
    var neg = str.charAt(0) === "-";
    var body = neg ? str.slice(1) : str;
    var count = (body.match(/\d/g) || []).length;
    if (count >= digits) return str;
    return (neg ? "-" : "") + new Array(digits - count + 1).join("0") + body;
  }

  function formatRaw(raw, p) {
    if (raw === undefined) return null;
    var text = String(raw).trim();
    if (!text) return null;
    var decimals = intOf(p.decimals, 0, 0, 6);
    var digits = intOf(p.digits, DEFAULTS.digits, 1, 12);
    var numeric = text.replace(/\s+/g, "").replace(",", ".");
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(numeric)) {
      var n = Number(numeric);
      if (isFinite(n)) {
        var out = decimals > 0 ? n.toFixed(decimals) : String(Math.round(n));
        if (out.indexOf("e") >= 0 || out.indexOf("E") >= 0) out = String(Math.round(n));
        return p.pad === false ? out : padZeros(out, digits);
      }
    }
    var letters = text.toUpperCase();
    if (p.pad === false) return letters;
    while (letters.length < digits) letters = " " + letters;
    return letters;
  }

  function addRect(parent, x, y, w, h, on) {
    var r = document.createElementNS(NS, "rect");
    r.setAttribute("x", x); r.setAttribute("y", y);
    r.setAttribute("width", w); r.setAttribute("height", h);
    r.setAttribute("rx", 7);
    r.setAttribute("class", on ? "seg-on" : "seg-off");
    parent.appendChild(r);
  }

  function draw(text) {
    var stage = document.getElementById("stage");
    if (!stage) return;
    var chars = Array.from(String(text == null ? "" : text));
    if (!chars.length) chars = [" "];
    var items = [];
    var total = 0;
    chars.forEach(function (ch) {
      if (ch === ".") { items.push({ dot: true, w: DOT_W }); total += DOT_W + GAP; }
      else { items.push({ ch: ch, w: CELL_W }); total += CELL_W + GAP; }
    });
    total -= GAP;

    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "seg-svg");
    svg.setAttribute("viewBox", "0 0 " + total + " " + CELL_H);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", String(text == null ? "" : text));
    svg.setAttribute("focusable", "false");
    var x = 0;
    items.forEach(function (item) {
      if (item.dot) {
        var c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", x + 16); c.setAttribute("cy", CELL_H - 14); c.setAttribute("r", 10);
        c.setAttribute("class", "seg-on");
        svg.appendChild(c);
      } else {
        var g = document.createElementNS(NS, "g");
        g.setAttribute("transform", "translate(" + x + ",0)");
        var lit = SEG[item.ch];
        if (lit === undefined) lit = SEG[item.ch.toUpperCase()] || "";
        SEGS.forEach(function (name) {
          var r = RECTS[name];
          addRect(g, r[0], r[1], r[2], r[3], lit.indexOf(name) >= 0);
        });
        svg.appendChild(g);
      }
      x += item.w + GAP;
    });
    stage.textContent = "";
    stage.appendChild(svg);
  }

  function render() {
    var p = state.props;
    var card = document.getElementById("card");
    if (!card) return;
    var digits = intOf(p.digits, DEFAULTS.digits, 1, 12);
    var raw = rawOf(p, state.live, state.hasScene);
    var formatted = formatRaw(raw, p);
    var unknown = formatted === null;
    var text = unknown ? new Array(digits + 1).join("-") : formatted;

    var color = p.color != null && String(p.color) !== "" ? String(p.color) : DEFAULTS.color;
    card.style.setProperty("--seg-color", color);
    card.setAttribute("data-state", unknown ? "unknown" : "live");
    var title = document.getElementById("title");
    if (title) title.textContent = p.title != null ? String(p.title) : DEFAULTS.title;
    var unit = document.getElementById("unit");
    if (unit) unit.textContent = p.unit != null ? String(p.unit) : "";
    draw(text);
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
