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
} from '@angular/core';

interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  lineWidth: number;
  strength: number;
  color: 'accent' | 'cyan';
}

interface WaterDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
}

@Component({
  selector: 'app-cursor-water-wave',
  standalone: true,
  template: `<canvas #waveCanvas class="water-wave-canvas" aria-hidden="true"></canvas>`,
  styles: [
    `
      .water-wave-canvas {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        pointer-events: none;
        z-index: 1;
        display: block;
      }
    `,
  ],
})
export class CursorWaterWaveComponent implements AfterViewInit, OnDestroy {
  @ViewChild('waveCanvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);

  private rafId: number | null = null;
  private themeObserver: MutationObserver | null = null;
  private cleanupFns: Array<() => void> = [];
  private destroyed = false;

  private ripples: WaterRipple[] = [];
  private droplets: WaterDroplet[] = [];
  private lastX = -999;
  private lastY = -999;
  private lastSpawnTime = 0;

  private accentRgb = '203, 166, 247';
  private cyanRgb = '56, 189, 248';
  private isLightTheme = false;

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const disabled =
      navigator.webdriver ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !window.matchMedia('(pointer: fine)').matches;

    if (disabled) return;

    this.ngZone.runOutsideAngular(() => {
      this.initCanvas();
    });
  }

  private parseRgb(raw: string): string {
    const trimmed = raw.trim();
    if (/^\d+\s*,\s*\d+\s*,\s*\d+$/.test(trimmed)) {
      return trimmed;
    }
    if (trimmed.startsWith('#')) {
      const hex = trimmed.slice(1);
      const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
      if (full.length === 6) {
        const r = parseInt(full.slice(0, 2), 16);
        const g = parseInt(full.slice(2, 4), 16);
        const b = parseInt(full.slice(4, 6), 16);
        if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
          return `${r}, ${g}, ${b}`;
        }
      }
    }
    return '203, 166, 247';
  }

  private readThemeColors(): void {
    const styles = getComputedStyle(document.body);
    const accent = styles.getPropertyValue('--highlight-color-rgb') || styles.getPropertyValue('--highlight-color');
    const bg = this.parseRgb(styles.getPropertyValue('--background-color') || '#1e1e2e');
    const [r, g, b] = bg.split(',').map((n) => Number(n.trim()));
    const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

    this.accentRgb = this.parseRgb(accent);
    this.isLightTheme = luminance > 0.55;
    this.cyanRgb = this.isLightTheme ? '2, 132, 199' : '56, 189, 248';
  }

  private initCanvas(): void {
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    this.readThemeColors();

    const spawnRipple = (
      x: number,
      y: number,
      maxRadius: number,
      maxLife: number,
      lineWidth: number,
      strength: number,
      color: 'accent' | 'cyan',
      startRadius = 6
    ) => {
      if (this.ripples.length > 42) {
        this.ripples.shift();
      }
      this.ripples.push({
        x,
        y,
        radius: startRadius,
        maxRadius,
        life: 0,
        maxLife,
        lineWidth,
        strength,
        color,
      });
    };

    const startLoop = () => {
      if (this.rafId !== null || this.destroyed) return;
      this.rafId = requestAnimationFrame(render);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      const dist = Math.hypot(dx, dy);

      if (dist < 18 && now - this.lastSpawnTime < 90) return;

      const speed = Math.min(dist / 32, 1.8);
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.lastSpawnTime = now;

      // Primary expanding liquid ring
      spawnRipple(
        e.clientX,
        e.clientY,
        75 + speed * 52,
        62 + speed * 16,
        1.7 + speed * 0.45,
        0.48 + speed * 0.14,
        'accent',
        5
      );

      // Secondary trailing harmonic wave
      spawnRipple(
        e.clientX,
        e.clientY,
        52 + speed * 36,
        46 + speed * 12,
        1.1,
        0.34,
        'cyan',
        2
      );

      // Subtle liquid micro-wake droplets
      if (dist > 22 && this.droplets.length < 36) {
        this.droplets.push({
          x: e.clientX,
          y: e.clientY,
          vx: -dx * 0.03 + (Math.random() - 0.5) * 0.9,
          vy: -dy * 0.03 + (Math.random() - 0.5) * 0.9,
          radius: 1.8 + Math.random() * 2.1,
          life: 0,
          maxLife: 32 + Math.random() * 18,
        });
      }

      startLoop();
    };

    const onPointerDown = (e: PointerEvent) => {
      const cx = e.clientX;
      const cy = e.clientY;

      // Click splash: 3 staggered concentric water waves
      spawnRipple(cx, cy, 195, 78, 2.4, 0.72, 'accent', 8);
      setTimeout(() => {
        if (this.destroyed) return;
        spawnRipple(cx, cy, 145, 68, 1.8, 0.56, 'cyan', 6);
        startLoop();
      }, 95);
      setTimeout(() => {
        if (this.destroyed) return;
        spawnRipple(cx, cy, 98, 56, 1.3, 0.42, 'accent', 4);
        startLoop();
      }, 190);

      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.5;
        const speed = 1.2 + Math.random() * 1.4;
        this.droplets.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 2 + Math.random() * 2,
          life: 0,
          maxLife: 34 + Math.random() * 16,
        });
      }

      startLoop();
    };

    const render = () => {
      this.rafId = null;
      if (this.destroyed) return;

      ctx.clearRect(0, 0, width, height);

      const themeOpacityFactor = this.isLightTheme ? 0.55 : 0.75;

      // Render concentric water ripples
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.life += 1;
        const p = r.life / r.maxLife;

        if (p >= 1) {
          this.ripples.splice(i, 1);
          continue;
        }

        // Smooth ease-out cubic expansion (feels like real water)
        const eased = 1 - Math.pow(1 - p, 3);
        r.radius = 6 + (r.maxRadius - 6) * eased;

        const alpha = Math.pow(1 - p, 1.75) * r.strength * themeOpacityFactor;
        const rgb = r.color === 'accent' ? this.accentRgb : this.cyanRgb;

        // Soft inner refractive caustic sheen
        const grad = ctx.createRadialGradient(
          r.x,
          r.y,
          Math.max(0, r.radius - 16),
          r.x,
          r.y,
          r.radius + 6
        );
        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(0.68, `rgba(${rgb}, ${(alpha * 0.34).toFixed(4)})`);
        grad.addColorStop(0.86, `rgba(${this.cyanRgb}, ${(alpha * 0.22).toFixed(4)})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);

        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius + 6, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        // Crisp glassy wave crest ring
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.92).toFixed(4)})`;
        ctx.lineWidth = Math.max(0.5, r.lineWidth * (1 - p * 0.55));
        ctx.stroke();

        // Subtle secondary specular inner crest
        if (r.radius > 16) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius - 7, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${this.cyanRgb}, ${(alpha * 0.38).toFixed(4)})`;
          ctx.lineWidth = Math.max(0.4, r.lineWidth * 0.45);
          ctx.stroke();
        }
      }

      // Render micro liquid wake droplets
      for (let i = this.droplets.length - 1; i >= 0; i--) {
        const d = this.droplets[i];
        d.life += 1;
        const p = d.life / d.maxLife;
        if (p >= 1) {
          this.droplets.splice(i, 1);
          continue;
        }
        d.x += d.vx;
        d.y += d.vy;
        d.vx *= 0.94;
        d.vy *= 0.94;

        const alpha = (1 - p) * (this.isLightTheme ? 0.38 : 0.55);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius * (1 - p * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${this.accentRgb}, ${alpha.toFixed(4)})`;
        ctx.fill();
      }

      if (this.ripples.length > 0 || this.droplets.length > 0) {
        this.rafId = requestAnimationFrame(render);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('resize', resize, { passive: true });

    this.themeObserver = new MutationObserver(() => this.readThemeColors());
    this.themeObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    this.cleanupFns.push(
      () => window.removeEventListener('pointermove', onPointerMove),
      () => window.removeEventListener('pointerdown', onPointerDown),
      () => window.removeEventListener('resize', resize)
    );
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.themeObserver?.disconnect();
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
  }
}
