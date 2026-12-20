/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Поворотники: левая и правая стрелки управляются только bool-сигналами из scene.values.
   Мигание — CSS-анимация включённого сигнала, без таймеров и случайных переключений. */
(function () {
  'use strict';

  var DEFAULTS = {
    leftSignal: false,
    rightSignal: false,
    leftBind: 'leftSignal',
    rightBind: 'rightSignal'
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

  function isOn(value) {
    if (value === true || value === 1) return true;
    if (value == null || value === false || value === 0) return false;
    var text = String(value).trim().toLowerCase();
    return text === '1' || text === 'true' || text === 'on' || text === 'yes' || text === 'вкл';
  }

  function readFlag(values, keys) {
    if (values && typeof values === 'object') {
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        if (!key || !Object.prototype.hasOwnProperty.call(values, key)) continue;
        return isOn(values[key]);
      }
    }
    return false;
  }

  function run() {
    var query = new URLSearchParams(window.location.search || '');
    var queryProps = {};
    query.forEach(function (value, key) { queryProps[key] = value; });

    var root = document.getElementById('wb');
    var strip = document.createElement('div');
    strip.className = 'sig';
    strip.setAttribute('role', 'img');

    var leftEl = document.createElement('span');
    leftEl.className = 'sl';
    leftEl.setAttribute('aria-hidden', 'true');
    leftEl.textContent = '◀';
    var rightEl = document.createElement('span');
    rightEl.className = 'sr';
    rightEl.setAttribute('aria-hidden', 'true');
    rightEl.textContent = '▶';
    strip.appendChild(leftEl);
    strip.appendChild(rightEl);
    root.appendChild(strip);

    var params = merge(DEFAULTS, queryProps);
    var values = merge(queryProps);

    function render() {
      var left = readFlag(values, [params.leftBind, 'leftSignal', 'left', 'turnLeft', 'leftTurn', 'indicatorLeft', 'blinkLeft']);
      var right = readFlag(values, [params.rightBind, 'rightSignal', 'right', 'turnRight', 'rightTurn', 'indicatorRight', 'blinkRight']);
      leftEl.classList.toggle('on', left);
      rightEl.classList.toggle('on', right);
      strip.setAttribute('data-left', left ? 'true' : 'false');
      strip.setAttribute('data-right', right ? 'true' : 'false');
      var state = left && right ? 'левый и правый' : left ? 'левый' : right ? 'правый' : 'выключены';
      strip.setAttribute('aria-label', 'Поворотники: ' + state);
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
