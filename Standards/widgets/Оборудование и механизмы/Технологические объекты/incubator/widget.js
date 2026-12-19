/* SiaGlobe: параметры виджета. В srcdoc-встраивании (панель/HMI) widget.json
   запрашивать нельзя — относительный URL уходит в корень и даёт 404;
   параметры приходят сообщением из панели. */
function siaWidgetJsonFetch() {
  if (window.__siaEmbedded) {
    return Promise.resolve({
      ok: false,
      json: function () { return Promise.resolve({}); }
    });
  }
  return fetch("widget.json", { cache: "no-store" });
}
/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-AiStudio (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
(function () {
  var props = {
    temp: 37.5,
    heat: 65,
    air: 40,
    light: true,
    target: 37.5
  };

  function num(value, fallback) {
    var n = Number(String(value == null ? "" : value).replace(",", "."));
    return isFinite(n) ? n : fallback;
  }

  function clamp(n, lo, hi) {
    return Math.max(lo, Math.min(hi, n));
  }

  function render() {
    var eggTemp = document.getElementById("eggTemp");
    var heatVal = document.getElementById("heatVal");
    var airVal = document.getElementById("airVal");
    var heatGlow = document.getElementById("heatGlow");
    var heatLines = document.getElementById("heatLines");
    var fanBlades = document.getElementById("fanBlades");
    var fanAir = document.getElementById("fanAir");
    var lamp = document.getElementById("lamp");
    var lampRays = document.getElementById("lampRays");
    if (!eggTemp) { return; }

    var t = num(props.temp, 37.5);
    eggTemp.textContent = t.toFixed(1).replace(".", ",");

    var shell = document.querySelector(".egg-shell");
    if (shell) {
      shell.style.filter = (t > num(props.target, 37.5) + 1.5)
        ? "hue-rotate(-25deg) saturate(1.4)"
        : "";
    }

    var h = clamp(num(props.heat, 0), 0, 100);
    if (heatVal) { heatVal.textContent = String(Math.round(h)); }
    if (heatGlow) { heatGlow.classList.toggle("on", h > 5); }
    if (heatLines) { heatLines.classList.toggle("on", h > 5); }

    var a = clamp(num(props.air, 0), 0, 100);
    if (airVal) { airVal.textContent = String(Math.round(a)); }
    if (fanBlades) { fanBlades.classList.toggle("on", a > 5); }
    if (fanAir) { fanAir.classList.toggle("on", a > 5); }

    var lightOn = props.light === true || props.light === "true" || props.light === 1;
    if (lamp) { lamp.classList.toggle("on", lightOn); }
    if (lampRays) { lampRays.classList.toggle("on", lightOn); }
  }

  function apply(values) {
    Object.keys(values || {}).forEach(function (key) {
      if (key in props) { props[key] = values[key]; }
    });
    render();
  }

  function run() {
    var query = new URLSearchParams(window.location.search || "");
    ["temp", "heat", "air", "light", "target"].forEach(function (key) {
      if (query.get(key) != null) { props[key] = query.get(key); }
    });

    window.addEventListener("message", function (event) {
      var message = event.data;
      if (!message || message.source !== "sia-scene" || message.type !== "values") { return; }
      apply(message.values || {});
    });

    siaWidgetJsonFetch()
      .then(function (r) { return r.json(); })
      .then(function (widget) {
        var p = (widget && (widget.params || widget.demo)) || {};
        apply(p);
      })
      .catch(function () { render(); });

    setInterval(render, 120);
    render();
  }

  if (document.readyState !== "loading") { run(); }
  else { document.addEventListener("DOMContentLoaded", run); }
})();
