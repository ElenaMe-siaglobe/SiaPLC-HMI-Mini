/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* Матрица ячеек — реальное значение из live-значения (props.bind / legacy props.tag):
   массив bool → ячейки напрямую; число/строка → текст шрифтом 5×7 по ячейкам (бегущая строка, если не влезает).
   Без случайных значений; таймер только для детерминированной прокрутки длинного текста. */
(function () {
  "use strict";

  var EMBEDDED = !!(window.__siaEmbedded || window.parent !== window);
  var DEFAULTS = {
    title: "Матрица", bind: "", value: "", cols: 8, rows: 8,
    colorOn: "#7ee0a1", colorOff: "#18233d", scroll: true, speed: 180
  };
  var state = { props: DEFAULTS, live: DEFAULTS, hasScene: false };
  var gotMessage = false;

  /* Шрифт 5×7 (строки сверху вниз, 1 — включённая точка). */
  var FONT = {
    "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
    "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
    ":": ["00000", "00000", "00100", "00000", "00100", "00000", "00000"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    ".": ["00000", "00000", "00000", "00000", "00000", "00000", "00100"],
    " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
    "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
    "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    "а": ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
    "б": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
    "в": ["00000", "00000", "11110", "10001", "11110", "10001", "11110"],
    "г": ["00000", "00000", "11111", "10000", "10000", "10000", "10000"],
    "д": ["00000", "01110", "01010", "01010", "01010", "11111", "10001"],
    "е": ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
    "ё": ["01010", "00000", "01110", "10001", "11111", "10000", "01110"],
    "ж": ["00000", "00000", "10101", "10101", "11111", "10101", "10101"],
    "з": ["00000", "00000", "01110", "10001", "00110", "10001", "01110"],
    "и": ["00000", "00000", "10001", "10011", "10101", "11001", "10001"],
    "й": ["01110", "00000", "10001", "10011", "10101", "11001", "10001"],
    "к": ["00000", "00000", "10001", "10010", "11100", "10010", "10001"],
    "л": ["00000", "00000", "00111", "01001", "01001", "01001", "10001"],
    "м": ["00000", "00000", "10001", "11011", "10101", "10001", "10001"],
    "н": ["00000", "00000", "10001", "10001", "11111", "10001", "10001"],
    "о": ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
    "п": ["00000", "00000", "11111", "10001", "10001", "10001", "10001"],
    "р": ["00000", "00000", "11110", "10001", "11110", "10000", "10000"],
    "с": ["00000", "00000", "01110", "10001", "10000", "10001", "01110"],
    "т": ["00000", "00000", "11111", "00100", "00100", "00100", "00100"],
    "у": ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
    "ф": ["00000", "00100", "01110", "10101", "01110", "00100", "00100"],
    "х": ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
    "ц": ["00000", "10010", "10010", "10010", "10010", "11111", "00001"],
    "ч": ["00000", "00000", "10001", "10001", "01111", "00001", "00001"],
    "ш": ["00000", "00000", "10101", "10101", "10101", "10101", "11111"],
    "щ": ["00000", "10101", "10101", "10101", "10101", "11111", "00001"],
    "ъ": ["00000", "11000", "01000", "01110", "01001", "01001", "01110"],
    "ы": ["00000", "10001", "10001", "10001", "11001", "10101", "11001"],
    "ь": ["00000", "00000", "10000", "10000", "11110", "10001", "11110"],
    "э": ["00000", "00000", "01110", "10001", "01111", "10001", "01110"],
    "ю": ["00000", "00000", "10010", "10101", "10101", "10101", "10010"],
    "я": ["00000", "00000", "01111", "10001", "01111", "00101", "01001"]
  };

  var cells = [];
  var gridShape = "";
  var timer = null;
  var scrollPos = 0;
  var lastKey = "";
  var scrollCols = [];
  var scrollRows = 8, scrollColsN = 8, scrollTop = 0;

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

  function truthy(v) {
    if (v === true || v === 1) return true;
    if (v === false || v === 0 || v == null) return false;
    var s = String(v).trim().toLowerCase();
    return s === "1" || s === "true" || s === "on" || s === "yes" || s === "вкл";
  }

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
      try { return JSON.stringify(v); } catch (e) { return ""; }
    }
    return String(v);
  }

  function rawOf(p, live, hasScene) {
    var key = bindKey(p);
    if (key && has(live, key)) {
      var v = live[key];
      if (v === undefined || v === null || v === "") return undefined;
      return v;
    }
    if (hasScene) return undefined;
    if (has(p, "value")) return p.value === "" || p.value === null ? undefined : p.value;
    return undefined;
  }

  function ensureGrid(cols, rows) {
    var sig = cols + "x" + rows;
    if (sig === gridShape) return;
    gridShape = sig;
    var grid = document.getElementById("grid");
    if (!grid) return;
    grid.style.setProperty("--cols", String(cols));
    grid.style.setProperty("--rows", String(rows));
    grid.textContent = "";
    cells = [];
    for (var i = 0; i < cols * rows; i++) {
      var c = document.createElement("span");
      c.className = "mx-cell";
      grid.appendChild(c);
      cells.push(c);
    }
  }

  function stopTimer() {
    if (timer !== null) { clearInterval(timer); timer = null; }
  }

  function glyph(ch) {
    if (Object.prototype.hasOwnProperty.call(FONT, ch)) return FONT[ch];
    var up = ch.toUpperCase();
    if (Object.prototype.hasOwnProperty.call(FONT, up)) return FONT[up];
    var lo = ch.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(FONT, lo)) return FONT[lo];
    return FONT[" "];
  }

  function textColumns(text) {
    var cols = [];
    var chars = Array.from(text);
    chars.forEach(function (ch, index) {
      var g = glyph(ch);
      for (var c = 0; c < 5; c++) {
        var col = [];
        for (var r = 0; r < 7; r++) col.push(g[r].charAt(c) === "1");
        cols.push(col);
      }
      if (index < chars.length - 1) cols.push([false, false, false, false, false, false, false]);
    });
    return cols;
  }

  function paintDirect(bits, cols, rows) {
    for (var i = 0; i < cells.length; i++) {
      cells[i].classList.toggle("on", i < bits.length && bits[i] === true);
    }
  }

  /* shift — номер столбца сетки, в котором начинается нулевой столбец Bitmap. */
  function paintWindow(shift) {
    var cols = scrollColsN, rows = scrollRows, top = scrollTop;
    var total = scrollCols.length;
    for (var r = 0; r < rows; r++) {
      var sy = r - top;
      for (var c = 0; c < cols; c++) {
        var idx = c - shift;
        var lit = sy >= 0 && sy < 7 && idx >= 0 && idx < total && scrollCols[idx][sy] === true;
        cells[r * cols + c].classList.toggle("on", lit);
      }
    }
  }

  function tick() {
    if (!scrollCols.length || !cells.length) return;
    scrollPos++;
    if (scrollPos >= scrollCols.length + scrollColsN) scrollPos = 0;
    paintWindow(-scrollPos);
  }

  function render() {
    var p = state.props;
    var card = document.getElementById("card");
    if (!card) return;
    var cols = intOf(p.cols, DEFAULTS.cols, 2, 32);
    var rows = intOf(p.rows, DEFAULTS.rows, 2, 32);
    var raw = rawOf(p, state.live, state.hasScene);

    var title = document.getElementById("title");
    if (title) title.textContent = p.title != null && String(p.title) !== "" ? String(p.title) : DEFAULTS.title;
    card.style.setProperty("--on", p.colorOn != null && String(p.colorOn) !== "" ? String(p.colorOn) : DEFAULTS.colorOn);
    card.style.setProperty("--off", p.colorOff != null && String(p.colorOff) !== "" ? String(p.colorOff) : DEFAULTS.colorOff);

    var isArray = Array.isArray(raw);
    var key = cols + "x" + rows + "|" + (isArray ? "A" + JSON.stringify(raw) : "T" + display(raw)) +
      "|" + (p.scroll === false ? "0" : "1") + "|" + intOf(p.speed, DEFAULTS.speed, 50, 5000);
    if (key === lastKey) return;
    lastKey = key;
    stopTimer();
    ensureGrid(cols, rows);

    var known;
    if (isArray) {
      known = raw.length > 0;
      var bits = raw.slice(0, cols * rows).map(truthy);
      paintDirect(bits, cols, rows);
      card.setAttribute("data-state", known ? "live" : "unknown");
      return;
    }

    var text = display(raw);
    if (!text) {
      paintDirect([], cols, rows);
      card.setAttribute("data-state", "unknown");
      return;
    }

    var bitmap = textColumns(text);
    var top = Math.max(0, Math.floor((rows - 7) / 2));
    scrollCols = bitmap;
    scrollColsN = cols;
    scrollRows = rows;
    scrollTop = top;
    card.setAttribute("data-state", "live");

    if (bitmap.length <= cols) {
      paintWindow(Math.floor((cols - bitmap.length) / 2));
      return;
    }
    var reduce = false;
    try { reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    scrollPos = 0;
    paintWindow(0);
    if (p.scroll === false || reduce) return;
    var speed = intOf(p.speed, DEFAULTS.speed, 50, 5000);
    timer = setInterval(tick, speed);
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
    window.addEventListener("pagehide", stopTimer);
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
