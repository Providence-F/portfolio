"use client";

import { useEffect, useRef } from "react";

/**
 * Canvas 像素化图片卡片揭示动画
 * 精确复刻 careers.kimi.com 的 pixelTransitionSceneIndexes 效果
 *
 * - 44x44 网格（1936 个像素方块）
 * - 像素颜色：#000（黑色）
 * - progress: 0 = 全黑覆盖, 1 = 全揭示（透明）
 * - 随机顺序揭示（Fisher-Yates shuffle，每次 mount 不同）
 */

const GRID_SIZE = 44;
const TOTAL_PIXELS = GRID_SIZE * GRID_SIZE; // 1936

interface PixelNoiseTransitionProps {
  progress: number; // 0 = 全黑, 1 = 全揭示（透明）
  style?: React.CSSProperties;
}

/**
 * Fisher-Yates 洗牌算法，生成 [0, length) 的随机排列
 */
function shuffleIndices(length: number): number[] {
  const indices = Array.from({ length }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

export default function PixelNoiseTransition({
  progress,
  style,
}: PixelNoiseTransitionProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shuffledRef = useRef<number[]>(shuffleIndices(TOTAL_PIXELS));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.scale(dpr, dpr);
    }

    // 清除画布为完全透明
    ctx.clearRect(0, 0, w, h);

    const cellW = w / GRID_SIZE;
    const cellH = h / GRID_SIZE;

    // progress=0 → 全黑（1936 个方块全部绘制）
    // progress=1 → 全透明（0 个方块绘制）
    // coveredCount = 还需要绘制的黑色方块数量
    const p = Math.max(0, Math.min(1, progress));
    const coveredCount = Math.round((1 - p) * TOTAL_PIXELS);

    // 按随机顺序绘制前 coveredCount 个像素为黑色方块
    ctx.fillStyle = "#000";
    const indices = shuffledRef.current;

    for (let i = 0; i < coveredCount; i++) {
      const pixelIndex = indices[i];
      const col = pixelIndex % GRID_SIZE;
      const row = (pixelIndex - col) / GRID_SIZE;

      const x = col * cellW;
      const y = row * cellH;

      // +0.5 消除亚像素间隙
      ctx.fillRect(x, y, cellW + 0.5, cellH + 0.5);
    }
  }, [progress]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        imageRendering: "pixelated",
        pointerEvents: "none",
        ...style,
      }}
    />
  );
}
