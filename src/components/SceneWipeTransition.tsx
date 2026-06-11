"use client";

import { useEffect, useRef, useState, useCallback } from "react";

/**
 * Scene Wipe Transition — 精确复刻 careers.kimi.com 的 clip-path polygon 场景切换
 *
 * 源码: C:\Users\19932\careers_assets\chunks\88f5b3446286ecaa.js (module 17274, e8 useMemo)
 *
 * 核心机制（与源码完全一致）:
 * - 两个场景同时存在于 DOM 中
 * - clip-path 同时应用于两个场景
 * - 视口被一条线分割：线上方显示旧场景，线下方显示新场景
 * - 线从上往下扫过，旧场景缩小、新场景扩大
 * - smoothstep 缓动仅在动画驱动器中使用
 */

// === Sutherland-Hodgman 半平面裁剪（照搬源码 v() 函数） ===
function clipHalfPlane(
  polygon: { x: number; y: number }[],
  point: { x: number; y: number },
  normal: { x: number; y: number },
  keepNegative: boolean
): { x: number; y: number }[] {
  const result: { x: number; y: number }[] = [];
  const signedDist = (v: { x: number; y: number }) =>
    (v.x - point.x) * normal.x + (v.y - point.y) * normal.y;
  const isInside = (v: { x: number; y: number }) =>
    keepNegative ? signedDist(v) <= 0 : signedDist(v) >= 0;
  const intersect = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const da = signedDist(a), db = signedDist(b);
    const t = da === db ? 0 : da / (da - db);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };

  for (let i = 0; i < polygon.length; i++) {
    const curr = polygon[i];
    const next = polygon[(i + 1) % polygon.length];
    const currIn = isInside(curr);
    const nextIn = isInside(next);
    if (currIn && nextIn) {
      result.push(next);
    } else if (currIn && !nextIn) {
      result.push(intersect(curr, next));
    } else if (!currIn && nextIn) {
      result.push(intersect(curr, next));
      result.push(next);
    }
  }
  return result;
}

// === polygon → CSS clip-path string（照搬源码 g() 函数） ===
function polygonToCSS(vertices: { x: number; y: number }[]): string {
  if (vertices.length < 3) return "polygon(0 0, 0 0, 0 0)";
  return `polygon(${vertices.map((v) => `${v.x}px ${v.y}px`).join(", ")})`;
}

// === clamp（照搬源码 m() 函数：Math.max(0, Math.min(1, x))） ===
function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

// === smoothstep 缓动（照搬源码 smoothstep：3t²-2t³） ===
function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

// === 擦除角度：-10°（照搬源码 e8 useMemo 中的条件逻辑） ===
const WIPE_ANGLE_RAD = -10 * Math.PI / 180;

interface SceneWipeTransitionProps {
  /** 0 = 旧场景全屏, 1 = 新场景全屏 */
  progress: number;
  /** 动画是否正在进行（控制 will-change） */
  isActive: boolean;
  /** 旧场景内容（卡片网格主页） */
  oldScene: React.ReactNode;
  /** 新场景内容（详情页） */
  newScene: React.ReactNode;
}

export default function SceneWipeTransition({
  progress,
  isActive,
  oldScene,
  newScene,
}: SceneWipeTransitionProps) {
  const [viewport, setViewport] = useState({ w: 1, h: 1 });
  const oldSceneRef = useRef<HTMLDivElement>(null);
  const newSceneRef = useRef<HTMLDivElement>(null);

  // 监听视口尺寸变化（照搬源码 ResizeObserver 逻辑）
  useEffect(() => {
    const update = () => setViewport({ w: window.innerWidth || 1, h: window.innerHeight || 1 });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // 计算两个场景的 clip-path（照搬源码 e8 useMemo）
  const computeClipPaths = useCallback(() => {
    const { w, h } = viewport;

    // 角度：-10°（照搬源码条件逻辑，portfolio 中无 about-us 场景，固定 -10°）
    const angle = WIPE_ANGLE_RAD;

    // 法向量和切向量（照搬源码）
    const normal = { x: Math.cos(angle), y: Math.sin(angle) };
    const tangent = { x: -normal.y, y: normal.x }; // 90° 旋转

    // 裁剪点（照搬源码：y = clamp(progress) * viewportHeight）
    const p = clamp01(progress);
    const clipPoint = { x: 0.5 * w, y: p * h };

    // 视口矩形（照搬源码：固定四点）
    const viewportRect = [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ];

    // 两次裁剪（照搬源码：v(o,a,i,true) + v(o,a,i,false)）
    const inside = clipHalfPlane(viewportRect, clipPoint, tangent, true);
    const outside = clipHalfPlane(viewportRect, clipPoint, tangent, false);

    const insideCSS = polygonToCSS(inside);
    const outsideCSS = polygonToCSS(outside);

    // 方向逻辑（照搬源码："forward"===$?u:c）
    // 对于卡片→详情页，是 forward（新内容从下方揭示）
    return {
      oldClip: outsideCSS, // 旧场景：保留线上方（缩小）
      newClip: insideCSS,  // 新场景：保留线下方（扩大）
    };
  }, [progress, viewport]);

  const clips = computeClipPaths();

  // 应用 clip-path 到 DOM（照搬源码 style.clipPath + will-change 逻辑）
  useEffect(() => {
    if (oldSceneRef.current) {
      oldSceneRef.current.style.clipPath = clips.oldClip;
      oldSceneRef.current.style.willChange = isActive ? "clip-path" : "auto";
    }
    if (newSceneRef.current) {
      newSceneRef.current.style.clipPath = clips.newClip;
      newSceneRef.current.style.willChange = isActive ? "clip-path" : "auto";
    }
  }, [clips, isActive]);

  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden" }}>
      {/* 旧场景（卡片网格主页） */}
      <div
        ref={oldSceneRef}
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          pointerEvents: progress > 0.9 ? "none" : "auto",
        }}
      >
        {oldScene}
      </div>

      {/* 新场景（详情页内容） */}
      <div
        ref={newSceneRef}
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          pointerEvents: progress < 0.1 ? "none" : "auto",
        }}
      >
        {newScene}
      </div>
    </div>
  );
}
