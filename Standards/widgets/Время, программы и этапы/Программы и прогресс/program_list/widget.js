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

  function readItems(demo) {
    if (Array.isArray(demo.items)) {
      return demo.items;
    }

    if (typeof demo.items === "string" && demo.items.trim()) {
      try {
        var parsed = JSON.parse(demo.items);
        return Array.isArray(parsed) ? parsed : [];
      } catch (error) {
        return [];
      }
    }

    return [];
  }

  function renderItems(items, active) {
    var current = String(active == null ? "" : active);
    return items.map(function (item) {
      var isActive = String(item.id) === current;
      return '<li class="program-row' + (isActive ? " active" : "") +
        '" data-id="' + escapeHtml(item.id) + '">' +
        '<span class="program-no">' + escapeHtml(item.no) + "</span>" +
        '<span class="program-name">' + escapeHtml(item.name) + "</span>" +
        '<span class="program-meta">' + escapeHtml(item.temperature) + " · " +
        escapeHtml(item.duration) + "</span>" +
        "</li>";
    }).join("");
  }

  function applyChrome(demo, query) {
    var card = document.querySelector(".programs-card");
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
    if (query.get("active") != null) { demo.active = query.get("active"); }
  }

  function apply(demo, query) {
    var title = document.getElementById("title");
    var note = document.getElementById("note");
    var list = document.getElementById("list");
    var items = readItems(demo);

    if (title) { title.textContent = demo.title || "Программы"; }
    if (note) { note.textContent = demo.note || ""; }
    if (list) { list.innerHTML = renderItems(items, demo.active); }

    applyChrome(demo, query);
  }

  function bindClicks(demo) {
    var list = document.getElementById("list");
    if (!list) { return; }

    list.addEventListener("click", function (event) {
      var row = event.target && event.target.closest ? event.target.closest(".program-row") : null;
      if (!row) { return; }

      var items = readItems(demo);
      var id = row.getAttribute("data-id");
      var found = null;
      items.forEach(function (item) { if (String(item.id) === id) { found = item; } });

      var payload = {
        source: "sia-widget",
        type: "program",
        id: id,
        name: found ? found.name : ""
      };

      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage(payload, "*");
        }
      } catch (error) {
        /* родитель недоступен — просто подсветим выбор */
      }

      items.forEach(function (item) {
        var node = list.querySelector('.program-row[data-id="' + item.id + '"]');
        if (node) { node.classList.toggle("active", String(item.id) === id); }
      });
    });
  }

  function run() {
    var demo = {
      type: "program_list",
      title: "Программы",
      note: "10 программ",
      active: "p3",
      card: true,
      background: true,
      items: []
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

    bindClicks(demo);

    fetch("widget.json", { cache: "no-store" })
      .then(function (response) { return response.json(); })
      .then(function (widget) {
        if (widget && widget.demo) {
          demo.title = widget.demo.title || demo.title;
          demo.note = widget.demo.note != null ? widget.demo.note : demo.note;
          demo.active = widget.demo.active != null ? widget.demo.active : demo.active;
          demo.items = widget.demo.items != null ? widget.demo.items : demo.items;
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
