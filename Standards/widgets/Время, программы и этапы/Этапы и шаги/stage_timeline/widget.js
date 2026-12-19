/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
(function () {
  function isOff(value) {
    if (value == null) {
      return false;
    }

    var text = String(value).toLowerCase();
    return text === "0" || text === "false" || text === "no" || text === "off";
  }

  function splitList(value) {
    return String(value == null ? "" : value)
      .split(/[|,]/)
      .map(function (part) { return part.replace(/^\s+|\s+$/g, ""); })
      .filter(function (part) { return part.length > 0; });
  }

  function currentIndex(stages, ids, current) {
    var value = String(current == null ? "" : current).replace(/^\s+|\s+$/g, "");
    if (!value) {
      return -1;
    }

    if (/^\d+$/.test(value)) {
      var index = parseInt(value, 10);
      return index >= 0 && index < stages.length ? index : -1;
    }

    var lowered = value.toLowerCase();
    var idList = splitList(ids);

    for (var i = 0; i < idList.length; i++) {
      if (idList[i].toLowerCase() === lowered) {
        return i < stages.length ? i : -1;
      }
    }

    for (var j = 0; j < stages.length; j++) {
      if (stages[j].toLowerCase() === lowered) {
        return j;
      }
    }

    return -1;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function build(stages, active) {
    return stages.map(function (label, index) {
      var state = index < active ? "done" : index === active ? "active" : "future";
      return '<div class="step ' + state + '"><i class="dot"></i><span>' +
        escapeHtml(label) + "</span></div>";
    }).join("");
  }

  function applyChrome(demo, query) {
    var card = document.querySelector(".stages-card");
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
    if (query.get("stages") != null) { demo.stages = query.get("stages"); }
    if (query.get("ids") != null) { demo.ids = query.get("ids"); }
    if (query.get("current") != null) { demo.current = query.get("current"); }
    if (query.get("fault") != null) { demo.fault = !isOff(query.get("fault")); }
    if (query.get("wrap") != null) { demo.wrap = !isOff(query.get("wrap")); }
  }

  function apply(demo, query) {
    var card = document.querySelector(".stages-card");
    var box = document.getElementById("steps");
    var stages = splitList(demo.stages);
    var active = currentIndex(stages, demo.ids, demo.current);

    if (box) {
      box.innerHTML = build(stages, active);
      box.classList.toggle("wrap", demo.wrap === true);
    }

    if (card) {
      card.classList.toggle("fault", demo.fault === true);
    }

    applyChrome(demo, query);
  }

  function run() {
    var demo = {
      type: "stage_timeline",
      stages: "Ожидание|Продувка|Нагрев|Стерилизация|Готово",
      ids: "",
      current: "0",
      fault: false,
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
          demo.stages = widget.demo.stages != null ? widget.demo.stages : demo.stages;
          demo.ids = widget.demo.ids != null ? widget.demo.ids : demo.ids;
          demo.current = widget.demo.current != null ? widget.demo.current : demo.current;
          demo.fault = widget.demo.fault === true;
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
