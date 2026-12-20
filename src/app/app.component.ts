import { AfterViewInit, Component, ElementRef, OnInit, Renderer2, RendererFactory2, inject, viewChild, PLATFORM_ID, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Meta } from '@angular/platform-browser';
import { MatRippleModule } from '@angular/material/core';

import { isPlatformBrowser } from '@angular/common';
import { CommonService } from './home/shared/commonService/common.service';
import { SeoService } from './home/shared/seo-service/seo.service';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TopBarComponent } from './home/top-bar/top-bar.component';
import { ChatComponent } from './chat/chat.component';


import * as AOS from 'aos';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, MatRippleModule, TopBarComponent, ChatComponent],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit, AfterViewInit {

  meta = inject(Meta)


  title = 'aswinthgt';
  rootElement = viewChild("root", { read: ElementRef });
  commonservice = inject(CommonService);
  metaService = inject(SeoService);


  platformId = inject(PLATFORM_ID);

  ngOnInit(): void {
    this.metaService.updateSEO({});
    if (isPlatformBrowser(this.platformId)) {
      gsap.registerPlugin(ScrollTrigger);
    }
  }

  ngAfterViewInit(): void {
    this.commonservice.rootElement = this.rootElement()
    this.commonservice.setTheme()

    if (isPlatformBrowser(this.platformId)) {
      const isAutomatedOrReducedMotion =
        navigator.webdriver ||
        /bot|crawl|spider|slurp|headless|lighthouse|gtmetrix|pagespeed|gptbot|chatgpt|claudebot|anthropic|perplexity|bytespider|ccbot|facebookexternalhit|linkedinbot|whatsapp|twitterbot|slackbot/i.test(
          navigator.userAgent
        ) ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!isAutomatedOrReducedMotion) {
        requestAnimationFrame(() => {
          document.documentElement.classList.add('aos-ready');
          AOS.init({
            duration: 600,
            easing: 'ease-out-cubic',
            once: true,
            mirror: false,
            disable: false
          });
          AOS.refreshHard();
        });
      }
    }
  }

}
