import { createRoad } from './road';

// Keep the instrument tab-local even when session storage is unavailable.
let memory,
  unsaved = false;
export function mountInstrument(root) {
  const scope = new AbortController();
  const on = (target, type, callback, options = {}) =>
    target.addEventListener(type, callback, { ...options, signal: scope.signal });
  const canvas = root.querySelector('#windshield');
  const rack = root.querySelector('#rack');
  const toggle = root.querySelector('#toggle');
  const controller = root.querySelector('#controller');
  let collapsed = false;
  const piano = root.querySelector('#piano');
  const sound = document.querySelector('.wave-bar #sound');
  const register = root.querySelector('#register');
  const replay = root.querySelector('#replay');
  const clear = root.querySelector('#clear');
  const readout = root.querySelector('#phrase');
  const announce = root.querySelector('#announcement');
  const letters = 'AWSEDFTGYHUJK';
  const tones = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B', 'C'];
  const storage = 'synthwave.visit06.performance';
  const capacity = 256;
  const played = new Set();
  const pluckMs = 255;
  let phrase = [],
    octave = 4,
    discovered = false,
    cursor = 0,
    takeStart = null;
  let generation = 0;
  let playback = null,
    audio = null,
    audible = false,
    output = null,
    limiter = null,
    echo = null;
  const held = new Map();
  const voices = new Set();
  const buttonTimers = Array(13);
  const keys = tones.map((tone, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.note = index;
    button.classList.toggle('sharp', tone.endsWith('♯'));
    button.style.setProperty('--ink', 'hsl(' + (326 - (134 * index) / 12) + ' 86% 79%)');
    const name = document.createElement('b'),
      shortcut = document.createElement('kbd');
    name.textContent = tone;
    shortcut.textContent = letters[index];
    button.append(name, shortcut);
    piano.append(button);
    return button;
  });
  function nameOf(index, range) {
    return tones[index] + (range + Number(index === 12));
  }
  function refresh() {
    register.value = octave;
    keys.forEach((key, i) =>
      key.setAttribute('aria-label', 'Play ' + nameOf(i, octave) + ' (' + letters[i] + ')'),
    );
    replay.disabled = clear.disabled = !phrase.length;
    replay.textContent = playback ? 'Stop' : 'Replay';
    replay.setAttribute('aria-pressed', String(Boolean(playback)));
    const latest = phrase.at(-1);
    readout.textContent = latest
      ? phrase.length +
        ' ' +
        (phrase.length === 1 ? 'note' : 'notes') +
        ' · ' +
        nameOf(latest.key, latest.octave)
      : '0 notes';
  }
  const notice = root.querySelector('.wave-storage');
  function storageStatus() {
    notice.hidden = !(unsaved && discovered);
  }
  function persist() {
    memory = JSON.stringify({ phrase, octave, discovered, collapsed, played: [...played] });
    try {
      sessionStorage.setItem(storage, memory);
      unsaved = false;
    } catch {
      unsaved = true;
    }
    storageStatus();
  }
  function readPhrase() {
    if (unsaved) return memory;
    try {
      return sessionStorage.getItem(storage) || memory;
    } catch {
      return memory;
    }
  }
  try {
    const stored = JSON.parse(readPhrase() || '{}');
    if (Number.isInteger(stored.octave) && stored.octave >= 2 && stored.octave <= 6)
      octave = stored.octave;
    if (Array.isArray(stored.phrase))
      phrase = stored.phrase
        .filter(
          (n) =>
            n &&
            Number.isInteger(n.key) &&
            n.key >= 0 &&
            n.key < 13 &&
            Number.isInteger(n.octave) &&
            n.octave >= 2 &&
            n.octave <= 6 &&
            Number.isFinite(n.at) &&
            n.at >= 0 &&
            n.at <= 86400000 &&
            Number.isFinite(n.hold) &&
            n.hold > 0 &&
            n.hold <= 86400000,
        )
        .sort((a, b) => a.at - b.at)
        .slice(-capacity);
    for (const index of Array.isArray(stored.played) ? stored.played : []) {
      if (Number.isInteger(index) && index >= 0 && index < keys.length) played.add(index);
    }
    for (const event of phrase) played.add(event.key);
    discovered = stored.discovered === true || phrase.length > 0;
    collapsed = discovered && stored.collapsed === true;
  } catch {
    /* Discard unreadable tab data. */
  }
  for (const index of played) keys[index].classList.add('known');
  function updatePlayer() {
    rack.inert = !discovered;
    rack.classList.toggle('discovered', discovered);
    controller.inert = collapsed;
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.textContent = collapsed ? 'Show player' : 'Hide player';
  }

  on(toggle, 'click', () => {
    collapsed = !collapsed;
    if (collapsed) {
      finishHeld();
      resetReplay();
    }
    updatePlayer();
    persist();
  });

  updatePlayer();
  rack.hidden = false;
  storageStatus();
  const road = createRoad(canvas, (index, time) => input(index, time), played, on);
  refresh();

  function makeSynth() {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    output = audio.createGain();
    output.gain.value = 0.6;
    limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 9;
    limiter.ratio.value = 7;
    output.connect(limiter).connect(audio.destination);
    echo = audio.createDelay(0.7);
    echo.delayTime.value = 0.29;
    const dark = audio.createBiquadFilter(),
      feedback = audio.createGain();
    dark.type = 'lowpass';
    dark.frequency.value = 1550;
    feedback.gain.value = 0.23;
    echo.connect(dark).connect(feedback).connect(echo);
    feedback.connect(output);
  }
  function attack(event, time, automaticRelease) {
    if (!audible || !audio || audio.state !== 'running') return null;
    const midi = (event.octave + 1) * 12 + event.key;
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const saw = audio.createOscillator(),
      triangle = audio.createOscillator();
    const filter = audio.createBiquadFilter(),
      envelope = audio.createGain(),
      pan = audio.createStereoPanner();
    saw.type = 'sawtooth';
    triangle.type = 'triangle';
    for (const oscillator of [saw, triangle]) oscillator.frequency.value = frequency;
    saw.detune.value = -4;
    triangle.detune.value = 6;
    filter.type = 'lowpass';
    filter.Q.value = 1.55;
    filter.frequency.setValueAtTime(Math.min(4800, frequency * 9), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(300, frequency * 1.5), time + 0.42);
    const gain = envelope.gain,
      sustain = 0.037,
      peak = 0.092;
    gain.setValueAtTime(0.0001, time);
    gain.exponentialRampToValueAtTime(peak, time + 0.016);
    gain.exponentialRampToValueAtTime(sustain, time + 0.3);
    pan.pan.value = (event.key - 6) * 0.092;
    saw.connect(filter);
    triangle.connect(filter);
    filter.connect(envelope).connect(pan);
    pan.connect(output);
    pan.connect(echo);
    saw.start(time);
    triangle.start(time);
    function release(at, tail = 0.26) {
      if (at <= time) {
        gain.cancelScheduledValues(0);
        gain.setValueAtTime(0.0001, at);
      } else {
        const elapsed = at - time;
        const amplitude =
          elapsed < 0.016
            ? 0.0001 * (peak / 0.0001) ** (elapsed / 0.016)
            : peak * (sustain / peak) ** Math.min(1, (elapsed - 0.016) / 0.284);
        gain.cancelScheduledValues(at);
        gain.setValueAtTime(Math.max(0.0001, amplitude), at);
      }
      gain.exponentialRampToValueAtTime(0.0001, at + tail);
      saw.stop(at + tail + 0.015);
      triangle.stop(at + tail + 0.02);
    }
    const voice = { release };
    voices.add(voice);
    triangle.onended = () => {
      voices.delete(voice);
      for (const node of [saw, triangle, filter, envelope, pan]) node.disconnect();
    };
    if (automaticRelease) release(time + event.hold / 1000);
    return voice;
  }
  function hush() {
    if (!audio) return;
    for (const voice of voices) voice.release(audio.currentTime, 0.025);
  }
  function flash(index, ms = 150) {
    if (!played.has(index)) {
      played.add(index);
      keys[index].classList.add('known');
    }
    road.strike(index);
    clearTimeout(buttonTimers[index]);
    keys[index].dataset.on = '';
    buttonTimers[index] = setTimeout(() => delete keys[index].dataset.on, ms);
  }
  function resetReplay(silence = true) {
    if (!playback) return;
    cancelAnimationFrame(playback.frame);
    if (silence) hush();
    playback = null;
    takeStart = null;
    refresh();
  }
  function input(index, timestamp = performance.now(), token = null) {
    if (!Number.isInteger(index) || index < 0 || index > 12 || (token && held.has(token))) return;
    resetReplay();
    if (!Number.isFinite(timestamp)) timestamp = performance.now();
    if (takeStart === null) {
      const prior = phrase.at(-1);
      const resumeAt = prior ? prior.at + Math.max(pluckMs, prior.hold) : 0;
      takeStart = timestamp - resumeAt;
    }
    const event = {
      key: index,
      octave,
      at: Math.max(0, Math.round(timestamp - takeStart)),
      hold: pluckMs,
    };
    phrase.push(event);
    // Multiple fingers can deliver move events out of timestamp order.
    phrase.sort((a, b) => a.at - b.at);
    if (phrase.length > capacity) {
      phrase.shift();
      const trim = phrase[0].at;
      phrase.forEach((n) => (n.at -= trim));
      takeStart += trim;
    }
    const voice = attack(event, audio?.currentTime || 0, !token);
    if (token) {
      held.set(token, { event, voice, stamp: timestamp });
      keys[index].classList.add('held');
    }
    cursor = index;
    const first = !discovered;
    discovered = true;
    flash(index);
    refresh();
    persist();
    if (first) {
      updatePlayer();
      announce.textContent = 'Instrument opened. Your notes are being kept for replay.';
    }
  }
  function releaseHeld(token, when = performance.now()) {
    const hit = held.get(token);
    if (!hit) return;
    held.delete(token);
    if (![...held.values()].some((other) => other.event.key === hit.event.key))
      keys[hit.event.key].classList.remove('held');
    hit.event.hold = Math.max(30, Math.round(when - hit.stamp));
    if (hit.voice && voices.has(hit.voice)) hit.voice.release(audio.currentTime);
    persist();
  }
  function finishHeld() {
    for (const token of held.keys()) releaseHeld(token);
  }
  function replayPhrase() {
    if (playback) {
      resetReplay();
      return;
    }
    if (!phrase.length) return;
    finishHeld();
    const now = performance.now();
    const end = Math.max(...phrase.map((n) => n.at + n.hold));
    playback = { started: now, audioIndex: 0, visualIndex: 0, frame: 0 };
    const tick = () => {
      if (!playback) return;
      const t = performance.now() - playback.started;
      // Web Audio schedules equal onsets at the same sample time. Paint follows the same clock.
      const audioBase = audio ? audio.currentTime - t / 1000 : 0;
      while (playback.audioIndex < phrase.length && phrase[playback.audioIndex].at <= t + 80) {
        const event = phrase[playback.audioIndex++];
        if (audible && event.at >= t - 65)
          attack(event, Math.max(audio.currentTime, audioBase + event.at / 1000), true);
      }
      while (playback.visualIndex < phrase.length && phrase[playback.visualIndex].at <= t) {
        const event = phrase[playback.visualIndex++];
        flash(event.key, Math.min(400, Math.max(125, event.hold)));
        readout.textContent =
          nameOf(event.key, event.octave) + ' · ' + playback.visualIndex + ' / ' + phrase.length;
      }
      if (t >= end + 300) {
        resetReplay(false);
        return;
      }
      playback.frame = requestAnimationFrame(tick);
    };
    refresh();
    tick();
  }
  on(replay, 'click', replayPhrase);
  on(clear, 'click', () => {
    resetReplay();
    finishHeld();
    hush();
    phrase = [];
    takeStart = null;
    road.clear();
    keys.forEach((key, i) => {
      clearTimeout(buttonTimers[i]);
      delete key.dataset.on;
    });
    refresh();
    persist();
    announce.textContent = 'Phrase cleared.';
  });
  function setRegister(value) {
    octave = Math.max(2, Math.min(6, value));
    refresh();
    persist();
    announce.textContent = 'Octave ' + octave;
  }
  on(register, 'change', () => setRegister(Number(register.value)));
  function keyboardFocus(target) {
    return target === canvas || (target instanceof HTMLElement && target.hasAttribute('data-note'));
  }
  on(document, 'keydown', (event) => {
    if (
      !keyboardFocus(event.target) ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.repeat
    )
      return;
    const i = letters.indexOf(event.key.length === 1 ? event.key.toUpperCase() : '?');
    if (i >= 0) {
      event.preventDefault();
      input(i, event.timeStamp, 'key:' + event.code);
    } else if (event.target === canvas && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      input(cursor, event.timeStamp, 'key:' + event.code);
    } else if (event.key === '[' || event.key === ']') {
      event.preventDefault();
      setRegister(octave + (event.key === ']' ? 1 : -1));
    } else if (event.target === canvas && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      cursor = (cursor + (event.key === 'ArrowRight' ? 1 : 12)) % 13;
      announce.textContent = nameOf(cursor, octave);
    }
  });
  on(document, 'keyup', (event) => releaseHeld('key:' + event.code, event.timeStamp));
  on(canvas, 'click', (event) => {
    if (!event.detail) input(cursor);
  });
  keys.forEach((key, i) => {
    on(key, 'pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      key.setPointerCapture(event.pointerId);
      input(i, event.timeStamp, 'ptr:' + event.pointerId);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      on(key, type, (event) => releaseHeld('ptr:' + event.pointerId, event.timeStamp));
    on(key, 'click', (event) => {
      if (!event.detail) input(i);
    });
  });
  on(sound, 'click', async () => {
    if (sound.disabled) return;
    const request = ++generation;
    sound.disabled = true;
    try {
      if (!audio) makeSynth();
      if (audible) {
        hush();
        audible = false;
        output.gain.setTargetAtTime(0, audio.currentTime, 0.009);
      } else {
        await audio.resume();
        if (generation !== request) return;
        audible = true;
        output.gain.setTargetAtTime(0.6, audio.currentTime, 0.008);
      }
      sound.textContent = audible ? 'Sound on ♫' : 'Sound off ♫';
      sound.setAttribute('aria-pressed', String(audible));
    } catch {
      if (generation !== request) return;
      announce.textContent = 'Sound could not start. Try enabling it again.';
    } finally {
      if (generation === request) sound.disabled = false;
    }
  });
  function leave() {
    generation++;
    sound.disabled = false;
    resetReplay();
    finishHeld();
    hush();
    takeStart = null;
    persist();
    if (audio) {
      output?.gain.setValueAtTime(0, audio.currentTime);
      if (audio.state !== 'closed') void audio.close().catch(() => {});
      audio = null;
      voices.clear();
    }
    audible = false;
    sound.textContent = 'Sound off ♫';
    sound.setAttribute('aria-pressed', 'false');
  }
  on(window, 'blur', finishHeld);
  on(window, 'pagehide', leave);
  on(window, 'strings:leave', leave);
  on(document, 'visibilitychange', () => {
    if (document.hidden) leave();
  });

  return () => {
    leave();
    scope.abort();
    road.dispose();
    buttonTimers.forEach(clearTimeout);
    piano.replaceChildren();
    rack.hidden = true;
  };
}
