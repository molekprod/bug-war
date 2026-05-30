/**
 * Game Audio Synthesizer using Web Audio API
 * Generates warm, organic, zero-dependency sound effects procedurally.
 */

let audioCtx: AudioContext | null = null;
let isMutedValue = false;
let lastQueenDamageTime = 0;

// Safe lazy initializer for the AudioContext
function getAudioContext(): AudioContext | null {
  if (isMutedValue) return null;
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch {
      return null;
    }
  }
  // Resume if suspended by browser autoplay policy
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export const gameAudio = {
  isMuted() {
    return isMutedValue;
  },

  setMuted(muted: boolean) {
    isMutedValue = muted;
    if (muted && audioCtx) {
      audioCtx.close().then(() => {
        audioCtx = null;
      });
    }
  },

  /**
   * Sound of rapid light shots (Dardeurs / Reine)
   */
  playPeck() {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    // Lowered frequency (310 -> 90) for a softer, organic pop
    osc.frequency.setValueAtTime(310, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.09);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(450, ctx.currentTime);

    gain.gain.setValueAtTime(0.012, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.09);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  },

  /**
   * Sound of Scarabée shotgun blast (heavy, noisy dispersion)
   */
  playShotgun() {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    // Swapped sawtooth to triangle for a cooler, punchier thud
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.18);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(450, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.18);

    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    // Warm, filtered noise simulation rather than triangle screech
    const noiseOsc = ctx.createOscillator();
    const noiseFilter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();
    
    noiseOsc.type = 'sawtooth';
    noiseOsc.frequency.setValueAtTime(320, ctx.currentTime);
    noiseOsc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.12);
    
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(250, ctx.currentTime);

    noiseGain.gain.setValueAtTime(0.015, ctx.currentTime);
    noiseGain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.12);

    noiseOsc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.2);
    noiseOsc.start();
    noiseOsc.stop(ctx.currentTime + 0.12);
  },

  /**
   * Laser charging Sniper discharge chord (Mantes)
   */
  playSniper() {
    const ctx = getAudioContext();
    if (!ctx) return;

    const currentTime = ctx.currentTime;
    
    // Core sine laser - dropped from 1200Hz to 680Hz for executive elegance
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, currentTime);
    osc.frequency.exponentialRampToValueAtTime(120, currentTime + 0.32);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, currentTime);

    gain.gain.setValueAtTime(0.02, currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, currentTime + 0.34);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    // Subharmonic bass undertone for real sci-fi punch
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    const subFilter = ctx.createBiquadFilter();
    
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(340, currentTime);
    subOsc.frequency.exponentialRampToValueAtTime(60, currentTime + 0.32);
    
    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(300, currentTime);

    subGain.gain.setValueAtTime(0.01, currentTime);
    subGain.gain.exponentialRampToValueAtTime(0.001, currentTime + 0.34);

    subOsc.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(ctx.destination);

    osc.start();
    subOsc.start();
    osc.stop(currentTime + 0.34);
    subOsc.stop(currentTime + 0.34);
  },

  /**
   * Spore launch sound (Whoosh sound)
   */
  playLaunchSpore() {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(60, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.15);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(350, ctx.currentTime);

    gain.gain.setValueAtTime(0.015, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.16);
  },

  /**
   * Spore Detonation / Mine Explosion (Magnificent, soft, organic bio-mechanical deep blast)
   */
  playExplosion(radiusFactor = 1.0) {
    const ctx = getAudioContext();
    if (!ctx) return;

    const currentTime = ctx.currentTime;
    const duration = 0.75 * Math.max(0.7, radiusFactor);

    // 1. Deep sub-bass floor shaker (triangle wave, heavy low-pass)
    const subOsc = ctx.createOscillator();
    const subFilter = ctx.createBiquadFilter();
    const subGain = ctx.createGain();
    
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(100, currentTime);
    subOsc.frequency.exponentialRampToValueAtTime(20, currentTime + duration * 0.9);

    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(180, currentTime);
    subFilter.frequency.exponentialRampToValueAtTime(45, currentTime + duration);

    subGain.gain.setValueAtTime(0.08 * radiusFactor, currentTime);
    subGain.gain.exponentialRampToValueAtTime(0.001, currentTime + duration);

    subOsc.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(ctx.destination);

    // 2. Fleshy/impact body thud (sawtooth heavily dampened)
    const bodyOsc = ctx.createOscillator();
    const bodyFilter = ctx.createBiquadFilter();
    const bodyGain = ctx.createGain();

    bodyOsc.type = 'sawtooth';
    bodyOsc.frequency.setValueAtTime(150, currentTime);
    bodyOsc.frequency.exponentialRampToValueAtTime(32, currentTime + 0.35);

    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(120, currentTime);
    bodyFilter.frequency.exponentialRampToValueAtTime(40, currentTime + 0.35);

    bodyGain.gain.setValueAtTime(0.05 * radiusFactor, currentTime);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, currentTime + 0.38);

    bodyOsc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(ctx.destination);

    // 3. Biomechanical gaseous dispersion hiss (low-passed swept sine for a pristine splash)
    const puffOsc = ctx.createOscillator();
    const puffFilter = ctx.createBiquadFilter();
    const puffGain = ctx.createGain();

    puffOsc.type = 'sine';
    puffOsc.frequency.setValueAtTime(320, currentTime);
    puffOsc.frequency.exponentialRampToValueAtTime(80, currentTime + 0.42);

    puffFilter.type = 'lowpass';
    puffFilter.frequency.setValueAtTime(250, currentTime);

    puffGain.gain.setValueAtTime(0.02 * radiusFactor, currentTime);
    puffGain.gain.exponentialRampToValueAtTime(0.001, currentTime + 0.45);

    puffOsc.connect(puffFilter);
    puffFilter.connect(puffGain);
    puffGain.connect(ctx.destination);

    subOsc.start(currentTime);
    bodyOsc.start(currentTime);
    puffOsc.start(currentTime);

    subOsc.stop(currentTime + duration);
    bodyOsc.stop(currentTime + 0.38);
    puffOsc.stop(currentTime + 0.45);
  },

  /**
   * Sound played when the Queen takes raw hits (emergency warning organic warmth vibe)
   */
  playQueenDamage() {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Throttle: only play once every 320ms to avoid machine-gun buzzing during acid spore fires friendly fire
    if (now - lastQueenDamageTime < 0.32) return;
    lastQueenDamageTime = now;

    // Organic shield/hull thud using a clean lowpassed triangle wave (very warm, zero scratchiness)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.22);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(100, now + 0.22);

    gain.gain.setValueAtTime(0.045, now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.22);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    // Subtle alarm biological soft ping harmonic
    const alertOsc = ctx.createOscillator();
    const alertGain = ctx.createGain();
    
    alertOsc.type = 'sine';
    alertOsc.frequency.setValueAtTime(260, now);
    alertOsc.frequency.exponentialRampToValueAtTime(130, now + 0.16);

    alertGain.gain.setValueAtTime(0.015, now);
    alertGain.gain.linearRampToValueAtTime(0.001, now + 0.18);

    alertOsc.connect(alertGain);
    alertGain.connect(ctx.destination);

    osc.start();
    alertOsc.start();
    osc.stop(now + 0.22);
    alertOsc.stop(now + 0.18);
  },

  /**
   * Oasis shimmer heal ticking sound (throttled/subtle)
   */
  playHealTick() {
    const ctx = getAudioContext();
    if (!ctx) return;

    // Extremely gentle, low-pitched liquid drip (was 880->1320, now comfortable 330->440)
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(330, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.12);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, ctx.currentTime);

    gain.gain.setValueAtTime(0.003, ctx.currentTime); // very low volume for acoustic comfort
    gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.14);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  },

  /**
   * Power-up/Mutate sound when purchases occur
   */
  playUpgrade() {
    const ctx = getAudioContext();
    if (!ctx) return;

    const currentTime = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    // Shouted arpeggio down an octave for rich bio-synthesized warmth (C3 -> E3 -> G3 -> C4)
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(130.81, currentTime); // C3
    osc1.frequency.setValueAtTime(164.81, currentTime + 0.08); // E3
    osc1.frequency.setValueAtTime(196.00, currentTime + 0.16); // G3
    osc1.frequency.setValueAtTime(261.63, currentTime + 0.24); // C4

    // Warm sub-harmony instead of 1000+ Hz piercing sound
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(261.63, currentTime);
    osc2.frequency.exponentialRampToValueAtTime(392.00, currentTime + 0.35);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(500, currentTime);

    gain.gain.setValueAtTime(0.02, currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, currentTime + 0.4);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start();
    osc2.start();
    osc1.stop(currentTime + 0.4);
    osc2.stop(currentTime + 0.4);
  },

  /**
   * Sound when +20% HP Squad drop is gathered
   */
  playSquadHealCollected() {
    const ctx = getAudioContext();
    if (!ctx) return;

    const currentTime = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, currentTime); // A3 (down from A4)
    osc.frequency.exponentialRampToValueAtTime(440, currentTime + 0.2); // A4 (down from A5)

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, currentTime);

    gain.gain.setValueAtTime(0.015, currentTime);
    gain.gain.linearRampToValueAtTime(0.001, currentTime + 0.22);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    // Glowing harmonic echo shifted down to comfortable warm registers
    const echoOsc = ctx.createOscillator();
    const echoFilter = ctx.createBiquadFilter();
    const echoGain = ctx.createGain();
    
    echoOsc.type = 'sine';
    echoOsc.frequency.setValueAtTime(330, currentTime); // E4 (down from 1320)
    echoOsc.frequency.exponentialRampToValueAtTime(554.37, currentTime + 0.22); // C#5 (down from 1760)
    
    echoFilter.type = 'lowpass';
    echoFilter.frequency.setValueAtTime(500, currentTime);

    echoGain.gain.setValueAtTime(0.006, currentTime);
    echoGain.gain.linearRampToValueAtTime(0.001, currentTime + 0.25);

    echoOsc.connect(echoFilter);
    echoFilter.connect(echoGain);
    echoGain.connect(ctx.destination);

    osc.start();
    echoOsc.start();
    osc.stop(currentTime + 0.25);
    echoOsc.stop(currentTime + 0.25);
  },

  /**
   * Sound when units activate dynamic high speed dash whoosh (FM Modulation Teleportation)
   */
  playDash() {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.5;

    // 1. Oscillateur porteur (Générateur du son de base)
    const carrier = ctx.createOscillator();
    carrier.type = "sine";
    carrier.frequency.setValueAtTime(80, now);
    carrier.frequency.exponentialRampToValueAtTime(1150, now + duration);

    // 2. Modulateur (Modifie la fréquence de base à haute vitesse)
    const modulator = ctx.createOscillator();
    modulator.type = "sawtooth";
    modulator.frequency.setValueAtTime(13, now);
    modulator.frequency.linearRampToValueAtTime(32.5, now + duration);

    // Nœud de gain de modulation (détermine la sévérité du vibrato FM)
    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(300, now);
    modGain.gain.exponentialRampToValueAtTime(1000, now + duration);

    // Enveloppe d'amplitude (Fade-in au départ pour la succion, puis extinction)
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(0.45, now + duration * 0.2);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Câblage FM
    modulator.connect(modGain);
    modGain.connect(carrier.frequency); // Modulation de la fréquence !

    // Câblage de l'audio principal
    carrier.connect(envelope);
    envelope.connect(ctx.destination);

    // Lancement du vortex
    modulator.start(now);
    modulator.stop(now + duration + 0.1);
    carrier.start(now);
    carrier.stop(now + duration + 0.1);
  },

  /**
   * Sound played when a fungal bio-bomb is targeted, queued, or physically laid (heavy wet organic egg drop thump)
   */
  playBombPlaced() {
    const ctx = getAudioContext();
    if (!ctx) return;

    const currentTime = ctx.currentTime;
    const duration = 0.32;

    // 1. Heavy fleshy thump
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, currentTime);
    osc.frequency.exponentialRampToValueAtTime(45, currentTime + duration);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, currentTime);

    gain.gain.setValueAtTime(0.06, currentTime);
    gain.gain.linearRampToValueAtTime(0.001, currentTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    // 2. High liquid bubble feedback ("splop")
    const bubbleOsc = ctx.createOscillator();
    const bubbleFilter = ctx.createBiquadFilter();
    const bubbleGain = ctx.createGain();

    bubbleOsc.type = 'sine';
    bubbleOsc.frequency.setValueAtTime(260, currentTime);
    bubbleOsc.frequency.exponentialRampToValueAtTime(110, currentTime + 0.15);

    bubbleFilter.type = 'lowpass';
    bubbleFilter.frequency.setValueAtTime(320, currentTime);

    bubbleGain.gain.setValueAtTime(0.018, currentTime);
    bubbleGain.gain.exponentialRampToValueAtTime(0.001, currentTime + 0.16);

    bubbleOsc.connect(bubbleFilter);
    bubbleFilter.connect(bubbleGain);
    bubbleGain.connect(ctx.destination);

    osc.start(currentTime);
    bubbleOsc.start(currentTime);
    osc.stop(currentTime + duration);
    bubbleOsc.stop(currentTime + 0.16);
  },

  /**
   * Sound played for menu validation/success actions (Major triad chord arpeggio)
   */
  playMenuSuccess() {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    
    // Ratios for an exquisite major triad chord arpeggio
    const ratios = [1.0, 1.25, 1.5]; // Major Triad (Root, Major Third, Perfect Fifth)
    const baseFreq = 523.25; // C5 node
    const noteSpacing = 0.07; // Smooth arpeggio delay
    const noteDuration = 0.35;
    const volume = 0.25; // Balanced volume for UX comfort

    ratios.forEach((ratio, index) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq * ratio, now + (index * noteSpacing));
      
      // Smooth attack and pleasant exponential release fade-out
      gainNode.gain.setValueAtTime(0, now + (index * noteSpacing));
      gainNode.gain.linearRampToValueAtTime(volume, now + (index * noteSpacing) + 0.005);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + (index * noteSpacing) + noteDuration);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now + (index * noteSpacing));
      osc.stop(now + (index * noteSpacing) + noteDuration + 0.05);
    });
  },

  /**
   * Sound played when a bomb target position is validated/queued (higher custom arpeggio requested by user)
   */
  playBombPositionValidated() {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    
    // Ratios for an exquisite major triad chord arpeggio
    const ratios = [1.0, 1.25, 1.5];
    const baseFreq = 790; // Requested base frequency
    const noteSpacing = 0.07; // Smooth arpeggio delay
    const noteDuration = 0.2; // Requested short note duration
    const volume = 0.25; // Requested volume parameter

    ratios.forEach((ratio, index) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq * ratio, now + (index * noteSpacing));
      
      // Smooth validation attack & exponential decay
      gainNode.gain.setValueAtTime(0, now + (index * noteSpacing));
      gainNode.gain.linearRampToValueAtTime(volume, now + (index * noteSpacing) + 0.005);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + (index * noteSpacing) + noteDuration);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now + (index * noteSpacing));
      osc.stop(now + (index * noteSpacing) + noteDuration + 0.05);
    });
  }
};
