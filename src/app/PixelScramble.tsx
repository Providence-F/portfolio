"use client";

import { useEffect, useRef, useCallback } from "react";

// ─── 从 careers.kimi.com 原版 module 94835 提取 ───
// Canvas Glitch 文字背景效果

const CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$&*()-_+=/[]{};:<>.,0123456789";
const GLITCH_COLORS = ["#252827", "#242926", "#2f3132"];
const GLITCH_SPEED = 50; // ms between updates
const CELL_WIDTH = 10;
const CELL_HEIGHT = 20;

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

interface Cell {
  char: string;
  color: string;
  targetColor: string;
  colorProgress: number;
}

export default function PixelScramble() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const cellsRef = useRef<Cell[]>([]);
  const gridRef = useRef({ columns: 0, rows: 0 });
  const lastUpdateRef = useRef(Date.now());
  const rafRef = useRef(0);

  const getRandomChar = () => CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
  const getRandomColor = () => GLITCH_COLORS[Math.floor(Math.random() * GLITCH_COLORS.length)];

  const initGrid = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = parent.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxRef.current = ctx;

    const columns = Math.ceil(rect.width / CELL_WIDTH);
    const rows = Math.ceil(rect.height / CELL_HEIGHT);
    gridRef.current = { columns, rows };

    cellsRef.current = Array.from({ length: columns * rows }, () => ({
      char: getRandomChar(),
      color: getRandomColor(),
      targetColor: getRandomColor(),
      colorProgress: 1,
    }));
  }, []);

  const draw = useCallback(() => {
    const ctx = ctxRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;

    ctx.clearRect(0, 0, w, h);
    ctx.font = "16px monospace";
    ctx.textBaseline = "top";

    cellsRef.current.forEach((cell, i) => {
      const x = (i % gridRef.current.columns) * CELL_WIDTH;
      const y = Math.floor(i / gridRef.current.columns) * CELL_HEIGHT;
      ctx.fillStyle = cell.color;
      ctx.fillText(cell.char, x, y);
    });
  }, []);

  const frameCountRef = useRef(0);

  const tick = useCallback(() => {
    frameCountRef.current++;
    // Skip every other frame to reduce GPU load (≈30fps effective)
    if (frameCountRef.current % 2 !== 0) {
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    const now = Date.now();
    if (now - lastUpdateRef.current >= GLITCH_SPEED) {
      const cells = cellsRef.current;
      const changeCount = Math.max(1, Math.floor(0.10 * cells.length));

      for (let i = 0; i < changeCount; i++) {
        const idx = Math.floor(Math.random() * cells.length);
        if (cells[idx]) {
          cells[idx].char = getRandomChar();
          cells[idx].targetColor = getRandomColor();
          cells[idx].colorProgress = 0;
        }
      }

      lastUpdateRef.current = now;
    }

    // Smooth color transitions
    cellsRef.current.forEach((cell) => {
      if (cell.colorProgress < 1) {
        cell.colorProgress += 0.1;
        if (cell.colorProgress > 1) cell.colorProgress = 1;

        const from = hexToRgb(cell.color);
        const to = hexToRgb(cell.targetColor);
        if (from && to) {
          const t = cell.colorProgress;
          const r = Math.round(from.r + (to.r - from.r) * t);
          const g = Math.round(from.g + (to.g - from.g) * t);
          const b = Math.round(from.b + (to.b - from.b) * t);
          cell.color = `rgb(${r}, ${g}, ${b})`;
        }
      }
    });

    draw();
    rafRef.current = requestAnimationFrame(tick);
  }, [draw]);

  useEffect(() => {
    initGrid();
    rafRef.current = requestAnimationFrame(tick);

    const onResize = () => {
      initGrid();
      draw();
    };

    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", onResize);
    };
  }, [initGrid, tick, draw]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        backgroundColor: "#000000",
        overflow: "hidden",
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ display: "block", width: "100%", height: "100%", opacity: 0.5 }}
      />
    </div>
  );
}
