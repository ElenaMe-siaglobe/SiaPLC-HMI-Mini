/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
(function () {
  var BAD = /(авар|неисправ|ошибк|сбой|заблокир|перегрев|стоп)/i;
  var WARN = /(продувк|нагрев|выход на|стерилизация|выдержк|осталось|вниман)/i;
  var OK = /(завершен|готово|выполнена|норма)/i;
  var READY = /(готов к пуску|готов)/i;

  function isOff(value) {
    if (value == null) {
      return false;
    }

    var text = String(value).toLowerCase();
    return text === "0" || text === "false" || text === "no" || text === "off";
  }

  function autoTone(text) {
    var value = String(text || "");
    if (BAD.test(value)) { return "bad"; }
    if (WARN.test(value)) { return "warn"; }
    if (OK.test(value)) { return "ok"; }
    if (READY.test(value)) { return "ready"; }
    return "idle";
  }

  function toneOf(demo) {
    var tone = String(demo.tone || "").toLowerCase();
    if (!tone || tone === "auto") {
      return autoTone(demo.text);
    }

    return tone;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderText(text) {
    var parts = String(text == null ? "" : text).split("·");
    var html = "";

    parts.forEach(function (part, index) {
      var value = part.replace(/^\s+|\s+$/g, "");
      if (!value) {
        return;
      }

      if (html) {
        html += '<span class="sep">·</span>';
      }

      html += index === 0
        ? "<b>" + escapeHtml(value) + "</b>"
        : escapeHtml(value);
    });

    return html;
  }

  function applyChrome(demo, query) {
    var card = document.querySelector(".status-card");
    var cardOn = demo.card !== false;
    var backgroundOn = demo.background !== false;

    if (query.get("card") != null) {
      cardOn = !isOff(query.get("card"));
    }
    var bg = query.get("background");
    if (bg == null) { bg = query.get("bg"); }
    if (bg != null) {
      backgroundOn = !isOff(bg);
    }
    if (isOff(query.get("chrome"))) {
      cardOn = false;
      backgroundOn = false;
    }

    if (card) { card.classList.toggle("no-card", !cardOn); }
    document.body.classList.toggle("no-background", !backgroundOn);
  }

  function applyQuery(demo, query) {
    if (query.get("text") != null) { demo.text = query.get("text"); }
    if (query.get("tone") != null) { demo.tone = query.get("tone"); }
    if (query.get("dot") != null) { demo.dot = !isOff(query.get("dot")); }
    if (query.get("align") != null) { demo.align = query.get("align"); }
    if (query.get("wrap") != null) { demo.wrap = !isOff(query.get("wrap")); }
  }

  function apply(demo, query) {
    var card = document.querySelector(".status-card");
    var dot = document.getElementById("dot");
    var text = document.getElementById("text");
    var tone = toneOf(demo);
    var align = String(demo.align || "left").toLowerCase();

    if (text) {
      text.innerHTML = renderText(demo.text || "Нет состояния");
      text.classList.toggle("wrap", demo.wrap === true);
    }
    if (dot) {
      dot.classList.toggle("hidden", demo.dot === false);
    }

    if (card) {
      card.classList.remove("tone-idle", "tone-ready", "tone-warn", "tone-ok", "tone-bad");
      card.classList.add("tone-" + tone);
      card.classList.remove("align-center", "align-right");
      if (align === "center") { card.classList.add("align-center"); }
      if (align === "right") { card.classList.add("align-right"); }
    }

    applyChrome(demo, query);
  }

  function run() {
    var demo = {
      type: "status_line",
      text: "Готов к пуску · Стандарт 121/40 · 121 °C · 40 мин",
      tone: "auto",
      dot: true,
      align: "left",
      wrap: false,
      card: true,
      background: true
    };
    var query = new URLSearchParams(window.location.search || "");
    applyQuery(demo, query);

    window.addEventListener("message", function (event) {
      var message = event.data;
      if (!message || message.source !== "sia-scene" || message.type !== "values") { return; }
      var values = message.values || {};
      demo.__live = demo.__live || {};
      Object.keys(values).forEach(function (key) {
        demo[key] = values[key];
        demo.__live[key] = values[key];
      });
      apply(demo, query);
    });

    fetch("widget.json", { cache: "no-store" })
      .then(function (response) { return response.json(); })
      .then(function (widget) {
        if (widget && widget.demo) {
          demo.text = widget.demo.text != null ? widget.demo.text : demo.text;
          demo.tone = widget.demo.tone != null ? widget.demo.tone : demo.tone;
          demo.dot = widget.demo.dot !== false;
          demo.align = widget.demo.align || demo.align;
          demo.wrap = widget.demo.wrap === true;
          demo.card = widget.demo.card !== false;
          demo.background = widget.demo.background !== false;
        }
        if (demo.__live) {
          Object.keys(demo.__live).forEach(function (key) { demo[key] = demo.__live[key]; });
        }
        applyQuery(demo, query);
        apply(demo, query);
      })
      .catch(function () {
        if (demo.__live) {
          Object.keys(demo.__live).forEach(function (key) { demo[key] = demo.__live[key]; });
        }
        applyQuery(demo, query);
        apply(demo, query);
      });
  }

  if (document.readyState !== "loading") {
    run();
  } else {
    document.addEventListener("DOMContentLoaded", run);
  }
})();
