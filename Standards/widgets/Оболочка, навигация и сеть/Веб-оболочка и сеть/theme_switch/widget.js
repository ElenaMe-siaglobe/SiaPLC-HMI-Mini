/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* Системный переключатель темы пульта. Это только визуальный выбор:
   сообщение type:"theme" обрабатывает страница панели, на плату команд
   режима не уходит. Резервные цвета — на случай открытия файла отдельно. */
(function () {
  "use strict";
  var isEmbedded = !!(window.__siaEmbedded || window.parent !== window);
  var THEMES = [
    { id: "luma-1", label: "LUMA-1", bg: "#FFF8EE", accent: "#FF8A3D", border: "#E6CFA8" },
    { id: "vectra-9", label: "VECTRA-9", bg: "#070B12", accent: "#00E5FF", border: "#2A3B52" },
    { id: "kiber-7", label: "KIBER-7", bg: "#F4F7FB", accent: "#2F80ED", border: "#B9CCE4" },
    { id: "qubit-11", label: "QUBIT-11", bg: "#0B1627", accent: "#2F7BFF", border: "#2A4568" }
  ];
  var demo = { title: "Тема оформления", theme: "qubit-11" };
  var ready = false;
  var stateReceived = false;
  var gridBuilt = false;

  function known(id) {
    return THEMES.some(function (theme) { return theme.id === id; });
  }

  function makeGrid() {
    if (gridBuilt) return;
    gridBuilt = true;
    var grid = document.getElementById("theme-grid");
    if (!grid) return;
    THEMES.forEach(function (theme) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "theme-option";
      button.setAttribute("data-theme", theme.id);
      button.setAttribute("aria-pressed", "false");
      button.title = "Тема " + theme.label;
      var swatch = document.createElement("span");
      swatch.className = "theme-swatch";
      swatch.style.setProperty("--swatch-bg", theme.bg);
      swatch.style.setProperty("--swatch-accent", theme.accent);
      swatch.style.setProperty("--swatch-border", theme.border);
      var label = document.createElement("span");
      label.className = "theme-label";
      label.textContent = theme.label;
      button.appendChild(swatch);
      button.appendChild(label);
      button.addEventListener("click", function () {
        if (!known(theme.id)) return;
        demo.theme = theme.id;
        apply();
        try {
          window.parent.postMessage({ source: "sia-widget", type: "theme", theme: theme.id }, "*");
        } catch (e) {}
      });
      grid.appendChild(button);
    });
  }

  function apply() {
    makeGrid();
    var card = document.getElementById("card");
    var title = document.getElementById("theme-title");
    var current = document.getElementById("theme-current");
    // Встроенный переключатель не показываем до первого пакета от пульта:
    // QUBIT-11 в demo — только запасное значение для отдельного открытия файла,
    // а не реальный выбор оператора.
    if (card) card.style.visibility = (!isEmbedded || stateReceived) ? "visible" : "hidden";
    if (title) title.textContent = demo.title == null ? "" : String(demo.title);
    if (title && !title.textContent) title.style.display = "none";
    if (title && title.textContent) title.style.display = "";
    var id = known(demo.theme) ? demo.theme : "";
    var meta = THEMES.filter(function (theme) { return theme.id === id; })[0];
    if (current) current.textContent = meta ? "выбрана" : "";
    Array.prototype.forEach.call(document.querySelectorAll(".theme-option"), function (button) {
      var selected = button.getAttribute("data-theme") === id;
      button.setAttribute("aria-pressed", selected ? "true" : "false");
    });
  }

  function start() {
    if (isEmbedded) {
      var card = document.getElementById("card");
      if (card) card.style.visibility = "hidden";
      window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*");
    } else {
      ready = true;
    }
    window.addEventListener("message", function (event) {
      var message = event.data;
      if (!message || message.source !== "sia-scene" || message.type !== "values") return;
      var values = message.values || {};
      Object.keys(values).forEach(function (key) {
        if (key === "themes" || key === "themeAppearance" || key === "scene") return;
        demo[key] = values[key];
      });
      if (Object.prototype.hasOwnProperty.call(values, "theme")) { stateReceived = true; }
      ready = true;
      apply();
    });
    apply();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
