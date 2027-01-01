import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import {
  ABOUT_DATA,
  CONTACT_DATA,
  EXPERIENCES_DATA,
  PORTFOLIO_PROFILE,
} from '../data/portfolio.data';
import { SoundService } from '../services/sound.service';

interface AnimatedLetter {
  pivot: import('three').Group;
  mesh: import('three').Mesh;
  edgesMat: import('three').LineBasicMaterial;
  targetX: number;
  index: number;
  startDelay: number;
  duration: number;
  startZ: number;
  startRotX: number;
  startRotY: number;
  landed: boolean;
  fogBurstDone: boolean;
  fogAccum: number;
}

interface FogPuff {
  sprite: import('three').Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  peakOpacity: number;
  rotSpeed: number;
}

@Component({
  selector: 'app-hero-3d',
  standalone: true,
  template: `
    <section
      #heroStage
      class="hero-3d-stage"
      [attr.aria-label]="name"
      style="--sp: 0">
      <!-- Semantic heading for SEO / Screen Readers -->
      <h1 class="sr-only">{{ name }}</h1>

      <!-- Inside-Helmet Visor Entry Gate (Unlocks Audio + Launches Portfolio at t = 0) -->
      @if (showEntryGate()) {
        <div
          class="entry-gate"
          [class.is-leaving]="gateLeaving()"
          (click)="enterExperience(true)"
          (keydown.enter)="enterExperience(true)"
          (keydown.space)="enterExperience(true); $event.preventDefault()"
          role="dialog"
          aria-modal="true"
          aria-label="Enter Aswinth GT Portfolio"
          tabindex="0"
        >
          <div class="gate-grid-overlay" aria-hidden="true"></div>
          <span class="gate-visor-arc arc-t" aria-hidden="true"></span>
          <span class="gate-visor-arc arc-b" aria-hidden="true"></span>

          <span class="gate-hud-corner tl" aria-hidden="true"></span>
          <span class="gate-hud-corner tr" aria-hidden="true"></span>
          <span class="gate-hud-corner bl" aria-hidden="true"></span>
          <span class="gate-hud-corner br" aria-hidden="true"></span>

          <div class="gate-content">
            <span class="gate-beacon">
              <span class="gate-beacon-dot" aria-hidden="true"></span>
              <span>// AGT · PORTFOLIO</span>
            </span>

            <span class="gate-brand">AGT</span>
            <span class="gate-rule" aria-hidden="true"></span>

            <button
              type="button"
              class="gate-enter-btn"
              (click)="enterExperience(true); $event.stopPropagation()"
            >
              <span class="gate-btn-sheen" aria-hidden="true"></span>
              <i class="bi bi-volume-up-fill"></i>
              <span>Enter Experience</span>
              <i class="bi bi-arrow-right gate-arrow-icon" aria-hidden="true"></i>
            </button>

            <p class="gate-sub">Click anywhere to launch with sound</p>
            <button
              type="button"
              class="gate-mute-link"
              (click)="enterExperience(false); $event.stopPropagation()"
            >
              Enter silently
            </button>
          </div>
        </div>
      }

      <!-- Ambient Obsidian + Neon Atmosphere -->
      <div class="obsidian-glow glow-center" aria-hidden="true"></div>
      <div class="obsidian-glow glow-left" aria-hidden="true"></div>
      <div class="obsidian-glow glow-right" aria-hidden="true"></div>
      <div class="subtle-grid" aria-hidden="true"></div>

      <!-- Ambient Drifting Blurred Fog Canvas (Neutral mist, strictly behind 3D Name & Portrait) -->
      <canvas #fogCanvas class="hero-fog-canvas" aria-hidden="true"></canvas>

      <!-- True Three.js 3D Extruded Letters Canvas -->
      <canvas #stageCanvas class="hero-canvas" [class.ready]="canvasReady()"></canvas>

      <!-- Clean Fallback while WebGL loads or on non-WebGL / reduced-motion -->
      @if (showFallback()) {
        <div class="fallback-title" aria-hidden="true">
          <span>{{ name }}</span>
        </div>
      }

      <!-- Step 2: Portrait rising from bottom until exact EYE line sits dead-center (50vw, 50vh) -->
      <div
        class="portrait-layer"
        [class.revealed]="photoRevealed()"
        [class.settled]="photoSettled()"
        [style.--px]="parallaxX() + 'px'"
        [style.--py]="parallaxY() + 'px'">
        <div class="portrait-rise-wrapper">
          <div class="portrait-eye-anchor">
            <img
              src="/Aswinth_new.png"
              [alt]="name"
              class="portrait-img"
              decoding="async"
              fetchpriority="high" />
          </div>
        </div>
      </div>

      <!-- Soft bottom obsidian fade so shirt melts cleanly into the dark stage -->
      <div class="stage-bottom-fade" aria-hidden="true"></div>

      <!-- Step 3: 4-Corner Curved Helmet-Visor 3D HUD Overlay -->
      <div
        class="helmet-hud"
        [class.active]="hudRevealed()"
        [style.--hx]="hudTiltX() + 'deg'"
        [style.--hy]="hudTiltY() + 'deg'">

        <!-- Subtle curved visor glass edge hairline -->
        <div class="visor-arc arc-top" aria-hidden="true"></div>
        <div class="visor-arc arc-bottom" aria-hidden="true"></div>

        <!-- TOP-LEFT: Status + Live Stats -->
        <aside class="hud-panel hud-tl">
          <div class="hud-tag">
            <span class="hud-pulse"></span>
            <span>{{ currentCompany }}</span>
          </div>
          <p class="hud-bio">
            Building intelligent, scalable &amp; AI-powered applications.
          </p>
          <div class="hud-stats">
            <div class="hud-stat">
              <span class="stat-val">{{ experienceYears }}+</span>
              <span class="stat-key">Yrs Exp</span>
            </div>
            <span class="hud-divider" aria-hidden="true"></span>
            <div class="hud-stat">
              <span class="stat-val">{{ projectsCount }}</span>
              <span class="stat-key">Projects</span>
            </div>
          </div>
        </aside>

        <!-- TOP-RIGHT: Core Tech Stack -->
        <aside class="hud-panel hud-tr">
          <div class="hud-tag">
            <span>// CORE STACK</span>
          </div>
          <div class="hud-chips">
            @for (skill of hudSkills; track skill) {
              <span class="hud-chip">{{ skill }}</span>
            }
          </div>
          <div class="hud-loc">{{ contact.location }}</div>
        </aside>

        <!-- BOTTOM-LEFT: Fixed Primary + Text Scramble / Decode Role Loop -->
        <aside class="hud-panel hud-bl">
          <div class="hud-tag">
            <span>// ROLES</span>
          </div>
          <div class="hud-role-primary">
            Software<span class="hud-role-sep">&nbsp;&amp;&nbsp;</span><span class="hud-role-hl">AI Developer</span>
          </div>
          <div
            class="hud-role-accent hud-scramble-line"
            [class.is-scrambling]="isScrambling()"
            aria-live="polite"
          >{{ scrambledRole() }}</div>
          <div class="hud-role-sub">
            @for (role of remainingRoles(); track role; let last = $last) {
              <span>{{ role }}</span>@if (!last) {<span class="hud-dot"> · </span>}
            }
          </div>
        </aside>

        <!-- BOTTOM-RIGHT: Open to Work & Connect -->
        <aside class="hud-panel hud-br">
          <div class="hud-br-status">
            <button type="button" class="hud-open-link" (click)="scrollToContact()" aria-label="Open to Work - Contact me">
              <span class="hud-pulse"></span>
              <span>Open to Work</span>
            </button>
            <span class="hud-tag-sep" aria-hidden="true">·</span>
            <span class="hud-tag-label">// CONNECT</span>
          </div>
          <a class="hud-email" [href]="'mailto:' + contact.email">
            {{ contact.email }}
          </a>
          <div class="hud-actions">
            <a class="hud-icon-link" [href]="contact.links.gitHub" target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub">
              <i class="bi bi-github"></i>
            </a>
            <a class="hud-icon-link" [href]="contact.links.linkedIn" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn">
              <i class="bi bi-linkedin"></i>
            </a>
            <a class="hud-icon-link" [href]="contact.links.wa" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp">
              <i class="bi bi-whatsapp"></i>
            </a>
            <button
              type="button"
              class="hud-icon-link hud-sound-btn"
              [class.is-on]="soundEnabled()"
              (click)="toggleSound()"
              [attr.aria-label]="soundEnabled() ? 'Mute intro sound' : 'Enable intro sound'"
              [title]="soundEnabled() ? 'Sound On' : 'Sound Off'"
            >
              <i class="bi" [class]="soundEnabled() ? 'bi-volume-up-fill' : 'bi-volume-mute-fill'"></i>
            </button>
          </div>
        </aside>

        <!-- Minimal Scroll Down Cue -->
        <button type="button" class="scroll-cue" (click)="scrollDown()" aria-label="Scroll to content">
          <span>Scroll</span>
          <i class="bi bi-chevron-down"></i>
        </button>
      </div>

      <!-- Subtle vignette for cinematic focus -->
      <div class="stage-vignette" aria-hidden="true"></div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .hero-3d-stage {
        position: relative;
        width: 100vw;
        height: 100vh;
        height: 100dvh;
        overflow: hidden;
        background:
          radial-gradient(ellipse 85% 55% at 50% 48%, #101522 0%, #07090f 55%, #030407 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        --sp: 0;
      }

      /* -------------------------------------------------------------------
         Scroll-Scrubbed Exit / Re-Entry (Distinct from Page-Load Launch!)
         Drives purely off --sp (0 at top -> 1 scrolled past hero)
         Scrolling back up smoothly reverses this exact dissolve animation.
         ------------------------------------------------------------------- */
      .scroll-exit-layer {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }

      .hero-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
        opacity: 0;
        transition: opacity 0.45s ease;
        z-index: 2;
        filter:
          drop-shadow(0 0 14px rgba(255, 94, 58, 0.48))
          drop-shadow(0 0 36px rgba(255, 94, 58, 0.24));

        &.ready {
          opacity: calc(1 - var(--sp));
          transform: scale(calc(1 - var(--sp) * 0.08));
        }
      }

      .obsidian-glow {
        position: absolute;
        border-radius: 50%;
        pointer-events: none;
        filter: blur(120px);
      }

      .glow-center {
        width: 72vw;
        height: 30vw;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: radial-gradient(
          ellipse,
          rgba(56, 189, 248, 0.14) 0%,
          rgba(245, 185, 113, 0.08) 45%,
          transparent 74%
        );
      }

      .glow-left {
        width: 38vw;
        height: 32vw;
        bottom: -6%;
        left: -8%;
        background: radial-gradient(
          circle,
          rgba(245, 185, 113, 0.13),
          transparent 70%
        );
      }

      .glow-right {
        width: 40vw;
        height: 34vw;
        bottom: -6%;
        right: -10%;
        background: radial-gradient(circle, rgba(96, 165, 250, 0.14), transparent 70%);
      }

      .subtle-grid {
        position: absolute;
        inset: 0;
        pointer-events: none;
        background-image:
          linear-gradient(to right, rgba(255, 255, 255, 0.024) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(255, 255, 255, 0.024) 1px, transparent 1px);
        background-size: 72px 72px;
        mask-image: radial-gradient(ellipse 75% 60% at 50% 50%, #000 10%, transparent 80%);
        -webkit-mask-image: radial-gradient(ellipse 75% 60% at 50% 50%, #000 10%, transparent 80%);
      }

      .fallback-title {
        position: relative;
        z-index: 3;
        width: 100%;
        padding: 0 3vw;
        text-align: center;
        font-family: var(--font-primary);
        font-weight: 900;
        font-size: clamp(2.6rem, 12.2vw, 15rem);
        letter-spacing: -0.02em;
        line-height: 1;
        white-space: nowrap;
        background: linear-gradient(
          180deg,
          #FFA866 0%,
          #E8544E 35%,
          #B81D3E 70%,
          #8C0E34 100%
        );
        -webkit-background-clip: text;
        background-clip: text;
        -webkit-text-fill-color: transparent;
        filter:
          drop-shadow(0 0 14px rgba(255, 94, 58, 0.5))
          drop-shadow(0 0 36px rgba(255, 94, 58, 0.25));
      }

      .stage-vignette {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 5;
        background: radial-gradient(
          ellipse 85% 75% at 50% 50%,
          transparent 50%,
          rgba(0, 0, 0, 0.5) 100%
        );
      }

      /* -------------------------------------------------------------------
         Step 2: Portrait Eye-Centered Rising Layer
         Exact measured eye position in public/Aswinth_new.png (1792x2238):
         - Horizontal center between eyes: 51.87%
         - Vertical eye pupil line:        36.28%
         Translating by (-51.87%, -36.28%) from (left: 50%, top: 50%) puts
         Aswinth's eyes at EXACT (50vw, 50vh) on every viewport size!
         ------------------------------------------------------------------- */
      .portrait-layer {
        position: absolute;
        inset: 0;
        z-index: 3;
        pointer-events: none;
        overflow: hidden;
        --px: 0px;
        --py: 0px;
        opacity: calc(1 - min(var(--sp) * 1.18, 1));
        transform:
          translate3d(0, calc(var(--sp) * -9vh), 0)
          scale(calc(1 + var(--sp) * 0.18));
        filter: blur(calc(var(--sp) * 10px));
        transform-origin: 50% 42%;
        will-change: transform, opacity, filter;
      }

      .portrait-rise-wrapper {
        position: absolute;
        inset: 0;
        transform: translate3d(0, 110vh, 0);
        opacity: 0;
        transition:
          transform 1.15s cubic-bezier(0.16, 1, 0.3, 1),
          opacity 0.55s ease-out;
        will-change: transform, opacity;
      }

      .portrait-layer.revealed .portrait-rise-wrapper {
        transform: translate3d(var(--px), var(--py), 0);
        opacity: 1;
      }

      .portrait-layer.settled .portrait-rise-wrapper {
        transition: transform 0.12s linear, opacity 0.4s ease;
      }

      .portrait-eye-anchor {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 0;
        height: 0;
      }

      .portrait-img {
        display: block;
        height: clamp(540px, 112vh, 1280px);
        width: auto;
        max-width: none;
        transform: translate(-51.87%, -36.28%);
        filter:
          contrast(1.06)
          brightness(0.95)
          drop-shadow(0 28px 65px rgba(0, 0, 0, 0.72))
          drop-shadow(0 -6px 34px rgba(244, 184, 96, 0.16));
        user-select: none;
        -webkit-user-drag: none;
      }

      .stage-bottom-fade {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 22vh;
        z-index: 4;
        pointer-events: none;
        background: linear-gradient(
          to top,
          rgba(3, 4, 7, 0.92) 0%,
          rgba(3, 4, 7, 0.48) 42%,
          transparent 100%
        );
      }

      @media screen and (max-width: 640px) {
        .portrait-img {
          height: clamp(460px, 98vh, 860px);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .portrait-rise-wrapper {
          transition: none;
          transform: translate3d(0, 0, 0);
          opacity: 1;
        }
      }

      /* -------------------------------------------------------------------
         Step 3: 4-Corner Curved Helmet-Visor 3D HUD Overlay
         Subtle inward perspective angles mimic looking out from inside a visor!
         ------------------------------------------------------------------- */
      .helmet-hud {
        position: absolute;
        inset: 0;
        z-index: 6;
        pointer-events: none;
        perspective: 1100px;
        --hx: 0deg;
        --hy: 0deg;
      }

      .visor-arc {
        position: absolute;
        left: 6%;
        right: 6%;
        height: 1px;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.9s ease;
        background: linear-gradient(
          90deg,
          transparent 0%,
          rgba(255, 168, 102, 0.22) 22%,
          rgba(232, 84, 78, 0.14) 50%,
          rgba(255, 168, 102, 0.22) 78%,
          transparent 100%
        );
      }

      .arc-top {
        top: 22px;
      }

      .arc-bottom {
        bottom: 22px;
      }

      .helmet-hud.active .visor-arc {
        opacity: 1;
      }

      .hud-panel {
        position: absolute;
        pointer-events: auto;
        width: clamp(220px, 23vw, 315px);
        padding: 1.05rem 1.25rem;
        border-radius: 16px;
        background: linear-gradient(
          145deg,
          rgba(16, 12, 18, 0.56) 0%,
          rgba(10, 8, 14, 0.34) 100%
        );
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border: 1px solid rgba(255, 168, 102, 0.18);
        box-shadow:
          0 16px 38px -18px rgba(0, 0, 0, 0.72),
          0 0 24px -14px rgba(255, 94, 58, 0.35),
          inset 0 1px 0 rgba(255, 188, 140, 0.18);
        opacity: 0;
        transform-style: preserve-3d;
        transition:
          opacity 0.65s cubic-bezier(0.16, 1, 0.3, 1),
          transform 0.65s cubic-bezier(0.16, 1, 0.3, 1),
          border-color 0.3s ease;

        &::before {
          content: '';
          position: absolute;
          width: 14px;
          height: 14px;
          border-color: rgba(255, 168, 102, 0.72);
          border-style: solid;
          pointer-events: none;
        }

        &:hover {
          border-color: rgba(255, 168, 102, 0.48);
        }
      }

      /* Inward 3D Helmet-Visor Corner Tilts */
      .hud-tl {
        top: 40px;
        left: 2.8vw;
        transform-origin: left top;
        transform: translate3d(-26px, -14px, 0) rotateY(calc(16deg + var(--hy))) rotateX(calc(-6deg + var(--hx)));
        transition-delay: 0.04s;

        &::before {
          top: -1px;
          left: -1px;
          border-width: 2px 0 0 2px;
          border-top-left-radius: 16px;
        }
      }

      .hud-tr {
        top: 40px;
        right: 2.8vw;
        text-align: right;
        transform-origin: right top;
        transform: translate3d(26px, -14px, 0) rotateY(calc(-16deg + var(--hy))) rotateX(calc(-6deg + var(--hx)));
        transition-delay: 0.14s;

        &::before {
          top: -1px;
          right: -1px;
          border-width: 2px 2px 0 0;
          border-top-right-radius: 16px;
        }

        .hud-tag,
        .hud-chips {
          justify-content: flex-end;
        }
      }

      .hud-bl {
        bottom: 40px;
        left: 2.8vw;
        transform-origin: left bottom;
        transform: translate3d(-26px, 14px, 0) rotateY(calc(16deg + var(--hy))) rotateX(calc(6deg + var(--hx)));
        transition-delay: 0.24s;

        &::before {
          bottom: -1px;
          left: -1px;
          border-width: 0 0 2px 2px;
          border-bottom-left-radius: 16px;
        }
      }

      .hud-br {
        bottom: 40px;
        right: 2.8vw;
        text-align: right;
        transform-origin: right bottom;
        transform: translate3d(26px, 14px, 0) rotateY(calc(-16deg + var(--hy))) rotateX(calc(6deg + var(--hx)));
        transition-delay: 0.34s;

        &::before {
          bottom: -1px;
          right: -1px;
          border-width: 0 2px 2px 0;
          border-bottom-right-radius: 16px;
        }

        .hud-tag,
        .hud-actions {
          justify-content: flex-end;
        }
      }

      .helmet-hud.active .hud-tl,
      .helmet-hud.active .hud-tr,
      .helmet-hud.active .hud-bl,
      .helmet-hud.active .hud-br {
        opacity: 1;
      }

      .hud-tag {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        font-size: 0.66rem;
        font-weight: 800;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: #ffa866;
        margin-bottom: 0.55rem;
      }

      .hud-pulse {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #ff5e3a;
        box-shadow: 0 0 10px #ff5e3a;
        animation: hudBlink 2s ease-in-out infinite;
      }

      @keyframes hudBlink {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.45; transform: scale(0.8); }
      }

      .hud-bio {
        margin: 0 0 0.7rem;
        font-size: 0.84rem;
        line-height: 1.48;
        color: rgba(241, 245, 249, 0.82);
      }

      .hud-stats {
        display: flex;
        align-items: center;
        gap: 0.95rem;
      }

      .hud-stat {
        display: flex;
        align-items: baseline;
        gap: 0.35rem;
      }

      .stat-val {
        font-size: 1.15rem;
        font-weight: 800;
        background: linear-gradient(180deg, #ffa866 0%, #e8544e 100%);
        -webkit-background-clip: text;
        background-clip: text;
        -webkit-text-fill-color: transparent;
      }

      .stat-key {
        font-size: 0.65rem;
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: rgba(226, 232, 240, 0.62);
      }

      .hud-divider {
        width: 1px;
        height: 18px;
        background: rgba(255, 168, 102, 0.28);
      }

      .hud-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 0.36rem;
        margin-bottom: 0.55rem;
      }

      .hud-chip {
        font-size: 0.68rem;
        font-weight: 600;
        padding: 0.2rem 0.55rem;
        border-radius: 999px;
        color: rgba(248, 250, 252, 0.88);
        background: rgba(140, 14, 52, 0.24);
        border: 1px solid rgba(255, 168, 102, 0.22);
      }

      .hud-loc {
        font-size: 0.72rem;
        font-weight: 600;
        letter-spacing: 0.06em;
        color: rgba(226, 232, 240, 0.6);
      }

      .hud-role-primary {
        font-size: 1.15rem;
        font-weight: 800;
        line-height: 1.15;
        color: #fff7f2;
        letter-spacing: -0.01em;
      }

      .hud-role-accent {
        font-size: 1.15rem;
        font-weight: 800;
        line-height: 1.25;
        margin-bottom: 0.45rem;
        background: linear-gradient(90deg, #ffa866 0%, #e8544e 60%, #b81d3e 100%);
        -webkit-background-clip: text;
        background-clip: text;
        -webkit-text-fill-color: transparent;
      }

      .hud-role-sub {
        font-size: 0.72rem;
        line-height: 1.45;
        color: rgba(226, 232, 240, 0.68);

        .hud-dot {
          color: #ff5e3a;
        }
      }

      .hud-email {
        display: inline-block;
        font-size: 0.85rem;
        font-weight: 600;
        color: #fff5ee;
        text-decoration: none;
        margin-bottom: 0.7rem;
        transition: color 0.25s ease;

        &:hover {
          color: #ffa866;
        }
      }

      .hud-actions {
        display: flex;
        align-items: center;
        gap: 0.48rem;
        flex-wrap: wrap;
      }

      .hud-icon-link {
        width: 32px;
        height: 32px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: rgba(248, 250, 252, 0.88);
        background: rgba(140, 14, 52, 0.22);
        border: 1px solid rgba(255, 168, 102, 0.22);
        text-decoration: none;
        font-size: 0.92rem;
        transition: all 0.25s ease;

        &:hover {
          color: #0b070c;
          background: linear-gradient(135deg, #ffa866, #e8544e);
          border-color: transparent;
          transform: translateY(-2px);
        }
      }

      .hud-resume-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.15rem;
        padding: 0.34rem 0.78rem;
        border-radius: 999px;
        font-size: 0.74rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        color: #0c0608;
        text-decoration: none;
        background: linear-gradient(135deg, #ffa866 0%, #e8544e 100%);
        box-shadow: 0 6px 18px -6px rgba(255, 94, 58, 0.65);
        transition: transform 0.25s ease, filter 0.25s ease;

        &:hover {
          transform: translateY(-2px);
          filter: brightness(1.08);
        }
      }

      /* Tablet / Mobile: Keep 3D Glass Feel Without Crowding */
      @media screen and (max-width: 900px) {
        .hud-tr,
        .scroll-cue,
        .hud-email {
          display: none;
        }
      }
    `,
  ],
})
export class Hero3dComponent implements AfterViewInit, OnDestroy {
  @ViewChild('stageCanvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('fogCanvas', { static: true }) fogCanvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('heroStage', { static: true }) heroStageRef!: ElementRef<HTMLElement>;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);
  private readonly sound = inject(SoundService);

  readonly name = PORTFOLIO_PROFILE.name; // "ASWINTH GT"
  readonly contact = CONTACT_DATA;
  readonly resumeUrl = PORTFOLIO_PROFILE.resumePdfUrl;
  readonly projectsCount = ABOUT_DATA.projectsCount;
  readonly currentCompany = EXPERIENCES_DATA[0].place.split(',')[0]; // "Zero Pixels"
  readonly roleLoop = ['AI Engineer', 'Full Stack Developer', 'MEAN', 'MERN', 'Python'];
  readonly roleLoopIndex = signal(0);
  readonly scrambledRole = signal(this.roleLoop[0]);
  readonly isScrambling = signal(false);
  readonly remainingRoles = signal<string[]>(this.roleLoop.slice(1));
  readonly hudSkills = [
    'Angular',
    'Next.js',
    'React',
    'Node.js',
    'Python',
    'FastAPI',
    'LangChain',
    'Docker',
    'Kubernetes',
  ];

  readonly experienceYears = this.computeExperienceYears();

  readonly canvasReady = signal(false);
  readonly showFallback = signal(false);
  readonly photoRevealed = signal(false);
  readonly photoSettled = signal(false);
  readonly hudRevealed = signal(false);
  readonly parallaxX = signal(0);
  readonly parallaxY = signal(0);
  readonly hudTiltX = signal(0);
  readonly hudTiltY = signal(0);
  readonly soundEnabled = this.sound.soundEnabled;

  // Entry gate stays FALSE (hidden) during SSR, bots & reduced-motion for full SEO scraping!
  readonly showEntryGate = signal(false);
  readonly gateLeaving = signal(false);
  private experienceStarted = false;
  private gateHideTimer: ReturnType<typeof setTimeout> | null = null;
  private introLaunchTimer: ReturnType<typeof setTimeout> | null = null;

  private introAlreadyPlayed = false;

  enterExperience(withSound: boolean): void {
    if (this.experienceStarted) return;
    this.experienceStarted = true;

    // Unlock Web Audio synchronously inside the user's click gesture!
    this.sound.unlockNow(withSound);

    // Trigger dramatic zoom-through portal animation on the Enter button
    this.gateLeaving.set(true);
    if (isPlatformBrowser(this.platformId)) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    // Start the 3D "ASWINTH GT" emergence right as the portal clears so every frame is visible!
    this.introLaunchTimer = setTimeout(() => {
      this.introLaunchTimer = null;
      this.ngZone.runOutsideAngular(() => {
        this.initRoleScrambleLoop();
        void this.initThreeScene();
      });
    }, 260);

    // Remove the gate & unlock page scroll once the zoom-through dissolves
    this.gateHideTimer = setTimeout(() => {
      this.showEntryGate.set(false);
      this.gateHideTimer = null;
      if (isPlatformBrowser(this.platformId)) {
        document.body.classList.remove('gate-locked');
      }
    }, 820);
  }

  toggleSound(): void {
    const enabled = this.sound.toggle(false);
    if (enabled && this.introAlreadyPlayed) {
      this.sound.playPortraitReveal(0.65);
    }
  }

  scrollDown(): void {
    const target = document.getElementById('about');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  scrollToContact(): void {
    const target = document.getElementById('contact');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  private computeExperienceYears(): string {
    const start = new Date(ABOUT_DATA.careerStartDate);
    const now = new Date();
    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    if (months < 0) {
      years--;
      months += 12;
    }
    return months ? `${years}.${months}` : `${years}`;
  }

  private rafId: number | null = null;
  private fogRafId: number | null = null;
  private scrambleRafId: number | null = null;
  private scrambleTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private themeObserver: MutationObserver | null = null;
  private cleanupFns: Array<() => void> = [];
  private destroyed = false;

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const skipMotion =
      navigator.webdriver ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      /bot|crawl|spider|slurp|headless|lighthouse|gptbot|chatgpt|claudebot|perplexity/i.test(
        navigator.userAgent
      );

    if (skipMotion) {
      this.showFallback.set(true);
      this.photoRevealed.set(true);
      this.hudRevealed.set(true);
      return;
    }

    // Show interactive visor entry gate so a real click unlocks audio before the intro plays
    this.showEntryGate.set(true);
    document.body.classList.add('gate-locked');

    // Keep background mist alive right behind the entry gate
    this.ngZone.runOutsideAngular(() => {
      this.initAmbientFogCanvas();
    });
  }

  /**
   * Cycles line 2 through roleLoop using a smooth left-to-right Text Scramble / Decode
   * effect, while line 3 continuously rotates the remaining roles in order.
   */
  private initRoleScrambleLoop(): void {
    const glyphs = '!<>-_\\/[]{}—=+*^?#@01ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const holdMs = 2600;
    const decodeDurationMs = 680;
    const firstDelayMs = 6000;

    const getRotatedRemainder = (activeIdx: number): string[] => {
      const n = this.roleLoop.length;
      const out: string[] = [];
      for (let offset = 1; offset < n; offset++) {
        out.push(this.roleLoop[(activeIdx + offset) % n]);
      }
      return out;
    };

    const runScrambleTo = (nextIdx: number) => {
      if (this.destroyed) return;
      const fromText = this.scrambledRole();
      const toText = this.roleLoop[nextIdx];
      const maxLen = Math.max(fromText.length, toText.length);

      // Update line 3 immediately so the previous role cycles into the tail seamlessly
      this.roleLoopIndex.set(nextIdx);
      this.remainingRoles.set(getRotatedRemainder(nextIdx));
      this.isScrambling.set(true);

      const startTs = performance.now();
      const frame = (now: number) => {
        if (this.destroyed) return;
        const p = Math.min((now - startTs) / decodeDurationMs, 1);
        const resolvedCount = Math.floor(p * maxLen);

        let result = '';
        for (let i = 0; i < maxLen; i++) {
          const targetChar = toText[i] ?? '';
          if (i < resolvedCount) {
            result += targetChar;
          } else if (targetChar === ' ') {
            result += ' ';
          } else if (i < toText.length) {
            result += glyphs[Math.floor(Math.random() * glyphs.length)];
          } else if (p < 0.72) {
            result += glyphs[Math.floor(Math.random() * glyphs.length)];
          }
        }

        this.scrambledRole.set(result);

        if (p < 1) {
          this.scrambleRafId = requestAnimationFrame(frame);
        } else {
          this.scrambledRole.set(toText);
          this.isScrambling.set(false);
          this.scrambleRafId = null;
          this.scrambleTimeoutId = setTimeout(() => {
            runScrambleTo((nextIdx + 1) % this.roleLoop.length);
          }, holdMs);
        }
      };

      this.scrambleRafId = requestAnimationFrame(frame);
    };

    this.scrambleTimeoutId = setTimeout(() => {
      runScrambleTo(1 % this.roleLoop.length);
    }, firstDelayMs);
  }

  /**
   * Renders smooth, visibly drifting neutral smoke/fog wisps on a low-res canvas
   * strictly behind the 3D name & portrait — preserves the dark obsidian background
   * with zero red tint.
   */
  private initAmbientFogCanvas(): void {
    const canvas = this.fogCanvasRef?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Pre-bake a soft multi-lobed wispy smoke cloud sprite (neutral cool-silver mist)
    const spriteSize = 256;
    const sprite = document.createElement('canvas');
    sprite.width = spriteSize;
    sprite.height = spriteSize;
    const sctx = sprite.getContext('2d');
    if (!sctx) return;

    const lobes = [
      { x: 128, y: 128, r: 94, a: 0.14 },
      { x: 86, y: 118, r: 66, a: 0.1 },
      { x: 172, y: 120, r: 70, a: 0.1 },
      { x: 112, y: 152, r: 60, a: 0.08 },
      { x: 156, y: 148, r: 56, a: 0.07 },
      { x: 126, y: 96, r: 54, a: 0.08 },
    ];
    for (const lobe of lobes) {
      const grad = sctx.createRadialGradient(lobe.x, lobe.y, 0, lobe.x, lobe.y, lobe.r);
      grad.addColorStop(0, `rgba(168, 176, 192, ${lobe.a})`);
      grad.addColorStop(0.45, `rgba(128, 136, 154, ${lobe.a * 0.5})`);
      grad.addColorStop(1, 'rgba(85, 92, 108, 0)');
      sctx.fillStyle = grad;
      sctx.beginPath();
      sctx.arc(lobe.x, lobe.y, lobe.r, 0, Math.PI * 2);
      sctx.fill();
    }

    interface DriftCloud {
      x: number;
      y: number;
      w: number;
      h: number;
      vx: number;
      vy: number;
      rot: number;
      vrot: number;
      baseAlpha: number;
      phase: number;
      pulseSpeed: number;
    }

    let cw = 480;
    let ch = 270;
    const resizeFog = () => {
      const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
      cw = window.innerWidth < 760 ? 320 : 480;
      ch = Math.max(180, Math.round(cw / Math.max(aspect, 0.5)));
      canvas.width = cw;
      canvas.height = ch;
    };
    resizeFog();

    // Two subtle counter-drifting mist planes: distinct wisps without washing out dark obsidian
    const clouds: DriftCloud[] = [];
    for (let i = 0; i < 12; i++) {
      const isGround = i >= 7;
      const w = isGround ? cw * (0.44 + Math.random() * 0.28) : cw * (0.3 + Math.random() * 0.22);
      const h = w * (isGround ? 0.48 : 0.56 + Math.random() * 0.18);
      clouds.push({
        x: Math.random() * (cw + w) - w * 0.5,
        y: isGround ? ch * (0.64 + Math.random() * 0.3) : ch * (0.16 + Math.random() * 0.56),
        w,
        h,
        vx: isGround ? -(14 + Math.random() * 14) : 16 + Math.random() * 18,
        vy: isGround ? (Math.random() - 0.5) * 3 : (Math.random() - 0.5) * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.08,
        baseAlpha: isGround ? 0.12 + Math.random() * 0.07 : 0.09 + Math.random() * 0.06,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.45 + Math.random() * 0.4,
      });
    }

    let lastTs = performance.now();
    const tick = (now: number) => {
      if (this.destroyed) return;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      // Skip drawing when scrolled well past hero for zero wasted GPU/CPU
      if (window.scrollY < window.innerHeight * 1.15) {
        ctx.clearRect(0, 0, cw, ch);
        const t = now * 0.001;

        for (const c of clouds) {
          c.x += c.vx * dt;
          c.y += c.vy * dt + Math.sin(t * 0.55 + c.phase) * 2.2 * dt;
          c.rot += c.vrot * dt;

          const padX = c.w * 0.65;
          if (c.vx > 0 && c.x - padX > cw) {
            c.x = -padX;
          } else if (c.vx < 0 && c.x + padX < 0) {
            c.x = cw + padX;
          }

          const alpha = c.baseAlpha * (0.78 + 0.22 * Math.sin(t * c.pulseSpeed + c.phase));
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.drawImage(sprite, -c.w * 0.5, -c.h * 0.5, c.w, c.h);
          ctx.restore();
        }
      }

      this.fogRafId = requestAnimationFrame(tick);
    };

    window.addEventListener('resize', resizeFog, { passive: true });
    this.fogRafId = requestAnimationFrame(tick);
    this.cleanupFns.push(() => {
      window.removeEventListener('resize', resizeFog);
      if (this.fogRafId !== null) {
        cancelAnimationFrame(this.fogRafId);
        this.fogRafId = null;
      }
    });
  }

  private async initThreeScene(): Promise<void> {
    let THREE: typeof import('three');
    let FontLoader: typeof import('three/examples/jsm/loaders/FontLoader.js').FontLoader;
    let TextGeometry: typeof import('three/examples/jsm/geometries/TextGeometry.js').TextGeometry;
    let RoomEnvironment: typeof import('three/examples/jsm/environments/RoomEnvironment.js').RoomEnvironment;

    try {
      const [threeMod, fontLoaderMod, textGeoMod, roomEnvMod] = await Promise.all([
        import('three'),
        import('three/examples/jsm/loaders/FontLoader.js'),
        import('three/examples/jsm/geometries/TextGeometry.js'),
        import('three/examples/jsm/environments/RoomEnvironment.js'),
      ]);
      THREE = threeMod;
      FontLoader = fontLoaderMod.FontLoader;
      TextGeometry = textGeoMod.TextGeometry;
      RoomEnvironment = roomEnvMod.RoomEnvironment;
    } catch {
      this.showFallback.set(true);
      this.photoRevealed.set(true);
      this.hudRevealed.set(true);
      return;
    }

    if (this.destroyed) return;

    const canvas = this.canvasRef.nativeElement;
    let renderer: import('three').WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      this.showFallback.set(true);
      this.photoRevealed.set(true);
      this.hudRevealed.set(true);
      return;
    }

    const getSize = () => ({
      w: window.innerWidth,
      h: window.innerHeight,
    });

    const { w: initW, h: initH } = getSize();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const scene = new THREE.Scene();

    // Real studio reflections via RoomEnvironment (metallic & glass bevel gleam!)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Telephoto FOV (12 deg) eliminates perspective side-wall skew on outer letters (A, S, G, T)
    // so every letter reads crisp and front-facing like editorial 2D while living in real 3D space!
    const camera = new THREE.PerspectiveCamera(12, initW / initH, 0.5, 160);
    camera.position.set(0, 0, 48);

    // Luxury Obsidian Cinema Palette: Liquid Brushed Titanium + Arctic Cyan + Warm Champagne Gold
    const goldColor = new THREE.Color('#f5b971');
    const iceBlueColor = new THREE.Color('#60a5fa');
    const arcticCyan = new THREE.Color('#38bdf8');
    const smokeSilver = new THREE.Color('#b8c7de');

    // Linear fog starts well behind the letters (camera is at z=48, letters at z=0)
    // so letters remain 100% crisp & bright while far background dust fades into obsidian
    scene.fog = new THREE.Fog(0x05070d, 54, 88);

    // Crisp studio lighting (sculpts every metallic bevel sharply)
    const ambient = new THREE.AmbientLight(0xc9d6f0, 0.28);
    scene.add(ambient);

    const keyDir = new THREE.DirectionalLight(0xf8fbff, 2.6);
    keyDir.position.set(1.5, 7, 10);
    scene.add(keyDir);

    const rimBottomGold = new THREE.DirectionalLight(new THREE.Color('#ff9d6c'), 0.9);
    rimBottomGold.position.set(-5, -5, 4);
    scene.add(rimBottomGold);

    const rimRightBlue = new THREE.DirectionalLight(new THREE.Color('#ff6b6b'), 0.45);
    rimRightBlue.position.set(6, -2, 4);
    scene.add(rimRightBlue);

    // Subtle warm specular sweep across the letters (keeps coral/crimson hues pure!)
    const sweepLight = new THREE.PointLight(0xffdfc8, 18, 34, 1.5);
    sweepLight.position.set(-8, 1.8, 5.5);
    scene.add(sweepLight);

    const cyanAccentLight = new THREE.PointLight(new THREE.Color('#ff7b61'), 12, 34, 1.5);
    cyanAccentLight.position.set(8, -1.5, 5);
    scene.add(cyanAccentLight);

    // Load bold geometric 3D font JSON locally hosted in /public/fonts/
    const loader = new FontLoader();
    let font: import('three/examples/jsm/loaders/FontLoader.js').Font;
    try {
      font = await loader.loadAsync('/fonts/helvetiker_bold.typeface.json');
    } catch (err) {
      console.error('Failed to load 3D font:', err);
      this.showFallback.set(true);
      this.photoRevealed.set(true);
      envTarget.dispose();
      renderer.dispose();
      return;
    }

    if (this.destroyed) {
      envTarget.dispose();
      renderer.dispose();
      return;
    }

    // Exact vertical linear gradient requested:
    // #FFA866 (0%) -> #E8544E (35%) -> #B81D3E (70%) -> #8C0E34 (100%)
    const createLuxuryMetalTexture = () => {
      const w = 256;
      const h = 512;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (ctx) {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0.0, '#FFA866');
        grad.addColorStop(0.35, '#E8544E');
        grad.addColorStop(0.7, '#B81D3E');
        grad.addColorStop(1.0, '#8C0E34');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const metalGradTex = createLuxuryMetalTexture();

    // toneMapped: false + MeshBasicMaterial ensures EXACT hex fidelity with zero lighting washout!
    const frontMaterial = new THREE.MeshBasicMaterial({
      map: metalGradTex,
      toneMapped: false,
    });

    const sideMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#8C0E34'),
      emissive: new THREE.Color('#5a0822'),
      emissiveIntensity: 0.25,
      metalness: 0.25,
      roughness: 0.32,
      toneMapped: false,
    });

    // Thin, bright matching edge highlight around the letter contours
    const edgeHighlightMaterial = new THREE.LineBasicMaterial({
      color: new THREE.Color('#FF9B71'),
      transparent: true,
      opacity: 0.52,
      toneMapped: false,
    });

    const letterMaterials = [frontMaterial, sideMaterial];

    // Parent group holding all letters of "ASWINTH GT"
    const nameGroup = new THREE.Group();
    scene.add(nameGroup);

    const chars = this.name.split(''); // ['A','S','W','I','N','T','H',' ','G','T']
    const letterSize = 1.65;
    const letterDepth = 0.05;
    const letterSpacing = 0.19;
    const spaceWidth = 0.72;

    const letters: AnimatedLetter[] = [];
    const createdGeometries: Array<import('three').BufferGeometry> = [];

    // First pass: generate each individual 3D extruded beveled glyph & measure widths
    let cursorX = 0;
    const tempItems: Array<{
      char: string;
      geo: import('three').BufferGeometry;
      width: number;
      minX: number;
      minY: number;
      height: number;
      centerX: number;
    }> = [];

    for (const ch of chars) {
      if (ch === ' ') {
        cursorX += spaceWidth;
        continue;
      }

      const geo = new TextGeometry(ch, {
        font,
        size: letterSize,
        depth: letterDepth,
        curveSegments: 16,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.012,
        bevelOffset: 0,
        bevelSegments: 2,
      });

      geo.computeBoundingBox();
      const box = geo.boundingBox!;
      const width = box.max.x - box.min.x;
      const height = box.max.y - box.min.y;
      const centerX = (box.min.x + box.max.x) / 2;
      const centerY = (box.min.y + box.max.y) / 2;
      const centerZ = (box.min.z + box.max.z) / 2;

      // Center geometry locally so rotation pivots cleanly around each letter's heart
      geo.translate(-centerX, -centerY, -centerZ);
      geo.computeBoundingBox();

      // Normalize UVs across each glyph's exact bounds so the horizon gold gradient aligns perfectly!
      const posAttr = geo.attributes['position'] as import('three').BufferAttribute;
      const uvAttr = geo.attributes['uv'] as import('three').BufferAttribute;
      const gBox = geo.boundingBox!;
      const gW = Math.max(gBox.max.x - gBox.min.x, 0.001);
      const gH = Math.max(gBox.max.y - gBox.min.y, 0.001);
      for (let vi = 0; vi < posAttr.count; vi++) {
        const vx = posAttr.getX(vi);
        const vy = posAttr.getY(vi);
        uvAttr.setXY(vi, (vx - gBox.min.x) / gW, (vy - gBox.min.y) / gH);
      }
      uvAttr.needsUpdate = true;

      createdGeometries.push(geo);

      tempItems.push({
        char: ch,
        geo,
        width,
        minX: cursorX,
        minY: centerY,
        height,
        centerX: cursorX + width / 2,
      });

      cursorX += width + letterSpacing;
    }

    const totalRawWidth = Math.max(cursorX - letterSpacing, 1);

    // Helper: compute visible frustum dimensions at z = 0
    const getFrustumAtZero = () => {
      const vFovRad = THREE.MathUtils.degToRad(camera.fov);
      const visibleHeight = 2 * Math.tan(vFovRad / 2) * camera.position.z;
      const visibleWidth = visibleHeight * camera.aspect;
      return { visibleWidth, visibleHeight };
    };

    let currentScale = 1;
    let startOffsetY = -10;

    const fitNameToViewport = () => {
      const { visibleWidth, visibleHeight } = getFrustumAtZero();
      // Tight left & right margins (~2.8% each side => ~94.4% full width!)
      const marginRatio = window.innerWidth <= 640 ? 0.93 : 0.945;
      const targetWidth = visibleWidth * marginRatio;
      currentScale = targetWidth / totalRawWidth;
      // Clamp maximum height on ultra-wide monitors so it stays monumental yet centered
      const maxScaleByHeight = (visibleHeight * 0.44) / letterSize;
      currentScale = Math.min(currentScale, maxScaleByHeight);
      nameGroup.scale.setScalar(currentScale);
      startOffsetY = -(visibleHeight / currentScale) * 0.95;
    };

    fitNameToViewport();

    // Place every letter centered around X = 0 — clean IMAX Z-axis fog emergence:
    // Each letter glides forward out of real dark mist (z = -34 -> 0) with heavyweight
    // ease-out precision, subtle camera dolly weight & soft mist puff (no ring, sparks, or flicker!).
    const perLetterDuration = 0.78;
    const staggerBetweenLetters = 0.1;
    const spacePause = 0.14;
    let cumulativeDelay = 0.18;

    const spaceAfterIndex = 6; // after 'H' in "ASWINTH GT"

    const createdEdgeMaterials: Array<import('three').LineBasicMaterial> = [];

    tempItems.forEach((item, idx) => {
      const pivot = new THREE.Group();
      const targetX = item.centerX - totalRawWidth / 2;

      const mesh = new THREE.Mesh(item.geo, letterMaterials);
      const edgesGeo = new THREE.EdgesGeometry(item.geo, 38);
      createdGeometries.push(edgesGeo);
      const letterEdgeMat = edgeHighlightMaterial.clone();
      createdEdgeMaterials.push(letterEdgeMat);
      const edges = new THREE.LineSegments(edgesGeo, letterEdgeMat);
      mesh.add(edges);
      pivot.add(mesh);

      const startZ = -34;
      const startRotX = idx % 2 === 0 ? 0.2 : -0.18;
      const startRotY = (idx - tempItems.length / 2) * 0.055;

      // Start veiled deep in the dark 3D fog behind the screen plane
      pivot.position.set(targetX, 0, startZ);
      pivot.rotation.set(startRotX, startRotY, 0);
      pivot.scale.setScalar(0.86);
      pivot.visible = false;

      nameGroup.add(pivot);

      letters.push({
        pivot,
        mesh,
        edgesMat: letterEdgeMat,
        targetX,
        index: idx,
        startDelay: cumulativeDelay,
        duration: perLetterDuration,
        startZ,
        startRotX,
        startRotY,
        landed: false,
        fogBurstDone: false,
        fogAccum: 0,
      });

      cumulativeDelay += staggerBetweenLetters;
      if (idx === spaceAfterIndex) {
        cumulativeDelay += spacePause;
      }
    });

    // -------------------------------------------------------------------
    // EXHAUST FOG / MIST TEXTURE & VOLUMETRIC PLUME SYSTEM
    // -------------------------------------------------------------------
    const createSmokeTexture = () => {
      const size = 128;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      if (ctx) {
        // Multi-lobe organic cloud puff (looks like real mist/exhaust, not a flat circle!)
        const lobes = [
          { x: 64, y: 64, r: 58, a: 0.42 },
          { x: 46, y: 58, r: 40, a: 0.28 },
          { x: 84, y: 60, r: 42, a: 0.28 },
          { x: 58, y: 80, r: 38, a: 0.24 },
          { x: 74, y: 46, r: 34, a: 0.22 },
        ];
        for (const l of lobes) {
          const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
          g.addColorStop(0, `rgba(255,255,255,${l.a})`);
          g.addColorStop(0.45, `rgba(230,240,255,${l.a * 0.52})`);
          g.addColorStop(1, 'rgba(200,220,255,0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, size, size);
        }
      }
      return new THREE.CanvasTexture(c);
    };

    const smokeTex = createSmokeTexture();
    const fogGroup = new THREE.Group();
    scene.add(fogGroup);
    const activeFogPuffs: FogPuff[] = [];

    const spawnFogPuff = (
      worldX: number,
      worldY: number,
      worldZ: number,
      opts: {
        vx: number;
        vy: number;
        vz: number;
        maxLife: number;
        startScale: number;
        endScale: number;
        peakOpacity: number;
        tint: import('three').Color;
      }
    ) => {
      if (activeFogPuffs.length > 210) {
        const oldest = activeFogPuffs.shift();
        if (oldest) {
          fogGroup.remove(oldest.sprite);
          oldest.sprite.material.dispose();
        }
      }
      const mat = new THREE.SpriteMaterial({
        map: smokeTex,
        color: opts.tint,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      mat.rotation = Math.random() * Math.PI * 2;
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(worldX, worldY, worldZ);
      sprite.scale.setScalar(opts.startScale);
      fogGroup.add(sprite);

      activeFogPuffs.push({
        sprite,
        vx: opts.vx,
        vy: opts.vy,
        vz: opts.vz,
        life: 0,
        maxLife: opts.maxLife,
        startScale: opts.startScale,
        endScale: opts.endScale,
        peakOpacity: opts.peakOpacity,
        rotSpeed: (Math.random() - 0.5) * 0.8,
      });
    };

    // Subtle low-lying ground mist banks drifting along the bottom horizon
    const ambientMistSprites: Array<{
      sprite: import('three').Sprite;
      baseX: number;
      speed: number;
      phase: number;
    }> = [];
    const mistCount = 12;
    const { visibleWidth: initVisW, visibleHeight: initVisH } = getFrustumAtZero();
    for (let i = 0; i < mistCount; i++) {
      const mistMat = new THREE.SpriteMaterial({
        map: smokeTex,
        color: i % 3 === 0 ? goldColor.clone().lerp(smokeSilver, 0.72) : smokeSilver,
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
      });
      mistMat.rotation = Math.random() * Math.PI * 2;
      const s = new THREE.Sprite(mistMat);
      const bx = (i / (mistCount - 1) - 0.5) * initVisW * 1.15;
      s.position.set(bx, -initVisH * 0.48 + (Math.random() - 0.5) * 0.8, -1.8 - Math.random() * 2.5);
      s.scale.set(6.5 + Math.random() * 3.5, 3.2 + Math.random() * 1.6, 1);
      scene.add(s);
      ambientMistSprites.push({
        sprite: s,
        baseX: bx,
        speed: 0.18 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Subtle floating bokeh depth dust in obsidian space
    const dustCount = window.innerWidth <= 768 ? 140 : 280;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 32;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 18;
      dustPositions[i * 3 + 2] = -Math.random() * 16 - 1.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    createdGeometries.push(dustGeo);

    const dotCanvas = document.createElement('canvas');
    dotCanvas.width = 48;
    dotCanvas.height = 48;
    const dCtx = dotCanvas.getContext('2d');
    if (dCtx) {
      const g = dCtx.createRadialGradient(24, 24, 0, 24, 24, 24);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(220,235,255,0.6)');
      g.addColorStop(1, 'rgba(200,220,255,0)');
      dCtx.fillStyle = g;
      dCtx.fillRect(0, 0, 48, 48);
    }
    const dotTex = new THREE.CanvasTexture(dotCanvas);

    const dustMat = new THREE.PointsMaterial({
      color: smokeSilver,
      size: 0.11,
      map: dotTex,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    // Subtle global mouse parallax (very gentle rotation so letters stay flat & front-facing)
    // while sweeping specular light moves across the metallic face!
    const sweepLightDist = 8.5;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;

    const onPointerMove = (e: PointerEvent) => {
      targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouseY = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const onResize = () => {
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      fitNameToViewport();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    // Reveal canvas and hide fallback immediately (Signal updates work in Angular zoneless!)
    this.canvasReady.set(true);
    this.showFallback.set(false);

    // Silky ease-out-back spring curve for letter landing
    const easeOutBackSoft = (x: number): number => {
      const c1 = 1.1;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    };

    const easeOutCubic = (x: number): number => 1 - Math.pow(1 - x, 3);

    // Scroll-scrubbed exit / re-entry progress (0 at top -> 1 scrolled past hero)
    let targetScrollP = 0;
    let currentScrollP = 0;
    let camPunch = 0; // micro cinematic camera dolly impulse on each letter lock

    const updateScrollP = () => {
      const h = Math.max(window.innerHeight * 0.85, 1);
      targetScrollP = Math.min(Math.max(window.scrollY / h, 0), 1);
    };
    updateScrollP();
    window.addEventListener('scroll', updateScrollP, { passive: true });
    this.cleanupFns.push(() => window.removeEventListener('scroll', updateScrollP));

    const startTimeMs = performance.now();
    let prevTime = 0;
    let photoTriggered = false;
    let fogSoundPlayed = false;
    const allLettersCompleteAt =
      letters.length > 0
        ? letters[letters.length - 1].startDelay + letters[letters.length - 1].duration
        : 0;
    // Timing: letters lock -> light fog curtain rises from BOTTOM->TOP while portrait rises TOGETHER!
    const fogWaveStartAt = allLettersCompleteAt + 0.05;
    const fogWaveDuration = 1.15;
    let fogWaveAccum = 0;
    const portraitTriggerAt = fogWaveStartAt + 0.08; // mist leads by a split-second ahead of shoulders
    const hudTriggerAt = portraitTriggerAt + 0.58;

    const animate = () => {
      if (this.destroyed) return;
      this.rafId = requestAnimationFrame(animate);
      if (document.hidden) return;

      const t = (performance.now() - startTimeMs) / 1000;
      const dt = Math.min(Math.max(t - prevTime, 0.001), 0.05);
      prevTime = t;

      // Smooth inertial interpolation of scroll exit progress (--sp)
      currentScrollP += (targetScrollP - currentScrollP) * 0.1;
      const clampedSp = currentScrollP < 0.001 ? 0 : currentScrollP > 0.999 ? 1 : currentScrollP;
      this.heroStageRef.nativeElement.style.setProperty('--sp', clampedSp.toFixed(4));

      // Smooth camera pull-back + subtle micro weight punch decay
      camPunch *= Math.pow(0.08, dt);
      camera.position.z = 48 + clampedSp * 22 + camPunch;

      // LIGHT fog curtain rising smoothly from BOTTOM -> disappears slowly toward TOP alongside portrait!
      const fwLocal = t - fogWaveStartAt;
      if (fwLocal >= 0 && !fogSoundPlayed) {
        fogSoundPlayed = true;
        if (window.scrollY < window.innerHeight * 0.72) {
          this.sound.playFogRise();
        }
      }
      if (fwLocal >= 0 && fwLocal <= fogWaveDuration) {
        const fp = fwLocal / fogWaveDuration;
        const { visibleWidth: fwW, visibleHeight: fwH } = getFrustumAtZero();
        fogWaveAccum += dt;
        if (fogWaveAccum >= 0.05) {
          fogWaveAccum = 0;
          const puffsAcross = 5;
          for (let pk = 0; pk < puffsAcross; pk++) {
            const lane = pk / (puffsAcross - 1) - 0.5; // -0.5 .. +0.5
            // Concentrate mist subtly around center where portrait rises, soft out toward sides
            const centerWeight = 1 - Math.abs(lane) * 0.65;
            const px = lane * fwW * 0.88 + (Math.random() - 0.5) * fwW * 0.14;
            const py = -fwH * 0.58 + (Math.random() - 0.5) * fwH * 0.08;
            const tint =
              pk % 2 === 0
                ? smokeSilver.clone().lerp(iceBlueColor, 0.14)
                : smokeSilver.clone().lerp(goldColor, 0.12);
            spawnFogPuff(
              px,
              py,
              0.35 + Math.random() * 0.35, // gently rises right in front & around shoulders
              {
                vx: (Math.random() - 0.5) * 0.85,
                vy: 3.1 + Math.random() * 1.45, // smooth steady upward rise bottom -> top
                vz: -0.18,
                maxLife: 1.55 + Math.random() * 0.55,
                startScale: 2.2 + Math.random() * 0.8,
                endScale: 5.8 + Math.random() * 1.8,
                peakOpacity: (0.14 + Math.random() * 0.05) * centerWeight * (1 - fp * 0.35),
                tint,
              }
            );
          }
        }
      }

      // Smooth pointer inertia
      mouseX += (targetMouseX - mouseX) * 0.055;
      mouseY += (targetMouseY - mouseY) * 0.055;

      // Gentle 3D depth parallax for foreground portrait & helmet-visor head-turn tilt
      if (photoTriggered && t >= portraitTriggerAt + 1.15) {
        if (!this.photoSettled()) {
          this.photoSettled.set(true);
        }
        const px = Math.round(mouseX * -10 * 10) / 10;
        const py = Math.round(mouseY * 6 * 10) / 10;
        if (this.parallaxX() !== px) this.parallaxX.set(px);
        if (this.parallaxY() !== py) this.parallaxY.set(py);
      }

      if (this.hudRevealed()) {
        const hx = Math.round(mouseY * 2.5 * 10) / 10;
        const hy = Math.round(mouseX * 3.0 * 10) / 10;
        if (this.hudTiltX() !== hx) this.hudTiltX.set(hx);
        if (this.hudTiltY() !== hy) this.hudTiltY.set(hy);
      }

      // Trigger Step 3: 4-corner helmet HUD powers on as the portrait rises into place
      if (photoTriggered && !this.hudRevealed() && t >= hudTriggerAt) {
        this.hudRevealed.set(true);
      }

      // Trigger Step 2 portrait rise right after the final one-time power glow peaks!
      if (!photoTriggered && t >= portraitTriggerAt) {
        photoTriggered = true;
        this.introAlreadyPlayed = true;
        this.photoRevealed.set(true);
        if (window.scrollY < window.innerHeight * 0.72) {
          this.sound.playPortraitReveal();
        }

        // Emit soft rising launch-mist burst from the center bottom as portrait enters
        for (let i = -3; i <= 3; i++) {
          spawnFogPuff(
            i * 1.45 + (Math.random() - 0.5) * 0.5,
            -initVisH * 0.45,
            -0.6 + (Math.random() - 0.5) * 0.4,
            {
              vx: i * 0.65 + (Math.random() - 0.5) * 0.4,
              vy: 0.7 + Math.random() * 0.75,
              vz: -0.25,
              maxLife: 1.45 + Math.random() * 0.5,
              startScale: 1.2,
              endScale: 4.8 + Math.random() * 1.6,
              peakOpacity: 0.24,
              tint: i % 2 === 0 ? goldColor.clone().lerp(smokeSilver, 0.6) : smokeSilver.clone().lerp(iceBlueColor, 0.35),
            }
          );
        }
      }

      // Travelling warm champagne light sweeping across the metallic faces
      sweepLight.position.x = Math.sin(t * 0.52) * sweepLightDist;
      sweepLight.position.y = Math.cos(t * 0.38) * 2.2 + 0.9;

      // Subtle global 3D mouse shift (keeps letters crisp & front-facing with zero side-wall skew)
      nameGroup.position.x = mouseX * 0.18;
      nameGroup.position.y = mouseY * 0.1;
      nameGroup.rotation.y = mouseX * 0.025;
      nameGroup.rotation.x = -mouseY * 0.02;

      const tmpWorldPos = new THREE.Vector3();

      // Heavyweight IMAX ease-out curve for crisp Z-axis arrival (no cheesy bounce)
      const easeOutExpoSoft = (x: number): number =>
        x >= 1 ? 1 : 1 - Math.pow(2, -8.2 * x);

      // Animate each letter emerging from deep dark 3D fog -> locking cleanly at z = 0!
      for (const l of letters) {
        const localT = t - l.startDelay;
        if (localT <= 0) {
          l.pivot.visible = false;
          continue;
        }

        l.pivot.visible = true;

        if (localT < l.duration) {
          const p = localT / l.duration;
          const eased = easeOutExpoSoft(p);
          const rotEase = easeOutCubic(p);

          l.pivot.position.x = l.targetX;
          l.pivot.position.y = 0;
          l.pivot.position.z = l.startZ * (1 - eased);
          l.pivot.rotation.set(
            l.startRotX * (1 - rotEase),
            l.startRotY * (1 - rotEase),
            0
          );
          l.pivot.scale.setScalar(0.86 + 0.14 * eased);

          // Clean steady rim highlight as each letter glides out of fog
          l.edgesMat.opacity = 0.52 + (1 - p) * 0.24;
          l.edgesMat.color.setHex(0xff9b71);
        } else {
          // One-shot soft mist puff + subtle micro camera weight punch + harmonic lock sound
          if (!l.fogBurstDone) {
            l.fogBurstDone = true;
            camPunch = Math.min(camPunch + 0.1, 0.24);
            if (window.scrollY < window.innerHeight * 0.72) {
              this.sound.playLetterLock(l.index);
            }
            l.pivot.position.set(l.targetX, 0, 0);
            l.pivot.getWorldPosition(tmpWorldPos);
            for (let s = -1; s <= 1; s += 2) {
              for (let k = 0; k < 2; k++) {
                spawnFogPuff(
                  tmpWorldPos.x + s * 0.25 * currentScale,
                  tmpWorldPos.y + (Math.random() - 0.5) * 0.45 * currentScale,
                  tmpWorldPos.z - 0.25,
                  {
                    vx: s * (1.55 + Math.random() * 1.15),
                    vy: (Math.random() - 0.5) * 0.75,
                    vz: -0.35,
                    maxLife: 0.9 + Math.random() * 0.45,
                    startScale: 0.55,
                    endScale: 3.1 + Math.random() * 1.2,
                    peakOpacity: 0.24,
                    tint: s < 0 ? goldColor.clone().lerp(smokeSilver, 0.5) : arcticCyan.clone().lerp(smokeSilver, 0.55),
                  }
                );
              }
            }
          }

          // Clean steady signature rim highlight (big sweeping fog wave handles the dramatic finish!)
          l.edgesMat.opacity = 0.52;
          l.edgesMat.color.setHex(0xff9b71);

          // Landed rock-solid in exact center (zero idle wave!)
          l.landed = true;
          l.pivot.position.set(l.targetX, 0, 0);
          l.pivot.rotation.set(0, 0, 0);
          l.pivot.scale.setScalar(1);
        }
      }

      // Update billowing exhaust fog puffs
      for (let i = activeFogPuffs.length - 1; i >= 0; i--) {
        const f = activeFogPuffs[i];
        f.life += dt;
        const p = f.life / f.maxLife;
        if (p >= 1) {
          fogGroup.remove(f.sprite);
          f.sprite.material.dispose();
          activeFogPuffs.splice(i, 1);
          continue;
        }
        f.sprite.position.x += f.vx * dt;
        f.sprite.position.y += f.vy * dt;
        f.sprite.position.z += f.vz * dt;
        f.vx *= 0.965;
        f.vy *= 0.975;

        const eased = 1 - Math.pow(1 - p, 2);
        const s = f.startScale + (f.endScale - f.startScale) * eased;
        f.sprite.scale.setScalar(s);
        f.sprite.material.rotation += f.rotSpeed * dt;

        // Smooth fade in fast, dissipate softly like real smoke
        const opacity = p < 0.16 ? (p / 0.16) * f.peakOpacity : f.peakOpacity * Math.pow(1 - (p - 0.16) / 0.84, 1.85);
        f.sprite.material.opacity = opacity;
      }

      // Drift low-lying bottom horizon mist
      for (const m of ambientMistSprites) {
        m.sprite.position.x = m.baseX + Math.sin(t * m.speed + m.phase) * 1.4;
        m.sprite.material.rotation += 0.025 * dt;
      }

      // Gentle ambient dust drift
      dust.rotation.y = t * 0.02 + mouseX * 0.04;
      dust.rotation.x = mouseY * 0.03;

      renderer.render(scene, camera);
    };

    animate();

    this.cleanupFns.push(() => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      createdGeometries.forEach((g) => g.dispose());
      activeFogPuffs.forEach((f) => {
        fogGroup.remove(f.sprite);
        f.sprite.material.dispose();
      });
      ambientMistSprites.forEach((m) => m.sprite.material.dispose());
      frontMaterial.dispose();
      sideMaterial.dispose();
      edgeHighlightMaterial.dispose();
      createdEdgeMaterials.forEach((m) => m.dispose());
      metalGradTex.dispose();
      dustMat.dispose();
      smokeTex.dispose();
      dotTex.dispose();
      envTarget.dispose();
      renderer.dispose();
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.scrambleRafId !== null) {
      cancelAnimationFrame(this.scrambleRafId);
      this.scrambleRafId = null;
    }
    if (this.scrambleTimeoutId) {
      clearTimeout(this.scrambleTimeoutId);
      this.scrambleTimeoutId = null;
    }
    if (this.gateHideTimer) {
      clearTimeout(this.gateHideTimer);
      this.gateHideTimer = null;
    }
    if (this.introLaunchTimer) {
      clearTimeout(this.introLaunchTimer);
      this.introLaunchTimer = null;
    }
    if (isPlatformBrowser(this.platformId)) {
      document.body.classList.remove('gate-locked');
    }
    this.themeObserver?.disconnect();
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
  }
}
