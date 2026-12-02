// All sound is synthesised with WebAudio: short oscillator blips and a
// noise burst, no audio files. The context starts on the first gesture,
// so the page never needs a network request for sound.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (context) return true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = 0.25;
      master.connect(context.destination);
      const length = Math.floor(context.sampleRate * 0.3);
      noiseBuffer = context.createBuffer(1, length, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      return false;
    }
    return true;
  }

  function tone(freqStart, freqEnd, seconds, type, volume) {
    if (!ensure() || muted) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, volume, lowpass) {
    if (!ensure() || muted) return;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
    source.stop(now + seconds + 0.02);
  }

  return {
    unlock() {
      ensure();
      if (context && context.state === 'suspended') void context.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      tone(880, 320, 0.08, 'square', 0.12);
    },
    boom() {
      noise(0.35, 0.5, 900);
      tone(160, 40, 0.3, 'sawtooth', 0.25);
    },
    pickup() {
      tone(660, 990, 0.09, 'sine', 0.2);
      tone(990, 1320, 0.12, 'sine', 0.15);
    },
    graze() {
      tone(1400, 1800, 0.06, 'triangle', 0.12);
    },
    powerup() {
      tone(523, 523, 0.09, 'triangle', 0.2);
      tone(659, 659, 0.09, 'triangle', 0.2);
      tone(784, 784, 0.14, 'triangle', 0.2);
    },
    waveClear() {
      tone(392, 392, 0.1, 'triangle', 0.2);
      tone(523, 523, 0.1, 'triangle', 0.2);
      tone(659, 659, 0.18, 'triangle', 0.22);
    },
    hurt() {
      tone(220, 55, 0.35, 'sawtooth', 0.3);
      noise(0.2, 0.3, 600);
    },
    gameOver() {
      tone(392, 392, 0.18, 'triangle', 0.22);
      tone(311, 311, 0.18, 'triangle', 0.22);
      tone(233, 180, 0.4, 'triangle', 0.22);
    },
  };
}
