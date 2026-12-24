import { isPlatformBrowser } from '@angular/common';
import {
  Directive,
  ElementRef,
  NgZone,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  inject,
  input,
} from '@angular/core';

@Directive({
  selector: '[appTilt3d]',
  standalone: true,
})
export class Tilt3dDirective implements OnInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);

  readonly tiltMax = input<number>(7);
  readonly tiltScale = input<number>(1.014);
  readonly tiltPerspective = input<number>(1200);
  readonly tiltGlare = input<boolean>(true);

  private rafId: number | null = null;
  private isHovering = false;
  private targetX = 0;
  private targetY = 0;
  private currentX = 0;
  private currentY = 0;
  private targetScale = 1;
  private currentScale = 1;
  private mousePx = 50;
  private mousePy = 50;
  private enabled = false;

  private readonly onMouseMove = (event: MouseEvent): void => {
    const node = this.el.nativeElement;
    const rect = node.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
    const py = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1);

    const max = this.tiltMax();
    this.targetX = (0.5 - py) * 2 * max;
    this.targetY = (px - 0.5) * 2 * max;
    this.targetScale = this.tiltScale();
    this.mousePx = px * 100;
    this.mousePy = py * 100;
    this.isHovering = true;

    node.style.setProperty('--mx', `${this.mousePx.toFixed(2)}%`);
    node.style.setProperty('--my', `${this.mousePy.toFixed(2)}%`);
    node.style.setProperty('--tilt-active', '1');

    this.scheduleLoop();
  };

  private readonly onMouseLeave = (): void => {
    this.isHovering = false;
    this.targetX = 0;
    this.targetY = 0;
    this.targetScale = 1;
    this.el.nativeElement.style.setProperty('--tilt-active', '0');
    this.scheduleLoop();
  };

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (
      navigator.webdriver ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !window.matchMedia('(pointer: fine)').matches
    ) {
      return;
    }

    this.enabled = true;
    const node = this.el.nativeElement;
    node.classList.add('tilt-3d-host');
    if (this.tiltGlare()) {
      node.classList.add('tilt-3d-glare');
    }

    this.ngZone.runOutsideAngular(() => {
      node.addEventListener('mousemove', this.onMouseMove, { passive: true });
      node.addEventListener('mouseleave', this.onMouseLeave, { passive: true });
    });
  }

  private scheduleLoop(): void {
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(this.tick);
  }

  private readonly tick = (): void => {
    this.rafId = null;
    const ease = this.isHovering ? 0.14 : 0.08;

    this.currentX += (this.targetX - this.currentX) * ease;
    this.currentY += (this.targetY - this.currentY) * ease;
    this.currentScale += (this.targetScale - this.currentScale) * ease;

    const settled =
      Math.abs(this.targetX - this.currentX) < 0.02 &&
      Math.abs(this.targetY - this.currentY) < 0.02 &&
      Math.abs(this.targetScale - this.currentScale) < 0.001;

    const node = this.el.nativeElement;
    if (settled && !this.isHovering) {
      this.currentX = 0;
      this.currentY = 0;
      this.currentScale = 1;
      node.style.transform = '';
      node.style.willChange = 'auto';
      return;
    }

    node.style.willChange = 'transform';
    node.style.transform = `perspective(${this.tiltPerspective()}px) rotateX(${this.currentX.toFixed(
      2
    )}deg) rotateY(${this.currentY.toFixed(2)}deg) scale3d(${this.currentScale.toFixed(
      4
    )}, ${this.currentScale.toFixed(4)}, 1)`;

    if (!settled || this.isHovering) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  ngOnDestroy(): void {
    if (!this.enabled) return;
    const node = this.el.nativeElement;
    node.removeEventListener('mousemove', this.onMouseMove);
    node.removeEventListener('mouseleave', this.onMouseLeave);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
