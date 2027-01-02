"use client";

import {
  Briefcase,
  Cpu,
  FolderKanban,
  Mail,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { triggerTransitionNav } from "@/components/motion/pageTransition";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { localeFromPath, stripLocale, withLocale, DEFAULT_LOCALE } from "@/lib/localePath";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

export function smoothScrollToSection(sectionId: string) {
  if (typeof window === "undefined") return;
  const cleanId = sectionId.replace(/^#/, "").replace(/^sec-/, "");
  window.dispatchEvent(
    new CustomEvent<{ sectionId: string }>("ae-smooth-scroll-to", {
      detail: { sectionId: cleanId },
    }),
  );
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  shard: boolean;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  width: number;
}

interface TrailPt {
  x: number;
  y: number;
  life: number;
  r: number;
}

const RAIL_ICONS: Record<string, typeof Sparkles> = {
  hero: Sparkles,
  marquee: Zap,
  philosophy: Zap,
  projects: FolderKanban,
  capabilities: Cpu,
  arsenal: Terminal,
  experience: Briefcase,
  contact: Mail,
};

export function MotionChrome() {
  const theme = usePortfolioStore((s) => s.theme);
  const content = usePortfolioStore((s) => s.content);
  const reducedMotion = useReducedMotion();
  const { locale, t } = useI18n();
  const [activeSec, setActiveSec] = useState("hero");
  const activeSecRef = useRef("hero");
  const [cursorLabel, setCursorLabel] = useState("");
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const sparkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const dotInnerRef = useRef<HTMLDivElement | null>(null);

  const showProgress = theme?.scroll.progressBar ?? true;
  const showRail = theme?.scroll.sectionRail ?? true;
  const smoothLerp = theme?.scroll.smoothLerp ?? 0.085;
  const parallaxOn = (theme?.scroll.parallax ?? true) && !reducedMotion;
  const velocitySkewOn = (theme?.scroll.velocitySkew ?? true) && !reducedMotion;
  const photoScrollOn = (theme?.scroll.photoScroll ?? true) && !reducedMotion;
  const scroll3dOn = (theme?.scroll.scroll3d ?? true) && !reducedMotion;
  const scrollFx = theme?.scroll.scrollFx ?? "kinetic";
  const srDur = theme?.motion.srDur ?? 560;
  const photoTilt = theme?.motion.photoTilt ?? 15;
  const scrollPower = theme?.scroll.scrollPower ?? 1;
  const clickMode = theme?.cursor.clickMode ?? "full";
  const enableSparks =
    (theme?.cursor.clickSpark ?? true) && clickMode !== "off" && !reducedMotion;
  const cursorMode = theme?.cursor.cursorMode ?? "morph";
  const enableCursor =
    cursorMode !== "off" && cursorMode !== "native" && !reducedMotion;

  useEffect(() => {
    document.documentElement.dataset.sr = reducedMotion ? "none" : scrollFx;
    document.documentElement.style.setProperty("--sr-dur", `${srDur}ms`);
    document.documentElement.style.setProperty("--photo-tilt", `${photoTilt}deg`);
  }, [photoTilt, reducedMotion, scrollFx, srDur]);

  // Smooth magnetic hover pull on .magnetic-btn elements
  useEffect(() => {
    if (reducedMotion) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let activeBtn: HTMLElement | null = null;

    const onMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>(".magnetic-btn") ?? null;
      if (activeBtn && activeBtn !== btn) {
        activeBtn.style.transform = "";
      }
      activeBtn = btn;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    };

    const onLeave = () => {
      if (activeBtn) {
        activeBtn.style.transform = "";
        activeBtn = null;
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      onLeave();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [reducedMotion]);

  // Native compositor scroll + batched, zero-thrash scroll physics & smooth section glide
  useEffect(() => {
    const lerp = Math.min(0.28, Math.max(0.1, Number(smoothLerp) || 0.14));

    // Optional tween ONLY for programmatic section-icon clicks (cancels immediately on wheel/touch/key)
    let glideTween: {
      startY: number;
      targetY: number;
      startAt: number;
      duration: number;
    } | null = null;

    let smoothY = window.scrollY;
    let lastY = window.scrollY;
    let lastTime = performance.now();
    let skewCur = 0;
    let barCur = 0;
    let rafId = 0;

    const maxScroll = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const startLoop = () => {
      if (document.documentElement.dataset.hydrated !== "1") return;
      if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const cancelGlide = () => {
      glideTween = null;
    };

    const tick = (now: number) => {
      if (document.documentElement.dataset.hydrated !== "1") {
        rafId = 0;
        return;
      }
      const dt = Math.min(48, Math.max(4, now - lastTime));
      lastTime = now;

      if (glideTween) {
        const elapsed = now - glideTween.startAt;
        const t = Math.min(1, elapsed / glideTween.duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const nextY =
          glideTween.startY + (glideTween.targetY - glideTween.startY) * eased;
        window.scrollTo({ top: nextY, behavior: "instant" as ScrollBehavior });
        if (t >= 1) {
          glideTween = null;
        }
      }

      const nativeY = window.scrollY;
      const k = 1 - Math.pow(1 - lerp, dt / 16.67);
      smoothY += (nativeY - smoothY) * k;
      if (Math.abs(nativeY - smoothY) < 0.35) {
        smoothY = nativeY;
      }

      const vel = smoothY - lastY;
      lastY = smoothY;

      // ===== PHASE 1: BATCHED DOM READS (zero layout thrashing) =====
      const doc = document.documentElement;
      const vh = window.innerHeight || 1;
      const max = doc.scrollHeight - doc.clientHeight;
      const targetBar = max > 0 ? Math.min(1, Math.max(0, smoothY / max)) : 0;

      const secNodes = document.querySelectorAll<HTMLElement>("[data-section-id]");
      let currentSec = activeSecRef.current;
      for (const node of secNodes) {
        const rect = node.getBoundingClientRect();
        if (rect.top <= vh * 0.45) {
          currentSec = node.dataset.sectionId || currentSec;
        }
      }

      const projContainer = document.getElementById("projectsContainer");
      const heroSec = document.getElementById("sec-hero");
      const heroHeight = heroSec ? Math.max(1, heroSec.offsetHeight) : 0;
      const heroText = document.getElementById("heroParallaxText");
      const hero3d = document.getElementById("heroParallax3d");
      const k1 = document.getElementById("kineticLine1");
      const k1b = document.getElementById("kineticLine1b");

      const photoReads: { el: HTMLElement; mid: number; visible: boolean }[] = [];
      const photos = document.querySelectorAll<HTMLElement>(
        ".photo-3d-stack, .project-cover-bento",
      );
      if (scroll3dOn && photoScrollOn) {
        photos.forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.bottom < -60 || r.top > vh + 60) {
            photoReads.push({ el, mid: 0, visible: false });
          } else {
            photoReads.push({
              el,
              mid: (r.top + r.height / 2 - vh * 0.52) / vh,
              visible: true,
            });
          }
        });
      }

      const aboutPortrait = document.getElementById("aboutAvatarWrap");
      const aboutMid =
        aboutPortrait && scroll3dOn
          ? (() => {
              const r = aboutPortrait.getBoundingClientRect();
              return (r.top + r.height / 2 - vh * 0.42) / vh;
            })()
          : null;

      const whReads: { words: NodeListOf<HTMLElement>; activeCount: number }[] = [];
      if (document.documentElement.dataset.hydrated === "1") {
        const whTargets = document.querySelectorAll<HTMLElement>(".wh-target");
        whTargets.forEach((el) => {
          const r = el.getBoundingClientRect();
          const progress = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (vh * 0.55)));
          const words = el.querySelectorAll<HTMLElement>(".wh-word");
          whReads.push({ words, activeCount: Math.ceil(progress * words.length) });
        });
      }

      // ===== PHASE 2: BATCHED DOM WRITES =====
      barCur += (targetBar - barCur) * 0.2;
      if (Math.abs(targetBar - barCur) < 0.0005) barCur = targetBar;
      if (showProgress && progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${barCur.toFixed(4)})`;
      }

      if (currentSec !== activeSecRef.current) {
        activeSecRef.current = currentSec;
        setActiveSec(currentSec);
      }

      if (projContainer) {
        const targetSkew = velocitySkewOn
          ? Math.max(-7, Math.min(7, vel * 0.24 * scrollPower))
          : 0;
        skewCur += (targetSkew - skewCur) * 0.16;
        if (Math.abs(skewCur) < 0.02) skewCur = 0;
        projContainer.style.transform = skewCur
          ? `skewY(${skewCur.toFixed(3)}deg)`
          : "";
      }

      if (heroSec && parallaxOn && smoothY > 0.5) {
        if (smoothY < heroHeight + 100) {
          const p = Math.min(1, smoothY / heroHeight);
          const yText = smoothY * 0.18 * scrollPower;
          const spread = Math.min(48, smoothY * 0.08) * scrollPower;
          if (heroText) {
            heroText.style.transform = `translate3d(${(-p * 24 * scrollPower).toFixed(1)}px, ${yText.toFixed(1)}px, 0)`;
            heroText.style.opacity = Math.max(0.12, 1 - p * 0.88).toFixed(3);
          }
          if (k1) k1.style.transform = `translate3d(${(-spread).toFixed(1)}px, 0, 0)`;
          if (k1b) k1b.style.transform = `translate3d(${spread.toFixed(1)}px, 0, 0)`;
          if (hero3d) {
            hero3d.style.transform = `perspective(1100px) translate3d(0, ${(smoothY * 0.14 * scrollPower).toFixed(1)}px, ${(-p * 140 * scrollPower).toFixed(1)}px) rotateX(${(p * 22 * scrollPower).toFixed(2)}deg) scale(${(1 - p * 0.12).toFixed(4)})`;
          }
        }
      } else if (smoothY <= 0.5) {
        if (heroText) {
          heroText.style.transform = "";
          heroText.style.opacity = "";
        }
        if (k1) k1.style.transform = "";
        if (k1b) k1b.style.transform = "";
        if (hero3d) hero3d.style.transform = "";
      }

      if (scroll3dOn && photoScrollOn) {
        for (const item of photoReads) {
          if (!item.visible) continue;
          item.el.style.setProperty(
            "--scroll-rx",
            `${(item.mid * -16 * scrollPower).toFixed(2)}deg`,
          );
          item.el.style.setProperty(
            "--scroll-ry",
            `${(item.mid * 22 * scrollPower + Math.max(-8, Math.min(8, vel * 0.18))).toFixed(2)}deg`,
          );
          item.el.style.setProperty(
            "--scroll-z",
            `${(Math.max(0, 1 - Math.abs(item.mid) * 1.4) * 36 * scrollPower).toFixed(1)}px`,
          );
        }
      } else {
        photos.forEach((el) => {
          el.style.setProperty("--scroll-rx", "0deg");
          el.style.setProperty("--scroll-ry", "0deg");
          el.style.setProperty("--scroll-z", "0px");
        });
      }

      if (aboutPortrait && aboutMid !== null) {
        aboutPortrait.style.transform = `perspective(1200px) rotateX(${(-aboutMid * 12 * scrollPower).toFixed(2)}deg) rotateY(${(aboutMid * 14 * scrollPower).toFixed(2)}deg) translateZ(16px)`;
      }

      for (const item of whReads) {
        item.words.forEach((w, idx) => {
          w.style.opacity = idx < item.activeCount ? "1" : "0.24";
        });
      }

      if (
        glideTween !== null ||
        Math.abs(nativeY - smoothY) > 0.35 ||
        Math.abs(vel) > 0.1 ||
        Math.abs(skewCur) > 0.02 ||
        Math.abs(targetBar - barCur) > 0.0005
      ) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const onScroll = () => {
      startLoop();
    };

    const onSmoothScrollTo = (event: Event) => {
      const custom = event as CustomEvent<{ sectionId: string }>;
      const id = custom.detail?.sectionId;
      if (!id) return;
      const el =
        document.getElementById(`sec-${id}`) ??
        document.querySelector<HTMLElement>(`[data-section-id="${id}"]`);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const target = Math.max(
        0,
        Math.min(maxScroll(), rect.top + window.scrollY - 72),
      );
      if (reducedMotion) {
        window.scrollTo({ top: target, behavior: "auto" });
      } else {
        glideTween = {
          startY: window.scrollY,
          targetY: target,
          startAt: performance.now(),
          duration: 620,
        };
        startLoop();
      }
      if (stripLocale(window.location.pathname) === "/") {
        const locale =
          localeFromPath(window.location.pathname) ?? DEFAULT_LOCALE;
        window.history.replaceState(
          null,
          "",
          withLocale(`/#sec-${id}`, locale),
        );
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", cancelGlide, { passive: true });
    window.addEventListener("touchstart", cancelGlide, { passive: true });
    window.addEventListener("keydown", cancelGlide, { passive: true });
    window.addEventListener("ae-smooth-scroll-to", onSmoothScrollTo);
    const onHydrated = () => {
      startLoop();
    };
    window.addEventListener("ae-hydrated", onHydrated);
    if (document.documentElement.dataset.hydrated === "1") {
      startLoop();
    }
    return () => {
      window.removeEventListener("ae-hydrated", onHydrated);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", cancelGlide);
      window.removeEventListener("touchstart", cancelGlide);
      window.removeEventListener("keydown", cancelGlide);
      window.removeEventListener("ae-smooth-scroll-to", onSmoothScrollTo);
    };
  }, [
    parallaxOn,
    photoScrollOn,
    reducedMotion,
    scroll3dOn,
    scrollPower,
    showProgress,
    smoothLerp,
    velocitySkewOn,
  ]);

  // Interactive Custom Cursor + Shockwave Ripples + Click Sparks + Cursor Trail
  useEffect(() => {
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    const cursorActive = finePointer && enableCursor;
    document.body.classList.toggle("custom-cursor-on", cursorActive);

    const canvas = sparkCanvasRef.current;
    const ctx = canvas?.getContext("2d") ?? null;
    const ring = ringRef.current;
    const dot = dotRef.current;
    const dotInner = dotInnerRef.current;

    const sparks: Spark[] = [];
    const ripples: Ripple[] = [];
    const trailPts: TrailPt[] = [];
    const cur = {
      x: -100,
      y: -100,
      rx: -100,
      ry: -100,
      vx: 0,
      vy: 0,
      down: false,
      visible: false,
      hasLabel: false,
    };

    const resize = () => {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    let rafId = 0;
    const follow = Math.min(0.65, Math.max(0.18, theme?.cursor.cursorSpeed ?? 0.45));

    const loop = () => {
      if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const accent =
          getComputedStyle(document.documentElement)
            .getPropertyValue("--primary")
            .trim() || "#FE6601";

        for (let i = trailPts.length - 1; i >= 0; i -= 1) {
          const pt = trailPts[i];
          pt.life -= 0.055;
          if (pt.life <= 0) {
            trailPts.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = pt.life * 0.35;
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r * pt.life, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        for (let i = ripples.length - 1; i >= 0; i -= 1) {
          const rp = ripples[i];
          rp.r += (rp.maxR - rp.r) * 0.16;
          rp.life -= 0.04;
          if (rp.life <= 0) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = rp.life * 0.7;
          ctx.strokeStyle = accent;
          ctx.lineWidth = rp.width;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const s = sparks[i];
          s.x += s.vx;
          s.y += s.vy;
          s.vx *= 0.96;
          s.vy *= 0.96;
          s.life -= 0.04;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = s.life;
          ctx.strokeStyle = accent;
          ctx.lineWidth = s.shard ? 2.4 : 1.6;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x - s.vx * 2.5, s.y - s.vy * 2.5);
          ctx.stroke();
          ctx.restore();
        }
      }

      if (cursorActive && cur.visible && ring) {
        cur.rx += (cur.x - cur.rx) * follow;
        cur.ry += (cur.y - cur.ry) * follow;
        const pressScale = cur.down ? 0.78 : 1;
        const padX = cur.hasLabel ? 64 : 20;
        const clampedX = Math.max(padX, Math.min(window.innerWidth - padX, cur.rx));
        const clampedY = Math.max(20, Math.min(window.innerHeight - 20, cur.ry));
        ring.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${pressScale})`;
      }

      if (
        cursorActive ||
        sparks.length > 0 ||
        ripples.length > 0 ||
        trailPts.length > 0
      ) {
        rafId = window.requestAnimationFrame(loop);
      } else {
        rafId = 0;
      }
    };

    const ensureLoop = () => {
      if (!rafId) rafId = window.requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      cur.vx = e.clientX - cur.x;
      cur.vy = e.clientY - cur.y;
      cur.x = e.clientX;
      cur.y = e.clientY;
      if (!cur.visible) {
        cur.rx = cur.x;
        cur.ry = cur.y;
        cur.visible = true;
      }

      if (cursorActive && dot && ring) {
        ring.style.opacity = "1";
        dot.style.opacity = "1";
        dot.style.transform = `translate3d(${(cur.x - 4).toFixed(1)}px, ${(cur.y - 4).toFixed(1)}px, 0)`;

        const target = e.target as HTMLElement | null;
        const labeled = target?.closest<HTMLElement>("[data-cursor]");
        const text = labeled?.dataset.cursor ?? "";
        cur.hasLabel = Boolean(text);
        setCursorLabel(text);

        if (dotInner) {
          dotInner.style.transform = `scale(${cur.down ? 1.55 : cur.hasLabel ? 0.45 : 1})`;
        }

        if (
          (cursorMode === "morph" || cursorMode === "halo") &&
          Math.hypot(cur.vx, cur.vy) > 3
        ) {
          trailPts.push({
            x: cur.x,
            y: cur.y,
            life: 0.75,
            r: cursorMode === "halo" ? 11 : 4.5,
          });
          if (trailPts.length > 22) trailPts.shift();
        }
        ensureLoop();
      }
    };

    const onDown = (e: PointerEvent) => {
      cur.down = true;
      if (dotInner) dotInner.style.transform = "scale(1.55)";
      if (!enableSparks) return;
      if (clickMode === "full" || clickMode === "ripple") {
        ripples.push({ x: e.clientX, y: e.clientY, r: 4, maxR: 68, life: 1, width: 2.2 });
        ripples.push({ x: e.clientX, y: e.clientY, r: 2, maxR: 38, life: 0.85, width: 1.2 });
      }
      if (clickMode === "full" || clickMode === "sparks") {
        const count = clickMode === "full" ? 16 : 12;
        for (let i = 0; i < count; i += 1) {
          const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
          const spd = 2.8 + Math.random() * 3.8;
          sparks.push({
            x: e.clientX,
            y: e.clientY,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 1,
            shard: i % 3 === 0,
          });
        }
      }
      ensureLoop();
    };

    const onUp = () => {
      cur.down = false;
      if (dotInner) {
        dotInner.style.transform = `scale(${cur.hasLabel ? 0.45 : 1})`;
      }
    };

    const onLeave = () => {
      cur.visible = false;
      cur.down = false;
      if (ring) ring.style.opacity = "0";
      if (dot) dot.style.opacity = "0";
      setCursorLabel("");
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      document.body.classList.remove("custom-cursor-on");
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, [clickMode, cursorMode, enableCursor, enableSparks, theme?.cursor.cursorSpeed]);

  const railSections = (content?.sections ?? [])
    .filter((s) => s.visible && s.id !== "footer")
    .sort((a, b) => a.order - b.order);

  return (
    <>
      {showProgress ? (
        <div
          id="scrollProgress"
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] bg-transparent"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-primary will-change-transform rtl:origin-right"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      ) : null}

      {showRail && railSections.length > 1 ? (
        <nav
          aria-label={t("sectionsAria", "Sections")}
          className="fixed end-3 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-2 lg:flex"
        >
          {railSections.map((sec) => {
            const Icon = RAIL_ICONS[sec.id] ?? Sparkles;
            const isActive = activeSec === sec.id;
            const railLabel = t(`rail_${sec.id}`, sec.label || sec.id);
            return (
              <a
                key={sec.id}
                href={withLocale(`/#sec-${sec.id}`, locale)}
                aria-label={railLabel}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey) return;
                  e.preventDefault();
                  if (stripLocale(window.location.pathname) === "/") {
                    smoothScrollToSection(sec.id);
                  } else {
                    triggerTransitionNav(
                      `/#sec-${sec.id}`,
                      railLabel.toUpperCase(),
                    );
                  }
                }}
                className="group flex items-center gap-2"
              >
                <span className="display-mono pointer-events-none rounded-full border border-border bg-card/95 px-2.5 py-0.5 text-[10px] tracking-widest text-foreground uppercase opacity-0 transition-opacity group-hover:opacity-100">
                  {railLabel}
                </span>
                <span
                  className={`inline-flex size-[34px] items-center justify-center rounded-full border transition-all duration-200 ${
                    isActive
                      ? "scale-105 border-primary bg-primary/15 text-primary"
                      : "border-border bg-background/75 text-foreground/70 group-hover:border-primary/75 group-hover:bg-primary/12 group-hover:text-primary"
                  }`}
                >
                  <Icon className="size-[15px]" aria-hidden="true" />
                </span>
              </a>
            );
          })}
        </nav>
      ) : null}

      {enableSparks || enableCursor ? (
        <canvas
          ref={sparkCanvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[140]"
        />
      ) : null}

      {enableCursor ? (
        <>
          <div
            ref={ringRef}
            aria-hidden="true"
            className={`display-mono pointer-events-none fixed top-0 left-0 z-[145] hidden items-center justify-center rounded-full border border-primary text-[9.5px] font-semibold tracking-[0.18em] text-foreground uppercase opacity-0 shadow-lg backdrop-blur-md transition-[width,height,background-color,opacity] duration-150 lg:flex ${
              cursorLabel
                ? "h-8 w-auto bg-card/90 px-3"
                : "size-[34px] bg-primary/8"
            }`}
          >
            {cursorLabel ? (
              <span className="whitespace-nowrap">{cursorLabel}</span>
            ) : null}
          </div>
          <div
            ref={dotRef}
            aria-hidden="true"
            className="pointer-events-none fixed top-0 left-0 z-[146] hidden size-2 opacity-0 lg:block"
          >
            <div
              ref={dotInnerRef}
              className="size-full rounded-full bg-primary shadow-[0_0_12px_var(--primary)] transition-transform duration-100"
            />
          </div>
        </>
      ) : null}
    </>
  );
}

export function Reveal({
  children,
  delayMs = 0,
  className = "",
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const motion = usePortfolioStore((s) => s.theme?.motion);
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  const replay = motion?.srReplay ?? false;

  useEffect(() => {
    if (reducedMotion) return;
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            if (!replay) observer.unobserve(entry.target);
          } else if (replay) {
            setVisible(false);
          }
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [reducedMotion, replay]);

  const shown = reducedMotion || visible;

  return (
    <div
      ref={ref}
      className={`sr ${shown ? "in" : ""} ${className}`}
      style={
        reducedMotion || !delayMs
          ? undefined
          : { transitionDelay: `${delayMs}ms` }
      }
    >
      {children}
    </div>
  );
}
