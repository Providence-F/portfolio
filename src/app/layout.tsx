import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "房宇航 — AI产品经理",
  description:
    "物理学&心理学大三，正在用AI做产品。申请Kimi AI产品实习。",
  metadataBase: new URL("https://kai-portfolio.vercel.app"),
  openGraph: {
    title: "房宇航 — AI产品经理",
    description: "物理学&心理学大三，正在用AI做产品。",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full">
      <head>
        <meta name="theme-color" content="#000" />
        <link
          href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap"
          rel="stylesheet"
        />
        <style>{`
          @font-face {
            font-family: "Fusion Pixel 12px Mono zh_hans";
            src: url("/fonts/fusion-pixel-12px-mono-zh-hans.otf") format("opentype");
            font-style: normal;
            font-weight: 400;
            font-display: swap;
          }
        `}</style>
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
