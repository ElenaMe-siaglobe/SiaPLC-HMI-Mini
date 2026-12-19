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

  function readGroups(demo) {
    return Array.isArray(demo.groups) ? demo.groups : [];
  }

  function renderGroups(groups) {
    return groups.map(function (group) {
      var fields = (Array.isArray(group.fields) ? group.fields : []).map(function (field) {
        return '<div class="settings-field">' +
          '<label for="f-' + escapeHtml(field.id) + '">' + escapeHtml(field.label) + "</label>" +
          '<input id="f-' + escapeHtml(field.id) + '" data-setting="' + escapeHtml(field.id) +
          '" type="text" inputmode="decimal" value="' + escapeHtml(field.value) + '" autocomplete="off">' +
          '<span class="settings-unit">' + escapeHtml(field.unit || "") + "</span>" +
          "</div>";
      }).join("");

      return '<div class="settings-group">' +
        '<div class="settings-group-title">' + escapeHtml(group.title || "") + "</div>" +
        fields + "</div>";
    }).join("");
  }

  function applyChrome(demo, query) {
    var card = document.querySelector(".settings-card");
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
    var host = document.getElementById("groups");

    if (title) { title.textContent = demo.title || "Настройки"; }
    if (note) { note.textContent = demo.note || ""; }
    if (host) { host.innerHTML = renderGroups(readGroups(demo)); }

    applyChrome(demo, query);
  }

  function status(text, tone) {
    var node = document.getElementById("status");
    if (!node) { return; }
    node.textContent = text || "";
    node.className = "settings-status " + (tone || "");
  }

  function collect() {
    var values = {};
    var inputs = document.querySelectorAll("[data-setting]");
    for (var i = 0; i < inputs.length; i++) {
      var id = inputs[i].getAttribute("data-setting");
      var raw = String(inputs[i].value || "").replace(",", ".").trim();
      var number = Number(raw);
      if (raw === "" || isNaN(number)) { continue; }
      values[id] = number;
    }
    return values;
  }

  function bindSave() {
    var button = document.getElementById("save");
    if (!button) { return; }

    button.addEventListener("click", function () {
      var values = collect();
      if (!Object.keys(values).length) {
        status("Нет значений для сохранения", "bad");
        return;
      }

      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({
            source: "sia-widget",
            type: "settings",
            values: values
          }, "*");
        }
        status("Отправлено…", "");
      } catch (error) {
        status("Не удалось отправить", "bad");
      }
    });
  }

  function run() {
    var demo = {
      type: "hmi_settings",
      title: "Настройки",
      note: "сохраняются в HMI",
      card: true,
      background: true,
      groups: []
    };
    var query = new URLSearchParams(window.location.search || "");
    applyQuery(demo, query);

    window.addEventListener("message", function (event) {
      var message = event.data;
      if (!message || message.source !== "sia-scene" || message.type !== "values") { return; }
      var values = message.values || {};
      var settings = values.settings;

      if (settings && typeof settings === "object") {
        readGroups(demo).forEach(function (group) {
          (group.fields || []).forEach(function (field) {
            if (!Object.prototype.hasOwnProperty.call(settings, field.id)) { return; }
            field.value = settings[field.id];
            var input = document.querySelector('[data-setting="' + field.id + '"]');
            if (input && document.activeElement !== input) {
              input.value = settings[field.id];
            }
          });
        });
      }

      if (typeof message.result === "string") {
        status(message.result, message.ok === false ? "bad" : "ok");
      }
    });

    bindSave();

    fetch("widget.json", { cache: "no-store" })
      .then(function (response) { return response.json(); })
      .then(function (widget) {
        if (widget && widget.demo) {
          demo.title = widget.demo.title || demo.title;
          demo.note = widget.demo.note != null ? widget.demo.note : demo.note;
          demo.groups = widget.demo.groups != null ? widget.demo.groups : demo.groups;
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
