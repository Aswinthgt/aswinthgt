import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  ABOUT_DATA,
  AI_MODELS_DATA,
  CONTACT_DATA,
  EXPERIENCES_DATA,
  PORTFOLIO_DATA,
  PORTFOLIO_PROFILE,
  SKILL_CATEGORIES,
  TESTIMONIAL_DATA,
} from '../data/portfolio.data';

export interface EnrichedSkill {
  iconName: string;
  iconUrl: string;
  percentage: number;
  category: string;
  shortCategory: string;
  tier: string;
  index: number;
  invertedIcon: boolean;
  lightWell: boolean;
}

export interface CategoryRadarNode {
  title: string;
  shortLabel: string;
  count: number;
  avgPct: number;
  angleDeg: number;
  xPct: number;
  yPct: number;
}

@Component({
  selector: 'app-portfolio-sections',
  standalone: true,
  templateUrl: './portfolio-sections.component.html',
  styleUrl: './portfolio-sections.component.scss',
})
export class PortfolioSectionsComponent implements AfterViewInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly ngZone = inject(NgZone);

  readonly profile = PORTFOLIO_PROFILE;
  readonly about = ABOUT_DATA;
  readonly skillCategories = SKILL_CATEGORIES;
  readonly aiModels = AI_MODELS_DATA;
  readonly projects = PORTFOLIO_DATA;
  readonly experiences = EXPERIENCES_DATA;
  readonly testimonial = TESTIMONIAL_DATA;
  readonly contact = CONTACT_DATA;

  readonly experienceYears = this.computeExperienceYears();
  readonly experienceTargetNum = parseFloat(this.experienceYears) || 4;
  readonly projectsTargetNum = parseInt(this.about.projectsCount, 10) || 30;
  readonly displayExpYears = signal<string>(this.experienceYears);
  readonly displayProjectsCount = signal<string>(String(this.projectsTargetNum));
  readonly totalSkillsCount = this.skillCategories.reduce((sum, c) => sum + c.icons.length, 0);
  readonly voiceWaveBars = [36, 68, 52, 92, 74, 100, 64, 88, 48, 72, 34];
  readonly copiedField = signal<'email' | 'phone' | null>(null);
  private copyResetTimer: ReturnType<typeof setTimeout> | null = null;

  readonly activeSkillFilter = signal<string>('All');
  readonly scrollProgress = signal<number>(0);
  readonly showDock = signal<boolean>(false);
  readonly activeSection = signal<string>('about');

  // Tech Stack Orbital Telemetry Console Data
  readonly gaugeCircumference = 276.46; // 2 * pi * 44
  readonly stackSegments = Array.from({ length: 10 }, (_, i) => i + 1);
  readonly stackRevealed = signal<boolean>(true);
  readonly modelsRevealed = signal<boolean>(true);
  private stackObserver: IntersectionObserver | null = null;
  private modelsObserver: IntersectionObserver | null = null;

  // Milky Way Rotatable 3D Orbit State for Selected Work
  readonly orbitAngle = signal<number>(0); // degrees
  readonly orbitActiveIndex = signal<number>(0);
  readonly orbitAutoPlay = signal<boolean>(true);
  readonly orbitDragging = signal<boolean>(false);
  readonly orbitRadiusX = signal<number>(390);
  readonly orbitStepDeg = 360 / this.projects.length;
  readonly activeOrbitProject = computed(() => this.projects[this.orbitActiveIndex()] ?? this.projects[0]);

  readonly orbitCardStyles = computed(() => {
    const baseAngle = this.orbitAngle();
    const rx = this.orbitRadiusX();
    const ry = rx < 220 ? 18 : 30;
    const n = this.projects.length;

    return this.projects.map((_, i) => {
      const deg = baseAngle + i * (360 / n);
      const rad = (deg * Math.PI) / 180;
      const sin = Math.sin(rad);
      const cos = Math.cos(rad); // +1 front center, -1 rear center
      const depth = (cos + 1) / 2; // 0 (back) .. 1 (front)

      const x = sin * rx;
      // Gentle tilted Milky Way arc: rear arcs upward, front drops slightly lower & closer
      const y = (1 - depth) * -52 + depth * 20 - sin * ry * 0.28;
      const scale = rx < 220 ? 0.5 + depth * 0.5 : 0.44 + depth * 0.56;
      const opacity = 0.24 + Math.pow(depth, 1.35) * 0.76;
      const rotY = -sin * (rx < 220 ? 16 : 26) * (0.35 + depth * 0.65);
      const blur = depth > 0.72 ? 0 : (0.72 - depth) * 2.8;
      const zIndex = Math.round(depth * 100);

      return {
        transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotateY(${rotY.toFixed(1)}deg)`,
        opacity: opacity.toFixed(3),
        zIndex,
        filter: blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : 'none',
        isFront: i === this.orbitActiveIndex() && depth > 0.85,
        depth,
      };
    });
  });

  private orbitTargetAngle = 0;
  private orbitCurrentAngle = 0;
  private orbitVelocity = 0;
  private orbitHovered = false;
  private orbitInView = false;
  private orbitRafId: number | null = null;
  private orbitLastTs = 0;
  private dragStartX = 0;
  private dragMoved = false;
  private dragLastX = 0;
  private dragLastTs = 0;
  private orbitObserver: IntersectionObserver | null = null;

  private readonly shortCatLabels: Record<string, string> = {
    'AI & Machine Learning': 'AI / ML',
    'AI Agents & Frameworks': 'AGENTS',
    'Frontend Mastery': 'FRONTEND',
    'Backend & APIs': 'BACKEND',
    'Database & Cloud': 'CLOUD',
    'Tools & Ecosystem': 'TOOLS',
  };

  readonly allSkillsFlat: EnrichedSkill[] = this.skillCategories.flatMap((cat) =>
    cat.icons.map((skill) => ({
      iconName: skill.iconName,
      iconUrl: skill.iconUrl,
      percentage: skill.percentage,
      category: cat.title,
      shortCategory: this.shortCatLabels[cat.title] ?? cat.title.toUpperCase(),
      tier:
        skill.percentage >= 95
          ? 'CORE MASTERY'
          : skill.percentage >= 85
            ? 'PRODUCTION PRO'
            : skill.percentage >= 75
              ? 'PROFICIENT'
              : 'FAMILIAR',
      index: 0,
      invertedIcon: ['Express.js', 'Django REST', 'GitHub'].includes(skill.iconName),
      lightWell: ['OpenCode', 'Firebase Genkit', 'GitHub Copilot'].includes(skill.iconName),
    }))
  ).map((skill, idx) => ({ ...skill, index: idx }));

  readonly categoryRadarNodes: CategoryRadarNode[] = this.skillCategories.map((cat, idx) => {
    const avgPct = Math.round(
      cat.icons.reduce((sum, s) => sum + s.percentage, 0) / Math.max(cat.icons.length, 1)
    );
    const angleDeg = -90 + idx * (360 / this.skillCategories.length);
    const rad = (angleDeg * Math.PI) / 180;
    return {
      title: cat.title,
      shortLabel: this.shortCatLabels[cat.title] ?? cat.title,
      count: cat.icons.length,
      avgPct,
      angleDeg,
      xPct: Number((50 + 38 * Math.cos(rad)).toFixed(2)),
      yPct: Number((50 + 38 * Math.sin(rad)).toFixed(2)),
    };
  });

  readonly filteredSkills = computed<EnrichedSkill[]>(() => {
    const selected = this.activeSkillFilter();
    if (selected === 'All') return this.allSkillsFlat;
    return this.allSkillsFlat.filter((s) => s.category === selected);
  });

  readonly activeSkill = signal<EnrichedSkill>(
    this.allSkillsFlat.find((s) => s.iconName === 'Angular') ?? this.allSkillsFlat[0]
  );

  readonly activeSkillPosition = computed(() => {
    const list = this.filteredSkills();
    const current = this.activeSkill();
    const pos = list.findIndex((s) => s.iconName === current.iconName);
    return pos >= 0 ? pos + 1 : 1;
  });

  readonly activeCategoryAvg = computed(() => {
    const list = this.filteredSkills();
    if (!list.length) return 0;
    return Math.round(list.reduce((sum, s) => sum + s.percentage, 0) / list.length);
  });

  readonly activeCategoryNode = computed(() => {
    const selected = this.activeSkillFilter();
    return this.categoryRadarNodes.find((n) => n.title === selected) ?? null;
  });

  readonly activeGaugeOffset = computed(() => {
    const pct = Math.min(Math.max(this.activeSkill().percentage, 0), 100);
    return this.gaugeCircumference * (1 - pct / 100);
  });

  readonly activeRadarAngle = computed(() => {
    const node = this.activeCategoryNode();
    if (node) return node.angleDeg;
    const activeCatNode = this.categoryRadarNodes.find(
      (n) => n.title === this.activeSkill().category
    );
    return activeCatNode?.angleDeg ?? -90;
  });

  // Typewriter writing animation state for #about left side
  readonly fullWhoHeading = "Who I'm";
  readonly bioSegments: Array<{ text: string; accent: boolean }> = [
    { text: 'Driven by a passion for ', accent: false },
    { text: 'Software Development', accent: true },
    { text: ' and ', accent: false },
    { text: 'AI', accent: true },
    { text: ', I love building intelligent, scalable, and impactful applications that deliver real value. From designing modern web applications to developing ', accent: false },
    { text: 'AI-powered', accent: true },
    { text: ' solutions, I focus on writing clean, maintainable code and creating seamless user experiences. Constantly exploring the latest innovations in ', accent: false },
    { text: 'AI', accent: true },
    { text: ', cloud technologies, and software architecture to build the next generation of software.', accent: false },
  ];
  readonly totalBioLength = this.bioSegments.reduce((s, seg) => s + seg.text.length, 0);

  readonly whoTypedCount = signal<number>(this.fullWhoHeading.length);
  readonly bioTypedCount = signal<number>(this.totalBioLength);
  readonly typingStage = signal<'idle' | 'heading' | 'bio' | 'done'>('done');
  readonly cardsRevealed = signal<boolean>(true);

  readonly typedWhoHeading = computed(() =>
    this.fullWhoHeading.slice(0, this.whoTypedCount())
  );

  readonly typedBioSegments = computed(() => {
    let remaining = this.bioTypedCount();
    const out: Array<{ text: string; accent: boolean }> = [];
    for (const seg of this.bioSegments) {
      if (remaining <= 0) break;
      const take = Math.min(seg.text.length, remaining);
      out.push({ text: seg.text.slice(0, take), accent: seg.accent });
      remaining -= take;
    }
    return out;
  });

  private typingTimerId: ReturnType<typeof setInterval> | null = null;
  private counterRafId: number | null = null;
  private aboutObserver: IntersectionObserver | null = null;
  private typingStarted = false;

  readonly filteredSkillCategories = computed(() => {
    const selected = this.activeSkillFilter();
    if (selected === 'All') return this.skillCategories;
    return this.skillCategories.filter((cat) => cat.title === selected);
  });

  readonly mailHref = `mailto:${this.contact.email}?subject=${encodeURIComponent(
    this.contact.emailSubject
  )}&body=${encodeURIComponent(this.contact.emailBody)}`;

  private observer: IntersectionObserver | null = null;
  private cleanupFns: Array<() => void> = [];

  private computeExperienceYears(): string {
    const start = new Date(this.about.careerStartDate);
    const now = new Date();
    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    if (months < 0) {
      years--;
      months += 12;
    }
    return months ? `${years}.${months}` : `${years}`;
  }

  setSkillFilter(title: string): void {
    this.activeSkillFilter.set(title);
    const list = title === 'All'
      ? this.allSkillsFlat
      : this.allSkillsFlat.filter((s) => s.category === title);
    if (list.length && !list.some((s) => s.iconName === this.activeSkill().iconName)) {
      this.activeSkill.set(
        title === 'All'
          ? (this.allSkillsFlat.find((s) => s.iconName === 'Angular') ?? list[0])
          : list[0]
      );
    }
  }

  selectSkill(skill: EnrichedSkill): void {
    this.activeSkill.set(skill);
  }

  stepSkill(delta: number): void {
    const list = this.filteredSkills();
    if (!list.length) return;
    const idx = list.findIndex((s) => s.iconName === this.activeSkill().iconName);
    const nextIdx = idx < 0
      ? (delta >= 0 ? 0 : list.length - 1)
      : (idx + delta + list.length) % list.length;
    this.activeSkill.set(list[nextIdx]);
  }

  getSkillRingBg(pct: number): string {
    return `conic-gradient(#ffa866 0%, #e8544e ${Math.round(pct * 0.55)}%, #b81d3e ${pct}%, rgba(255, 168, 102, 0.14) ${pct}% 100%)`;
  }

  getShortCategory(title: string): string {
    return this.shortCatLabels[title] ?? title;
  }

  getProjectMeta(url: string): { label: string; icon: string; domain: string } {
    if (url.includes('npmjs.com')) {
      return { label: 'NPM Package', icon: 'bi-box-seam', domain: 'npmjs.com' };
    }
    if (url.includes('replace-env')) {
      return { label: 'Azure DevOps', icon: 'bi-rocket-takeoff', domain: 'marketplace.visualstudio.com' };
    }
    if (url.includes('marketplace.visualstudio.com')) {
      return { label: 'VS Code Extension', icon: 'bi-puzzle', domain: 'marketplace.visualstudio.com' };
    }
    if (url.includes('c-sharpcorner.com')) {
      return { label: 'Technical Article', icon: 'bi-journal-code', domain: 'c-sharpcorner.com' };
    }
    if (url.includes('dev.to')) {
      return { label: 'Technical Article', icon: 'bi-book', domain: 'dev.to' };
    }
    return { label: 'Project', icon: 'bi-code-square', domain: '' };
  }

  scrollToSection(id: string): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  openExternal(url: string): void {
    if (!isPlatformBrowser(this.platformId)) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  copyContactValue(value: string, field: 'email' | 'phone'): void {
    if (!isPlatformBrowser(this.platformId)) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    this.copiedField.set(field);
    if (this.copyResetTimer) clearTimeout(this.copyResetTimer);
    this.copyResetTimer = setTimeout(() => {
      this.copiedField.set(null);
      this.copyResetTimer = null;
    }, 1800);
  }

  // Milky Way Orbit Controls
  rotateOrbitToIndex(index: number): void {
    const n = this.projects.length;
    const desiredMod = -index * this.orbitStepDeg;
    // Pick shortest angular path from current target
    let delta = ((desiredMod - this.orbitTargetAngle) % 360 + 540) % 360 - 180;
    this.orbitTargetAngle += delta;
    this.orbitActiveIndex.set((index + n) % n);
  }

  stepOrbit(deltaSteps: number): void {
    const n = this.projects.length;
    const nextIdx = (this.orbitActiveIndex() + deltaSteps + n) % n;
    this.orbitTargetAngle -= deltaSteps * this.orbitStepDeg;
    this.orbitActiveIndex.set(nextIdx);
  }

  toggleOrbitAuto(): void {
    this.orbitAutoPlay.set(!this.orbitAutoPlay());
  }

  onOrbitCardClick(index: number, event: Event): void {
    if (this.dragMoved) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (index !== this.orbitActiveIndex()) {
      event.preventDefault();
      event.stopPropagation();
      this.rotateOrbitToIndex(index);
    }
  }

  onOrbitPointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a')) return;
    this.orbitDragging.set(true);
    this.dragStartX = event.clientX;
    this.dragLastX = event.clientX;
    this.dragLastTs = performance.now();
    this.dragMoved = false;
    this.orbitVelocity = 0;
    (event.currentTarget as HTMLElement)?.setPointerCapture?.(event.pointerId);
  }

  onOrbitPointerMove(event: PointerEvent): void {
    if (!this.orbitDragging()) return;
    const now = performance.now();
    const dx = event.clientX - this.dragLastX;
    const totalDx = event.clientX - this.dragStartX;
    if (Math.abs(totalDx) > 6) this.dragMoved = true;

    const dt = Math.max(now - this.dragLastTs, 8);
    const degPerPx = this.orbitRadiusX() < 220 ? 0.34 : 0.24;
    const deltaDeg = dx * degPerPx;

    this.orbitCurrentAngle += deltaDeg;
    this.orbitTargetAngle = this.orbitCurrentAngle;
    this.orbitVelocity = (deltaDeg / dt) * 16.67;

    this.dragLastX = event.clientX;
    this.dragLastTs = now;
    this.syncOrbitAngle();
  }

  onOrbitPointerUp(event: PointerEvent): void {
    if (!this.orbitDragging()) return;
    this.orbitDragging.set(false);
    (event.currentTarget as HTMLElement)?.releasePointerCapture?.(event.pointerId);

    // Apply subtle inertia & snap cleanly to nearest project card
    const projected = this.orbitCurrentAngle + this.orbitVelocity * 7;
    const snappedStep = Math.round(projected / this.orbitStepDeg);
    this.orbitTargetAngle = snappedStep * this.orbitStepDeg;
    this.orbitVelocity = 0;
    this.updateActiveIndexFromAngle(this.orbitTargetAngle);

    if (this.dragMoved) {
      setTimeout(() => {
        this.dragMoved = false;
      }, 60);
    }
  }

  onOrbitHover(hovered: boolean): void {
    this.orbitHovered = hovered;
  }

  private syncOrbitAngle(): void {
    this.orbitAngle.set(this.orbitCurrentAngle);
    this.updateActiveIndexFromAngle(this.orbitCurrentAngle);
  }

  private updateActiveIndexFromAngle(angleDeg: number): void {
    const n = this.projects.length;
    const raw = Math.round(-angleDeg / this.orbitStepDeg);
    const idx = ((raw % n) + n) % n;
    if (this.orbitActiveIndex() !== idx) {
      this.orbitActiveIndex.set(idx);
    }
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const skipMotion =
      navigator.webdriver ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      /bot|crawl|spider|slurp|headless|lighthouse|gptbot|chatgpt|claudebot|perplexity/i.test(
        navigator.userAgent
      );

    if (!skipMotion && typeof IntersectionObserver !== 'undefined') {
      document.documentElement.classList.add('visor-reveal-enabled');
      const items = this.el.nativeElement.querySelectorAll('.visor-reveal, .arch-head-anim');
      this.observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              this.observer?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.14, rootMargin: '0px 0px -30px 0px' }
      );
      items.forEach((node) => this.observer?.observe(node));

      // Trigger both helmet visor wings (L->R left panel, R->L right cards), counters & typing together
      const aboutSplit = this.el.nativeElement.querySelector('.architect-split');
      if (aboutSplit) {
        this.whoTypedCount.set(0);
        this.bioTypedCount.set(0);
        this.typingStage.set('idle');
        this.cardsRevealed.set(false);
        this.displayExpYears.set('0.0');
        this.displayProjectsCount.set('0');

        this.aboutObserver = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting) && !this.typingStarted) {
              this.typingStarted = true;
              this.startWritingAnimation();
              this.aboutObserver?.disconnect();
            }
          },
          { threshold: 0.2 }
        );
        this.aboutObserver.observe(aboutSplit);
      }
      // Trigger Tech Stack 3D orbital cockpit reveal when scrolled into view
      const stackDeck = this.el.nativeElement.querySelector('.stack-cockpit');
      if (stackDeck) {
        this.stackRevealed.set(false);
        this.stackObserver = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              this.stackRevealed.set(true);
              this.stackObserver?.disconnect();
            }
          },
          { threshold: 0.16 }
        );
        this.stackObserver.observe(stackDeck);
      }
      // Trigger Fine-Tuned AI Models dual-wing helmet visor reveal together
      const modelsGrid = this.el.nativeElement.querySelector('.models-visor-grid');
      if (modelsGrid) {
        this.modelsRevealed.set(false);
        this.modelsObserver = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              this.modelsRevealed.set(true);
              this.modelsObserver?.disconnect();
            }
          },
          { threshold: 0.2 }
        );
        this.modelsObserver.observe(modelsGrid);
      }

      // Observe Milky Way Selected Work stage for smooth auto-orbit only when visible
      const orbitStage = this.el.nativeElement.querySelector('.milkyway-stage');
      if (orbitStage) {
        this.orbitObserver = new IntersectionObserver(
          (entries) => {
            this.orbitInView = entries.some((e) => e.isIntersecting);
          },
          { threshold: 0.1 }
        );
        this.orbitObserver.observe(orbitStage);
      }
    }

    const sectionIds = ['about', 'stack', 'projects', 'career', 'voices', 'contact'];

    this.ngZone.runOutsideAngular(() => {
      // Responsive radius + smooth RAF loop for Milky Way rotatable orbit
      const updateOrbitRadius = () => {
        const w = window.innerWidth;
        const r = w <= 560 ? Math.max(138, Math.round(w * 0.34)) : w <= 960 ? Math.round(w * 0.33) : Math.min(410, Math.round(w * 0.32));
        this.orbitRadiusX.set(r);
      };
      updateOrbitRadius();
      window.addEventListener('resize', updateOrbitRadius, { passive: true });
      this.cleanupFns.push(() => window.removeEventListener('resize', updateOrbitRadius));

      if (!skipMotion) {
        this.orbitLastTs = performance.now();
        const tickOrbit = (now: number) => {
          const dt = Math.min((now - this.orbitLastTs) / 1000, 0.05);
          this.orbitLastTs = now;

          if (!this.orbitDragging()) {
            if (this.orbitAutoPlay() && this.orbitInView && !this.orbitHovered) {
              this.orbitTargetAngle -= dt * 7.2; // Gentle Milky Way drift (deg/s)
            }
            const diff = this.orbitTargetAngle - this.orbitCurrentAngle;
            if (Math.abs(diff) > 0.02) {
              this.orbitCurrentAngle += diff * Math.min(1, dt * 7.5);
              this.syncOrbitAngle();
            }
          }

          this.orbitRafId = requestAnimationFrame(tickOrbit);
        };
        this.orbitRafId = requestAnimationFrame(tickOrbit);
      }

      // Subtle helmet head-turn tilt for Architect, Tech Stack, AI Models, Career, Voices & Contact visor stages
      const archStage = this.el.nativeElement.querySelector('.architect-visor-stage') as HTMLElement | null;
      const stackStage = this.el.nativeElement.querySelector('.stack-visor-stage') as HTMLElement | null;
      const modelsStage = this.el.nativeElement.querySelector('.models-visor-grid') as HTMLElement | null;
      const careerStage = this.el.nativeElement.querySelector('.career-visor-stage') as HTMLElement | null;
      const voicesStage = this.el.nativeElement.querySelector('.voices-visor-stage') as HTMLElement | null;
      const contactStage = this.el.nativeElement.querySelector('.contact-visor-stage') as HTMLElement | null;
      if ((archStage || stackStage || modelsStage || careerStage || voicesStage || contactStage) && !skipMotion) {
        const onPointerMove = (e: PointerEvent) => {
          const mx = (e.clientX / window.innerWidth) * 2 - 1;
          const my = -((e.clientY / window.innerHeight) * 2 - 1);
          const ry = `${(mx * 3.2).toFixed(2)}deg`;
          const rx = `${(my * 2.4).toFixed(2)}deg`;
          if (archStage) {
            archStage.style.setProperty('--ahy', ry);
            archStage.style.setProperty('--ahx', rx);
          }
          if (stackStage) {
            stackStage.style.setProperty('--shy', `${(mx * 2.6).toFixed(2)}deg`);
            stackStage.style.setProperty('--shx', `${(my * 2.0).toFixed(2)}deg`);
          }
          if (modelsStage) {
            modelsStage.style.setProperty('--mhy', `${(mx * 2.8).toFixed(2)}deg`);
            modelsStage.style.setProperty('--mhx', `${(my * 2.0).toFixed(2)}deg`);
          }
          if (careerStage) {
            careerStage.style.setProperty('--chy', `${(mx * 2.8).toFixed(2)}deg`);
            careerStage.style.setProperty('--chx', `${(my * 2.0).toFixed(2)}deg`);
          }
          if (voicesStage) {
            voicesStage.style.setProperty('--vhy', `${(mx * 2.8).toFixed(2)}deg`);
            voicesStage.style.setProperty('--vhx', `${(my * 2.0).toFixed(2)}deg`);
          }
          if (contactStage) {
            contactStage.style.setProperty('--fhy', `${(mx * 2.6).toFixed(2)}deg`);
            contactStage.style.setProperty('--fhx', `${(my * 1.8).toFixed(2)}deg`);
          }
        };
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        this.cleanupFns.push(() => window.removeEventListener('pointermove', onPointerMove));
      }

      const onScroll = () => {
        const scrollY = window.scrollY;
        const maxScroll = Math.max(
          document.documentElement.scrollHeight - window.innerHeight,
          1
        );
        const pct = Math.min(Math.max((scrollY / maxScroll) * 100, 0), 100);
        this.scrollProgress.set(Math.round(pct * 10) / 10);
        const shouldShow = scrollY > window.innerHeight * 0.52;
        if (this.showDock() !== shouldShow) this.showDock.set(shouldShow);

        let current = 'about';
        for (const id of sectionIds) {
          const sec = document.getElementById(id);
          if (sec && sec.getBoundingClientRect().top <= window.innerHeight * 0.42) {
            current = id;
          }
        }
        if (this.activeSection() !== current) this.activeSection.set(current);
      };

      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      this.cleanupFns.push(() => window.removeEventListener('scroll', onScroll));
    });
  }

  private startWritingAnimation(): void {
    this.typingStage.set('heading');
    // Show right-side cards & start counters right when writing begins!
    this.cardsRevealed.set(true);
    this.startStatCounters();

    const headingLen = this.fullWhoHeading.length;
    const bioLen = this.totalBioLength;

    // 1. Write "Who I'm" cleanly
    this.typingTimerId = setInterval(() => {
      const next = this.whoTypedCount() + 1;
      if (next <= headingLen) {
        this.whoTypedCount.set(next);
      } else {
        if (this.typingTimerId) clearInterval(this.typingTimerId);
        // 2. Smoothly write the full bio (2 chars/tick at 18ms -> crisp natural pace)
        this.typingStage.set('bio');
        this.typingTimerId = setInterval(() => {
          const nextBio = Math.min(this.bioTypedCount() + 2, bioLen);
          this.bioTypedCount.set(nextBio);
          if (nextBio >= bioLen) {
            if (this.typingTimerId) {
              clearInterval(this.typingTimerId);
              this.typingTimerId = null;
            }
            this.typingStage.set('done');
          }
        }, 18);
      }
    }, 65);
  }

  private startStatCounters(): void {
    const duration = 1350;
    const startMs = performance.now();
    const hasDecimal = this.experienceYears.includes('.');

    const tick = (now: number) => {
      const p = Math.min((now - startMs) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3.2);

      const expVal = this.experienceTargetNum * eased;
      this.displayExpYears.set(hasDecimal ? expVal.toFixed(1) : String(Math.round(expVal)));

      const projVal = Math.round(this.projectsTargetNum * eased);
      this.displayProjectsCount.set(String(projVal));

      if (p < 1) {
        this.counterRafId = requestAnimationFrame(tick);
      } else {
        this.displayExpYears.set(this.experienceYears);
        this.displayProjectsCount.set(String(this.projectsTargetNum));
        this.counterRafId = null;
      }
    };

    this.counterRafId = requestAnimationFrame(tick);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.aboutObserver?.disconnect();
    this.stackObserver?.disconnect();
    this.modelsObserver?.disconnect();
    this.orbitObserver?.disconnect();
    if (this.orbitRafId !== null) {
      cancelAnimationFrame(this.orbitRafId);
      this.orbitRafId = null;
    }
    if (this.copyResetTimer) {
      clearTimeout(this.copyResetTimer);
      this.copyResetTimer = null;
    }
    if (this.typingTimerId) {
      clearInterval(this.typingTimerId);
      this.typingTimerId = null;
    }
    if (this.counterRafId !== null) {
      cancelAnimationFrame(this.counterRafId);
      this.counterRafId = null;
    }
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
  }
}
