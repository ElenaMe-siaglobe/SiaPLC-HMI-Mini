/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Крупная цифровая скорость: только реальное значение из bind / scene.values. */
(function () {
  'use strict';

  var DEFAULTS = {
    title: '',
    value: 0,
    bind: 'speed',
    unit: 'км/ч',
    decimals: 0
  };

  function merge() {
    var out = {};
    for (var i = 0; i < arguments.length; i++) {
      var source = arguments[i];
      if (!source || typeof source !== 'object') continue;
      Object.keys(source).forEach(function (key) { out[key] = source[key]; });
    }
    return out;
  }

  function num(value, fallback) {
    if (value == null || value === '' || typeof value === 'boolean') return fallback;
    var parsed = Number(String(value).replace(',', '.'));
    return isFinite(parsed) ? parsed : fallback;
  }

  function readNumber(values, keys, fallback) {
    if (values && typeof values === 'object') {
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        if (!key || !Object.prototype.hasOwnProperty.call(values, key)) continue;
        var parsed = num(values[key], null);
        if (parsed !== null) return parsed;
      }
    }
    return fallback;
  }

  function run() {
    var query = new URLSearchParams(window.location.search || '');
    var queryProps = {};
    query.forEach(function (value, key) { queryProps[key] = value; });

    var root = document.getElementById('wb');
    var card = document.createElement('div');
    card.className = 'bigspd';
    card.setAttribute('role', 'img');

    var titleEl = document.createElement('div');
    titleEl.className = 't';
    var valueEl = document.createElement('div');
    valueEl.className = 'n';
    valueEl.textContent = '0';
    var unitEl = document.createElement('div');
    unitEl.className = 'u';

    card.appendChild(titleEl);
    card.appendChild(valueEl);
    card.appendChild(unitEl);
    root.appendChild(card);

    var params = merge(DEFAULTS, queryProps);
    var values = merge(queryProps);

    function render() {
      var value = readNumber(values, [params.bind, 'speed', 'value'], DEFAULTS.value);
      var digits = Math.max(0, Math.min(3, Math.round(num(params.decimals, 0))));
      var formatted = digits === 0 ? String(Math.round(value)) : value.toFixed(digits);
      var title = params.title == null ? '' : String(params.title);
      var unit = params.unit == null ? '' : String(params.unit);

      titleEl.textContent = title;
      titleEl.hidden = title.length === 0;
      valueEl.textContent = formatted;
      unitEl.textContent = unit;
      card.setAttribute('aria-label', (title ? title + ': ' : '') + formatted + ' ' + unit);
    }

    function onMessage(event) {
      var message = event && event.data;
      if (!message || message.source !== 'sia-scene' || message.type !== 'values') return;
      var props = message.values && typeof message.values === 'object' ? message.values : {};
      var scene = props.scene && typeof props.scene === 'object' && props.scene.values &&
        typeof props.scene.values === 'object' ? props.scene.values : props;
      params = merge(DEFAULTS, queryProps, props);
      delete params.scene;
      values = scene;
      render();
    }

    window.addEventListener('message', onMessage);
    render();
    try { window.parent.postMessage({ source: 'sia-widget', type: 'ready' }, '*'); } catch (error) {}

    if (!(window.__siaEmbedded || window.parent !== window)) {
      fetch('widget.json', { cache: 'no-store' })
        .then(function (response) { return response.json(); })
        .then(function (widget) {
          params = merge(DEFAULTS, queryProps, (widget && (widget.params || widget.demo)) || {});
          render();
        })
        .catch(function () {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
