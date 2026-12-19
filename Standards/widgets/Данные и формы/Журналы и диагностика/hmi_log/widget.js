/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
(function () {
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

  function readEntries(demo) {
    if (Array.isArray(demo.entries)) {
      return demo.entries;
    }

    if (typeof demo.entries === "string" && demo.entries.trim()) {
      try {
        var parsed = JSON.parse(demo.entries);
        return Array.isArray(parsed) ? parsed : [];
      } catch (error) {
        return [];
      }
    }

    return [];
  }

  function levelOf(entry) {
    var level = String(entry.level || "info").toLowerCase();
    if (level === "warn" || level === "warning") { return "warn"; }
    if (level === "error" || level === "bad" || level === "fault") { return "error"; }
    return "info";
  }

  function renderEntries(entries, limit) {
    var shown = entries.slice(0, Math.max(1, limit || 6));
    return shown.map(function (entry) {
      var level = levelOf(entry);
      return '<li class="log-row ' + level + '">' +
        '<span class="log-time">' + escapeHtml(entry.time) + "</span>" +
        '<span class="log-level">' + escapeHtml(level) + "</span>" +
        '<span class="log-text">' + escapeHtml(entry.text) + "</span>" +
        "</li>";
    }).join("");
  }

  function applyChrome(demo, query) {
    var card = document.querySelector(".log-card");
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
    if (query.get("note") != null) { demo.note = query.get("note"); }
    if (query.get("limit") != null) { demo.limit = parseInt(query.get("limit"), 10) || demo.limit; }
    if (query.get("entries") != null) { demo.entries = query.get("entries"); }
  }

  function apply(demo, query) {
    var title = document.getElementById("title");
    var note = document.getElementById("note");
    var list = document.getElementById("entries");
    var entries = readEntries(demo);

    if (title) { title.textContent = demo.title || "Журнал"; }
    if (note) { note.textContent = demo.note || ""; }
    if (list) { list.innerHTML = renderEntries(entries, demo.limit); }

    applyChrome(demo, query);
  }

  function run() {
    var demo = {
      type: "hmi_log",
      title: "Журнал",
      note: "последние 6",
      limit: 6,
      card: true,
      background: true,
      entries: []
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
          demo.note = widget.demo.note != null ? widget.demo.note : demo.note;
          demo.limit = widget.demo.limit != null ? widget.demo.limit : demo.limit;
          demo.entries = widget.demo.entries != null ? widget.demo.entries : demo.entries;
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
