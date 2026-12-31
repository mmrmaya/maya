/**
 * Tamamen internetsiz Web Audio API ses motoru:
 * - Yumuşak görev bitiş melodisi, damga sesi, kutlama sesi
 * - Ortam sesleri (Odak Radyosu): Yağmur, Daktilo, Şömine, Gece
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function playSoftChime(enabled = true): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  const now = ctx.currentTime;
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + i * 0.13);
    gain.gain.setValueAtTime(0.001, now + i * 0.13);
    gain.gain.exponentialRampToValueAtTime(0.11, now + i * 0.13 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.13 + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.13);
    osc.stop(now + i * 0.13 + 0.5);
  });
}

export function playStampSound(enabled = true): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(240, now);
  osc.frequency.exponentialRampToValueAtTime(95, now + 0.08);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.11);
}

export function playCelebrationSound(enabled = true): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
  const now = ctx.currentTime;
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.09);
    gain.gain.setValueAtTime(0.001, now + i * 0.09);
    gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.09 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.09);
    osc.stop(now + i * 0.09 + 0.38);
  });
}

export type AmbientKind = 'off' | 'rain' | 'fireplace' | 'typewriter' | 'night' | 'lofi' | 'piano' | 'library';

let ambientStopper: (() => void) | null = null;
let currentAmbient: AmbientKind = 'off';
let currentMasterGain: GainNode | null = null;
let currentVolume = 0.25;

export function getAmbientKind(): AmbientKind {
  return currentAmbient;
}

export function getAmbientVolume(): number {
  return currentVolume;
}

export function setAmbientVolume(volume: number): void {
  currentVolume = Math.max(0.02, Math.min(1, volume));
  if (currentMasterGain) {
    currentMasterGain.gain.value = currentVolume;
  }
}

export function setAmbientSound(kind: AmbientKind, volume = currentVolume): void {
  if (ambientStopper) {
    ambientStopper();
    ambientStopper = null;
  }
  currentMasterGain = null;
  currentAmbient = kind;
  currentVolume = Math.max(0.02, Math.min(1, volume));
  if (kind === 'off') return;

  const ctx = getCtx();
  if (!ctx) return;

  const master = ctx.createGain();
  master.gain.value = currentVolume;
  master.connect(ctx.destination);
  currentMasterGain = master;

  if (kind === 'rain' || kind === 'fireplace') {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Brown/pink noise yumuşatması
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = kind === 'rain' ? lastOut * 2.5 : lastOut * 3.2;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = kind === 'rain' ? 'bandpass' : 'lowpass';
    filter.frequency.value = kind === 'rain' ? 1100 : 380;
    filter.Q.value = kind === 'rain' ? 0.6 : 1.0;

    source.connect(filter);
    filter.connect(master);
    source.start();

    let crackleTimer: number | null = null;
    if (kind === 'fireplace') {
      crackleTimer = window.setInterval(() => {
        if (Math.random() > 0.45) return;
        const now = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(120 + Math.random() * 260, now);
        g.gain.setValueAtTime(0.05, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
        o.connect(g);
        g.connect(master);
        o.start(now);
        o.stop(now + 0.03);
      }, 280);
    }

    ambientStopper = () => {
      try {
        source.stop();
      } catch {
        // ignore
      }
      if (crackleTimer !== null) clearInterval(crackleTimer);
      master.disconnect();
    };
    return;
  }

  if (kind === 'typewriter') {
    const timer = window.setInterval(() => {
      if (Math.random() > 0.65) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(700 + Math.random() * 450, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.025);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.035);
    }, 170);

    ambientStopper = () => {
      clearInterval(timer);
      master.disconnect();
    };
    return;
  }

  if (kind === 'night') {
    const timer = window.setInterval(() => {
      if (Math.random() > 0.4) return;
      const now = ctx.currentTime;
      for (let k = 0; k < 3; k++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(3400 + k * 90, now + k * 0.06);
        g.gain.setValueAtTime(0.001, now + k * 0.06);
        g.gain.exponentialRampToValueAtTime(0.04, now + k * 0.06 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + k * 0.06 + 0.045);
        osc.connect(g);
        g.connect(master);
        osc.start(now + k * 0.06);
        osc.stop(now + k * 0.06 + 0.05);
      }
    }, 1300);

    ambientStopper = () => {
      clearInterval(timer);
      master.disconnect();
    };
    return;
  }

  if (kind === 'lofi') {
    // Yumuşak Lofi Kafe Rhodes akorları (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
    const chords = [
      [349.23, 440.0, 523.25, 659.25],
      [329.63, 392.0, 493.88, 587.33],
      [293.66, 349.23, 440.0, 523.25],
      [261.63, 329.63, 392.0, 493.88],
    ];
    let step = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 950;
    lp.connect(master);

    const playChord = () => {
      const now = ctx.currentTime;
      const chord = chords[step % chords.length];
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq * 0.5, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(0.06, now + 0.18);
        g.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
        osc.connect(g);
        g.connect(lp);
        osc.start(now);
        osc.stop(now + 2.5);
      });
      step++;
    };
    playChord();
    const timer = window.setInterval(playChord, 2600);
    ambientStopper = () => {
      clearInterval(timer);
      lp.disconnect();
      master.disconnect();
    };
    return;
  }

  if (kind === 'piano') {
    // Huzurlu pentatonik yumuşak piyano notaları
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const playNote = () => {
      const now = ctx.currentTime;
      const freq = scale[Math.floor(Math.random() * scale.length)];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.11, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 2.0);
    };
    playNote();
    const timer = window.setInterval(playNote, 1750);
    ambientStopper = () => {
      clearInterval(timer);
      master.disconnect();
    };
    return;
  }

  if (kind === 'library') {
    // Kütüphane: çok hafif sıcak oda sesi + ara sıra sayfa çevirme fısıltısı
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 1.1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    source.connect(lp);
    lp.connect(master);
    source.start();

    const pageTimer = window.setInterval(() => {
      if (Math.random() > 0.35) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.12);
      g.gain.setValueAtTime(0.025, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.15);
    }, 3200);

    ambientStopper = () => {
      try {
        source.stop();
      } catch {
        // ignore
      }
      clearInterval(pageTimer);
      lp.disconnect();
      master.disconnect();
    };
  }
}
