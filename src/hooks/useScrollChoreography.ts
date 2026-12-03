import { useEffect } from 'react';

export type MotionPreset =
  | 'slide-left'
  | 'slide-right'
  | 'rise-parallax'
  | 'zoom-surge'
  | 'storm-sway'
  | 'abyss-drift'
  | 'ink-stamp';

interface TrackedNode {
  el: HTMLElement;
  preset: MotionPreset;
  baseTilt: number;
  offsetTop: number;
  height: number;
  visible: boolean;
  phase: number;
  isInner: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothPlateau(progress: number, plateauHalf: number): number {
  if (Math.abs(progress) <= plateauHalf) return 0;
  const sign = progress < 0 ? -1 : 1;
  const normalized = (Math.abs(progress) - plateauHalf) / (1 - plateauHalf);
  // Ease out cleanly so entries sweep briskly and settle smoothly
  const eased = normalized * normalized * (3 - 2 * normalized);
  return sign * clamp(eased, 0, 1);
}

export function useScrollChoreography(calmMotion: boolean): void {
  useEffect(() => {
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>('[data-motion]'),
    );
    if (elements.length === 0) return;

    // In calm or reduced-motion mode, reset every node cleanly and stop
    if (calmMotion) {
      for (const el of elements) {
        el.style.transform = '';
        el.style.opacity = '';
        el.style.willChange = '';
      }
      return;
    }

    const tracked: TrackedNode[] = elements.map((el, index) => ({
      el,
      preset: (el.dataset.motion as MotionPreset) || 'rise-parallax',
      baseTilt: Number(el.dataset.tilt || '0'),
      offsetTop: 0,
      height: 0,
      visible: false,
      phase: index * 1.17,
      isInner: el.dataset.motionRole === 'inner',
    }));

    // Batch-measure cached document offsets in separate write/read/write passes (zero layout thrash)
    const measureAll = () => {
      const scrollY = window.scrollY;
      const savedTransforms = tracked.map((item) => item.el.style.transform);

      for (const item of tracked) {
        item.el.style.transform = 'none';
      }
      for (const item of tracked) {
        const rect = item.el.getBoundingClientRect();
        item.offsetTop = rect.top + scrollY;
        item.height = Math.max(1, rect.height);
      }
      for (let i = 0; i < tracked.length; i++) {
        tracked[i].el.style.transform = savedTransforms[i];
      }
    };

    measureAll();

    let rafId = 0;
    let lastScrollY = window.scrollY;
    let smoothScrollY = window.scrollY;
    let scrollVelocity = 0;
    let lastTime = performance.now();

    const applyTransforms = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const targetY = window.scrollY;
      const rawDelta = targetY - lastScrollY;
      lastScrollY = targetY;

      smoothScrollY += (targetY - smoothScrollY) * Math.min(1, dt * 11);
      const targetVel = clamp(rawDelta / (dt * 1000), -2.4, 2.4);
      scrollVelocity += (targetVel - scrollVelocity) * Math.min(1, dt * 8);

      const vh = Math.max(1, window.innerHeight);
      const isNarrow = window.innerWidth < 680;
      const amp = isNarrow ? 0.48 : 1.0;
      const t = now * 0.001;

      let needsContinuous = false;

      // Single write-only loop (zero DOM reads inside)
      for (const item of tracked) {
        if (!item.visible) continue;

        const centerY = item.offsetTop - smoothScrollY + item.height * 0.5;
        // -1 when entering bottom, 0 when centered, +1 when leaving top
        const rawProgress = clamp((vh * 0.5 - centerY) / (vh * 0.68), -1.25, 1.25);
        const clamped = clamp(rawProgress, -1, 1);

        let tx = 0;
        let ty = 0;
        let scale = 1;
        let rot = item.baseTilt;
        let opacity = 1;

        // Soft fade only near extreme viewport edges so reading center stays 100% solid
        const edgeFade = 1 - Math.max(0, (Math.abs(rawProgress) - 0.78) / 0.45);
        opacity = clamp(0.18 + edgeFade * 0.82, 0.18, 1);

        switch (item.preset) {
          case 'slide-left': {
            const p = smoothPlateau(clamped, 0.24);
            tx = p < 0 ? p * 92 * amp : p * 26 * amp;
            ty = -clamped * 28 * amp;
            rot = item.baseTilt + p * -1.4 * amp;
            break;
          }
          case 'slide-right': {
            const p = smoothPlateau(clamped, 0.24);
            tx = p < 0 ? -p * 92 * amp : -p * 26 * amp;
            ty = -clamped * 32 * amp;
            rot = item.baseTilt + p * 1.4 * amp;
            break;
          }
          case 'rise-parallax': {
            ty = -clamped * 56 * amp;
            const enterZoom = 1 - Math.max(0, -clamped - 0.25) * 0.08;
            scale = enterZoom;
            break;
          }
          case 'zoom-surge': {
            const dist = Math.abs(clamped);
            const focus = clamp(1 - dist * 1.15, 0, 1);
            scale = 0.84 + focus * 0.20;
            ty = -clamped * 38 * amp;
            rot = clamped * -1.1 * amp;
            opacity = clamp(0.14 + focus * 0.96, 0.14, 1);
            break;
          }
          case 'storm-sway': {
            needsContinuous = true;
            const p = smoothPlateau(clamped, 0.18);
            const waveBob = Math.sin(t * 2.1 + item.phase) * 9 * amp;
            const waveShift = Math.cos(t * 1.55 + item.phase) * 10 * amp;
            const waveRoll = Math.sin(t * 1.7 + item.phase) * 1.35 * amp;
            const velKick = scrollVelocity * 18 * amp;
            tx = (p * -58 * amp) + waveShift + velKick * (item.baseTilt < 0 ? -0.45 : 0.45);
            ty = (-clamped * 44 * amp) + waveBob + Math.abs(velKick) * 0.35;
            rot = item.baseTilt + waveRoll + scrollVelocity * 1.6 * amp;
            scale = 0.95 + (1 - Math.abs(clamped)) * 0.06;
            break;
          }
          case 'abyss-drift': {
            needsContinuous = true;
            const driftX = Math.sin(t * 0.85 + item.phase) * 11 * amp;
            const driftY = Math.cos(t * 1.05 + item.phase) * 8 * amp;
            tx = driftX + clamped * 14 * amp;
            ty = (-clamped * 42 * amp) + driftY;
            rot = Math.sin(t * 0.65 + item.phase) * 0.75 * amp;
            scale = 0.94 + (1 - Math.abs(clamped)) * 0.07;
            break;
          }
          case 'ink-stamp': {
            const enter = Math.max(0, -clamped - 0.12);
            scale = 1 + enter * 0.16;
            ty = -clamped * 24 * amp;
            opacity = clamp(1 - enter * 0.95, 0.15, 1);
            break;
          }
        }

        // Secondary inner choreography for hand-lettered spoken lines
        if (item.isInner) {
          tx *= 0.45;
          ty *= 0.55;
          scale = 0.96 + (1 - Math.abs(clamped)) * 0.05;
        }

        item.el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;
        item.el.style.opacity = opacity.toFixed(3);
      }

      const scrollSettled =
        Math.abs(targetY - smoothScrollY) < 0.35 && Math.abs(scrollVelocity) < 0.015;

      if (!scrollSettled || needsContinuous) {
        rafId = window.requestAnimationFrame(applyTransforms);
      }
    };

    const scheduleFrame = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(applyTransforms);
      }
    };

    // Track only elements near the viewport via IntersectionObserver
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const match = tracked.find((t) => t.el === entry.target);
          if (match) {
            match.visible = entry.isIntersecting;
            match.el.style.willChange = entry.isIntersecting ? 'transform, opacity' : '';
          }
        }
        scheduleFrame();
      },
      { rootMargin: '220px 0px 220px 0px' },
    );

    for (const item of tracked) {
      observer.observe(item.el);
    }

    const onResize = () => {
      measureAll();
      scheduleFrame();
    };

    window.addEventListener('scroll', scheduleFrame, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    // Re-measure after fonts settle so cached heights stay exact
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        measureAll();
        scheduleFrame();
      });
    }

    scheduleFrame();

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('scroll', scheduleFrame);
      window.removeEventListener('resize', onResize);
      for (const item of tracked) {
        item.el.style.transform = '';
        item.el.style.opacity = '';
        item.el.style.willChange = '';
      }
    };
  }, [calmMotion]);
}
