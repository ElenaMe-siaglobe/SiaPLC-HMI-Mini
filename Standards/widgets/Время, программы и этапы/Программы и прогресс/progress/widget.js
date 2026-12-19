/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: siaplc.ru · MANIFEST-CODE-MIT */
/* Прогресс: подпись, процент, подсказка и полоса заполнения.
   Универсальный — всё берётся из widget.json → params (как в библиотеке панели
   SiaPLC-AiStudio). Приоритет: умолчания → query → params → значения из сцены.
   Раскладку по размерам карточки делает widget.css (container queries). */
(function () {
  var defaults = {
    title: 'Программа',
    value: 0,
    min: 0,
    max: 100,
    decimals: 0,
    unit: '%',
    hint: 'ожидание'
  };

  var model = Object.assign({}, defaults);
  var fixed = {};
  var titleEl = null;
  var valEl = null;
  var hintEl = null;
  var fillEl = null;

  function num(v, fallback) {
    var n = Number(String(v == null ? '' : v).replace(',', '.'));
    return isFinite(n) ? n : fallback;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function apply() {
    if (!titleEl || !valEl || !fillEl) {
      return;
    }

    var min = num(model.min, 0);
    var max = num(model.max, 100);
    if (max <= min) {
      max = min + 1;
    }

    var value = num(model.value, min);
    var share = clamp((value - min) / (max - min), 0, 1);

    titleEl.textContent = model.title != null ? model.title : '';
    valEl.textContent = Math.round(share * 100) + (model.unit != null ? model.unit : '');
    fillEl.style.width = (share * 100).toFixed(1) + '%';

    if (hintEl) {
      var hint = model.hint != null ? String(model.hint) : '';
      hintEl.textContent = hint;
      hintEl.style.display = hint.length > 0 ? '' : 'none';
    }
  }

  function applyQuery() {
    var query = new URLSearchParams(window.location.search || '');
    ['title', 'value', 'min', 'max', 'unit', 'hint', 'decimals'].forEach(function (key) {
      if (query.get(key) != null) {
        model[key] = query.get(key);
        fixed[key] = true;
      }
    });
  }

  function boot() {
    titleEl = document.getElementById('title');
    valEl = document.getElementById('val');
    hintEl = document.getElementById('hint');
    fillEl = document.getElementById('fill');

    applyQuery();
    apply();

    fetch('widget.json', { cache: 'no-store' })
      .then(function (response) { return response.json(); })
      .then(function (widget) {
        var params = (widget && (widget.params || widget.demo)) || {};
        Object.keys(params).forEach(function (key) {
          if (!fixed[key]) {
            model[key] = params[key];
          }
        });

        apply();
      })
      .catch(function () {});
  }

  /* Значения из сцены перекрывают параметры. */
  window.addEventListener('message', function (event) {
    var message = event && event.data;
    if (!message || message.source !== 'sia-scene' || message.type !== 'values' || !message.values) {
      return;
    }

    Object.keys(message.values).forEach(function (key) {
      model[key] = message.values[key];
      fixed[key] = true;
    });

    apply();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
