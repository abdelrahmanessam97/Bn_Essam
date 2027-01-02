"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { usePortfolioStore } from "@/store/portfolioStore";

export function ShaderBackdrop() {
  const shaderBg = usePortfolioStore(
    (s) => s.theme?.scene3d.shaderBg ?? "aurora",
  );
  const themeAccent = usePortfolioStore((s) => s.theme?.colors.accent ?? "");
  const scrollPower = usePortfolioStore(
    (s) => s.theme?.scroll.scrollPower ?? 1,
  );
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (shaderBg === "none" || shaderBg === "off" || shaderBg === "minimal") {
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const accent =
      themeAccent ||
      getComputedStyle(document.documentElement)
        .getPropertyValue("--primary")
        .trim() ||
      "#FE6601";

    let rafId = 0;
    let angle = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.parentElement?.clientWidth || window.innerWidth;
      const h = Math.min(window.innerHeight * 1.1, 960);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const draw = () => {
      const w = canvas.parentElement?.clientWidth || window.innerWidth;
      const h = Math.min(window.innerHeight * 1.1, 960);
      ctx.clearRect(0, 0, w, h);

      const drift = (window.scrollY || 0) * 0.22 * scrollPower;

      if (shaderBg === "grid") {
        ctx.strokeStyle = `${accent}26`;
        ctx.lineWidth = 1;
        const step = 42;
        const off = (angle * 26 + drift) % step;
        const horizon = h * 0.42;
        for (let x = -step; x < w + step; x += step) {
          ctx.beginPath();
          ctx.moveTo(w / 2 + (x - w / 2) * 0.18, horizon);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let i = 0; i < 12; i += 1) {
          const yy = horizon + Math.pow(i / 11, 1.45) * (h - horizon) + (off % 18);
          ctx.globalAlpha = 0.25 + i * 0.05;
          ctx.beginPath();
          ctx.moveTo(0, yy);
          ctx.lineTo(w, yy);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else {
        const x1 = w * (0.28 + 0.12 * Math.sin(angle * 0.7));
        const y1 = 280 - drift;
        const x2 = w * (0.72 + 0.08 * Math.cos(angle * 0.5));
        const y2 = 520 - drift * 0.55;

        const g1 = ctx.createRadialGradient(x1, y1, 10, x1, y1, w * 0.46);
        g1.addColorStop(0, `${accent}3a`);
        g1.addColorStop(1, "transparent");
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, w, h);

        const g2 = ctx.createRadialGradient(x2, y2, 8, x2, y2, w * 0.34);
        g2.addColorStop(0, `${accent}22`);
        g2.addColorStop(1, "transparent");
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, w, h);
      }

      if (!reducedMotion) {
        angle += 0.01;
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();
    window.addEventListener("resize", resize);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [reducedMotion, scrollPower, shaderBg, themeAccent]);

  if (shaderBg === "none" || shaderBg === "off" || shaderBg === "minimal") {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[110vh] w-full opacity-60"
    />
  );
}
