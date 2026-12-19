/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
(function () {
  function isOff(value) {
    if (value == null) {
      return false;
    }

    var text = String(value).toLowerCase();
    return text === "0" || text === "false" || text === "no" || text === "off";
  }

  function format(value, decimals) {
    var number = Number(value);
    if (isNaN(number)) {
      return String(value == null ? "" : value);
    }

    return number.toFixed(decimals == null ? 0 : decimals).replace(".", ",");
  }

  function applyChrome(demo, query) {
    var card = document.querySelector(".target-card");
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
    if (query.get("unit") != null) { demo.unit = query.get("unit"); }
  }

  function apply(demo, query) {
    var label = document.getElementById("label");
    var value = document.getElementById("value");
    var unit = document.getElementById("unit");
    if (label) { label.textContent = demo.label || "Цель"; }
    if (value) { value.textContent = format(demo.value, demo.decimals); }
    if (unit) { unit.textContent = demo.unit == null ? "°C" : demo.unit; }
    applyChrome(demo, query);
  }

  function run() {
    var demo = {
      type: "target_value",
      label: "Цель",
      value: 121,
      unit: "°C",
      decimals: 0,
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
          demo.unit = widget.demo.unit != null ? widget.demo.unit : demo.unit;
          demo.decimals = widget.demo.decimals != null ? widget.demo.decimals : demo.decimals;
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
