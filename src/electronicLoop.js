export function createElectronicLoop(context) {
  const master = context.createGain();
  master.gain.value = 0.22;
  master.connect(context.destination);

  const noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const noise = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noise.length; i += 1) {
    noise[i] = Math.random() * 2 - 1;
  }

  const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 783.99, 987.77, 783.99];
  const bass = [65.41, 49, 55, 43.65];
  const stepDuration = 60 / 116 / 4;

  function playTone(frequency, time, duration, volume, type, cutoff) {
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, time);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, time);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscillator.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
  }

  function playKick(time) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(145, time);
    oscillator.frequency.exponentialRampToValueAtTime(48, time + 0.13);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(0.36, time + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.17);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(time);
    oscillator.stop(time + 0.18);
  }

  function playNoise(time, duration, volume, filterType, frequency) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();

    source.buffer = noiseBuffer;
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, time);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + 0.004);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    source.start(time);
    source.stop(time + duration + 0.01);
  }

  function scheduleStep(step, time) {
    if (step % 4 === 0) {
      playKick(time);
      playTone(bass[step / 4], time, 0.22, 0.12, "sawtooth", 260);
    }

    if (step % 2 === 0) {
      playTone(melody[step / 2], time, 0.19, 0.045, "triangle", 2600);
      playNoise(time, 0.045, 0.035, "highpass", 7500);
    }

    if (step === 4 || step === 12) {
      playNoise(time, 0.13, 0.1, "bandpass", 1800);
    }
  }

  let step = 0;
  let nextTime = context.currentTime + 0.05;

  function scheduleAhead() {
    while (nextTime < context.currentTime + 0.1) {
      scheduleStep(step, nextTime);
      step = (step + 1) % 16;
      nextTime += stepDuration;
    }
  }

  scheduleAhead();
  const timer = window.setInterval(scheduleAhead, 25);

  return {
    setMuted(muted) {
      master.gain.setTargetAtTime(muted ? 0 : 0.22, context.currentTime, 0.03);
    },
    stop() {
      window.clearInterval(timer);
      master.gain.setTargetAtTime(0, context.currentTime, 0.03);
      void context.close();
    },
  };
}
