/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
(function () {
  var activeIndex = 0;
  var buttons = [];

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

  function indexOfCurrent(items, current) {
    var value = String(current == null ? "" : current).replace(/^\s+|\s+$/g, "");
    if (!value) {
      return 0;
    }

    if (/^\d+$/.test(value)) {
      var index = parseInt(value, 10);
      return index >= 0 && index < items.length ? index : 0;
    }

    var lowered = value.toLowerCase();
    for (var i = 0; i < items.length; i++) {
      if (items[i].toLowerCase() === lowered) {
        return i;
      }
    }

    return 0;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function positionThumb(animate) {
    var thumb = document.getElementById("thumb");
    var button = buttons[activeIndex];
    if (!thumb || !button) {
      return;
    }

    if (animate === false) {
      thumb.style.transition = "none";
    }

    thumb.style.width = button.offsetWidth + "px";
    thumb.style.transform = "translateX(" + (button.offsetLeft - 5) + "px)";

    if (animate === false) {
      requestAnimationFrame(function () {
        thumb.style.transition = "";
      });
    }
  }

  function setActive(index, notify) {
    if (index < 0 || index >= buttons.length) {
      return;
    }

    activeIndex = index;

    buttons.forEach(function (button, i) {
      button.classList.toggle("active", i === index);
      button.setAttribute("aria-selected", i === index ? "true" : "false");
    });

    positionThumb(true);

    if (notify) {
      var payload = {
        source: "sia-widget",
        type: "menu",
        index: index,
        item: buttons[index].textContent
      };

      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage(payload, "*");
        }
      } catch (error) {
        /* родитель может быть недоступен — не мешаем меню */
      }

      try {
        window.dispatchEvent(new CustomEvent("sia-menu", { detail: payload }));
      } catch (error) {
        /* старые движки без CustomEvent — молча пропускаем */
      }
    }
  }

  function build(items) {
    var menu = document.getElementById("menu");
    if (!menu) {
      return;
    }

    var thumb = document.getElementById("thumb");
    menu.innerHTML = "";
    if (thumb) {
      menu.appendChild(thumb);
    }

    buttons = items.map(function (label, index) {
      var button = document.createElement("button");
      button.type = "button";
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", index === activeIndex ? "true" : "false");
      button.textContent = label;
      if (index === activeIndex) {
        button.classList.add("active");
      }
      button.addEventListener("click", function () {
        setActive(index, true);
      });
      menu.appendChild(button);
      return button;
    });
  }

  function applyChrome(demo, query) {
    var card = document.querySelector(".menu-card");
    var cardOn = demo.card === true;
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
    if (query.get("items") != null) { demo.items = query.get("items"); }
    if (query.get("current") != null) { demo.current = query.get("current"); }
    if (query.get("compact") != null) { demo.compact = !isOff(query.get("compact")); }
  }

  function apply(demo, query) {
    var menu = document.getElementById("menu");
    var items = splitList(demo.items);

    activeIndex = indexOfCurrent(items, demo.current);
    if (menu) {
      menu.classList.toggle("compact", demo.compact === true);
    }

    build(items);
    positionThumb(false);
    applyChrome(demo, query);
  }

  function run() {
    var demo = {
      type: "menu_tabs",
      items: "Состояние|Программы|Настройки|WiFi|Журнал",
      current: "0",
      compact: false,
      card: false,
      background: true
    };
    var query = new URLSearchParams(window.location.search || "");
    applyQuery(demo, query);

    fetch("widget.json", { cache: "no-store" })
      .then(function (response) { return response.json(); })
      .then(function (widget) {
        if (widget && widget.demo) {
          demo.items = widget.demo.items != null ? widget.demo.items : demo.items;
          demo.current = widget.demo.current != null ? widget.demo.current : demo.current;
          demo.compact = widget.demo.compact === true;
          demo.card = widget.demo.card === true;
          demo.background = widget.demo.background !== false;
        }
        applyQuery(demo, query);
        apply(demo, query);
      })
      .catch(function () {
        applyQuery(demo, query);
        apply(demo, query);
      });

    window.addEventListener("resize", function () { positionThumb(false); });

    var menu = document.getElementById("menu");
    if (menu && typeof window.ResizeObserver === "function") {
      new window.ResizeObserver(function () { positionThumb(false); }).observe(menu);
    }
    setTimeout(function () { positionThumb(false); }, 250);
  }

  if (document.readyState !== "loading") {
    run();
  } else {
    document.addEventListener("DOMContentLoaded", run);
  }
})();
