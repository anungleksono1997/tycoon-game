// Sound, generated with WebAudio oscillators only — no audio files, no network.
// A coin is two bright notes, a build is a low thud, an error is a dull buzz,
// a festival is a little fanfare, and a new day is a soft chime.
let ctx = null;
let muted = false;

function audioCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = AC ? new AC() : null;
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, when = 0) {
  const ac = audioCtx();
  if (!ac || muted) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ac.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(ac.currentTime + when);
    osc.stop(ac.currentTime + when + dur + 0.02);
  } catch {
    // Audio is decoration; a blocked context never stops the game.
  }
}

export function createAudio() {
  return {
    coin() { tone(1320, 0.09, 'sine', 0.12); tone(1760, 0.14, 'sine', 0.1, 0.07); },
    build() { tone(180, 0.16, 'triangle', 0.2); tone(90, 0.2, 'sine', 0.18, 0.05); },
    upgrade() { tone(520, 0.1, 'triangle', 0.14); tone(780, 0.12, 'triangle', 0.12, 0.08); },
    error() { tone(140, 0.18, 'sawtooth', 0.1); },
    click() { tone(660, 0.05, 'square', 0.05); },
    day() { tone(880, 0.12, 'sine', 0.1); tone(1174, 0.18, 'sine', 0.09, 0.1); },
    festival() {
      tone(523, 0.12, 'triangle', 0.14);
      tone(659, 0.12, 'triangle', 0.14, 0.1);
      tone(784, 0.2, 'triangle', 0.16, 0.2);
    },
    win() {
      tone(523, 0.16, 'triangle', 0.15);
      tone(659, 0.16, 'triangle', 0.15, 0.14);
      tone(784, 0.16, 'triangle', 0.15, 0.28);
      tone(1046, 0.3, 'triangle', 0.16, 0.42);
    },
    lose() { tone(392, 0.25, 'sine', 0.14); tone(311, 0.4, 'sine', 0.12, 0.2); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
  };
}
