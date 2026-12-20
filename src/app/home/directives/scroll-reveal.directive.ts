import { isPlatformBrowser } from '@angular/common';
import { Directive, ElementRef, inject, OnInit, OnDestroy, PLATFORM_ID } from '@angular/core';

@Directive({
    selector: '[appScrollReveal]',
    standalone: true
})
export class ScrollRevealDirective implements OnInit, OnDestroy {
    private el = inject(ElementRef);
    private platformId = inject(PLATFORM_ID);
    private observer: IntersectionObserver | undefined;

    ngOnInit() {
        if (!isPlatformBrowser(this.platformId) || typeof IntersectionObserver === 'undefined') {
            return;
        }

        // FAIL-SAFE: Only hide if we are about to observe.
        // Prevent initial animation (Fade Out) by disabling transition temporarily.
        if (this.el.nativeElement.classList.contains('scroll-reveal-item')) {
            this.el.nativeElement.style.transition = 'none';
            this.el.nativeElement.classList.add('sr-hidden');

            // Force reflow
            void this.el.nativeElement.offsetWidth;

            // Restore transition (next frame or immediately after reflow)
            this.el.nativeElement.style.transition = '';
        }

        this.observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.el.nativeElement.classList.add('in-view');
                    this.el.nativeElement.classList.remove('sr-hidden');
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '-50px'
        });

        this.observer.observe(this.el.nativeElement);
    }

    ngOnDestroy() {
        if (this.observer) {
            this.observer.disconnect();
        }
    }
}
