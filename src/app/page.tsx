"use client"; // v2

import { useEffect, useRef, useCallback, useState } from "react";
import PixelScramble from "./PixelScramble";
import PixelMoon from "./PixelMoon";
import StarField from "./StarField";
import DetailModal from "../components/DetailModal";

/* ─── 项目数据（事实导向，无营销腔） ─── */
const CARDS = [
  { z: 16, slug: "kimi-transparency", title: "Kimi 订阅额度透明度分析", sub: "第一性原理拆解 · 产品信任设计" },
  { z: 15, slug: "kimi-vs-deepseek", title: "Kimi 最大竞争对手竞品分析", sub: "价值主张重叠度三维对比 · DeepSeek" },
  { z: 14, slug: "doubao-km-prd", title: "豆包首页知识管理 PRD", sub: "从用户流失倒推功能设计 · 从0到1" },
  { z: 13, slug: "jobs-micro-decisions", title: "乔布斯微观决策考古", sub: "5个「不可能」时刻的约束条件还原" },
  { z: 12, slug: "anthropic-deep-dive", title: "Anthropic 创业历程深度分析", sub: "安全执念→技术路线→资本回报因果链" },
  { z: 11, slug: "xiaohongshu-search", title: "小红书搜索功能产品分析", sub: "消费决策场景下的搜索架构拆解" },
  { z: 10, slug: "career-worldview", title: "职业世界观网站", sub: "AI协作从0到1交付9页沉浸式网站" },
  { z: 9, slug: "agent-shrimp", title: "AI Agent 养虾方法论", sub: "Agent冷启动到价值释放的三步法" },
  { z: 8, slug: "lovable-pmf", title: "Lovable PMF 深度解剖", sub: "Vibe Coding赛道的留存与增长分析" },
  { z: 7, slug: "feature-vs-capability", title: "功能 vs 能力：AI产品范式", sub: "功能型产品与能力型产品的本质区别" },
  { z: 6, slug: "ai-five-layers", title: "AI产品五层需求架构", sub: "泛化与确定性的取舍决策框架" },
  { z: 5, slug: "coze-pmf", title: "Coze PMF 第一性原理分析", sub: "零代码Agent平台的知行鸿沟" },
  { z: 4, slug: "dify-pmf", title: "Dify PMF 第一性原理分析", sub: "LLM应用平台的商业化路径" },
  { z: 3, slug: "embodied-ai", title: "具身智能赛道深度研究", sub: "从大模型到物理世界的范式迁移" },
  { z: 2, slug: "ai-native-pm-methodology", title: "AI原生PM方法论：第一性原理", sub: "从PRD作者到人机协作设计师的范式迁移" },
  { z: 1, slug: "employment-research", title: "大学生就业第一性原理调研", sub: "50个竞品的五单元拆解" },
];

const TOTAL_PROJECTS = 16;

/* ─── Shuffle Text Hook（careers.kimi.com精确复刻） ─── */
const SHUFFLE_CHARS = "月之暗面探索宇宙AGI登月摇滚第一性原理";

function useShuffleText(text: string, delay = 80) {
  const [chars, setChars] = useState<string[]>(text.split(""));
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const target = text.split("");
    const current = target.map(() => SHUFFLE_CHARS[Math.floor(Math.random() * SHUFFLE_CHARS.length)]);
    setChars([...current]);

    const timers: ReturnType<typeof setTimeout>[] = [];
    target.forEach((_, i) => {
      timers.push(setTimeout(() => {
        current[i] = target[i];
        setChars([...current]);
        if (i === target.length - 1) {
          setTimeout(() => setIsReady(true), 100);
        }
      }, 300 + i * delay));
    });

    return () => timers.forEach(clearTimeout);
  }, [text, delay]);

  return { chars, isReady };
}

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [activeCard, setActiveCard] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSlug, setModalSlug] = useState<string | null>(null);
  const smoothScrollRef = useRef(0);
  const targetScrollRef = useRef(0);
  const velocityRef = useRef(0);
  const rafRef = useRef(0);
  const touchStartYRef = useRef(0);
  const touchStartScrollRef = useRef(0);
  const copiedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const heroRef = useRef<HTMLDivElement>(null);
  const cardContainerRef = useRef<HTMLDivElement>(null);
  const bioRef = useRef<HTMLDivElement>(null);
  const socialRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const copiedToastRef = useRef<HTMLSpanElement>(null);

  const { chars: shuffleChars, isReady } = useShuffleText("奏响登月乐章", 80);

  const stiffness = 160;
  const damping = 38;
  const mass = 0.4;
  const dismissDistance = 800;
  const visibleCount = 0.8;
  const totalScrollRange =
    dismissDistance + (TOTAL_PROJECTS - 1) * dismissDistance + dismissDistance * visibleCount;

  const getDirection = useCallback((index: number) => {
    const lastIndex = TOTAL_PROJECTS - 1;
    return index === lastIndex || index % 2 === 0 ? -1 : 1;
  }, []);

  const copyToClipboard = useCallback((text: string, label: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    copiedRef.current = true;
    if (copiedToastRef.current) {
      copiedToastRef.current.textContent = `${label}已复制`;
      copiedToastRef.current.style.opacity = "1";
      copiedToastRef.current.style.transform = "translateY(0px) rotate(0deg)";
    }
    setTimeout(() => {
      copiedRef.current = false;
      if (copiedToastRef.current) {
        copiedToastRef.current.style.opacity = "0";
        copiedToastRef.current.style.transform = "translateY(6px) rotate(-3deg)";
      }
    }, 2500);
  }, []);

  const openDetail = useCallback((slug: string) => {
    setModalSlug(slug);
    setModalOpen(true);
  }, []);

  const closeDetail = useCallback(() => {
    setModalOpen(false);
  }, []);

  const navigateDetail = useCallback((slug: string) => {
    setModalSlug(slug);
  }, []);

  // Mount state
  useEffect(() => { setMounted(true); }, []);

  // Scroll engine
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevHeight = document.body.style.height;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevHtmlHeight = document.documentElement.style.height;
    document.body.style.overflow = "hidden";
    document.body.style.height = "100%";
    document.documentElement.style.overflow = "hidden";
    document.documentElement.style.height = "100%";

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY * 1.5;
      targetScrollRef.current = Math.max(0, Math.min(totalScrollRange, targetScrollRef.current + delta));
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartYRef.current = e.touches[0].clientY;
      touchStartScrollRef.current = targetScrollRef.current;
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const currentY = e.touches[0].clientY;
      const delta = 2 * (touchStartYRef.current - currentY);
      targetScrollRef.current = Math.max(0, Math.min(totalScrollRange, touchStartScrollRef.current + delta));
    };

    const tick = () => {
      const dt = 1 / 60;
      const displacement = smoothScrollRef.current - targetScrollRef.current;
      const springForce = -stiffness * displacement;
      const dampingForce = -damping * velocityRef.current;
      const acceleration = (springForce + dampingForce) / mass;

      velocityRef.current += acceleration * dt;
      smoothScrollRef.current += velocityRef.current * dt;

      if (smoothScrollRef.current < 0) {
        smoothScrollRef.current = 0;
        velocityRef.current = 0;
      }
      if (smoothScrollRef.current > totalScrollRange) {
        smoothScrollRef.current = totalScrollRange;
        velocityRef.current = 0;
      }

      const ss = smoothScrollRef.current;

      // Hero opacity — 400px内完全消失
      const heroFadeDistance = dismissDistance * 0.5;
      const heroOpacity = Math.max(0, Math.min(1, 1 - ss / heroFadeDistance));
      if (heroRef.current) heroRef.current.style.opacity = String(heroOpacity);

      // Card container
      const heroY = (1 - heroOpacity) * 50;
      const containerY = heroY + ss * -1;
      const containerTranslateY = Math.max(0, (72 * window.innerHeight) / 100 + 300 + containerY);
      const containerRotate = 2 * Math.max(0, Math.min(1, 1 - ss / dismissDistance));
      if (cardContainerRef.current) {
        cardContainerRef.current.style.transform = `translateY(${containerTranslateY}px) rotate(${containerRotate}deg)`;
      }

      // Bio overlay
      const bioThreshold = totalScrollRange * 0.92;
      const bioStart = bioThreshold;
      const bioEnd = bioThreshold + 0.3 * dismissDistance;
      const bioOpacity = Math.max(0, Math.min(1, (ss - bioStart) / (bioEnd - bioStart)));
      if (bioRef.current) {
        bioRef.current.style.opacity = String(bioOpacity);
        bioRef.current.style.pointerEvents = bioOpacity > 0.3 ? "auto" : "none";
        bioRef.current.style.zIndex = bioOpacity > 0.01 ? "9999" : "0";
      }

      // Footer
      const socialThreshold = totalScrollRange * 0.9;
      const socialEnd = totalScrollRange * 0.95;
      const socialOpacity = Math.max(0, Math.min(1, (ss - socialThreshold) / (socialEnd - socialThreshold)));
      if (socialRef.current) {
        socialRef.current.style.opacity = String(socialOpacity);
        socialRef.current.style.pointerEvents = socialOpacity > 0.5 ? "auto" : "none";
      }

      // Cards + Sprocket offset
      for (let i = 0; i < TOTAL_PROJECTS; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        const cardOffset = i * dismissDistance;
        const progress = (cardOffset - ss) / dismissDistance + 1;

        let ty: number;
        if (progress < 1) {
          ty = -(1 - progress) * dismissDistance;
        } else {
          ty = (progress - 1) * 80;
        }

        let scale: number;
        if (progress < 1) {
          scale = 1;
        } else {
          scale = 1 - (progress - 1) * 0.04;
        }

        const direction = getDirection(i);
        let rotate: number;
        if (progress > 0 && progress < 1) {
          rotate = (1 - progress) * 3 * direction;
        } else {
          rotate = 0;
        }

        let opacity: number;
        if (progress < -2 || progress > visibleCount + 1) {
          opacity = 0;
        } else if (progress > visibleCount) {
          opacity = 1 - (progress - visibleCount);
        } else {
          opacity = 1;
        }

        const zIndex = Math.max(1, Math.round(TOTAL_PROJECTS - progress + 1));
        const pointerEvents = progress < 0.1 ? "none" : "auto";

        el.style.transform = `translateY(${ty}px) scale(${scale}) rotate(${rotate}deg)`;
        el.style.opacity = String(Math.max(0, Math.min(1, opacity)));
        el.style.zIndex = String(zIndex);
        el.style.pointerEvents = pointerEvents;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    const root = containerRef.current;
    if (root) {
      root.addEventListener("wheel", onWheel, { passive: false });
      root.addEventListener("touchstart", onTouchStart, { passive: true });
      root.addEventListener("touchmove", onTouchMove, { passive: false });
    }

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (root) {
        root.removeEventListener("wheel", onWheel);
        root.removeEventListener("touchstart", onTouchStart);
        root.removeEventListener("touchmove", onTouchMove);
      }
      cancelAnimationFrame(rafRef.current);
      document.body.style.overflow = prevOverflow;
      document.body.style.height = prevHeight;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.documentElement.style.height = prevHtmlHeight;
    };
  }, [totalScrollRange, getDirection]);

  return (
    <>
      {/* ─── 代码跳动背景（Canvas Scramble） ─── */}
      <PixelScramble />

      {/* ─── 星空层 ─── */}
      <StarField />

      {/* ─── 胶片颗粒层 ─── */}
      <div className="film-grain">
        <svg width="100%" height="100%">
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves={3} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#grain)" />
        </svg>
      </div>

      {/* ─── 根容器 ─── */}
      <div
        ref={containerRef}
        style={{
          position: "fixed",
          top: -50,
          left: 0,
          right: 0,
          bottom: -50,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "transparent",
          overflow: "hidden",
          zIndex: 1,
        }}
      >
        {/* ─── Hero区（随滚动淡出） ─── */}
        <div
          ref={heroRef}
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            pointerEvents: "none",
            opacity: 1,
          }}
        >
          {/* 像素月球（左下角） */}
          <PixelMoon />

          {/* 顶部导航 */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "28px 36px",
              zIndex: 10,
              pointerEvents: "auto",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  background:
                    "radial-gradient(circle at 35% 35%, #fff 0%, #a0a0a0 40%, #333 100%)",
                }}
              />
              <span
                style={{
                  fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                  fontSize: 14,
                  color: "#fff",
                  letterSpacing: "1px",
                }}
              >
                房宇航
              </span>
            </div>
            <div
              style={{
                display: "flex",
                gap: "clamp(32px, 6vw, 96px)",
              }}
            >
              {["项目", "关于", "联系"].map((label) => (
                <a
                  key={label}
                  href={`#${label}`}
                  style={{
                    fontFamily:
                      "'Fusion Pixel 12px Mono zh_hans', monospace",
                    fontSize: 12,
                    color: "rgba(255,255,255,0.84)",
                    textDecoration: "none",
                    transition: "color 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = "#fff";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = "rgba(255,255,255,0.84)";
                  }}
                >
                  {label}
                </a>
              ))}
            </div>
          </div>

          {/* 中心内容区 */}
          <div
            style={{
              position: "absolute",
              top: "clamp(220px, 42vh, 400px)",
              left: "61.8%",
              transform: "translateX(-50%)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 20,
              pointerEvents: "auto",
              zIndex: 10,
            }}
          >
            {/* 主标题：Shuffle Text */}
            <h1
              suppressHydrationWarning
              className={`shuffle-parent ${isReady ? "is-ready" : ""} retro-shadow`}
              style={{
                fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                fontWeight: 400,
                fontSize: "clamp(3.25rem, 7.8vw, 5.85rem)",
                color: "#fff",
                textAlign: "center",
                lineHeight: 1.2,
                margin: 0,
              }}
            >
              {shuffleChars.map((char, i) => (
                <span key={i} className="shuffle-char-wrapper">
                  <span>
                    <span className="shuffle-char">{char}</span>
                  </span>
                </span>
              ))}
            </h1>

            {/* 副标题 */}
            <p
              style={{
                fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                fontSize: 21,
                color: "rgba(255,255,255,0.84)",
                textAlign: "center",
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              物理学 · AI native 产品爱好者
            </p>

            {/* 三个按钮 */}
            <div
              style={{
                display: "flex",
                border: "1px solid rgba(255,255,255,0.6)",
                marginTop: 8,
              }}
            >
              {[
                { label: "<<< 项目集", href: "#projects" },
                { label: "了解 [房宇航]", href: "#about" },
                { label: "登月计划 >>>", href: "#moonshot" },
              ].map((btn, i, arr) => (
                <a
                  key={btn.label}
                  href={btn.href}
                  style={{
                    fontFamily:
                      "'Fusion Pixel 12px Mono zh_hans', monospace",
                    fontSize: 16,
                    color: "#fff",
                    textDecoration: "none",
                    padding: "12px 28px",
                    borderRight:
                      i < arr.length - 1
                        ? "1px solid rgba(255,255,255,0.6)"
                        : undefined,
                    background: "transparent",
                    transition: "background 0.2s, color 0.2s",
                    whiteSpace: "nowrap",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "#fff";
                    e.currentTarget.style.color = "#000";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.color = "#fff";
                  }}
                >
                  {btn.label}
                </a>
              ))}
            </div>
          </div>

          {/* 底部图标 + 文字 */}
          <div
            style={{
              position: "absolute",
              bottom: "clamp(1.375rem, 4svh, 2rem)",
              left: 0,
              right: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              pointerEvents: "auto",
            }}
          >
            {/* 像素小人图标 */}
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="currentColor"
              style={{
                color: "rgba(255,255,255,0.6)",
                imageRendering: "pixelated",
              }}
            >
              <rect x="8" y="4" width="8" height="8" />
              <rect x="6" y="12" width="12" height="4" />
              <rect x="4" y="16" width="4" height="4" />
              <rect x="16" y="16" width="4" height="4" />
            </svg>
            <span
              style={{
                fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                fontSize: 10,
                color: "rgba(255,255,255,0.6)",
                letterSpacing: "1px",
              }}
            >
              ↓ 向下滑动 · 开启登月之旅 ↓
            </span>
          </div>
        </div>

        {/* ─── 卡片堆叠容器（胶片片门） ─── */}
        <div
          ref={cardContainerRef}
          style={{
            position: "relative",
            width: "min(94vw, 1260px)",
            height: "min(79vh, calc(min(94vw, 1260px) * 3 / 5))",
            aspectRatio: "5 / 3",
            transform: "translateY(calc(72vh + 300px)) rotate(2deg)",
            opacity: mounted ? 1 : 0,
          }}
        >
          {/* ─── Bio区 ─── */}
          <div
            ref={bioRef}
            style={{
              position: "absolute",
              inset: 0,
              touchAction: "auto",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 0,
              padding: 40,
              opacity: 0,
              pointerEvents: "none",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <p
                style={{
                  fontWeight: 400,
                  fontSize: 14,
                  color: "#ffffffd6",
                  textAlign: "center",
                  lineHeight: 1.8,
                  maxWidth: 560,
                  fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                }}
              >
                <span
                  style={{
                    textDecoration: "underline",
                    textUnderlineOffset: 3,
                    textDecorationThickness: "0.5px",
                    textDecorationColor: "rgba(255,255,255,0.75)",
                    cursor: "default",
                    pointerEvents: "auto",
                    color: "inherit",
                  }}
                >
                  房宇航
                </span>
                ，物理学 x 心理学大三。用跨学科的第一性原理拆解AI产品，用从0到1的项目证明产品直觉。不复述行业共识，只提问和验证。
              </p>

              <div style={{ marginTop: 32, textAlign: "center", display: "flex", gap: 12, justifyContent: "center" }}>
                <button
                  onClick={() => copyToClipboard("3166831387@qq.com", "邮箱")}
                  className="btn-retro"
                  style={{
                    background: "rgba(255,255,255,0.18)",
                    border: "1px solid rgba(255,255,255,0.42)",
                    padding: "8px 20px",
                    font: "inherit",
                    color: "#fff",
                    letterSpacing: "inherit",
                    fontSize: 13,
                    fontWeight: 400,
                    WebkitTapHighlightColor: "transparent",
                    touchAction: "manipulation",
                    textDecoration: "none",
                    borderRadius: 4,
                    fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                  }}
                >
                  邮箱
                </button>
                <button
                  onClick={() => copyToClipboard("18951391402", "电话")}
                  className="btn-retro"
                  style={{
                    background: "rgba(255,255,255,0.18)",
                    border: "1px solid rgba(255,255,255,0.42)",
                    padding: "8px 20px",
                    font: "inherit",
                    color: "#fff",
                    letterSpacing: "inherit",
                    fontSize: 13,
                    fontWeight: 400,
                    WebkitTapHighlightColor: "transparent",
                    touchAction: "manipulation",
                    textDecoration: "none",
                    borderRadius: 4,
                    fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                  }}
                >
                  电话
                </button>
              </div>

              <div style={{ marginTop: 16, textAlign: "center" }}>
                <span
                  ref={copiedToastRef}
                  style={{
                    display: "inline-block",
                    padding: "6px 12px",
                    background: "#1f1f1f",
                    borderRadius: 8,
                    fontSize: 14,
                    color: "#fff",
                    whiteSpace: "nowrap",
                    opacity: 0,
                    transform: "translateY(6px) rotate(-3deg)",
                    transition: "opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
                    pointerEvents: "none",
                    fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                  }}
                >
                  已复制
                </span>
              </div>
            </div>
          </div>

          {/* ─── 16张项目卡片（胶片帧） ─── */}
          {CARDS.map((card, i) => {
            const idx = card.z - 1;
            return (
              <div
                key={card.z}
                ref={(el) => { cardRefs.current[i] = el; }}
                className="card-hover"
                onClick={() => openDetail(card.slug)}
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: card.z,
                  transformOrigin: "center bottom",
                  willChange: "transform",
                  background: "#121212",
                  borderRadius: "clamp(8px, 2vw, 20px)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  padding: "clamp(28px, 4vw, 40px)",
                  paddingLeft: "clamp(40px, 5vw, 56px)",
                  paddingRight: "clamp(40px, 5vw, 56px)",
                  transform: `translateY(${idx * 80}px) scale(${1 - idx * 0.04}) rotate(0deg)`,
                  opacity: card.z >= 14 ? 1 : 0,
                }}
              >
                {/* 帧编号（01-16，从左到右递增） */}
                <span
                  style={{
                    position: "absolute",
                    right: 16,
                    top: 20,
                    fontSize: 60,
                    fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                    color: "rgba(255,255,255,0.15)",
                    letterSpacing: "2px",
                    pointerEvents: "none",
                    lineHeight: 1,
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>

                <div />

                <div>
                  <h2
                    className="retro-shadow-sm"
                    style={{
                      fontSize: "clamp(43px, 6vw, 67px)",
                      lineHeight: 1.2,
                      fontWeight: 400,
                      margin: 0,
                      marginBottom: 12,
                      color: "#fff",
                      fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                    }}
                  >
                    {card.title}
                  </h2>
                  <p style={{
                    fontSize: 29,
                    fontWeight: 400,
                    color: "#7a7a7a",
                    margin: 0,
                    letterSpacing: "0.3px",
                    fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                  }}>
                    {card.sub}
                  </p>
                </div>

                <div />
              </div>
            );
          })}
        </div>

        {/* ─── Footer ─── */}
        <div
          ref={socialRef}
          style={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 20,
            zIndex: 10000,
            opacity: 0,
            pointerEvents: "none",
            transition: "opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
            padding: "40px 24px",
            background: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.6) 50%, transparent 100%)",
          }}
        >
          {/* 精神符号行 */}
          <div style={{ display: "flex", gap: 48, alignItems: "center", marginBottom: 8 }}>
            {/* 摇滚 */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" style={{ imageRendering: "pixelated" }}>
                <rect x="12" y="2" width="8" height="20" fill="rgba(255,255,255,0.8)"/>
                <rect x="8" y="22" width="16" height="4" fill="rgba(255,255,255,0.6)"/>
                <rect x="6" y="26" width="20" height="4" fill="rgba(255,255,255,0.4)"/>
              </svg>
              <span style={{
                fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                fontSize: 10,
                color: "rgba(255,255,255,0.5)",
                letterSpacing: "2px",
              }}>ROCK</span>
            </div>
            {/* 分隔 */}
            <span style={{ color: "rgba(255,255,255,0.2)", fontSize: 20 }}>·</span>
            {/* 登月 */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" style={{ imageRendering: "pixelated" }}>
                <rect x="14" y="2" width="4" height="12" fill="rgba(255,255,255,0.8)"/>
                <rect x="10" y="14" width="12" height="8" fill="rgba(255,255,255,0.6)"/>
                <rect x="12" y="22" width="8" height="4" fill="rgba(255,255,255,0.4)"/>
                <rect x="8" y="26" width="4" height="4" fill="rgba(255,255,255,0.3)"/>
                <rect x="20" y="26" width="4" height="4" fill="rgba(255,255,255,0.3)"/>
              </svg>
              <span style={{
                fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                fontSize: 10,
                color: "rgba(255,255,255,0.5)",
                letterSpacing: "2px",
              }}>MOON</span>
            </div>
            {/* 分隔 */}
            <span style={{ color: "rgba(255,255,255,0.2)", fontSize: 20 }}>·</span>
            {/* 探索 */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" style={{ imageRendering: "pixelated" }}>
                <rect x="14" y="4" width="4" height="4" fill="rgba(255,255,255,0.8)"/>
                <rect x="14" y="10" width="4" height="14" fill="rgba(255,255,255,0.6)"/>
                <rect x="10" y="14" width="12" height="4" fill="rgba(255,255,255,0.6)"/>
                <rect x="6" y="24" width="20" height="4" fill="rgba(255,255,255,0.3)"/>
              </svg>
              <span style={{
                fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                fontSize: 10,
                color: "rgba(255,255,255,0.5)",
                letterSpacing: "2px",
              }}>EXPLORE</span>
            </div>
          </div>

          {/* 联系方式 */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <p style={{
              fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
              fontSize: 14,
              color: "rgba(255,255,255,0.84)",
              margin: 0,
            }}>
              3166831387@qq.com
            </p>
            <p style={{
              fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
              fontSize: 12,
              color: "rgba(255,255,255,0.5)",
              margin: 0,
            }}>
              +86 189 **** 1402
            </p>
          </div>

          {/* 底栏 */}
          <div style={{
            display: "flex",
            gap: 24,
            marginTop: 8,
            alignItems: "center",
          }}>
            <span style={{
              fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
              fontSize: 10,
              color: "rgba(255,255,255,0.3)",
            }}>房宇航</span>
            <span style={{ color: "rgba(255,255,255,0.15)", fontSize: 10 }}>|</span>
            <span style={{
              fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
              fontSize: 10,
              color: "rgba(255,255,255,0.3)",
            }}>AI Native 产品爱好者</span>
            <span style={{ color: "rgba(255,255,255,0.15)", fontSize: 10 }}>|</span>
            <span style={{
              fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
              fontSize: 10,
              color: "rgba(255,255,255,0.3)",
            }}>2026</span>
          </div>
        </div>
      </div>

      {/* ─── 详情页模态框 ─── */}
      <DetailModal
        isOpen={modalOpen}
        slug={modalSlug}
        onClose={closeDetail}
        onNavigate={navigateDetail}
      />
    </>
  );
}
