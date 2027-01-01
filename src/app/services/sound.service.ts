import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

/**
 * Shared zero-dependency Web Audio API sound engine for the entire portfolio.
 * Provides cohesive, whisper-soft tactile cockpit & cinematic audio cues
 * with automatic autoplay unlock, anti-spam rate limiting, and global mute state.
 */
@Injectable({
  providedIn: 'root',
})
export class SoundService {
  private readonly platformId = inject(PLATFORM_ID);

  readonly soundEnabled = signal<boolean>(true);

  private ctx: AudioContext | null = null;
  private outputNode: AudioNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private unlocked = false;
  private listenerAttached = false;

  // Anti-spam cooldown timestamps (ms)
  private lastHoverMs = 0;
  private lastVisorMs = 0;
  private lastOrbitMs = 0;
  private lastTypeMs = 0;

  initAutoUnlock(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.tryUnlock();

    if (this.listenerAttached) return;
    this.listenerAttached = true;

    const unlock = () => {
      if (!this.unlocked && this.soundEnabled()) {
        this.tryUnlock();
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };

    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { passive: true, once: true });
    window.addEventListener('touchstart', unlock, { passive: true, once: true });
  }

  /** Called directly inside the entry-gate click handler to guarantee audio unlock on all browsers */
  unlockNow(withSound: boolean): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.soundEnabled.set(withSound);
    if (!withSound) return;

    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    this.unlocked = true;
    this.playEnterChime();
  }

  /** Sleek power-on chime triggered synchronously when user clicks the entry gate */
  playEnterChime(): void {
    const ctx = this.ctx;
    if (!this.soundEnabled() || !ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const out = this.outputNode ?? ctx.destination;

    const notes = [220.0, 329.63, 440.0]; // A3-E4-A4 warm cinematic ignition
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.04);
      g.gain.setValueAtTime(0.0001, now + i * 0.04);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.08 : 0.036, now + i * 0.04 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.04 + 0.85);
      osc.connect(g).connect(out);
      osc.start(now + i * 0.04);
      osc.stop(now + i * 0.04 + 0.9);
    });
  }

  toggle(playPreview = true): boolean {
    const next = !this.soundEnabled();
    this.soundEnabled.set(next);
    if (next) {
      this.ensureCtx();
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      this.unlocked = true;
      if (playPreview) {
        this.playStackSelect();
      }
    }
    return next;
  }

  private ensureCtx(): AudioContext | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();

      // Master loudness boost (~+9 dB) + soft limiter so cues are punchy & never clip
      const master = this.ctx.createGain();
      master.gain.value = 3.0;
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-10, this.ctx.currentTime);
      compressor.knee.setValueAtTime(16, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
      compressor.release.setValueAtTime(0.12, this.ctx.currentTime);
      master.connect(compressor).connect(this.ctx.destination);
      this.outputNode = master;

      // Pre-bake 2s of soft pink-ish air noise for silky swooshes & visor glides
      const len = Math.floor(this.ctx.sampleRate * 2.0);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.88 * b0 + white * 0.12;
        data[i] = b0 * 2.4;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  private tryUnlock(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'running') {
      this.unlocked = true;
      return;
    }
    ctx
      .resume()
      .then(() => {
        if (ctx.state === 'running') this.unlocked = true;
      })
      .catch(() => {});
  }

  private readyCtx(): AudioContext | null {
    if (!this.soundEnabled() || !this.unlocked) return null;
    if (typeof document !== 'undefined' && document.hidden) return null;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return null;
    return ctx;
  }

  /** Returns true only when the given element is currently visible in the viewport */
  isInViewport(el: Element | null | undefined): boolean {
    if (!isPlatformBrowser(this.platformId) || !el) return false;
    if (document.hidden) return false;
    const r = el.getBoundingClientRect();
    return r.bottom > 20 && r.top < window.innerHeight - 20;
  }

  /** Hero: warm sub-thump + rising pentatonic crystalline tick on each 3D letter lock */
  playLetterLock(index: number): void {
    const ctx = this.readyCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.11, now + 0.01);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    const out = this.outputNode ?? ctx.destination;
    sub.connect(subGain).connect(out);
    sub.start(now);
    sub.stop(now + 0.21);

    const scale = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(scale[index % scale.length], now);
    chimeGain.gain.setValueAtTime(0.0001, now);
    chimeGain.gain.linearRampToValueAtTime(0.032, now + 0.006);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    chime.connect(chimeGain).connect(out);
    chime.start(now);
    chime.stop(now + 0.26);
  }

  /** Hero: silky rising air whoosh matching the light bottom -> top fog curtain */
  playFogRise(): void {
    const ctx = this.readyCtx();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.1, now);
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(760, now + 0.85);
    filter.frequency.exponentialRampToValueAtTime(260, now + 1.85);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.42);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

    src.connect(filter).connect(gain).connect(this.outputNode ?? ctx.destination);
    src.start(now);
    src.stop(now + 1.95);
  }

  /** Hero: warm cinematic D-fifth chord swell as portrait & helmet HUD rise */
  playPortraitReveal(volumeScale = 1): void {
    const ctx = this.readyCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [146.83, 220.0, 293.66, 440.0];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i < 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq * (i % 2 === 0 ? 0.998 : 1.002), now);
      const peak = (i < 2 ? 0.055 : 0.024) * volumeScale;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.35);
      osc.connect(gain).connect(this.outputNode ?? ctx.destination);
      osc.start(now);
      osc.stop(now + 2.45);
    });
  }

  /** Scroll Cards: subtle glass-visor slide whoosh + soft hydraulic settle chime */
  playVisorOpen(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastVisorMs < 240) return;
    this.lastVisorMs = nowMs;

    const ctx = this.readyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(2.0, now);
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(1180, now + 0.16);
      filter.frequency.exponentialRampToValueAtTime(520, now + 0.34);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.045, now + 0.06);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

      src.connect(filter).connect(nGain).connect(this.outputNode ?? ctx.destination);
      src.start(now);
      src.stop(now + 0.38);
    }

    // Soft glass lock settle tone
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.14);
    g.gain.setValueAtTime(0.0001, now + 0.05);
    g.gain.linearRampToValueAtTime(0.018, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(g).connect(this.outputNode ?? ctx.destination);
    osc.start(now + 0.05);
    osc.stop(now + 0.3);
  }

  /** Tech Stack Hover / Module Focus: feather-light pitch-mapped glass haptic tick */
  playSkillHover(percentage = 80): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverMs < 55) return;
    this.lastHoverMs = nowMs;

    const ctx = this.readyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Higher mastery subtly shifts tone warmer/brighter (50% -> 460Hz, 100% -> 820Hz)
    const clamped = Math.min(Math.max(percentage, 40), 100);
    const freq = 460 + ((clamped - 40) / 60) * 360;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.08, now + 0.045);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.022, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

    osc.connect(g).connect(this.outputNode ?? ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  /** Tech Stack Filter / Radar Node / Step Arrow: crisp dual-harmonic telemetry lock */
  playStackSelect(): void {
    const ctx = this.readyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(523.25, now); // C5
    osc1.frequency.exponentialRampToValueAtTime(659.25, now + 0.07); // E5
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(0.036, now + 0.006);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc1.connect(g1).connect(this.outputNode ?? ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.15);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1046.5, now + 0.02); // C6 subtle air ping
    g2.gain.setValueAtTime(0.0001, now + 0.02);
    g2.gain.linearRampToValueAtTime(0.016, now + 0.026);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc2.connect(g2).connect(this.outputNode ?? ctx.destination);
    osc2.start(now + 0.02);
    osc2.stop(now + 0.17);
  }

  /** Authentic mechanical computer mouse scroll-wheel notch ("tk!") — zero airy tail, zero beep */
  playOrbitTick(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastOrbitMs < 42) return;
    this.lastOrbitMs = nowMs;

    const ctx = this.readyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.outputNode ?? ctx.destination;

    const jitter = 0.94 + Math.random() * 0.12; // natural mechanical groove variation

    if (this.noiseBuffer) {
      // 1. Primary sharp plastic wheel-notch click (6-9ms tight impulse)
      const clickSrc = ctx.createBufferSource();
      clickSrc.buffer = this.noiseBuffer;
      const clickFilter = ctx.createBiquadFilter();
      clickFilter.type = 'bandpass';
      clickFilter.Q.setValueAtTime(3.6, now);
      clickFilter.frequency.setValueAtTime(2200 * jitter, now);
      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.0001, now);
      clickGain.gain.linearRampToValueAtTime(0.18, now + 0.0012);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.011);
      clickSrc.connect(clickFilter).connect(clickGain).connect(out);
      clickSrc.start(now, Math.random() * 1.4, 0.018);

      // 2. Micro spring-detent catch (tiny quieter secondary click 13ms later)
      const catchSrc = ctx.createBufferSource();
      catchSrc.buffer = this.noiseBuffer;
      const catchFilter = ctx.createBiquadFilter();
      catchFilter.type = 'bandpass';
      catchFilter.Q.setValueAtTime(4.2, now + 0.013);
      catchFilter.frequency.setValueAtTime(2950 * jitter, now + 0.013);
      const catchGain = ctx.createGain();
      catchGain.gain.setValueAtTime(0.0001, now + 0.013);
      catchGain.gain.linearRampToValueAtTime(0.068, now + 0.0145);
      catchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
      catchSrc.connect(catchFilter).connect(catchGain).connect(out);
      catchSrc.start(now + 0.013, Math.random() * 1.4, 0.018);
    }

    // 3. Dry hollow mouse-shell knock resonance (short 14ms thud)
    const knock = ctx.createOscillator();
    const knockGain = ctx.createGain();
    knock.type = 'triangle';
    knock.frequency.setValueAtTime(480 * jitter, now);
    knock.frequency.exponentialRampToValueAtTime(165, now + 0.013);
    knockGain.gain.setValueAtTime(0.0001, now);
    knockGain.gain.linearRampToValueAtTime(0.085, now + 0.001);
    knockGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
    knock.connect(knockGain).connect(out);
    knock.start(now);
    knock.stop(now + 0.019);
  }

  /** Damped mechanical keyboard keystroke for the "Who I'm" + bio writing animation */
  playTypeTick(isHeading = false): void {
    const nowMs = performance.now();
    const minGap = isHeading ? 48 : 56;
    if (nowMs - this.lastTypeMs < minGap) return;
    this.lastTypeMs = nowMs;

    const ctx = this.readyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.outputNode ?? ctx.destination;
    const jitter = 0.9 + Math.random() * 0.22;
    const vol = isHeading ? 1.35 : 0.88;

    // 1. Crisp keycap switch click (tight filtered noise transient)
    if (this.noiseBuffer) {
      const click = ctx.createBufferSource();
      click.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(2.4, now);
      filter.frequency.setValueAtTime((isHeading ? 1750 : 2050) * jitter, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.085 * vol, now + 0.0015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
      click.connect(filter).connect(gain).connect(out);
      click.start(now, Math.random() * 1.4, 0.024);
    }

    // 2. Soft hollow keycap bottom-out thock
    const thock = ctx.createOscillator();
    const thockGain = ctx.createGain();
    thock.type = 'triangle';
    thock.frequency.setValueAtTime((isHeading ? 250 : 300) * jitter, now);
    thock.frequency.exponentialRampToValueAtTime(118, now + 0.016);
    thockGain.gain.setValueAtTime(0.0001, now);
    thockGain.gain.linearRampToValueAtTime(0.042 * vol, now + 0.0012);
    thockGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    thock.connect(thockGain).connect(out);
    thock.start(now);
    thock.stop(now + 0.024);
  }

  /** Contact Copy Confirmation: crisp positive two-note blip */
  playCopyConfirm(): void {
    const ctx = this.readyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    [659.25, 880.0].forEach((freq, i) => {
      const t0 = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.032, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
      osc.connect(g).connect(this.outputNode ?? ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.14);
    });
  }
}
