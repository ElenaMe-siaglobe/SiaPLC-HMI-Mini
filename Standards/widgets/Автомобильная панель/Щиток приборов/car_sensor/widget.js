/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Датчик-полоса (охлаждение). Универсальный: подпись, единица, диапазон, пороги
   и число знаков берутся из widget.json → params (как в библиотеке панели
   SiaPLC-AiStudio). Раскладка по размерам карточки — в widget.css (container queries).
   Живое значение: каждые 0.9 с новая температура из demo.liveFrom…demo.liveTo. */
(function () {
  var defaults = {
    title: 'ОХЛАЖД.',
    value: 84,
    unit: '°C',
    min: 0,
    max: 120,
    decimals: 0,
    warn: 102,
    alarm: 114
  };

  var demo = Object.assign({}, defaults);
  var live = true;
  var liveFrom = 70;
  var liveTo = 115;
  var overridden = {};

  var titleEl = null;
  var valueEl = null;
  var unitEl = null;
  var fillEl = null;

  function num(v, fallback) {
    var n = Number(String(v == null ? '' : v).replace(',', '.'));
    return isFinite(n) ? n : fallback;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function fmt(value, decimals) {
    var dec = clamp(Math.round(num(decimals, 0)), 0, 3);
    return Number(value).toFixed(dec);
  }

  function apply() {
    if (!titleEl || !valueEl || !unitEl || !fillEl) {
      return;
    }

    var min = num(demo.min, 0);
    var max = num(demo.max, 100);
    if (max <= min) {
      max = min + 1;
    }

    var value = num(demo.value, min);
    var share = clamp((value - min) / (max - min), 0, 1);
    // Стандарт 2.0: пороги в params — warnHigh / alarmHigh (старые warn/alarm тоже читаем).
    var warn = num(demo.warnHigh, num(demo.warn, min + (max - min) * 0.85));
    var alarm = num(demo.alarmHigh, num(demo.alarm, max));

    titleEl.textContent = demo.title != null ? demo.title : '';
    valueEl.textContent = fmt(value, demo.decimals);
    unitEl.textContent = demo.unit != null ? demo.unit : '';
    fillEl.style.width = (share * 100).toFixed(1) + '%';
    fillEl.classList.toggle('warn', value >= warn && value < alarm);
    fillEl.classList.toggle('alarm', value >= alarm);
  }

  function tick() {
    if (!live) {
      return;
    }

    demo.value = liveFrom + Math.random() * (liveTo - liveFrom);
    apply();
  }

  function collectOverrides() {
    var query = new URLSearchParams(window.location.search || '');
    ['title', 'value', 'unit', 'min', 'max', 'decimals', 'warn', 'alarm'].forEach(function (key) {
      if (query.get(key) != null) {
        demo[key] = query.get(key);
        overridden[key] = true;
      }
    });
  }

  function boot() {
    titleEl = document.getElementById('title');
    valueEl = document.getElementById('value');
    unitEl = document.getElementById('unit');
    fillEl = document.getElementById('fill');

    collectOverrides();
    apply();
    setInterval(tick, 900);

    fetch('widget.json', { cache: 'no-store' })
      .then(function (response) { return response.json(); })
      .then(function (widget) {
        var params = (widget && (widget.params || widget.demo)) || {};
        Object.keys(params).forEach(function (key) {
          if (!overridden[key]) {
            demo[key] = params[key];
          }
        });

        var behaviour = (widget && widget.demo) || {};
        if (behaviour.live === false) {
          live = false;
        }

        var from = num(behaviour.liveFrom, null);
        if (from !== null) {
          liveFrom = from;
        }

        var to = num(behaviour.liveTo, null);
        if (to !== null) {
          liveTo = to;
        }

        apply();
      })
      .catch(function () {});
  }

  /* Значения из сцены: живые данные панели останавливают демо-качание. */
  window.addEventListener('message', function (event) {
    var message = event && event.data;
    if (!message || message.source !== 'sia-scene' || message.type !== 'values' || !message.values) {
      return;
    }

    var values = message.values;
    Object.keys(values).forEach(function (key) {
      demo[key] = values[key];
      overridden[key] = true;
    });

    if (values.value != null) {
      live = false;
    }

    apply();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
