let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a crisp mechanical rotary landline telephone click/tick burst
 * timed to accompany the 360-degree icon spin.
 */
export function playRotaryTelephoneTick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const tickOffsetsSec = [0, 0.065, 0.13, 0.195, 0.26, 0.34];

  tickOffsetsSec.forEach((offset, idx) => {
    const start = ctx.currentTime + offset;
    const isFinalStopClick = idx === tickOffsetsSec.length - 1;

    // 1. Short filtered mechanical noise transient
    const bufferSize = Math.floor(ctx.sampleRate * 0.018);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(isFinalStopClick ? 1950 : 2400, start);
    bandpass.Q.setValueAtTime(2.6, start);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(isFinalStopClick ? 0.38 : 0.24, start);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, start + 0.022);

    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(start);
    noise.stop(start + 0.024);

    // 2. Resonant plastic/metallic body thud
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isFinalStopClick ? 520 : 780, start);
    osc.frequency.exponentialRampToValueAtTime(160, start + 0.022);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(isFinalStopClick ? 0.26 : 0.16, start);
    oscGain.gain.exponentialRampToValueAtTime(0.001, start + 0.025);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.028);
  });
}
