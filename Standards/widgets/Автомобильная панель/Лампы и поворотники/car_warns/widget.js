/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Контрольные лампы: каждая лампа горит только при истинном bool-сигнале из scene.values. */
(function () {
  'use strict';

  var DEFAULTS = {
    labels: ['ABS', 'OIL', 'BAT', 'TEMP', 'DOOR', 'ESP'],
    warnAbs: false,
    warnOil: false,
    warnBat: false,
    warnTemp: false,
    warnDoor: false,
    warnEsp: false,
    absBind: 'warnAbs',
    oilBind: 'warnOil',
    batBind: 'warnBat',
    tempBind: 'warnTemp',
    doorBind: 'warnDoor',
    espBind: 'warnEsp'
  };

  var LAMPS = [
    { key: 'abs', bindParam: 'absBind', flag: 'warnAbs', aliases: ['warnAbs', 'abs', 'absFault', 'absWarning'] },
    { key: 'oil', bindParam: 'oilBind', flag: 'warnOil', aliases: ['warnOil', 'oil', 'oilFault', 'oilPressureLow'] },
    { key: 'bat', bindParam: 'batBind', flag: 'warnBat', aliases: ['warnBat', 'bat', 'batteryWarn', 'chargeFault'] },
    { key: 'temp', bindParam: 'tempBind', flag: 'warnTemp', aliases: ['warnTemp', 'tempWarn', 'overheat', 'engineTemp'] },
    { key: 'door', bindParam: 'doorBind', flag: 'warnDoor', aliases: ['warnDoor', 'door', 'doorOpen', 'doorAjar'] },
    { key: 'esp', bindParam: 'espBind', flag: 'warnEsp', aliases: ['warnEsp', 'esp', 'espFault', 'tc'] }
  ];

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
    strip.className = 'warns';
    strip.setAttribute('role', 'img');
    root.appendChild(strip);

    var params = merge(DEFAULTS, queryProps);
    var values = merge(queryProps);
    var builtLabels = '';

    function getLabels() {
      var source = params.labels;
      if (typeof source === 'string') source = source.split(/[|,;]/);
      if (!Array.isArray(source) || source.length !== LAMPS.length) source = DEFAULTS.labels;
      return source.map(function (label) { return String(label == null ? '' : label); });
    }

    function build(labels) {
      strip.textContent = '';
      labels.forEach(function (label, index) {
        var lamp = document.createElement('span');
        lamp.className = 'wl';
        lamp.setAttribute('data-key', LAMPS[index].key);
        lamp.textContent = label;
        strip.appendChild(lamp);
      });
    }

    function render() {
      var labels = getLabels();
      var labelSignature = labels.join('|');
      if (labelSignature !== builtLabels) {
        build(labels);
        builtLabels = labelSignature;
      }

      var active = [];
      Array.prototype.forEach.call(strip.children, function (lamp, index) {
        var spec = LAMPS[index];
        var keys = [params[spec.bindParam], spec.flag].concat(spec.aliases);
        var on = readFlag(values, keys);
        lamp.classList.toggle('on', on);
        lamp.setAttribute('title', labels[index] + ': ' + (on ? 'включена' : 'выключена'));
        lamp.setAttribute('aria-hidden', 'true');
        if (on) active.push(labels[index]);
      });
      strip.setAttribute('aria-label', active.length ? 'Контрольные лампы: ' + active.join(', ') : 'Контрольные лампы: не активны');
      strip.setAttribute('data-active', active.join(','));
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
