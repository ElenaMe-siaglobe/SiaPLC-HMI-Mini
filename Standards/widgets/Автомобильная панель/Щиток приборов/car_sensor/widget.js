/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Автомобильные датчики: три полосы (топливо, охлаждение, АКБ) читают реальные значения
   из bind / scene.values. Пока значение не пришло — прочерк и пустая полоса;
   демо-генератора, случайных чисел и таймеров нет. */
(function () {
  'use strict';

  var DEFAULTS = {
    header: 'ДАТЧИКИ АВТО',
    fuelTitle: 'ТОПЛИВО',
    fuelBind: 'fuel',
    fuelUnit: '%',
    fuelMin: 0,
    fuelMax: 100,
    fuelDecimals: 0,
    fuelWarnLow: 15,
    fuelAlarmLow: 8,
    fuelWarnHigh: null,
    fuelAlarmHigh: null,
    coolantTitle: 'ОХЛАЖД.',
    coolantBind: 'coolant',
    coolantUnit: '°C',
    coolantMin: 0,
    coolantMax: 120,
    coolantDecimals: 0,
    coolantWarnLow: null,
    coolantAlarmLow: null,
    coolantWarnHigh: 102,
    coolantAlarmHigh: 114,
    batteryTitle: 'АКБ',
    batteryBind: 'battery',
    batteryUnit: 'В',
    batteryMin: 10,
    batteryMax: 16,
    batteryDecimals: 1,
    batteryWarnLow: 12,
    batteryAlarmLow: 11.5,
    batteryWarnHigh: null,
    batteryAlarmHigh: null
  };

  var CHANNELS = [
    { key: 'fuel', aliases: ['fuel', 'fuelLevel'] },
    { key: 'coolant', aliases: ['coolant', 'coolantTemp', 'coolantTemperature', 'engineTemp'] },
    { key: 'battery', aliases: ['battery', 'batteryVoltage', 'battVoltage'] }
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

  function num(value, fallback) {
    if (value == null || value === '' || typeof value === 'boolean') return fallback;
    var parsed = Number(String(value).replace(',', '.'));
    return isFinite(parsed) ? parsed : fallback;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function readNumber(values, keys) {
    if (values && typeof values === 'object') {
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        if (!key || !Object.prototype.hasOwnProperty.call(values, key)) continue;
        var parsed = num(values[key], null);
        if (parsed !== null) return parsed;
      }
    }
    return null;
  }

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function run() {
    var query = new URLSearchParams(window.location.search || '');
    var queryProps = {};
    query.forEach(function (value, key) { queryProps[key] = value; });

    var root = document.getElementById('wb');
    var card = make('div', 'sensor-card');
    var head = make('div', 'sensor-top');
    var headerEl = make('span', 'sensor-title', 'ДАТЧИКИ АВТО');
    var summaryEl = make('span', 'sensor-summary', '—');
    head.appendChild(headerEl);
    head.appendChild(summaryEl);
    card.appendChild(head);

    var list = make('div', 'sensor-list');
    var rows = {};

    CHANNELS.forEach(function (channel) {
      var key = channel.key;
      var row = make('div', 'sensor-row');
      row.setAttribute('data-channel', key);
      var rowHead = make('div', 'sensor-head');
      var labelEl = make('span', 'sensor-label', '—');
      var valueWrap = make('span', 'sensor-value');
      var valueEl = make('span', 'sensor-number', '—');
      var unitEl = make('span', 'sensor-unit', '');
      valueWrap.appendChild(valueEl);
      valueWrap.appendChild(unitEl);
      rowHead.appendChild(labelEl);
      rowHead.appendChild(valueWrap);
      row.appendChild(rowHead);

      var trackEl = make('div', 'sensor-track');
      trackEl.setAttribute('role', 'progressbar');
      var fillEl = make('div', 'sensor-fill');
      trackEl.appendChild(fillEl);
      row.appendChild(trackEl);
      list.appendChild(row);
      rows[key] = { row: row, label: labelEl, value: valueEl, unit: unitEl, track: trackEl, fill: fillEl };
    });
    card.appendChild(list);
    root.appendChild(card);

    var params = merge(DEFAULTS, queryProps);
    var values = merge(queryProps);

    function threshold(prefix, suffix) {
      return num(params[prefix + suffix], null);
    }

    function channelState(value, prefix) {
      if (value === null) return 'idle';
      var warnLow = threshold(prefix, 'WarnLow');
      var alarmLow = threshold(prefix, 'AlarmLow');
      var warnHigh = threshold(prefix, 'WarnHigh');
      var alarmHigh = threshold(prefix, 'AlarmHigh');
      if ((alarmLow !== null && value <= alarmLow) || (alarmHigh !== null && value >= alarmHigh)) return 'alarm';
      if ((warnLow !== null && value <= warnLow) || (warnHigh !== null && value >= warnHigh)) return 'warn';
      return 'ok';
    }

    function render() {
      headerEl.textContent = params.header == null ? '' : String(params.header);
      var alarm = 0;
      var warn = 0;
      var idle = 0;

      CHANNELS.forEach(function (channel) {
        var key = channel.key;
        var refs = rows[key];
        var prefix = key;
        var keys = [params[prefix + 'Bind']].concat(channel.aliases);
        var value = readNumber(values, keys);
        var min = num(params[prefix + 'Min'], 0);
        var max = num(params[prefix + 'Max'], 100);
        if (max <= min) max = min + 1;
        var digits = Math.round(clamp(num(params[prefix + 'Decimals'], 0), 0, 3));
        var unit = params[prefix + 'Unit'] == null ? '' : String(params[prefix + 'Unit']);
        var title = params[prefix + 'Title'] == null ? '' : String(params[prefix + 'Title']);
        var state = channelState(value, prefix);
        if (state === 'alarm') alarm++;
        else if (state === 'warn') warn++;
        else if (state === 'idle') idle++;

        var share = value === null ? 0 : clamp((value - min) / (max - min), 0, 1);
        refs.label.textContent = title;
        refs.value.textContent = value === null ? '—' :
          (digits === 0 ? String(Math.round(value)) : value.toFixed(digits));
        refs.unit.textContent = unit;
        refs.fill.style.width = (share * 100).toFixed(1) + '%';
        refs.fill.classList.toggle('warn', state === 'warn');
        refs.fill.classList.toggle('alarm', state === 'alarm');
        refs.row.setAttribute('data-state', state);
        refs.track.setAttribute('aria-label', title + ': ' + refs.value.textContent + ' ' + unit);
        refs.track.setAttribute('aria-valuemin', String(min));
        refs.track.setAttribute('aria-valuemax', String(max));
        if (value === null) refs.track.removeAttribute('aria-valuenow');
        else refs.track.setAttribute('aria-valuenow', String(value));
      });

      var level = alarm > 0 ? 'alarm' : warn > 0 ? 'warn' : idle > 0 ? 'idle' : 'ok';
      var summary = level === 'alarm' ? 'АВАРИЯ' : level === 'warn' ? 'ВНИМАНИЕ' :
        level === 'idle' ? 'НЕТ ДАННЫХ' : 'НОРМА';
      summaryEl.textContent = summary;
      summaryEl.setAttribute('data-level', level);
      card.setAttribute('data-level', level);
      card.setAttribute('aria-label', String(params.header || 'Датчики') + ': ' + summary);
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
