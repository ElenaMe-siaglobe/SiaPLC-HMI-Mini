/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
/* SiaGlobe: параметры виджета приходят сообщением из панели (в srcdoc widget.json недоступен). */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded || window.parent !== window) {
    return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* Горизонтальное меню экранов. Пункты: "pageId:Подпись|..." (или просто подписи).
   Клик отправляет action navigate с payload {key:'page', page: pageId, pageId, value, index, item},
   квадратик-подсветка переезжает на выбранный пункт. bind читает активную страницу из live. */
(function () {
  "use strict";

  var embedded = !!(window.__siaEmbedded || window.parent !== window);
  var cfg = {
    items: "status:Состояние|programs:Программы|settings:Настройки|wifi:WiFi|events:Журнал",
    current: "0", compact: false, card: false, background: true, bind: "view"
  };
  var live = null;
  var mode = "boot";
  var messageSeen = false;
  var items = [];
  var buttons = [];
  var activeIndex = 0;
  var prevIncomingKey = null;
  var menuEl = null, thumbEl = null, cardEl = null;

  // Старые панели хранят русские подписи пунктов — подсказываем хосту и id страницы.
  var PAGE_GUESS = {
    "состояние": "status", "программы": "programs", "настройки": "settings",
    "wifi": "wifi", "журнал": "events"
  };

  function has(obj, key) { return !!obj && Object.prototype.hasOwnProperty.call(obj, key); }
  function isOff(v) {
    if (v === false || v === 0 || v == null) return true;
    return /^(0|false|no|off)$/i.test(String(v).trim());
  }
  function post(action, payload) {
    try {
      window.parent.postMessage({
        source: "sia-widget", type: "action", action: action, payload: payload || {}
      }, "*");
    } catch (e) {}
  }

  function parseItems(raw) {
    var list = [];
    if (Array.isArray(raw)) list = raw;
    else if (raw != null) list = String(raw).split("|");
    var out = [];
    list.forEach(function (entry, index) {
      if (entry && typeof entry === "object") {
        var id = entry.page != null ? entry.page : (entry.id != null ? entry.id : entry.value);
        var label = entry.label != null ? entry.label : (entry.name != null ? entry.name : id);
        out.push({ id: id == null ? String(index) : String(id), label: label == null ? String(id) : String(label) });
        return;
      }
      var text = String(entry == null ? "" : entry).trim();
      if (!text) return;
      var pos = text.indexOf(":");
      if (pos > 0) {
        var pid = text.slice(0, pos).trim();
        out.push({ id: pid, label: text.slice(pos + 1).trim() || pid });
      } else {
        out.push({ id: text, label: text });
      }
    });
    return out;
  }

  function guessPage(item) {
    var label = String(item.label || "").trim().toLowerCase();
    if (PAGE_GUESS[label]) return PAGE_GUESS[label];
    return "";
  }

  function resolveIndex(raw) {
    if (raw == null) return 0;
    var s = String(raw).trim();
    if (s === "") return 0;
    if (/^\d+$/.test(s)) {
      var i = parseInt(s, 10);
      return (i >= 0 && i < items.length) ? i : 0;
    }
    var low = s.toLowerCase();
    for (var k = 0; k < items.length; k++) {
      if (items[k].id.toLowerCase() === low || items[k].label.toLowerCase() === low) return k;
    }
    return 0;
  }

  function incomingKey() {
    if (mode === "live" && cfg.bind && live && has(live, cfg.bind) && live[cfg.bind] != null && live[cfg.bind] !== "") {
      return "b:" + String(live[cfg.bind]);
    }
    return "c:" + String(cfg.current == null ? "" : cfg.current);
  }

  function positionThumb(animate) {
    var b = buttons[activeIndex];
    if (!thumbEl || !b) return;
    if (animate === false) thumbEl.style.transition = "none";
    thumbEl.style.width = b.offsetWidth + "px";
    thumbEl.style.transform = "translateX(" + (b.offsetLeft - 4) + "px)";
    if (animate === false) {
      requestAnimationFrame(function () { if (thumbEl) thumbEl.style.transition = ""; });
    }
  }

  function highlight(animate) {
    buttons.forEach(function (b, i) {
      var on = i === activeIndex;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
    positionThumb(animate);
  }

  function select(index, notify) {
    if (index < 0 || index >= items.length) return;
    activeIndex = index;
    highlight(true);
    var item = items[index];
    if (!notify) return;
    var guess = guessPage(item);
    post("navigate", {
      key: "page", page: item.id, pageId: guess, value: item.id, index: index, item: item.label
    });
  }

  function build() {
    menuEl.innerHTML = "";
    menuEl.appendChild(thumbEl);
    menuEl.classList.toggle("compact", cfg.compact === true || String(cfg.compact) === "1");
    buttons = items.map(function (item, index) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.dataset.page = item.id;
      b.textContent = item.label;
      b.title = item.id;
      b.addEventListener("click", function () { select(index, true); });
      b.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        var next = (index + (event.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
        select(next, true);
        if (buttons[next]) buttons[next].focus();
      });
      menuEl.appendChild(b);
      return b;
    });
  }

  function render(animate) {
    if (cardEl) cardEl.classList.toggle("no-card", cfg.card !== true && String(cfg.card) !== "1");
    document.body.classList.toggle("no-background", isOff(cfg.background));
    highlight(animate);
  }

  function apply(rebuild) {
    if (rebuild) build();
    if (buttons.length === 0) { activeIndex = 0; positionThumb(false); document.body.classList.toggle("sia-wait", mode === "boot"); return; }
    if (activeIndex >= items.length) activeIndex = items.length - 1;
    if (activeIndex < 0) activeIndex = 0;
    render(false);
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function onMessage(event) {
    var msg = event.data;
    if (!msg || msg.source !== "sia-scene" || msg.type !== "values") return;
    var props = msg.values || {};
    var scene = props.scene;
    var isLive = !!(scene && typeof scene === "object" && scene.values && typeof scene.values === "object");
    Object.keys(props).forEach(function (key) { if (key !== "scene") cfg[key] = props[key]; });
    live = isLive ? scene.values : null;
    mode = isLive ? "live" : "edit";
    messageSeen = true;

    var nextItems = parseItems(cfg.items);
    var sig = JSON.stringify(nextItems);
    var rebuild = sig !== JSON.stringify(items);
    if (rebuild) {
      items = nextItems;
      if (mode === "live") prevIncomingKey = null;
      build();
    }
    if (!items.length) { apply(false); document.body.classList.toggle("sia-wait", false); return; }

    var key = incomingKey();
    if (prevIncomingKey === null || prevIncomingKey !== key) {
      prevIncomingKey = key;
      var raw = null;
      if (key.charAt(0) === "b") raw = live[cfg.bind];
      else raw = cfg.current;
      activeIndex = resolveIndex(raw);
    }
    apply(false);
    document.body.classList.toggle("sia-wait", mode === "boot");
  }

  function start() {
    menuEl = document.getElementById("menu");
    thumbEl = document.getElementById("thumb");
    cardEl = document.getElementById("wb");
    window.addEventListener("message", onMessage);
    window.addEventListener("resize", function () { positionThumb(false); });
    if (menuEl && typeof window.ResizeObserver === "function") {
      try { new window.ResizeObserver(function () { positionThumb(false); }).observe(menuEl); } catch (e) {}
    }

    if (embedded) {
      items = parseItems(cfg.items);
      build();
      apply(false); // boot: скрыт до первого пакета значений
      try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
      setTimeout(function () { positionThumb(false); }, 120);
      return;
    }

    mode = "standalone";
    var query = new URLSearchParams(window.location.search || "");
    var queryHas = {};
    ["items", "current", "compact", "card", "background", "bind"].forEach(function (key) {
      if (query.get(key) != null) { cfg[key] = query.get(key); queryHas[key] = true; }
    });
    items = parseItems(cfg.items);
    build();
    activeIndex = resolveIndex(cfg.current);
    apply(false);
    try { window.parent.postMessage({ source: "sia-widget", type: "ready" }, "*"); } catch (e) {}
    siaWidgetJsonFetch().then(function (r) { return r.json(); }).then(function (w) {
      var p = (w && (w.params || w.demo)) || {};
      Object.keys(p).forEach(function (key) { if (!queryHas[key] && !messageSeen) cfg[key] = p[key]; });
      var next = parseItems(cfg.items);
      var changed = JSON.stringify(next) !== JSON.stringify(items);
      items = next;
      if (changed) build();
      activeIndex = resolveIndex(cfg.current);
      apply(false);
      setTimeout(function () { positionThumb(false); }, 60);
    }).catch(function () {});
  }

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
