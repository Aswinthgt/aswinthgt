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

@Component({
  selector: 'app-scene-3d',
  standalone: true,
  template: `
    <div class="scene-3d-root" aria-hidden="true">
      <div class="spatial-aurora aurora-1"></div>
      <div class="spatial-aurora aurora-2"></div>
      <div class="spatial-aurora aurora-3"></div>
      <div class="spatial-grid-fallback"></div>
      <canvas #canvas class="scene-canvas" [class.active]="isCanvasActive"></canvas>
      <div class="spatial-vignette"></div>
    </div>
  `,
  styles: [
    `
      .scene-3d-root {
        position: fixed;
        inset: 0;
        z-index: 0;
        overflow: hidden;
        pointer-events: none;
        background: var(--background-color);
        transition: background-color 0.5s ease;
      }

      .scene-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
        opacity: 0;
        transition: opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1);

        &.active {
          opacity: 1;
        }
      }

      .spatial-aurora {
        position: absolute;
        border-radius: 50%;
        filter: blur(110px);
        opacity: 0.22;
        will-change: transform;
        animation: auroraDrift 24s ease-in-out infinite alternate;
      }

      .aurora-1 {
        width: 48vw;
        height: 48vw;
        top: -12%;
        left: -8%;
        background: radial-gradient(circle, var(--highlight-color), transparent 68%);
      }

      .aurora-2 {
        width: 52vw;
        height: 52vw;
        bottom: -18%;
        right: -12%;
        background: radial-gradient(circle, #38bdf8, transparent 68%);
        animation-delay: -7s;
        opacity: 0.14;
      }

      .aurora-3 {
        width: 36vw;
        height: 36vw;
        top: 42%;
        left: 58%;
        background: radial-gradient(circle, var(--highlight-color), transparent 70%);
        animation-delay: -14s;
        opacity: 0.1;
      }

      .spatial-grid-fallback {
        position: absolute;
        inset: 0;
        background-image:
          linear-gradient(to right, rgba(var(--highlight-color-rgb), 0.04) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(var(--highlight-color-rgb), 0.04) 1px, transparent 1px);
        background-size: 64px 64px;
        mask-image: radial-gradient(ellipse 80% 60% at 50% 45%, #000 10%, transparent 80%);
        -webkit-mask-image: radial-gradient(ellipse 80% 60% at 50% 45%, #000 10%, transparent 80%);
        opacity: 0.65;
      }

      .spatial-vignette {
        position: absolute;
        inset: 0;
        background: radial-gradient(
          circle at 50% 45%,
          transparent 42%,
          rgba(0, 0, 0, 0.28) 100%
        );
        pointer-events: none;
      }

      :host-context([data-theme='latte']) .spatial-vignette,
      :host-context([data-theme='light']) .spatial-vignette,
      :host-context([data-theme$='-light']) .spatial-vignette {
        background: radial-gradient(
          circle at 50% 45%,
          transparent 48%,
          rgba(114, 135, 253, 0.08) 100%
        );
      }

      @keyframes auroraDrift {
        0% {
          transform: translate3d(0, 0, 0) scale(1);
        }
        50% {
          transform: translate3d(3vw, -4vh, 0) scale(1.08);
        }
        100% {
          transform: translate3d(-2vw, 3vh, 0) scale(0.95);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .spatial-aurora {
          animation: none;
        }
      }
    `,
  ],
})
export class Scene3dComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);

  isCanvasActive = false;

  private rafId: number | null = null;
  private themeObserver: MutationObserver | null = null;
  private cleanupFns: Array<() => void> = [];
  private destroyed = false;

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const skipWebgl =
      navigator.webdriver ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      /bot|crawl|spider|slurp|headless|lighthouse|gtmetrix|pagespeed|gptbot|chatgpt|claudebot|anthropic|perplexity|bytespider|ccbot/i.test(
        navigator.userAgent
      );

    if (skipWebgl) return;

    this.ngZone.runOutsideAngular(() => {
      void this.initScene();
    });
  }

  private async initScene(): Promise<void> {
    let THREE: typeof import('three');
    try {
      THREE = await import('three');
    } catch {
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
      return;
    }

    const isMobile = window.innerWidth <= 768;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / window.innerHeight,
      0.1,
      120
    );
    camera.position.set(0, 0.3, 12);

    // Helper: read theme colors dynamically from CSS custom properties
    const parseTheme = () => {
      const styles = getComputedStyle(document.body);
      const bgHex = styles.getPropertyValue('--background-color').trim() || '#1e1e2e';
      const accentHex = styles.getPropertyValue('--highlight-color').trim() || '#cba6f7';
      const secondaryHex = styles.getPropertyValue('--secondary-color').trim() || '#a6adc8';
      const bgColor = new THREE.Color(bgHex);
      const lum = 0.2126 * bgColor.r + 0.7152 * bgColor.g + 0.0722 * bgColor.b;
      const isLight = lum > 0.55;
      return {
        bg: bgColor,
        accent: new THREE.Color(accentHex),
        secondary: new THREE.Color(secondaryHex),
        cyan: new THREE.Color(isLight ? '#0284c7' : '#38bdf8'),
        isLight,
      };
    };

    const initialTheme = parseTheme();
    const targetColors = { ...initialTheme };
    const currentAccent = initialTheme.accent.clone();
    const currentCyan = initialTheme.cyan.clone();
    const currentSecondary = initialTheme.secondary.clone();
    let isLightTheme = initialTheme.isLight;

    scene.fog = new THREE.FogExp2(initialTheme.bg.getHex(), isLightTheme ? 0.025 : 0.032);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, isLightTheme ? 0.9 : 0.55);
    scene.add(ambientLight);

    const keyLight = new THREE.PointLight(currentAccent, isLightTheme ? 24 : 38, 45);
    keyLight.position.set(6, 5, 8);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(currentCyan, isLightTheme ? 18 : 30, 40);
    rimLight.position.set(-7, -4, 6);
    scene.add(rimLight);

    // Soft radial bokeh sprite for particles
    const createDotTexture = () => {
      const size = 64;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      if (ctx) {
        const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.28, 'rgba(255,255,255,0.75)');
        grad.addColorStop(0.65, 'rgba(255,255,255,0.16)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
      }
      return new THREE.CanvasTexture(c);
    };

    const dotTexture = createDotTexture();

    // -------------------------------------------------------------------
    // 1. CENTRAL 3D ARCHITECTURAL GYRO CORE
    // -------------------------------------------------------------------
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    // Inner faceted crystal
    const innerGeo = new THREE.IcosahedronGeometry(1.38, 1);
    const innerMat = new THREE.MeshPhysicalMaterial({
      color: currentAccent,
      metalness: 0.2,
      roughness: 0.18,
      transparent: true,
      opacity: isLightTheme ? 0.16 : 0.18,
      transmission: 0.25,
      flatShading: true,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    coreGroup.add(innerMesh);

    // Glowing inner edges
    const innerEdgesGeo = new THREE.EdgesGeometry(innerGeo);
    const innerEdgesMat = new THREE.LineBasicMaterial({
      color: currentAccent,
      transparent: true,
      opacity: isLightTheme ? 0.32 : 0.48,
    });
    coreGroup.add(new THREE.LineSegments(innerEdgesGeo, innerEdgesMat));

    // Outer geodesic wireframe sphere
    const outerGeo = new THREE.IcosahedronGeometry(2.1, 2);
    const outerEdgesGeo = new THREE.WireframeGeometry(outerGeo);
    const outerMat = new THREE.LineBasicMaterial({
      color: currentCyan,
      transparent: true,
      opacity: isLightTheme ? 0.14 : 0.16,
    });
    const outerWire = new THREE.LineSegments(outerEdgesGeo, outerMat);
    coreGroup.add(outerWire);

    // 3 nested precision orbital rings
    const ringMatA = new THREE.MeshBasicMaterial({
      color: currentAccent,
      transparent: true,
      opacity: isLightTheme ? 0.26 : 0.34,
    });
    const ringMatB = new THREE.MeshBasicMaterial({
      color: currentCyan,
      transparent: true,
      opacity: isLightTheme ? 0.22 : 0.28,
    });
    const ringMatC = new THREE.MeshBasicMaterial({
      color: currentSecondary,
      transparent: true,
      opacity: isLightTheme ? 0.18 : 0.2,
    });

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.014, 12, 120), ringMatA);
    ring1.rotation.set(Math.PI * 0.38, Math.PI * 0.1, 0);
    coreGroup.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.011, 12, 120), ringMatB);
    ring2.rotation.set(Math.PI * 0.62, -Math.PI * 0.22, 0.4);
    coreGroup.add(ring2);

    const ring3 = new THREE.Mesh(new THREE.TorusGeometry(4.05, 0.008, 12, 120), ringMatC);
    ring3.rotation.set(Math.PI * 0.2, Math.PI * 0.42, 0);
    coreGroup.add(ring3);

    // Orbiting luminous satellite nodes on the rings
    const satGeo = new THREE.SphereGeometry(0.065, 16, 16);
    const satMatA = new THREE.MeshBasicMaterial({ color: currentAccent });
    const satMatB = new THREE.MeshBasicMaterial({ color: currentCyan });

    const sat1 = new THREE.Mesh(satGeo, satMatA);
    sat1.position.set(2.85, 0, 0);
    ring1.add(sat1);

    const sat2 = new THREE.Mesh(satGeo, satMatB);
    sat2.position.set(-3.45, 0, 0);
    ring2.add(sat2);

    const sat3 = new THREE.Mesh(satGeo, satMatA);
    sat3.position.set(0, 4.05, 0);
    ring3.add(sat3);

    coreGroup.position.set(isMobile ? 0 : 3.2, isMobile ? 1.8 : 0.3, -2.5);
    if (isMobile) {
      coreGroup.scale.setScalar(0.68);
    }

    // -------------------------------------------------------------------
    // 2. FLOATING 3D GEOMETRIC SHARDS (Depth Parallax Layer)
    // -------------------------------------------------------------------
    const shardGroup = new THREE.Group();
    scene.add(shardGroup);

    const shardGeos = [
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.TetrahedronGeometry(0.28, 0),
      new THREE.IcosahedronGeometry(0.24, 0),
    ];

    const shards: Array<{
      mesh: import('three').LineSegments;
      basePos: import('three').Vector3;
      speed: number;
      phase: number;
      rotSpeed: { x: number; y: number };
    }> = [];

    const shardCount = isMobile ? 8 : 16;
    const shardLineMatAccent = new THREE.LineBasicMaterial({
      color: currentAccent,
      transparent: true,
      opacity: isLightTheme ? 0.25 : 0.32,
    });
    const shardLineMatCyan = new THREE.LineBasicMaterial({
      color: currentCyan,
      transparent: true,
      opacity: isLightTheme ? 0.22 : 0.28,
    });

    for (let i = 0; i < shardCount; i++) {
      const geo = shardGeos[i % shardGeos.length];
      const edges = new THREE.EdgesGeometry(geo);
      const mesh = new THREE.LineSegments(
        edges,
        i % 2 === 0 ? shardLineMatAccent : shardLineMatCyan
      );
      const basePos = new THREE.Vector3(
        (Math.random() - 0.5) * (isMobile ? 10 : 22),
        (Math.random() - 0.5) * 14,
        -Math.random() * 14 - 1
      );
      mesh.position.copy(basePos);
      mesh.scale.setScalar(0.75 + Math.random() * 0.9);
      shardGroup.add(mesh);
      shards.push({
        mesh,
        basePos,
        speed: 0.4 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        rotSpeed: {
          x: (Math.random() - 0.5) * 0.008,
          y: (Math.random() - 0.5) * 0.01,
        },
      });
    }

    // -------------------------------------------------------------------
    // 3. DEEP BOKEH PARTICLE STARFIELD
    // -------------------------------------------------------------------
    const particleCount = isMobile ? 360 : 850;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 34;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 26;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 24 - 4;
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    const particlesMat = new THREE.PointsMaterial({
      color: currentAccent,
      size: isMobile ? 0.14 : 0.16,
      map: dotTexture,
      transparent: true,
      opacity: isLightTheme ? 0.35 : 0.62,
      depthWrite: false,
      blending: isLightTheme ? THREE.NormalBlending : THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particles);

    // Secondary cyan dust layer for dual-tone depth
    const dustCount = isMobile ? 160 : 320;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 32;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 24;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 20 - 3;
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));

    const dustMat = new THREE.PointsMaterial({
      color: currentCyan,
      size: 0.13,
      map: dotTexture,
      transparent: true,
      opacity: isLightTheme ? 0.25 : 0.48,
      depthWrite: false,
      blending: isLightTheme ? THREE.NormalBlending : THREE.AdditiveBlending,
    });

    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    // -------------------------------------------------------------------
    // 4. UNDULATING 3D PERSPECTIVE HORIZON MESH
    // -------------------------------------------------------------------
    const gridGeo = new THREE.PlaneGeometry(46, 28, isMobile ? 20 : 34, isMobile ? 14 : 22);
    gridGeo.rotateX(-Math.PI / 2.05);
    const gridBaseY = Float32Array.from(
      (gridGeo.attributes['position'] as import('three').BufferAttribute).array
    );
    const gridMat = new THREE.MeshBasicMaterial({
      color: currentAccent,
      wireframe: true,
      transparent: true,
      opacity: isLightTheme ? 0.06 : 0.065,
    });
    const horizonGrid = new THREE.Mesh(gridGeo, gridMat);
    horizonGrid.position.set(0, -6.2, -9);
    scene.add(horizonGrid);

    // -------------------------------------------------------------------
    // INPUT & SCROLL TRACKING (Damped Inertia)
    // -------------------------------------------------------------------
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;

    let targetScroll = 0;
    let currentScroll = 0;

    const updateScrollTarget = () => {
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      targetScroll = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    };

    const onPointerMove = (e: PointerEvent) => {
      targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouseY = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      updateScrollTarget();
    };

    updateScrollTarget();
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    this.cleanupFns.push(
      () => window.removeEventListener('pointermove', onPointerMove),
      () => window.removeEventListener('scroll', updateScrollTarget),
      () => window.removeEventListener('resize', onResize)
    );

    // Live theme synchronization via MutationObserver on body[data-theme]
    this.themeObserver = new MutationObserver(() => {
      const next = parseTheme();
      targetColors.bg.copy(next.bg);
      targetColors.accent.copy(next.accent);
      targetColors.secondary.copy(next.secondary);
      targetColors.cyan.copy(next.cyan);
      isLightTheme = next.isLight;

      ambientLight.intensity = isLightTheme ? 0.9 : 0.55;
      keyLight.intensity = isLightTheme ? 24 : 38;
      rimLight.intensity = isLightTheme ? 18 : 30;
      particlesMat.opacity = isLightTheme ? 0.35 : 0.62;
      particlesMat.blending = isLightTheme ? THREE.NormalBlending : THREE.AdditiveBlending;
      particlesMat.needsUpdate = true;
      dustMat.opacity = isLightTheme ? 0.25 : 0.48;
      dustMat.blending = isLightTheme ? THREE.NormalBlending : THREE.AdditiveBlending;
      dustMat.needsUpdate = true;
      innerMat.opacity = isLightTheme ? 0.14 : 0.18;
      innerEdgesMat.opacity = isLightTheme ? 0.32 : 0.48;
      outerMat.opacity = isLightTheme ? 0.14 : 0.16;
      ringMatA.opacity = isLightTheme ? 0.26 : 0.34;
      ringMatB.opacity = isLightTheme ? 0.22 : 0.28;
      ringMatC.opacity = isLightTheme ? 0.18 : 0.2;
      gridMat.opacity = isLightTheme ? 0.06 : 0.065;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.density = isLightTheme ? 0.025 : 0.032;
      }
    });

    this.themeObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    // Smooth fade-in
    requestAnimationFrame(() => {
      this.ngZone.run(() => {
        this.isCanvasActive = true;
      });
    });

    // -------------------------------------------------------------------
    // MAIN 60FPS ANIMATION LOOP
    // -------------------------------------------------------------------
    const clock = new THREE.Clock();

    const animate = () => {
      if (this.destroyed) return;
      this.rafId = requestAnimationFrame(animate);

      if (document.hidden) return;

      const t = clock.getElapsedTime();

      // Smooth inertial interpolation
      mouseX += (targetMouseX - mouseX) * 0.045;
      mouseY += (targetMouseY - mouseY) * 0.045;
      currentScroll += (targetScroll - currentScroll) * 0.055;

      // Smoothly lerp theme colors
      currentAccent.lerp(targetColors.accent, 0.05);
      currentCyan.lerp(targetColors.cyan, 0.05);
      currentSecondary.lerp(targetColors.secondary, 0.05);

      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(targetColors.bg, 0.06);
      }

      innerMat.color.copy(currentAccent);
      innerEdgesMat.color.copy(currentAccent);
      outerMat.color.copy(currentCyan);
      ringMatA.color.copy(currentAccent);
      ringMatB.color.copy(currentCyan);
      ringMatC.color.copy(currentSecondary);
      satMatA.color.copy(currentAccent);
      satMatB.color.copy(currentCyan);
      shardLineMatAccent.color.copy(currentAccent);
      shardLineMatCyan.color.copy(currentCyan);
      particlesMat.color.copy(currentAccent);
      dustMat.color.copy(currentCyan);
      gridMat.color.copy(currentAccent);
      keyLight.color.copy(currentAccent);
      rimLight.color.copy(currentCyan);

      // Core cinematic journey driven by scroll progress
      const desktopOffsetX = isMobile
        ? Math.sin(currentScroll * Math.PI * 2) * 1.1
        : 3.1 * Math.cos(currentScroll * Math.PI * 2.2) - 0.3;
      const coreTargetY = 0.25 + Math.sin(currentScroll * Math.PI * 3) * 0.85 + Math.sin(t * 0.65) * 0.16;
      const coreTargetZ = -2.4 - Math.sin(currentScroll * Math.PI) * 1.8;

      coreGroup.position.x += (desktopOffsetX - mouseX * 0.45 - coreGroup.position.x) * 0.05;
      coreGroup.position.y += (coreTargetY + mouseY * 0.35 - coreGroup.position.y) * 0.05;
      coreGroup.position.z += (coreTargetZ - coreGroup.position.z) * 0.05;

      innerMesh.rotation.x = t * 0.2 + currentScroll * 2.5;
      innerMesh.rotation.y = t * 0.32 + currentScroll * 4.0;
      outerWire.rotation.x = -t * 0.08 - currentScroll * 1.2;
      outerWire.rotation.y = -t * 0.12 + currentScroll * 1.8;

      ring1.rotation.z = t * 0.38;
      ring1.rotation.x = Math.PI * 0.38 + currentScroll * 1.4 + mouseY * 0.18;
      ring2.rotation.z = -t * 0.28;
      ring2.rotation.y = -Math.PI * 0.22 + currentScroll * 2.0 + mouseX * 0.22;
      ring3.rotation.z = t * 0.18;

      // Floating shards bobbing & rotating
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        s.mesh.rotation.x += s.rotSpeed.x;
        s.mesh.rotation.y += s.rotSpeed.y;
        s.mesh.position.y =
          s.basePos.y +
          Math.sin(t * s.speed + s.phase) * 0.55 +
          (currentScroll - 0.5) * (i % 3 === 0 ? 4.5 : -3.2);
      }

      // Particle constellations drift
      particles.rotation.y = t * 0.02 + mouseX * 0.08 + currentScroll * 0.45;
      particles.rotation.x = mouseY * 0.06 + currentScroll * 0.22;
      dust.rotation.y = -t * 0.015 - mouseX * 0.05;
      dust.rotation.z = currentScroll * 0.18;

      // Undulating horizon wave
      const posAttr = gridGeo.attributes['position'] as import('three').BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const x = gridBaseY[i];
        const z = gridBaseY[i + 2];
        arr[i + 1] =
          gridBaseY[i + 1] +
          Math.sin(x * 0.22 + t * 0.7) * 0.32 +
          Math.cos(z * 0.25 + t * 0.55) * 0.28;
      }
      posAttr.needsUpdate = true;

      // Gentle camera parallax
      camera.position.x = mouseX * 0.55;
      camera.position.y = 0.3 + mouseY * 0.4 - currentScroll * 0.9;
      camera.lookAt(0, -currentScroll * 0.5, -2.5);

      renderer.render(scene, camera);
    };

    animate();

    this.cleanupFns.push(() => {
      dotTexture.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      innerEdgesGeo.dispose();
      innerEdgesMat.dispose();
      outerGeo.dispose();
      outerEdgesGeo.dispose();
      outerMat.dispose();
      ring1.geometry.dispose();
      ring2.geometry.dispose();
      ring3.geometry.dispose();
      ringMatA.dispose();
      ringMatB.dispose();
      ringMatC.dispose();
      satGeo.dispose();
      satMatA.dispose();
      satMatB.dispose();
      shardGeos.forEach((g) => g.dispose());
      shards.forEach((s) => s.mesh.geometry.dispose());
      shardLineMatAccent.dispose();
      shardLineMatCyan.dispose();
      particlesGeo.dispose();
      particlesMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      gridGeo.dispose();
      gridMat.dispose();
      renderer.dispose();
    });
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
