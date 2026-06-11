"use client";

import { useEffect, useRef, useCallback } from "react";

// ─── 从 careers.kimi.com 原版 module 73655 直接提取 ───
// 保留原始算法、调色盘与光照参数，仅做 React/TypeScript 适配

const PALETTE = [
  "#000000",
  "#171717",
  "#282828",
  "#3b3b3b",
  "#525252",
  "#6c6c6c",
  "#888888",
  "#a6a6a6",
  "#c8c8c8",
  "#ececec",
];

const LEVEL_MAP: Record<number, number[]> = {
  2: [0, 9],
  3: [0, 5, 9],
  4: [0, 3, 6, 9],
  5: [0, 2, 5, 7, 9],
  6: [0, 2, 4, 6, 8, 9],
  7: [0, 2, 3, 5, 6, 8, 9],
  8: [0, 1, 3, 4, 6, 7, 8, 9],
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function smoothstep(t: number) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function easeOutCubic(t: number) {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function createRng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

interface NoiseGrid {
  data: Float32Array;
  h: number;
  w: number;
}

function createNoise(w: number, h: number, rng: () => number): NoiseGrid {
  const data = new Float32Array(w * h);
  for (let i = 0; i < data.length; i++) data[i] = rng();
  return { data, h, w };
}

function sampleNoise(grid: NoiseGrid, x: number, y: number): number {
  const { data, h, w } = grid;
  const fx = (((x % 1) + 1) % 1) * w;
  const fy = clamp(y, 0, 1) * (h - 1);
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const ix2 = (ix + 1) % w;
  const iy2 = Math.min(h - 1, iy + 1);
  const tx = fx - ix;
  const ty = fy - iy;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  return (
    (data[iy * w + ix] * (1 - sx) + data[iy * w + ix2] * sx) * (1 - sy) +
    (data[iy2 * w + ix] * (1 - sx) + data[iy2 * w + ix2] * sx) * sy
  );
}

function generateMoonTexture(seed: number): { h: number; w: number; tex: Float32Array } {
  const rng = createRng(seed);
  const octaves = [
    createNoise(8, 4, rng),
    createNoise(16, 8, rng),
    createNoise(32, 16, rng),
    createNoise(64, 32, rng),
    createNoise(128, 64, rng),
    createNoise(256, 128, rng),
  ];
  const weights = [0.5, 0.28, 0.16, 0.1, 0.07, 0.05];
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const tex = new Float32Array(131072); // 512 * 256

  for (let e = 0; e < 256; e++) {
    const t = e / 255;
    for (let o = 0; o < 512; o++) {
      const l = o / 512;
      let s = 0;
      for (let i = 0; i < octaves.length; i++) s += weights[i] * sampleNoise(octaves[i], l, t);
      s /= totalWeight;
      const u = sampleNoise(octaves[1], l, t);
      const c = sampleNoise(octaves[2], 1.55 * l + 0.17, 1.3 * t + 0.11);
      let d = 0.55 + (s - 0.5) * 0.55;
      if (u < 0.42) d -= 0.06 * easeOutCubic((0.42 - u) / 0.42) * (0.5 + 0.5 * c);
      d += (c - 0.5) * 0.05 + (sampleNoise(octaves[3], 1.3 * l, 1.3 * t) - 0.5) * 0.18;
      tex[512 * e + o] = clamp(d, 0.05, 0.95);
    }
  }

  const craterRng = createRng(seed + 9215);
  for (let i = 0; i < 28; i++) {
    const cx = 512 * craterRng();
    const cy = (0.18 + 0.64 * craterRng()) * 256;
    const radius = 2 + 9 * craterRng();
    const bright = craterRng() > 0.45;
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(255, Math.floor(cx + radius));
    for (let x = x0; x <= x1; x++) {
      for (let y = Math.floor(cy - radius); y <= Math.floor(cy + radius); y++) {
        const dx = ((x % 512) + 512) % 512 - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > radius) continue;
        const edge = 1 - dist / radius;
        const idx = 512 * y + x;
        if (bright) tex[idx] = Math.min(0.98, tex[idx] + 0.35 * edge);
        else tex[idx] = Math.max(0.05, tex[idx] - 0.4 * Math.pow(edge, 0.7));
      }
    }
  }

  return { h: 256, w: 512, tex };
}

function quantize(value: number, levels: number): string {
  if (value <= 0) return PALETTE[0];
  const clampedLevels = clamp(Math.round(levels), 2, 8);
  const idx = Math.min(clampedLevels - 1, Math.max(0, Math.floor(value * clampedLevels)));
  return PALETTE[LEVEL_MAP[clampedLevels][idx]];
}

interface MoonProps {
  moonScale?: number;
  rotationSpeed?: number;
  className?: string;
  style?: React.CSSProperties;
}

export default function PixelMoon({
  moonScale = 0.85,
  rotationSpeed = 0.18,
  className = "",
  style,
}: MoonProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textureRef = useRef<{ h: number; w: number; tex: Float32Array } | null>(null);
  const rotationRef = useRef(0);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    if (!textureRef.current) {
      textureRef.current = generateMoonTexture(42);
    }
    const tex = textureRef.current;

    const now = performance.now();
    const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
    lastTimeRef.current = now;
    rotationRef.current += dt * rotationSpeed;

    const w = canvas.width;
    const h = canvas.height;
    if (w === 0 || h === 0) {
      rafRef.current = requestAnimationFrame(render);
      return;
    }

    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    // 响应式布局：宽屏(>1.8:1)使用参考图原始比例，标准屏降低位置
    const aspectRatio = w / h;
    const isWide = aspectRatio > 1.8;
    const centerX = w * (isWide ? 0.20 : 0.22);
    const centerY = h * (isWide ? 0.70 : 0.80);
    const radiusPx = Math.min(w, h) * (isWide ? 0.45 : 0.38) * moonScale;
    const pixelSize = 4;
    const sunAngle = 35;
    const dither = 0.6;
    const levels = 6;
    const litFraction = 0.5;
    const contrast = 1;
    const alpha = 1;

    const gridCols = Math.ceil(w / pixelSize);
    const gridRows = Math.ceil(h / pixelSize);
    const moonGridRadius = radiusPx / pixelSize;
    const moonCenterCol = centerX / pixelSize;
    const moonCenterRow = centerY / pixelSize;

    const sunAngleRad = (sunAngle * Math.PI) / 180;
    const sunX = Math.cos(sunAngleRad);
    const sunY = -Math.sin(sunAngleRad);
    const sunLen = Math.sqrt(sunX * sunX + sunY * sunY + 0.35 * 0.35);
    const lightX = sunX / sunLen;
    const lightY = sunY / sunLen;
    const lightZ = 0.35 / sunLen;

    const rotCos = Math.cos(rotationRef.current);
    const rotSin = Math.sin(rotationRef.current);

    const buckets = new Map<string, number[]>();

    const startRow = Math.max(0, Math.floor(moonCenterRow - moonGridRadius - 1));
    const endRow = Math.min(gridRows - 1, Math.ceil(moonCenterRow + moonGridRadius + 1));
    const startCol = Math.max(0, Math.floor(moonCenterCol - moonGridRadius - 1));
    const endCol = Math.min(gridCols - 1, Math.ceil(moonCenterCol + moonGridRadius + 1));

    for (let row = startRow; row <= endRow; row++) {
      const ny = (row + 0.5 - moonCenterRow) / moonGridRadius;
      if (ny < -1.05 || ny > 1.05) continue;

      for (let col = startCol; col <= endCol; col++) {
        const nx = (col + 0.5 - moonCenterCol) / moonGridRadius;
        const dist2 = nx * nx + ny * ny;
        if (dist2 >= 1) continue;

        const nz = Math.sqrt(1 - dist2);
        const u = Math.atan2(nx * rotCos + nz * rotSin, -nx * rotSin + nz * rotCos);
        const v = Math.asin(clamp(ny, -1, 1));
        let texU = u / (2 * Math.PI) + 0.5;
        texU -= Math.floor(texU);
        const texV = v / Math.PI + 0.5;

        const texX = Math.min(tex.w - 1, Math.floor(texU * tex.w));
        const texY = Math.min(tex.h - 1, Math.floor(texV * tex.h));
        const texVal = tex.tex[texY * tex.w + texX];

        let lightDot = nx * lightX + ny * lightY + nz * lightZ;
        lightDot += (litFraction - 0.5) * 2;

        let brightness: number;
        if (lightDot <= -0.18) brightness = 0;
        else if (lightDot >= 0.18)
          brightness = 0.85 * Math.min(1, (lightDot - 0.18) / 0.82) + 0.15;
        else brightness = 0.15 * smoothstep((lightDot + 0.18) / 0.36);
        brightness *= contrast;

        const edgeFade = Math.pow(1 - dist2, 0.6);
        if (brightness < 0.05) brightness = Math.max(brightness, 0.04 * edgeFade);

        let finalBrightness = (0.24 + (texVal - 0.24) * easeOutCubic((brightness - 0.2) / 0.22)) * brightness;
        finalBrightness *= 0.85 + 0.15 * nz;

        const rimLight = brightness > 0.32 && texVal < 0.24 ? 0.17 + 0.02 * nz : 0;

        if (dither > 0) {
          finalBrightness +=
            ((BAYER[(row & 3) * 4 + (col & 3)] + 0.5) / 16 - 0.5) * (dither / levels);
        }

        finalBrightness = Math.max(finalBrightness, rimLight);

        const color = quantize(finalBrightness, levels);
        if (color !== "#000000") {
          const arr = buckets.get(color);
          if (arr) arr.push(col * pixelSize, row * pixelSize);
          else buckets.set(color, [col * pixelSize, row * pixelSize]);
        }
      }
    }

    ctx.globalAlpha = alpha;
    for (const [color, positions] of buckets) {
      ctx.fillStyle = color;
      for (let i = 0; i < positions.length; i += 2) {
        ctx.fillRect(positions[i], positions[i + 1], pixelSize, pixelSize);
      }
    }
    ctx.globalAlpha = 1;

    rafRef.current = requestAnimationFrame(render);
  }, [moonScale, rotationSpeed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w;
      canvas.height = h;
    };

    resize();
    lastTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(render);

    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(rafRef.current);
    };
  }, [render]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        display: "block",
        imageRendering: "pixelated",
        pointerEvents: "none",
        ...style,
      }}
    />
  );
}
