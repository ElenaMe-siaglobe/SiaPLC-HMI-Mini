/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
(function () {
  function isOff(value) {
    if (value == null) {
      return false;
    }

    var text = String(value).toLowerCase();
    return text === "0" || text === "false" || text === "no" || text === "off";
  }

  function clampPercent(value) {
    var number = Number(String(value == null ? 0 : value).replace(",", "."));
    if (isNaN(number)) {
      number = 0;
    }
    return Math.max(0, Math.min(100, number));
  }

  function applyChrome(demo, query) {
    var card = document.querySelector(".program-card");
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
    if (query.get("label") != null) { demo.label = query.get("label"); }
    if (query.get("value") != null) { demo.value = query.get("value"); }
    if (query.get("showBar") != null) { demo.showBar = !isOff(query.get("showBar")); }
  }

  function apply(demo, query) {
    var label = document.getElementById("label");
    var value = document.getElementById("value");
    var track = document.getElementById("track");
    var fill = document.getElementById("fill");
    var percent = clampPercent(demo.value);

    if (label) { label.textContent = demo.label || "Программа"; }
    if (value) { value.textContent = Math.round(percent) + "%"; }
    if (track) { track.classList.toggle("hidden", demo.showBar === false); }
    if (fill) { fill.style.width = percent + "%"; }
    applyChrome(demo, query);
  }

  function run() {
    var demo = {
      type: "program_progress",
      label: "P3 · Стандарт 121/40",
      value: 0,
      showBar: true,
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
          demo.label = widget.demo.label || demo.label;
          demo.value = widget.demo.value != null ? widget.demo.value : demo.value;
          demo.showBar = widget.demo.showBar !== false;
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
