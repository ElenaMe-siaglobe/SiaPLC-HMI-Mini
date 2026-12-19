/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Лампы переключения: число включённых ламп считается из фактических оборотов.
   Режим может погасить полосу (off/eco/comfort/…); никаких таймеров и случайных огней. */
(function () {
  'use strict';

  var DEFAULTS = {
    value: 0,
    bind: 'rpm',
    mode: '',
    modeBind: 'driveMode',
    lamps: 8,
    redLamps: 2,
    rpmStart: 2500,
    rpmEnd: 7000,
    rpmScale: 1,
    quietModes: 'off,eco,comfort,normal,park,reverse,neutral,p,r,n'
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

  function readText(values, keys) {
    if (values && typeof values === 'object') {
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        if (!key || !Object.prototype.hasOwnProperty.call(values, key)) continue;
        if (values[key] != null && values[key] !== '') return String(values[key]);
      }
    }
    return null;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function run() {
    var query = new URLSearchParams(window.location.search || '');
    var queryProps = {};
    query.forEach(function (value, key) { queryProps[key] = value; });

    var root = document.getElementById('wb');
    var strip = document.createElement('div');
    strip.className = 'shift';
    strip.setAttribute('role', 'img');
    root.appendChild(strip);

    var params = merge(DEFAULTS, queryProps);
    var values = merge(queryProps);
    var builtShape = -1;

    function lampCount() {
      return Math.round(clamp(num(params.lamps, DEFAULTS.lamps), 1, 16));
    }

    function build(count, red) {
      strip.textContent = '';
      for (var i = 0; i < count; i++) {
        var lamp = document.createElement('span');
        lamp.setAttribute('aria-hidden', 'true');
        if (i >= count - red) lamp.classList.add('red');
        strip.appendChild(lamp);
      }
    }

    function render() {
      var count = lampCount();
      var red = Math.round(clamp(num(params.redLamps, DEFAULTS.redLamps), 0, count));
      var shape = count * 100 + red;
      if (shape !== builtShape) {
        build(count, red);
        builtShape = shape;
      }

      var rpm = readNumber(values, [params.bind, 'rpm', 'value'], DEFAULTS.value);
      rpm *= num(params.rpmScale, 1);
      var start = num(params.rpmStart, DEFAULTS.rpmStart);
      var end = num(params.rpmEnd, DEFAULTS.rpmEnd);
      if (end <= start) end = start + 1;

      var modeRaw = readText(values, [params.modeBind, 'driveMode', 'shiftMode', 'mode']);
      if (modeRaw == null) modeRaw = params.mode == null ? '' : String(params.mode);
      var mode = modeRaw.trim().toLowerCase();
      var quiet = String(params.quietModes == null ? DEFAULTS.quietModes : params.quietModes)
        .toLowerCase().split(',').map(function (part) { return part.trim(); });
      var quietMode = mode !== '' && quiet.indexOf(mode) >= 0;

      var lit = 0;
      if (!quietMode && rpm > start) {
        lit = Math.ceil(clamp((rpm - start) / (end - start), 0, 1) * count);
      }

      Array.prototype.forEach.call(strip.children, function (lamp, index) {
        lamp.classList.toggle('on', index < lit);
      });
      strip.setAttribute('data-lamps', String(count));
      strip.setAttribute('data-lit', String(lit));
      strip.setAttribute('data-mode', mode || '—');
      strip.setAttribute('aria-label', 'Лампы переключения: ' + lit + ' из ' + count +
        (mode ? ', режим ' + modeRaw : ''));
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
