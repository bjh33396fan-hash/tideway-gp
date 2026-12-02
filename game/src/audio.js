// TIDEWAY GP — sound, synthesized live with Web Audio: no audio files, no network. The
// engine hum follows speed, the skid hisses while drifting, the lights beep and the boost
// whooshes. Everything is guarded: with no user gesture yet the context stays suspended
// and the game stays silent; screenshot scenes never start it.
// ROLE: audio — engine, skid, beeps and boost, all synthesized.
export function createAudio() {
  let context = null;
  let engine = null;
  let engineGain = null;
  let skid = null;
  let skidGain = null;
  let enabled = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      engine = context.createOscillator();
      engine.type = 'sawtooth';
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      const engineFilter = context.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 900;
      engine.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(context.destination);
      engine.start();
      const skidBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = skidBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      skid = context.createBufferSource();
      skid.buffer = skidBuffer;
      skid.loop = true;
      const skidFilter = context.createBiquadFilter();
      skidFilter.type = 'bandpass';
      skidFilter.frequency.value = 2400;
      skidGain = context.createGain();
      skidGain.gain.value = 0;
      skid.connect(skidFilter);
      skidFilter.connect(skidGain);
      skidGain.connect(context.destination);
      skid.start();
      return true;
    } catch {
      return false;
    }
  }

  function unlock() {
    if (!ensure()) return;
    if (context.state === 'suspended') context.resume().catch(() => {});
    enabled = true;
  }

  function beep(freq, when, dur) {
    if (!enabled || !context) return;
    try {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.14, context.currentTime + when);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + when + dur);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start(context.currentTime + when);
      osc.stop(context.currentTime + when + dur + 0.02);
    } catch {
      // Sound is garnish: never let it break the race.
    }
  }

  return {
    unlock,
    /** The three red lights, then the green: beep, beep, beep, BEEP. */
    countdown() {
      beep(440, 0, 0.12);
      beep(440, 0.55, 0.12);
      beep(440, 1.1, 0.12);
      beep(880, 1.65, 0.4);
    },
    /** Called every frame while racing: speed 0..1, drifting, boosting. */
    update(speedRatio, drifting, boosting) {
      if (!enabled || !context || context.state !== 'running') return;
      try {
        engine.frequency.value = 70 + speedRatio * 190 + (boosting ? 60 : 0);
        engineGain.gain.value = 0.02 + speedRatio * 0.035;
        skidGain.gain.value = drifting ? 0.05 : 0;
      } catch {
        // See above.
      }
    },
    /** A short whoosh when boost fires. */
    boost() {
      if (!enabled || !context) return;
      try {
        const src = context.createBufferSource();
        src.buffer = skid.buffer;
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(600, context.currentTime);
        filter.frequency.exponentialRampToValueAtTime(3200, context.currentTime + 0.35);
        const gain = context.createGain();
        gain.gain.setValueAtTime(0.12, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.4);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(context.destination);
        src.start();
        src.stop(context.currentTime + 0.42);
      } catch {
        // See above.
      }
    },
  };
}
