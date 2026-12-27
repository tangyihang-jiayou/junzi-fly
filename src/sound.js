/* One gesture unlocks both the backing track and these short physical effects. */
(() => {
  'use strict';
  const file = 'assets/audio/wok.mp3';
  const pref = 'junzi.muted';
  const Context = window.AudioContext || window.webkitAudioContext;
  let ctx, output, score, noise, track, source, element, decoding;
  let muted = false, playing = false, paused = false, offset = 0, began = 0;
  try { muted = localStorage.getItem(pref) === 'yes'; } catch {}

  function fade(param, amount, tau) {
    const t = ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setTargetAtTime(amount, t, tau);
  }
  function init() {
    if (!Context) return;
    if (!ctx) {
      try { ctx = new Context({ latencyHint: 'interactive' }); } catch { return; }
      output = ctx.createGain();
      output.gain.value = muted || paused ? 0 : .85;
      const guard = ctx.createDynamicsCompressor();
      guard.threshold.value = -6;
      guard.knee.value = 4;
      guard.ratio.value = 10;
      guard.attack.value = .002;
      guard.release.value = .12;
      output.connect(guard).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      // A local double click can play an adjacent MP3, but fetch(file:) is blocked.
      if (location.protocol === 'file:' && !file.startsWith('data:')) {
        element = new Audio(file);
        element.loop = true;
        element.volume = .35;
      }
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  const musicGain = .36;
  function syncMusic() {
    if (!ctx) return;
    const audible = playing && !paused && !muted;
    if (element) {
      if (audible) {
        element.volume = musicGain;
        element.play().catch(() => {});
      } else {
        element.pause();
        if (!playing) element.currentTime = 0;
      }
      return;
    }
    if (!audible) {
      if (source) {
        fade(score.gain, 0, .045);
        offset = (ctx.currentTime - began) % track.duration;
        const last = score;
        source.onended = () => last.disconnect();
        source.stop(ctx.currentTime + .22);
        source = null;
      }
      if (!playing) offset = 0;
      return;
    }
    if (!track) {
      if (!decoding) {
        decoding = fetch(file)
          .then(r => r.arrayBuffer())
          .then(data => ctx.decodeAudioData(data))
          .then(buffer => { track = buffer; syncMusic(); })
          .catch(() => { decoding = null; });
      }
      return;
    }
    if (source) return;
    source = ctx.createBufferSource();
    source.buffer = track;
    source.loop = true;
    score = ctx.createGain();
    score.gain.value = 0;
    source.connect(score).connect(output);
    fade(score.gain, musicGain, .012);
    began = ctx.currentTime - offset;
    source.start(0, offset);
  }

  // Each envelope is borrowed by a single oscillator or filtered noise source.
  function hit(node, time, hold, duration, strength) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(strength, time + .003);
    gain.gain.setValueAtTime(strength, time + hold);
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
    node.connect(gain).connect(output);
  }
  function sweep(param, from, to, time, length) {
    param.setValueAtTime(from, time);
    param.exponentialRampToValueAtTime(to, time + length);
  }
  function tone(time, from, to, duration, strength, shape = 'sine', hold = .005) {
    const oscillator = ctx.createOscillator();
    oscillator.type = shape;
    sweep(oscillator.frequency, from, to, time, duration);
    hit(oscillator, time, hold, duration, strength);
    oscillator.start(time);
    oscillator.stop(time + duration);
    return oscillator;
  }
  function air(time, from, to, duration, strength, q = .7) {
    const buffer = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    buffer.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = q;
    sweep(filter.frequency, from, to, time, duration);
    buffer.connect(filter);
    hit(filter, time, duration * .12, duration, strength);
    buffer.start(time, Math.random() * .2);
    buffer.stop(time + duration);
  }
  function wok(t, pitch, gain) {
    // Inharmonic ringing modes of a metal bowl and a little oil sputter.
    tone(t, 395, 64, .102, gain * .82);
    air(t, 3650, 1400, .115, gain * .82);
    for (const [freq, vol, dur] of [[470, .56, .34], [842, .36, .22], [1518, .19, .185], [2420, .1, .12]]) {
      tone(t, freq * pitch, freq * pitch * .98, dur, gain * vol);
    }
  }
  function chirp(t, from, peak, end, duration, gain) {
    const o = tone(t, from, peak, duration, gain, 'triangle', duration * .55);
    o.frequency.cancelScheduledValues(t);
    sweep(o.frequency, from, peak, t, duration * .34);
    o.frequency.exponentialRampToValueAtTime(end, t + duration);
  }
  function fx(name, level = 0) {
    if (muted || paused) return;
    if (!ctx) init();
    if (!ctx) return;
    const t = ctx.currentTime;
    const p = 1 + Math.min(12, Math.max(+level || 0, 0)) * .027 + Math.random() * .035;
    switch (name) {
      case 'click':
        tone(t, 540, 240, .065, .155, 'triangle');
        air(t, 2800, 1200, .038, .16);
        break;
      case 'start':
        wok(t, .74, .28);
        air(t + .035, 580, 5600, .46, .19);
        chirp(t + .05, 245, 990, 1490, .23, .125);
        break;
      case 'bounce':
      case 'perfect':
        wok(t, p, .225);
        tone(t, 135 * p, 410 * p, .16, .19, 'triangle', .06);
        if (name === 'perfect') {
          tone(t + .035, 1310 * p, 1270 * p, .45, .104);
          tone(t + .048, 2520 * p, 2520 * p, .36, .046);
          air(t + .05, 5700, 7300, .27, .1);
        }
        break;
      case 'wall':
        tone(t, 365, 116, .118, .18, 'triangle');
        air(t, 1750, 870, .054, .13);
        break;
      case 'chili':
        air(t, 2400, 6900, .335, .25);
        for (let i = 0; i < 6; i++) {
          const f = 305 + Math.random() * 580;
          tone(t + .03 * i, f, f * 1.9, .06, .105);
        }
        break;
      case 'blue':
        chirp(t, 625, 845, 595, .114, .157);
        chirp(t + .112, 745, 1280, 820, .228, .139);
        break;
      case 'gull':
        for (const d of [0, .275]) {
          const length = d ? .19 : .25;
          air(t + d, 4100, 1860, length, .198, 3);
          chirp(t + d, 1600, 2060, 1260, length, .066);
          chirp(t + d, 795, 1016, 538, length, .11);
          chirp(t + d, 839, 1060, 650, length, .081);
        }
        break;
      case 'fever':
        if (source) {
          fade(score.gain, musicGain * .36, .01);
          score.gain.setTargetAtTime(musicGain, t + .29, .085);
        }
        air(t, 370, 7450, .74, .28);
        tone(t, 335, 49, .49, .285);
        for (let i = 0; i < 12; i++) {
          const f = 220 + i * 93;
          tone(t + i * .032, f, f * 2.05, .145, .132, 'triangle', .062);
        }
        wok(t + .43, 1.42, .244);
        break;
      case 'miss':
        chirp(t, 780, 880, 74, .485, .16);
        air(t, 2480, 540, .48, .133);
        wok(t + .43, .49, .32);
        wok(t + .56, .54, .11);
        break;
      case 'result':
        air(t, 4300, 850, .6, .16);
        wok(t, .85, .204);
        for (const f of [286, 294, 513, 748]) tone(t, f, f * 1.14, .94, .074);
    }
  }

  window.Sound = {
    init, fx,
    get muted() { return muted; },
    toggle() {
      init();
      muted = !muted;
      try { localStorage.setItem(pref, muted ? 'yes' : 'no'); } catch {}
      if (ctx) fade(output.gain, muted || paused ? 0 : .85, .008);
      syncMusic();
      return muted;
    },
    music(on) {
      if (on) init();
      playing = !!on;
      syncMusic();
    },
    pause(on) {
      paused = !!on;
      if (!paused && ctx) init();
      if (ctx) fade(output.gain, muted || paused ? 0 : .85, .008);
      syncMusic();
    }
  };
})();
