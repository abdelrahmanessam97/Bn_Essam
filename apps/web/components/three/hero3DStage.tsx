"use client";

import { useEffect, useRef } from "react";
import { RemoteImage } from "@/components/shared/remoteImage";
import { TiltCard } from "@/components/shared/tiltCard";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

type Vec3 = [number, number, number];
type Edge = [number, number];

function getGeometry(type: string, t: number): { verts: Vec3[]; edges: Edge[] } {
  const verts: Vec3[] = [];
  const edges: Edge[] = [];

  if (type === "torusKnot") {
    const steps = 72;
    for (let i = 0; i < steps; i += 1) {
      const u = (i / steps) * Math.PI * 2;
      const r = 0.62 + 0.26 * Math.cos(3 * u);
      verts.push([
        r * Math.cos(2 * u),
        r * Math.sin(2 * u),
        0.36 * Math.sin(3 * u),
      ]);
      edges.push([i, (i + 1) % steps]);
      if (i % 2 === 0) edges.push([i, (i + 9) % steps]);
    }
  } else if (type === "liquidBlob" || type === "sphere") {
    const rings = 9;
    const segs = 16;
    for (let r = 1; r < rings; r += 1) {
      const lat = (r / rings) * Math.PI - Math.PI / 2;
      for (let s = 0; s < segs; s += 1) {
        const lon = (s / segs) * Math.PI * 2;
        const m =
          0.78 +
          0.14 * Math.sin(lat * 3 + t * 2.2) * Math.cos(lon * 3 - t * 1.8);
        const idx = verts.length;
        verts.push([
          m * Math.cos(lat) * Math.cos(lon),
          m * Math.sin(lat),
          m * Math.cos(lat) * Math.sin(lon),
        ]);
        edges.push([idx, (r - 1) * segs + ((s + 1) % segs)]);
        if (r > 1) edges.push([idx, idx - segs]);
      }
    }
  } else if (type === "icosahedron" || type === "octahedron") {
    const phi = (1 + Math.sqrt(5)) / 2;
    const raw: Vec3[] = [
      [-1, phi, 0],
      [1, phi, 0],
      [-1, -phi, 0],
      [1, -phi, 0],
      [0, -1, phi],
      [0, 1, phi],
      [0, -1, -phi],
      [0, 1, -phi],
      [phi, 0, -1],
      [phi, 0, 1],
      [-phi, 0, -1],
      [-phi, 0, 1],
    ];
    for (const v of raw) {
      verts.push([v[0] * 0.49, v[1] * 0.49, v[2] * 0.49]);
    }
    for (let i = 0; i < verts.length; i += 1) {
      for (let j = i + 1; j < verts.length; j += 1) {
        if (
          Math.hypot(
            verts[i][0] - verts[j][0],
            verts[i][1] - verts[j][1],
            verts[i][2] - verts[j][2],
          ) < 1.05
        ) {
          edges.push([i, j]);
        }
      }
    }
  } else {
    for (const x of [-0.68, 0.68]) {
      for (const y of [-0.68, 0.68]) {
        for (const z of [-0.68, 0.68]) {
          verts.push([x, y, z]);
        }
      }
    }
    for (const x of [-0.32, 0.32]) {
      for (const y of [-0.32, 0.32]) {
        for (const z of [-0.32, 0.32]) {
          verts.push([x, y, z]);
        }
      }
    }
    const cubeEdges: Edge[] = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];
    for (const [a, b] of cubeEdges) {
      edges.push([a, b]);
      edges.push([a + 8, b + 8]);
    }
    for (let i = 0; i < 8; i += 1) {
      edges.push([i, i + 8]);
    }
  }

  return { verts, edges };
}

function project3(
  x: number,
  y: number,
  z: number,
  ax: number,
  ay: number,
  w: number,
  h: number,
  scale: number,
) {
  const cx = Math.cos(ax);
  const sx = Math.sin(ax);
  const cy = Math.cos(ay);
  const sy = Math.sin(ay);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;
  const sc = (w * scale) / (2.15 - z2);
  return { x: w / 2 + x2 * sc, y: h / 2 + y1 * sc, z: z2 };
}

function frameRadiusClass(frame: string): string {
  switch (frame) {
    case "circle":
      return "rounded-full";
    case "arch":
      return "rounded-t-full rounded-b-3xl";
    case "pill":
      return "rounded-[999px]";
    case "card":
    default:
      return "rounded-3xl";
  }
}

export function Hero3DStage() {
  const content = usePortfolioStore((s) => s.content);
  const theme = usePortfolioStore((s) => s.theme);
  const reducedMotion = useReducedMotion();
  const { t } = useI18n();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    offsetX: 0,
    offsetY: 0,
  });

  const heroVisual = content?.heroVisual;
  const mode = heroVisual?.mode ?? "hybrid";
  const frame = heroVisual?.frame ?? "card";
  const avatarUrl = heroVisual?.avatarUrl ?? null;
  const show3D = mode !== "photo" || !avatarUrl;
  const showPhoto =
    (mode === "photo" || mode === "hybrid") && Boolean(avatarUrl);

  const shape3D = theme?.scene3d.shape3D ?? "torusKnot";
  const speed3D = theme?.scene3d.speed3D ?? 1;
  const themeAccent = theme?.colors.accent ?? "";
  const themeInk = theme?.colors.ink ?? "";
  const scroll3d = theme?.scroll.scroll3d ?? true;
  const scrollPower = theme?.scroll.scrollPower ?? 1;

  useEffect(() => {
    if (!show3D) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 330;
    const h = 330;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    let angle = 0;
    let mouseX = 0;
    let mouseY = 0;
    let smx = 0;
    let smy = 0;
    let scrollSpin = 0;
    let lastScrollY = window.scrollY;
    let lastTime = 0;
    let rafId = 0;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 1.4;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 1.4;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    const draw = (now: number) => {
      const dt = lastTime ? Math.min(50, Math.max(1, now - lastTime)) : 16.67;
      lastTime = now;

      const computed = getComputedStyle(document.documentElement);
      const accent =
        themeAccent ||
        computed.getPropertyValue("--primary").trim() ||
        "#FE6601";
      const ink =
        themeInk ||
        computed.getPropertyValue("--foreground").trim() ||
        "#E2E0E0";

      const curY = window.scrollY;
      const scrollVel = (curY - lastScrollY) * (16.67 / dt);
      lastScrollY = curY;

      if (!reducedMotion) {
        angle += 0.0085 * speed3D * (dt / 16.67);
        const mk = 1 - Math.pow(0.92, dt / 16.67);
        smx += (mouseX - smx) * mk;
        smy += (mouseY - smy) * mk;
        if (scroll3d) {
          scrollSpin += scrollVel * 0.01 * scrollPower;
          scrollSpin *= Math.pow(0.88, dt / 16.67);
          if (Math.abs(scrollSpin) < 0.002) scrollSpin = 0;
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const { verts, edges } = getGeometry(shape3D, angle);
      const ax =
        angle * 0.86 + smy * 1.15 + scrollSpin * 0.55 + dragRef.current.offsetX;
      const ay =
        angle * 1.22 + smx * 1.25 + scrollSpin + dragRef.current.offsetY;
      const scale = 0.5;
      const proj = verts.map(([x, y, z]) =>
        project3(x, y, z, ax, ay, w, h, scale),
      );

      // Ambient radial core glow
      const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h * 0.62, w * 0.5);
      g.addColorStop(0, `${accent}55`);
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Dual 3D orbital rings
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1;
      for (let ring = 0; ring < 2; ring += 1) {
        ctx.beginPath();
        for (let i = 0; i <= 48; i += 1) {
          const u = (i / 48) * Math.PI * 2;
          const rad = 0.92 + ring * 0.16;
          const p = project3(
            Math.cos(u) * rad,
            Math.sin(u * 2 + angle) * 0.08,
            Math.sin(u) * rad,
            ax * 0.7,
            ay + ring * 0.4,
            w,
            h,
            scale,
          );
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Depth-sorted wireframe edges
      const ordered = edges
        .map(([a, b]) => ({ a, b, z: (proj[a].z + proj[b].z) / 2 }))
        .sort((p, q) => p.z - q.z);
      for (const { a, b } of ordered) {
        const p1 = proj[a];
        const p2 = proj[b];
        const d = ((p1.z + p2.z) / 2 + 1) / 2;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = d > 0.48 ? accent : ink;
        ctx.globalAlpha = Math.max(0.16, Math.min(1, d + 0.08));
        ctx.lineWidth = d > 0.62 ? 2.15 : 0.9;
        ctx.stroke();
      }

      // Glowing vertex nodes
      for (const p of proj) {
        const d = (p.z + 1) / 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.5 + d * 1.4, 0, Math.PI * 2);
        ctx.fillStyle = d > 0.55 ? accent : ink;
        ctx.globalAlpha = 0.35 + d * 0.55;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, [
    reducedMotion,
    scroll3d,
    scrollPower,
    shape3D,
    show3D,
    speed3D,
    themeAccent,
    themeInk,
  ]);

  const shapeLabel =
    shape3D === "torusKnot"
      ? t("shapeTorusKnot", "TORUS KNOT")
      : t(`shape_${shape3D}`, shape3D.replace(/([A-Z])/g, " $1").toUpperCase());
  const badgeText =
    heroVisual?.badgeText && heroVisual.badgeText.trim()
      ? heroVisual.badgeText
      : `THREE.JS · ${shapeLabel}`;

  const isCircle = frame === "circle";

  return (
    <div className="mx-auto flex w-full max-w-[330px] flex-col items-center">
      <TiltCard
        cursorLabel={
          mode === "photo"
            ? t("cursorHello", "HELLO ✦")
            : t("cursorOrbit", "ORBIT 3D ✦")
        }
        maxTilt={8}
        className={`relative flex aspect-square w-full items-center justify-center border border-border bg-card shadow-[0_24px_80px_color-mix(in_srgb,var(--primary)_16%,rgba(0,0,0,0.7))] ${frameRadiusClass(frame)}`}
      >
        {showPhoto && avatarUrl ? (
          <div className="absolute inset-0 overflow-hidden">
            <RemoteImage
              src={avatarUrl}
              alt={t("heroPortrait", "Portrait")}
              className="size-full object-cover transition-transform duration-300"
              style={{
                transform: `scale(${heroVisual?.zoom ?? 1})`,
                objectPosition: `${heroVisual?.focusX ?? 50}% ${heroVisual?.focusY ?? 25}%`,
              }}
            />
          </div>
        ) : null}

        {show3D ? (
          <canvas
            ref={canvasRef}
            width={330}
            height={330}
            aria-label={`${t("heroStageAria", "Interactive 3D stage")} · ${shapeLabel}`}
            onPointerDown={(e) => {
              dragRef.current.active = true;
              dragRef.current.lastX = e.clientX;
              dragRef.current.lastY = e.clientY;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.lastX;
              const dy = e.clientY - dragRef.current.lastY;
              dragRef.current.lastX = e.clientX;
              dragRef.current.lastY = e.clientY;
              dragRef.current.offsetY += dx * 0.01;
              dragRef.current.offsetX += dy * 0.01;
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
            }}
            onPointerCancel={() => {
              dragRef.current.active = false;
            }}
            className="relative z-10 size-full cursor-grab touch-none active:cursor-grabbing"
          />
        ) : null}

        {!isCircle && (heroVisual?.badgeShow ?? true) ? (
          <div className="display-mono pointer-events-none absolute top-3.5 left-3.5 z-20 rounded border border-border bg-card/88 px-2.5 py-0.5 text-[10px] opacity-90 backdrop-blur-sm">
            {badgeText}
          </div>
        ) : null}

        {!isCircle && (heroVisual?.hintShow ?? true) ? (
          <div className="display-mono pointer-events-none absolute bottom-3.5 z-20 rounded-full border border-border bg-card/88 px-3 py-1 text-[11px] text-muted-foreground backdrop-blur-sm">
            {(() => {
              const cmsHint = heroVisual?.hintText?.trim() || "";
              if (reducedMotion) return t("heroHintStatic", "Static 3D stage");
              if (cmsHint && cmsHint !== "Cartoon portrait") {
                return t("heroHint", cmsHint);
              }
              if (cmsHint === "Cartoon portrait") {
                return t("heroHintPortrait", cmsHint);
              }
              return t("heroHint", "Move cursor • Interactive 3D");
            })()}
          </div>
        ) : null}
      </TiltCard>

      {isCircle &&
      ((heroVisual?.badgeShow ?? true) || (heroVisual?.hintShow ?? true)) ? (
        <div className="display-mono relative z-20 -mt-4 flex flex-wrap items-center justify-center gap-2 rounded-full border border-border bg-card/95 px-4 py-1.5 text-[10.5px] shadow-lg backdrop-blur-md">
          {heroVisual?.badgeShow ?? true ? (
            <span className="font-bold text-primary">{badgeText}</span>
          ) : null}
          {heroVisual?.hintShow ?? true ? (
            <span className="text-muted-foreground">
              · {(() => {
                const cmsHint = heroVisual?.hintText?.trim() || "";
                if (reducedMotion) return t("heroHintStaticShort", "Static 3D");
                if (cmsHint === "Cartoon portrait") {
                  return t("heroHintPortrait", cmsHint);
                }
                if (cmsHint) return t("heroHint", cmsHint);
                return t("heroHint", "Move cursor • Interactive 3D");
              })()}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
