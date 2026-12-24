// A single instance of the AudioContext to prevent memory leaks
let audioCtx: AudioContext | null = null;

const initAudio = () => {
  if (typeof window === "undefined") return null;
  // Browsers require a user interaction before allowing audio. 
  // Since these are triggered by clicks, this will always succeed.
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
};

export const prewarmAudio = () => {
  try {
    initAudio();
  } catch {
    // silently fail
  }
};

// --- 1. SOFT ELEGANT THUD (Right-click) - VIP Feeling ---
export const playThud = () => {
  try {
    const ctx = initAudio();
    if (!ctx) return;
    const now = ctx.currentTime;

    // A descending musical drop: two staggered harmonic tones going downward
    const createTone = (frequency: number, start: number, duration: number, volume: number) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      harmonic.type = "sine";
      osc.frequency.value = frequency;
      harmonic.frequency.value = frequency * 0.5; // Sub-octave for warmth

      osc.connect(gain);
      harmonic.connect(gain);
      gain.connect(ctx.destination);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.start(start);
      harmonic.start(start);
      osc.stop(start + duration);
      harmonic.stop(start + duration);
    };

    createTone(220, now, 0.22, 0.05);          // A3 — warm thump
    createTone(146.83, now + 0.07, 0.25, 0.04); // D3 — low resolving drop
  } catch {
    // Silently fail
  }
};

// --- 2. SOFT ELEGANT CLICK (For SystemOverride) - VIP Feeling ---
export const playMechanicalClick = (isPressDown: boolean) => {
  try {
    const ctx = initAudio();
    if (!ctx) return;
    const now = ctx.currentTime;

    const createTone = (frequency: number, start: number, duration: number, volume: number) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      harmonic.type = "sine";
      osc.frequency.value = frequency;
      harmonic.frequency.value = frequency * 2;

      osc.connect(gain);
      harmonic.connect(gain);
      gain.connect(ctx.destination);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.start(start);
      harmonic.start(start);
      osc.stop(start + duration);
      harmonic.stop(start + duration);
    };

    if (isPressDown) {
      // Press: quick ascending two-note tap — E5 → A5
      createTone(659.25, now, 0.1, 0.04);
      createTone(880, now + 0.045, 0.12, 0.03);
    } else {
      // Release: gentle descending resolution — A5 → E5
      createTone(880, now, 0.1, 0.035);
      createTone(659.25, now + 0.045, 0.12, 0.025);
    }
  } catch {
    // Silently fail
  }
};

// --- 3. SOFT ELEGANT TICK (For Mobile Menus & Pagination) - VIP Feeling ---
export const playTick = () => {
  try {
    const ctx = initAudio();
    if (!ctx) return;
    const now = ctx.currentTime;

    const createTone = (frequency: number, start: number, duration: number, volume: number) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      harmonic.type = "sine";
      osc.frequency.value = frequency;
      harmonic.frequency.value = frequency * 2;

      osc.connect(gain);
      harmonic.connect(gain);
      gain.connect(ctx.destination);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.start(start);
      harmonic.start(start);
      osc.stop(start + duration);
      harmonic.stop(start + duration);
    };

    // A bright, airy upward chime — C6 → E6
    createTone(1046.50, now, 0.12, 0.03);
    createTone(1318.51, now + 0.05, 0.14, 0.025);
  } catch {
    // Silently fail
  }
};

// --- 4. SOFT ELEGANT CLACK (For Theme Switcher) - VIP Feeling ---
export const playClack = () => {
  try {
    const ctx = initAudio();
    if (!ctx) return;
    const now = ctx.currentTime;

    const createTone = (frequency: number, start: number, duration: number, volume: number) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      harmonic.type = "sine";
      osc.frequency.value = frequency;
      harmonic.frequency.value = frequency * 1.5; // Perfect 5th for a major-chord feel

      osc.connect(gain);
      harmonic.connect(gain);
      gain.connect(ctx.destination);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.start(start);
      harmonic.start(start);
      osc.stop(start + duration);
      harmonic.stop(start + duration);
    };

    // A rounded mid-tone shift — G4 → B4, like a satisfying toggle
    createTone(392, now, 0.16, 0.04);
    createTone(493.88, now + 0.07, 0.18, 0.035);
  } catch {
    // Silently fail
  }
};

// --- 5. VIP Confirmation Chime ---
export const playPowerUp = () => {
  try {
    const ctx = initAudio();
    if (!ctx) return;

    const now = ctx.currentTime;

    const createTone = (
      frequency: number,
      start: number,
      duration: number,
      volume: number
    ) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      harmonic.type = "sine";

      osc.frequency.value = frequency;
      harmonic.frequency.value = frequency * 2;

      harmonic.connect(gain);
      osc.connect(gain);
      gain.connect(ctx.destination);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.start(start);
      harmonic.start(start);

      osc.stop(start + duration);
      harmonic.stop(start + duration);
    };

    createTone(880, now, 0.18, 0.04);        // A5
    createTone(1318.51, now + 0.06, 0.22, 0.03); // E6
  } catch {
    // Silently fail
  }
};

// --- 8. MECHANICAL KEY CLICK (For Contact Form Typing) ---
// Soft, tingly, satisfying — three synthesised layers per keystroke:
//   Layer 1 · Click transient  : bandpass-filtered white noise (0–16 ms)
//   Layer 2 · Keycap ring      : sine at ½ base freq — the "tingly" overtone (0–70 ms)
//   Layer 3 · Bottom-out thud  : low triangle at +18 ms (18–63 ms)
//
// Natural variation:
//   • ±8% pitch variance   → no two keystrokes sound identical
//   • Left hand ≈ 6% lower, right hand ≈ 6% higher → mirrors keyboard topology
//   • ±15% volume jitter on the transient → organic dynamics
export const playKeyClick = (hand: "left" | "right" = "left") => {
  try {
    const ctx = initAudio();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Pitch and volume variation per keystroke
    const pitchVar  = 0.92 + Math.random() * 0.16;          // ±8%
    const handPitch = hand === "left" ? 0.94 : 1.06;         // left slightly lower
    const baseFreq  = 3600 * pitchVar * handPitch;

    // ── Layer 1: Click transient (14 ms bandpass noise) ───────────────────
    const bufSize = Math.floor(ctx.sampleRate * 0.014);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const bufData = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) bufData[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const clickBand = ctx.createBiquadFilter();
    clickBand.type = "bandpass";
    clickBand.frequency.value = baseFreq;
    clickBand.Q.value = 4.0;

    const clickGain = ctx.createGain();
    const clickPeak = 0.048 + Math.random() * 0.014; // slight volume jitter
    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.exponentialRampToValueAtTime(clickPeak, now + 0.002);
    clickGain.gain.exponentialRampToValueAtTime(0.0001,    now + 0.016);

    noise.connect(clickBand);
    clickBand.connect(clickGain);
    clickGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.016);

    // ── Layer 2: Keycap ring — sine at ½ baseFreq (~1 800 Hz) ─────────────
    const ringOsc  = ctx.createOscillator();
    const ringGain = ctx.createGain();
    ringOsc.type = "sine";
    ringOsc.frequency.value = baseFreq * 0.5;
    ringGain.gain.setValueAtTime(0.0001, now);
    ringGain.gain.exponentialRampToValueAtTime(0.020, now + 0.003);
    ringGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    ringOsc.connect(ringGain);
    ringGain.connect(ctx.destination);
    ringOsc.start(now);
    ringOsc.stop(now + 0.07);

    // ── Layer 3: Bottom-out thud — low triangle at +18 ms ─────────────────
    const thudStart = now + 0.018;
    const thudOsc   = ctx.createOscillator();
    const thudGain  = ctx.createGain();
    thudOsc.type = "triangle";
    thudOsc.frequency.value = 175 * pitchVar;
    thudGain.gain.setValueAtTime(0.0001,  thudStart);
    thudGain.gain.exponentialRampToValueAtTime(0.014, thudStart + 0.005);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, thudStart + 0.045);
    thudOsc.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(thudStart);
    thudOsc.stop(thudStart + 0.045);
  } catch {
    // Silently fail
  }
};
