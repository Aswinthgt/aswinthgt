import { isPlatformBrowser } from '@angular/common';
import { Directive, inject, PLATFORM_ID, signal, WritableSignal, OnInit, OnDestroy } from '@angular/core';
import { CommonService } from '../../shared/commonService/common.service';

@Directive({
  selector: '[appProfileHelper]'
})
export class ProfileHelperDirective implements OnInit, OnDestroy {

  commonService = inject(CommonService);

  words: string[] = [
    'AI & Machine Learning',
    'MEAN Stack Developer',
    'PYTHON Developer',
    'Web Technologies',
    'Full Stack Developer',
    'MERN Stack Developer'
  ];

  activeIndex: WritableSignal<number> = signal(0);
  leavingIndex: WritableSignal<number> = signal(-1);
  currentText: WritableSignal<string> = signal(this.words[0]);

  private intervalId: ReturnType<typeof setInterval> | undefined;
  private clearLeavingTimeoutId: ReturnType<typeof setTimeout> | undefined;
  private plateformid = inject(PLATFORM_ID);

  ngOnInit() {
    if (
      isPlatformBrowser(this.plateformid) &&
      !navigator.webdriver &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      this.intervalId = setInterval(() => {
        this.rotateNextRole();
      }, 2800);
    }
  }

  rotateNextRole() {
    const prev = this.activeIndex();
    const next = (prev + 1) % this.words.length;
    this.leavingIndex.set(prev);
    this.activeIndex.set(next);
    this.currentText.set(this.words[next]);

    if (this.clearLeavingTimeoutId) clearTimeout(this.clearLeavingTimeoutId);
    this.clearLeavingTimeoutId = setTimeout(() => {
      this.leavingIndex.set(-1);
    }, 750);
  }

  selectRole(index: number) {
    if (index === this.activeIndex()) return;
    const prev = this.activeIndex();
    this.leavingIndex.set(prev);
    this.activeIndex.set(index);
    this.currentText.set(this.words[index]);
    if (this.clearLeavingTimeoutId) clearTimeout(this.clearLeavingTimeoutId);
    this.clearLeavingTimeoutId = setTimeout(() => {
      this.leavingIndex.set(-1);
    }, 750);
  }

  goTo(menu: 'contact') {
    this.commonService.scrollTo(menu);
  }

  ngOnDestroy() {
    if (this.intervalId) clearInterval(this.intervalId);
    if (this.clearLeavingTimeoutId) clearTimeout(this.clearLeavingTimeoutId);
  }
}
