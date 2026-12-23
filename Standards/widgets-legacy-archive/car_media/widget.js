/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
/* Медиацентр HMI: трек, исполнитель, воспроизведение и громкость — только из scene.values.
   Кнопки отправляют set/pulse по контракту live.js; состояние НЕ переключается оптимистично:
   индикация меняется только после подтверждённых данных от панели. */
(function () {
  'use strict';

  var DEFAULTS = {
    title: 'МЕДИАЦЕНТР',
    bind: 'track',
    playBind: 'play',
    volumeBind: 'volume',
    artistBind: 'artist',
    track: '—',
    artist: '',
    play: false,
    volume: 0,
    volumeMax: 100,
    volumeUnit: '%',
    volumeDigits: 0,
    bars: 12,
    prevKey: 'mediaPrev',
    nextKey: 'mediaNext',
    playKey: 'play',
    disabled: false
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

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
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
    return null;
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

  function readText(values, keys) {
    if (values && typeof values === 'object') {
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        if (!key || !Object.prototype.hasOwnProperty.call(values, key)) continue;
        if (values[key] != null && String(values[key]).trim() !== '') return String(values[key]);
      }
    }
    return null;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function run() {
    var query = new URLSearchParams(window.location.search || '');
    var queryProps = {};
    query.forEach(function (value, key) { queryProps[key] = value; });
    var embedded = false;
    try { embedded = window.parent !== window; } catch (error) {}

    var root = document.getElementById('wb');
    var card = el('div', 'media');
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', 'Медиацентр');

    var head = el('div', 'm-head');
    var titleEl = el('span', 'm-kicker', 'МЕДИАЦЕНТР');
    var statusEl = el('span', 'm-status', '—');
    head.appendChild(titleEl);
    head.appendChild(statusEl);

    var trackEl = el('div', 'm-track', '—');
    var artistEl = el('div', 'm-artist');
    var eqEl = el('div', 'm-eq');
    eqEl.setAttribute('role', 'img');

    var row = el('div', 'm-row');
    var controls = el('div', 'm-controls');
    var prevBtn = el('button', 'mbtn prev', '⏮');
    prevBtn.type = 'button';
    prevBtn.setAttribute('aria-label', 'Предыдущий трек');
    prevBtn.title = 'Предыдущий трек';
    var playBtn = el('button', 'mbtn play', '▶');
    playBtn.type = 'button';
    var nextBtn = el('button', 'mbtn next', '⏭');
    nextBtn.type = 'button';
    nextBtn.setAttribute('aria-label', 'Следующий трек');
    nextBtn.title = 'Следующий трек';
    controls.appendChild(prevBtn);
    controls.appendChild(playBtn);
    controls.appendChild(nextBtn);
    var volumeEl = el('span', 'm-volume', '—');
    volumeEl.title = 'Громкость';
    row.appendChild(controls);
    row.appendChild(volumeEl);

    var feedbackEl = el('div', 'm-feedback', '');
    feedbackEl.setAttribute('aria-live', 'polite');

    card.appendChild(head);
    card.appendChild(trackEl);
    card.appendChild(artistEl);
    card.appendChild(eqEl);
    card.appendChild(row);
    card.appendChild(feedbackEl);
    root.appendChild(card);

    var params = merge(DEFAULTS, queryProps);
    var values = merge(queryProps);
    var currentPlaying = false;
    var builtBars = -1;

    function readTrack() {
      var text = readText(values, [params.bind, 'track', 'mediaTrack', 'value']);
      return text == null ? '' : text;
    }

    function setFeedback(text) {
      feedbackEl.textContent = text || '';
    }

    function buildBars(count) {
      eqEl.textContent = '';
      for (var i = 0; i < count; i++) {
        var bar = document.createElement('span');
        bar.setAttribute('aria-hidden', 'true');
        eqEl.appendChild(bar);
      }
      builtBars = count;
    }

    function render() {
      var title = params.title == null ? '' : String(params.title);
      titleEl.textContent = title;

      var track = readTrack();
      trackEl.textContent = track || '—';
      trackEl.title = track || 'Трек не передан';

      var artist = readText(values, [params.artistBind, 'artist', 'mediaArtist']);
      artistEl.textContent = artist || '';
      artistEl.hidden = !artist;

      var playState = readFlag(values, [params.playBind, 'play', 'playing', 'mediaPlay']);
      currentPlaying = playState === true;
      statusEl.textContent = playState === null ? '—' : (currentPlaying ? 'ВОСПРОИЗВЕДЕНИЕ' : 'ПАУЗА');
      statusEl.setAttribute('data-state', playState === null ? 'idle' : (currentPlaying ? 'playing' : 'paused'));

      var volume = readNumber(values, [params.volumeBind, 'volume', 'mediaVolume']);
      var vMax = num(params.volumeMax, DEFAULTS.volumeMax);
      if (!(vMax > 0)) vMax = DEFAULTS.volumeMax;
      var digits = Math.round(clamp(num(params.volumeDigits, DEFAULTS.volumeDigits), 0, 3));
      var unit = params.volumeUnit == null ? '' : String(params.volumeUnit);
      if (volume === null) {
        volumeEl.textContent = '—';
      } else {
        var shown = digits === 0 ? String(Math.round(volume)) : volume.toFixed(digits);
        volumeEl.textContent = shown + (unit === '%' ? '%' : (unit ? ' ' + unit : ''));
      }
      volumeEl.title = 'Громкость: ' + (volume === null ? '—' : volumeEl.textContent);
      volumeEl.setAttribute('data-volume', volume === null ? '' : String(volume));

      var barCount = Math.round(clamp(num(params.bars, DEFAULTS.bars), 1, 32));
      if (barCount !== builtBars) buildBars(barCount);
      var share = volume === null ? 0 : clamp(volume / vMax, 0, 1);
      var lit = currentPlaying && volume !== null ? Math.round(share * barCount) : 0;
      Array.prototype.forEach.call(eqEl.children, function (bar, index) {
        bar.classList.toggle('on', index < lit);
      });
      eqEl.setAttribute('aria-label', 'Уровень громкости: ' + (volume === null ? '—' : volumeEl.textContent));
      eqEl.setAttribute('data-lit', String(lit));

      var disabled = isOn(params.disabled);
      prevBtn.disabled = disabled;
      nextBtn.disabled = disabled;
      playBtn.disabled = disabled;
      playBtn.textContent = currentPlaying ? '⏸' : '▶';
      playBtn.setAttribute('aria-label', currentPlaying ? 'Пауза' : 'Воспроизвести');
      playBtn.title = currentPlaying ? 'Пауза' : 'Воспроизвести';
      playBtn.setAttribute('aria-pressed', currentPlaying ? 'true' : 'false');

      card.setAttribute('aria-label', 'Медиацентр: ' + (track || 'трек не передан') + ', ' +
        (playState === null ? 'состояние неизвестно' : statusEl.textContent.toLowerCase()) +
        ', громкость ' + volumeEl.textContent);
    }

    function post(action, payload) {
      if (!embedded) {
        setFeedback('Нет родительской панели: команда не отправлена');
        return false;
      }
      try {
        window.parent.postMessage({
          source: 'sia-widget',
          type: 'action',
          action: action,
          payload: payload
        }, '*');
        return true;
      } catch (error) {
        setFeedback('Ошибка отправки команды');
        return false;
      }
    }

    function sendPulse(key, label) {
      if (isOn(params.disabled)) return;
      if (!key) {
        setFeedback('Не задан ключ действия: ' + label);
        return;
      }
      if (post('pulse', { key: key, value: 1 })) {
        setFeedback('Отправлено: ' + label + ' · ожидание данных');
      }
    }

    prevBtn.addEventListener('click', function () {
      sendPulse(params.prevKey == null ? '' : String(params.prevKey), 'предыдущий трек');
    });

    nextBtn.addEventListener('click', function () {
      sendPulse(params.nextKey == null ? '' : String(params.nextKey), 'следующий трек');
    });

    playBtn.addEventListener('click', function () {
      if (isOn(params.disabled)) return;
      var key = params.playKey == null ? '' : String(params.playKey);
      if (!key) {
        setFeedback('Не задан ключ действия: воспроизведение');
        return;
      }
      var desired = !currentPlaying;
      if (post('set', { key: key, value: desired ? 1 : 0 })) {
        setFeedback('Отправлено: ' + key + ' = ' + (desired ? 1 : 0) + ' · ожидание данных');
      }
    });

    function onMessage(event) {
      var message = event && event.data;
      if (!message || message.source !== 'sia-scene' || message.type !== 'values') return;
      var props = message.values && typeof message.values === 'object' ? message.values : {};
      var scene = props.scene && typeof props.scene === 'object' && props.scene.values &&
        typeof props.scene.values === 'object' ? props.scene.values : props;
      params = merge(DEFAULTS, queryProps, props);
      delete params.scene;
      values = scene;
      setFeedback('');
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
