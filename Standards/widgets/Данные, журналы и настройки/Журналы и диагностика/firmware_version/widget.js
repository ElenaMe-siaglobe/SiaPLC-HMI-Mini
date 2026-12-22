/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaPLC-HMI-Mini · стандартный виджет «Версия прошивки».
   Фактические данные приходят из /api/state контроллера:
   firmwareVersion, firmwareBuildDate, firmwareBuildTime.
   Их значения получены из версии сборки и макросов компилятора __DATE__/__TIME__. */
(function () {
  "use strict";
  var demo = {
    title: "Версия прошивки",
    firmwareVersion: "0.5.410",
    firmwareBuildDate: "Dec 22 2026",
    firmwareBuildTime: "14:30:00"
  };
  var MONTHS = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };

  function formatDate(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s) return "";
    var compilerDate = /^([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})$/.exec(s);
    if (compilerDate && MONTHS[compilerDate[1]]) {
      return ("0" + compilerDate[2]).slice(-2) + "." + MONTHS[compilerDate[1]] + "." + compilerDate[3];
    }
    var iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (iso) return iso[3] + "." + iso[2] + "." + iso[1];
    return s;
  }

  function formatTime(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s) return "";
    var time = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(s);
    if (!time) return s;
    return ("0" + time[1]).slice(-2) + ":" + time[2] + (time[3] == null ? "" : ":" + time[3]);
  }

  function apply(values) {
    var title = document.getElementById("title");
    var version = document.getElementById("version");
    var date = document.getElementById("date");
    var time = document.getElementById("time");
    var dot = document.getElementById("dot");
    if (title) title.textContent = values.title == null ? "" : String(values.title);
    var firmware = String(values.firmwareVersion == null ? "" : values.firmwareVersion).trim();
    var builtDate = formatDate(values.firmwareBuildDate);
    var builtTime = formatTime(values.firmwareBuildTime);
    if (version) version.textContent = firmware || "—";
    if (date) date.textContent = builtDate || "—";
    if (time) time.textContent = builtTime;
    if (dot) dot.hidden = !(builtDate && builtTime);
  }

  function run() {
    var query = new URLSearchParams(window.location.search || "");
    if (query.get("title") != null) demo.title = query.get("title");
    apply(demo);
    window.addEventListener("message", function (event) {
      var message = event.data;
      if (!message || message.source !== "sia-scene" || message.type !== "values") return;
      var values = message.values || {};
      Object.keys(values).forEach(function (key) {
        if (key === "scene") return;
        var value = values[key];
        if (value === null || typeof value !== "object") demo[key] = value;
      });
      // Резерв на случай, если данные придут внутри общего снимка scene.
      var scene = values.scene && typeof values.scene === "object" ? values.scene : null;
      if (scene) {
        var firmware = scene.firmware && typeof scene.firmware === "object" ? scene.firmware : scene;
        ["firmwareVersion", "firmwareBuildDate", "firmwareBuildTime"].forEach(function (key) {
          if (firmware[key] != null) demo[key] = firmware[key];
        });
      }
      apply(demo);
    });
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (_) {}
  }

  if (document.readyState !== "loading") run(); else document.addEventListener("DOMContentLoaded", run);
})();
