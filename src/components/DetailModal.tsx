"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import { CONTENTS } from "../app/content-data";

/* ─── 帧编号闪烁 ─── */
function FrameNumber({ number }: { number: string }) {
  const [display, setDisplay] = useState("00");
  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => {
    let count = 0;
    intervalRef.current = setInterval(() => {
      count++;
      if (count < 8) {
        setDisplay(String(Math.floor(Math.random() * 100)).padStart(2, "0"));
      } else {
        setDisplay(number);
        clearInterval(intervalRef.current);
      }
    }, 60);
    return () => clearInterval(intervalRef.current);
  }, [number]);

  return <span>{display}</span>;
}

/* ─── DetailModal ─── */
interface DetailModalProps {
  isOpen: boolean;
  slug: string | null;
  onClose: () => void;
  onNavigate: (slug: string) => void;
}

export default function DetailModal({ isOpen, slug, onClose, onNavigate }: DetailModalProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const content = slug ? CONTENTS[slug] : null;

  const allSlugs = useMemo(() => Object.keys(CONTENTS), []);
  const curIdx = slug ? allSlugs.indexOf(slug) : -1;
  const prevSlug = curIdx > 0 ? allSlugs[curIdx - 1] : null;
  const nextSlug = curIdx < allSlugs.length - 1 ? allSlugs[curIdx + 1] : null;

  // ESC 关闭
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose, isOpen]);

  // 切换内容时滚顶
  useEffect(() => {
    if (isOpen && contentRef.current) contentRef.current.scrollTop = 0;
  }, [slug, isOpen]);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        background: "#000",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* 顶部导航栏 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "20px 32px",
          borderBottom: "1px solid rgba(255,255,255,0.12)",
          flexShrink: 0,
        }}
      >
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "1px solid rgba(255,255,255,0.3)",
            color: "#fff",
            fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
            fontSize: 13,
            padding: "6px 16px",
            cursor: "pointer",
            borderRadius: 4,
            transition: "background 0.2s, color 0.2s",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = "#000"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "none"; e.currentTarget.style.color = "#fff"; }}
        >
          ← 返回
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span
            style={{
              fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
              fontSize: 48,
              color: "rgba(255,255,255,0.15)",
              letterSpacing: "2px",
              lineHeight: 1,
            }}
          >
            <FrameNumber number={String(curIdx + 1).padStart(2, "0")} />
          </span>
          <span
            style={{
              fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
              fontSize: 13,
              color: "rgba(255,255,255,0.5)",
            }}
          >
            / {allSlugs.length}
          </span>
        </div>
      </div>

      {/* 内容区 */}
      <div
        ref={contentRef}
        className="detail-modal-content"
        style={{
          flex: 1,
          overflowY: "auto",
          overflowX: "hidden",
          padding: "clamp(32px, 6vw, 64px) clamp(24px, 8vw, 120px)",
          scrollBehavior: "smooth",
        }}
      >
        {content && (
          <>
            <h1
              className="retro-shadow-sm"
              style={{
                fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                fontSize: "clamp(32px, 5vw, 52px)",
                fontWeight: 400,
                color: "#fff",
                lineHeight: 1.3,
                margin: 0,
                marginBottom: 12,
              }}
            >
              {content.title}
            </h1>

            <p
              style={{
                fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                fontSize: "clamp(16px, 2.5vw, 22px)",
                color: "#7a7a7a",
                margin: 0,
                marginBottom: 40,
              }}
            >
              {content.sub}
            </p>

            <div style={{ height: 1, background: "rgba(255,255,255,0.12)", marginBottom: 40 }} />

            {content.sections.map((section, i) => (
              <div key={i} style={{ marginBottom: 48 }}>
                <h2
                  style={{
                    fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                    fontSize: "clamp(20px, 3vw, 28px)",
                    fontWeight: 400,
                    color: "#fff",
                    lineHeight: 1.4,
                    margin: 0,
                    marginBottom: 20,
                    borderLeft: "3px solid #1783ff",
                    paddingLeft: 16,
                  }}
                >
                  {section.heading}
                </h2>
                <div
                  style={{
                    fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                    fontSize: "clamp(14px, 1.8vw, 16px)",
                    color: "rgba(255,255,255,0.84)",
                    lineHeight: 1.8,
                  }}
                >
                  <ReactMarkdown
                    components={{
                      table: ({children}) => (
                        <div style={{overflowX: "auto", margin: "20px 0", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8}}>
                          <table style={{borderCollapse: "collapse", width: "100%", minWidth: 500}}>{children}</table>
                        </div>
                      ),
                      th: ({children}) => (
                        <th style={{padding: "10px 16px", borderBottom: "2px solid rgba(255,255,255,0.2)", textAlign: "left",
                          fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace", fontSize: 13, color: "#1783ff",
                          background: "rgba(255,255,255,0.05)"}}>{children}</th>
                      ),
                      td: ({children}) => (
                        <td style={{padding: "10px 16px", borderBottom: "1px solid rgba(255,255,255,0.08)",
                          fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace", fontSize: 13,
                          color: "rgba(255,255,255,0.84)"}}>{children}</td>
                      ),
                      h3: ({children}) => (
                        <h3 style={{fontSize: "clamp(18px, 2.5vw, 22px)", color: "#fff", margin: "32px 0 12px",
                          fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace", fontWeight: 400}}>{children}</h3>
                      ),
                      h4: ({children}) => (
                        <h4 style={{fontSize: "clamp(15px, 2vw, 18px)", color: "rgba(255,255,255,0.9)", margin: "24px 0 8px",
                          fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace", fontWeight: 400}}>{children}</h4>
                      ),
                      ul: ({children}) => (
                        <ul style={{margin: "12px 0", paddingLeft: 24, listStyleType: "none"}}>{children}</ul>
                      ),
                      ol: ({children}) => (
                        <ol style={{margin: "12px 0", paddingLeft: 24}}>{children}</ol>
                      ),
                      li: ({children}) => (
                        <li style={{margin: "6px 0", fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                          fontSize: "clamp(14px, 1.8vw, 16px)", color: "rgba(255,255,255,0.84)", lineHeight: 1.7,
                          listStyleType: "none"}}>
                          <span style={{color: "#1783ff", marginRight: 8}}>{">"}</span>{children}
                        </li>
                      ),
                      blockquote: ({children}) => (
                        <blockquote style={{borderLeft: "3px solid #1783ff", paddingLeft: 16, margin: "20px 0",
                          color: "rgba(255,255,255,0.6)", fontStyle: "italic"}}>{children}</blockquote>
                      ),
                      hr: () => (
                        <hr style={{border: "none", borderTop: "1px solid rgba(255,255,255,0.12)", margin: "32px 0"}} />
                      ),
                      code: ({className, children, ...props}) => {
                        const isInline = !className;
                        return isInline ? (
                          <code style={{background: "rgba(255,255,255,0.1)", padding: "2px 6px", borderRadius: 3,
                            fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace", fontSize: "0.9em"}} {...props}>{children}</code>
                        ) : (
                          <pre style={{background: "#1a1a1a", padding: 16, borderRadius: 8, overflowX: "auto",
                            margin: "16px 0"}}><code className={className} {...props}>{children}</code></pre>
                        );
                      },
                      strong: ({children}) => (
                        <strong style={{color: "#fff", fontWeight: 400}}>{children}</strong>
                      ),
                      em: ({children}) => (
                        <em style={{color: "rgba(255,255,255,0.7)", fontStyle: "italic"}}>{children}</em>
                      ),
                      p: ({children}) => (
                        <p style={{margin: "0 0 12px 0", fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                          fontSize: "clamp(14px, 1.8vw, 16px)", color: "rgba(255,255,255,0.84)", lineHeight: 1.8}}>{children}</p>
                      ),
                    }}
                  >
                    {section.body}
                  </ReactMarkdown>
                </div>
              </div>
            ))}

            <div
              style={{
                marginTop: 48,
                paddingTop: 24,
                borderTop: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <span
                style={{
                  fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
                  fontSize: 12,
                  color: "rgba(255,255,255,0.3)",
                }}
              >
                来源: {content.source}
              </span>
            </div>
          </>
        )}
      </div>

      {/* 底部导航 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 32px",
          borderTop: "1px solid rgba(255,255,255,0.12)",
          flexShrink: 0,
        }}
      >
        {prevSlug ? (
          <button
            onClick={() => onNavigate(prevSlug)}
            style={{
              background: "none",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "rgba(255,255,255,0.6)",
              fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
              fontSize: 12,
              padding: "8px 16px",
              cursor: "pointer",
              borderRadius: 4,
              transition: "all 0.2s",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.5)"; e.currentTarget.style.color = "#fff"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.2)"; e.currentTarget.style.color = "rgba(255,255,255,0.6)"; }}
          >
            ← {CONTENTS[prevSlug]?.title.slice(0, 12)}...
          </button>
        ) : (
          <div />
        )}

        <span
          style={{
            fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
            fontSize: 12,
            color: "rgba(255,255,255,0.3)",
          }}
        >
          {String(curIdx + 1).padStart(2, "0")} / {allSlugs.length}
        </span>

        {nextSlug ? (
          <button
            onClick={() => onNavigate(nextSlug)}
            style={{
              background: "none",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "rgba(255,255,255,0.6)",
              fontFamily: "'Fusion Pixel 12px Mono zh_hans', monospace",
              fontSize: 12,
              padding: "8px 16px",
              cursor: "pointer",
              borderRadius: 4,
              transition: "all 0.2s",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.5)"; e.currentTarget.style.color = "#fff"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.2)"; e.currentTarget.style.color = "rgba(255,255,255,0.6)"; }}
          >
            {CONTENTS[nextSlug]?.title.slice(0, 12)}... →
          </button>
        ) : (
          <div />
        )}
      </div>
    </div>
  );
}
