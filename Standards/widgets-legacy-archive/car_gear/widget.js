/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Передача P R N D: подсвечивается только фактическое значение gear из bind / scene.values. */
(function () {
  'use strict';

  var DEFAULTS = {
    value: '',
    bind: 'gear',
    labels: ['P', 'R', 'N', 'D']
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

  function normalizeGear(value) {
    if (value == null) return '';
    var text = String(value).trim().toUpperCase();
    if (text === 'P' || text === 'R' || text === 'N' || text === 'D') return text;
    var words = {
      PARK: 'P', PARKING: 'P', REVERSE: 'R', NEUTRAL: 'N', DRIVE: 'D',
      'ПАРК': 'P', 'ПАРКОВКА': 'P', 'ЗАДНИЙ': 'R', 'НЕЙТРАЛЬ': 'N', 'НЕЙТРАЛЬНЫЙ': 'N',
      'ДРАЙВ': 'D', 'ВПЕРЕД': 'D'
    };
    if (words[text]) return words[text];
    if (/^[+-]?\d+$/.test(text)) {
      var index = Number(text);
      if (index >= 0 && index <= 3) return ['P', 'R', 'N', 'D'][index];
    }
    return '';
  }

  function readText(values, keys) {
    if (values && typeof values === 'object') {
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        if (!key || !Object.prototype.hasOwnProperty.call(values, key)) continue;
        if (values[key] != null && values[key] !== '') return values[key];
      }
    }
    return null;
  }

  function run() {
    var query = new URLSearchParams(window.location.search || '');
    var queryProps = {};
    query.forEach(function (value, key) { queryProps[key] = value; });

    var root = document.getElementById('wb');
    var strip = document.createElement('div');
    strip.className = 'gear';
    strip.setAttribute('role', 'img');
    root.appendChild(strip);

    var params = merge(DEFAULTS, queryProps);
    var values = merge(queryProps);
    var letters = DEFAULTS.labels.slice();
    var builtLabels = '';

    function readLabels() {
      var source = params.labels;
      if (typeof source === 'string') source = source.split(/[|,;]/);
      if (!Array.isArray(source) || source.length !== 4) source = DEFAULTS.labels;
      letters = source.map(function (item) { return String(item == null ? '' : item).toUpperCase(); });
    }

    function build() {
      strip.textContent = '';
      letters.forEach(function (letter) {
        var item = document.createElement('span');
        item.textContent = letter;
        strip.appendChild(item);
      });
    }

    function render() {
      readLabels();
      var labelSignature = letters.join('|');
      if (labelSignature !== builtLabels) {
        build();
        builtLabels = labelSignature;
      }
      var active = normalizeGear(readText(values, [params.bind, 'gear', 'gearPosition', 'gearPos', 'value']));
      Array.prototype.forEach.call(strip.children, function (item, index) {
        var on = active !== '' && letters[index] === active;
        item.classList.toggle('on', on);
        item.setAttribute('aria-hidden', 'true');
      });
      strip.setAttribute('aria-label', 'Передача: ' + (active || '—'));
      strip.setAttribute('data-gear', active || 'none');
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
