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

  function toneFor(id, value) {
    if (id === "mode") { return /STA|AP/i.test(String(value)) ? "ok" : "muted"; }
    if (id === "rssi") {
      var number = Number(String(value).replace(",", "."));
      if (isNaN(number)) { return "muted"; }
      return number > -67 ? "ok" : number > -78 ? "warn" : "bad";
    }
    return "muted";
  }

  function readRows(demo) {
    return Array.isArray(demo.rows) ? demo.rows : [];
  }

  function renderRows(rows) {
    return rows.map(function (row) {
      var tone = row.tone || toneFor(row.id, row.value);
      return '<div class="wifi-row">' +
        '<span class="wifi-label">' + escapeHtml(row.label) + "</span>" +
        '<span class="wifi-value ' + tone + '">' + escapeHtml(row.value) + "</span>" +
        "</div>";
    }).join("");
  }

  function applyChrome(demo, query) {
    var card = document.querySelector(".wifi-card");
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
  }

  function apply(demo, query) {
    var title = document.getElementById("title");
    var note = document.getElementById("note");
    var host = document.getElementById("rows");

    if (title) { title.textContent = demo.title || "WiFi"; }
    if (note) { note.textContent = demo.note || ""; }
    if (host) { host.innerHTML = renderRows(readRows(demo)); }

    applyChrome(demo, query);
  }

  function run() {
    var demo = {
      type: "hmi_wifi",
      title: "WiFi",
      note: "STA · DHCP",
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
      readRows(demo).forEach(function (row) {
        if (Object.prototype.hasOwnProperty.call(values, row.id)) {
          row.value = values[row.id];
          row.tone = toneFor(row.id, row.value);
        }
      });
      apply(demo, query);
    });

    fetch("widget.json", { cache: "no-store" })
      .then(function (response) { return response.json(); })
      .then(function (widget) {
        if (widget && widget.demo) {
          demo.title = widget.demo.title || demo.title;
          demo.note = widget.demo.note != null ? widget.demo.note : demo.note;
          demo.rows = widget.demo.rows != null ? widget.demo.rows : demo.rows;
          demo.card = widget.demo.card !== false;
          demo.background = widget.demo.background !== false;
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
