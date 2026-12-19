/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
(function () {
  var TONES = { ok: "ok", warn: "warn", bad: "bad", muted: "muted" };

  function isOff(value) {
    if (value == null) {
      return false;
    }

    var text = String(value).toLowerCase();
    return text === "0" || text === "false" || text === "no" || text === "off";
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function readRows(demo) {
    if (Array.isArray(demo.rows)) {
      return demo.rows;
    }

    if (typeof demo.rows === "string" && demo.rows.trim()) {
      try {
        var parsed = JSON.parse(demo.rows);
        return Array.isArray(parsed) ? parsed : [];
      } catch (error) {
        return [];
      }
    }

    return [];
  }

  function renderRows(rows) {
    return rows.map(function (row) {
      var tone = TONES[String(row.tone || "").toLowerCase()] || "muted";
      return "<tr>" +
        "<td>" + escapeHtml(row.label) + "</td>" +
        '<td class="value">' + escapeHtml(row.value) + "</td>" +
        "<td>" + escapeHtml(row.norm) + "</td>" +
        '<td class="status ' + tone + '">' + escapeHtml(row.status) + "</td>" +
        "</tr>";
    }).join("");
  }

  function applyChrome(demo, query) {
    var card = document.querySelector(".params-card");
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
    if (query.get("title") != null) { demo.title = query.get("title"); }
    if (query.get("source") != null) { demo.source = query.get("source"); }
    if (query.get("rows") != null) { demo.rows = query.get("rows"); }
  }

  function apply(demo, query) {
    var title = document.getElementById("title");
    var source = document.getElementById("source");
    var body = document.getElementById("rows");
    var rows = readRows(demo);

    if (title) { title.textContent = demo.title || "Параметры"; }
    if (source) { source.textContent = demo.source || ""; }
    if (body) { body.innerHTML = renderRows(rows); }

    applyChrome(demo, query);
  }

  function run() {
    var demo = {
      type: "hmi_params",
      title: "Параметры",
      source: "IR · live",
      card: true,
      background: true,
      rows: []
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
          demo.title = widget.demo.title || demo.title;
          demo.source = widget.demo.source != null ? widget.demo.source : demo.source;
          demo.rows = widget.demo.rows != null ? widget.demo.rows : demo.rows;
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
