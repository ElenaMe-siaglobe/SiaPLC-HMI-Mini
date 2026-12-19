/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Тахометр HMI: стрелка, дуга и число показывают только значение из bind / scene.values.
   Подписи делений — в тысячах оборотов, центральное число и значение bind — в об/мин. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var DEFAULTS = {
    title: 'ТАХОМЕТР',
    label: 'ТАХОМЕТР · об/мин ×1000',
    value: 0,
    bind: 'rpm',
    unit: 'об/мин',
    min: 0,
    max: 8000,
    decimals: 0,
    major: 8,
    tickDivisor: 1000,
    redFrom: 6500,
    numbers: true
  };

  function copy(source) {
    var out = {};
    Object.keys(source || {}).forEach(function (key) { out[key] = source[key]; });
    return out;
  }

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

  function svg(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (key) { el.setAttribute(key, attrs[key]); });
    return el;
  }

  function makeDial() {
    var cx = 100;
    var cy = 100;
    var radius = 84;

    function polar(r, angle) {
      var t = angle * Math.PI / 180;
      return [cx + r * Math.sin(t), cy - r * Math.cos(t)];
    }

    function arc(r, a0, a1) {
      var p0 = polar(r, a0);
      var p1 = polar(r, a1);
      var large = (a1 - a0) > 180 ? 1 : 0;
      return 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) +
        ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
    }

    var wrap = document.createElement('div');
    wrap.className = 'dialw';
    wrap.setAttribute('role', 'img');

    var box = document.createElement('div');
    box.className = 'dialbox';
    var s = svg('svg', { viewBox: '0 0 200 200', 'class': 'dial', 'aria-hidden': 'true', 'focusable': 'false' });
    s.appendChild(svg('path', { 'class': 'dtrack', d: arc(radius, -135, 135) }));

    var length = 2 * Math.PI * radius * 270 / 360;
    var valueArc = svg('path', { 'class': 'dval', d: arc(radius, -135, 135) });
    valueArc.style.strokeDasharray = String(length);
    valueArc.style.strokeDashoffset = String(length);
    s.appendChild(valueArc);

    var redArc = svg('path', { 'class': 'dred', d: '' });
    s.appendChild(redArc);

    var ticks = svg('g', {});
    s.appendChild(ticks);

    var needle = svg('g', { 'class': 'dneedle' });
    needle.style.transform = 'rotate(-135deg)';
    needle.style.transformOrigin = '100px 100px';
    needle.style.transformBox = 'view-box';
    needle.appendChild(svg('polygon', { points: '100,26 96,104 104,104' }));
    s.appendChild(needle);
    s.appendChild(svg('circle', { cx: 100, cy: 100, r: 8, 'class': 'dcap' }));
    box.appendChild(s);

    var valueLine = document.createElement('div');
    valueLine.className = 'dnum2';
    var valueEl = document.createElement('span');
    valueEl.className = 'dv';
    valueEl.textContent = '0';
    var unitEl = document.createElement('span');
    unitEl.className = 'du';
    valueLine.appendChild(valueEl);
    valueLine.appendChild(unitEl);
    box.appendChild(valueLine);
    wrap.appendChild(box);

    var labelEl = document.createElement('div');
    labelEl.className = 'dlab';
    wrap.appendChild(labelEl);

    var lastTickKey = '';

    function showNumbers(cfg) {
      return !(cfg.numbers === false || cfg.numbers === 'false' || cfg.numbers === '0' || cfg.numbers === 0);
    }

    function rebuildTicks(cfg) {
      var min = num(cfg.min, 0);
      var max = num(cfg.max, 8000);
      if (max <= min) max = min + 1;
      var major = Math.max(1, Math.round(num(cfg.major, 10)));
      var divisor = num(cfg.tickDivisor, 1);
      if (!divisor) divisor = 1;
      var numbers = showNumbers(cfg);
      var key = [min, max, major, divisor, numbers].join('|');
      if (key === lastTickKey) return;
      lastTickKey = key;
      while (ticks.firstChild) ticks.removeChild(ticks.firstChild);
      for (var i = 0; i <= major; i++) {
        var angle = -135 + (i / major) * 270;
        var outer = polar(radius, angle);
        var inner = polar(radius - 12, angle);
        ticks.appendChild(svg('line', {
          x1: outer[0].toFixed(1), y1: outer[1].toFixed(1),
          x2: inner[0].toFixed(1), y2: inner[1].toFixed(1),
          'class': 'dtick'
        }));
        if (numbers) {
          var point = polar(radius - 26, angle);
          var text = svg('text', {
            x: point[0].toFixed(1), y: point[1].toFixed(1),
            'class': 'dnum', 'text-anchor': 'middle', 'dominant-baseline': 'middle'
          });
          text.textContent = String(Math.round((min + (max - min) * i / major) / divisor));
          ticks.appendChild(text);
        }
      }
    }

    function update(cfg, input) {
      var min = num(cfg.min, 0);
      var max = num(cfg.max, 8000);
      if (max <= min) max = min + 1;
      var value = num(input, min);
      var fraction = Math.max(0, Math.min(1, (value - min) / (max - min)));
      var degrees = -135 + fraction * 270;
      needle.style.transform = 'rotate(' + degrees.toFixed(2) + 'deg)';
      valueArc.style.strokeDashoffset = String(length * (1 - fraction));
      valueArc.style.stroke = '';
      redArc.setAttribute('d', '');

      var redFrom = num(cfg.redFrom, null);
      if (redFrom !== null && redFrom < max) {
        var start = Math.max(min, redFrom);
        var redAngle = -135 + ((start - min) / (max - min)) * 270;
        if (redAngle < 135) redArc.setAttribute('d', arc(radius - 7, redAngle, 135));
        if (value >= redFrom) valueArc.style.stroke = '#ef4444';
      }

      var digits = Math.max(0, Math.min(3, Math.round(num(cfg.decimals, 0))));
      var formatted = digits === 0 ? String(Math.round(value)) : value.toFixed(digits);
      valueEl.textContent = formatted;
      valueEl.title = formatted + ' ' + (cfg.unit == null ? '' : String(cfg.unit));
      unitEl.textContent = cfg.unit == null ? '' : String(cfg.unit);
      labelEl.textContent = cfg.label == null ? '' : String(cfg.label);
      wrap.setAttribute('aria-label',
        String(cfg.title || '').trim() + ': ' + formatted + ' ' + String(cfg.unit == null ? '' : cfg.unit));
      rebuildTicks(cfg);
    }

    return { el: wrap, update: update };
  }

  function run() {
    var query = new URLSearchParams(window.location.search || '');
    var queryProps = {};
    query.forEach(function (value, key) { queryProps[key] = value; });

    var root = document.getElementById('wb');
    var dial = makeDial();
    root.appendChild(dial.el);

    var params = merge(DEFAULTS, queryProps);
    var values = merge(queryProps);

    function render() {
      var value = readNumber(values, [params.bind, 'rpm', 'value'], DEFAULTS.value);
      dial.update(params, value);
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
