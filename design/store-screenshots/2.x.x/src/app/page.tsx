"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { toPng } from "html-to-image";

// ─── Canvas & export sizes ────────────────────────────────────────────────────
const IPHONE_W = 1320; const IPHONE_H = 2868;
const IPAD_W   = 2064; const IPAD_H   = 2752;

const IPHONE_SIZES = [
  { label: '6.9"', w: 1320, h: 2868 },
  { label: '6.5"', w: 1284, h: 2778 },
  { label: '6.3"', w: 1206, h: 2622 },
  { label: '6.1"', w: 1125, h: 2436 },
] as const;

const IPAD_SIZES = [
  { label: '13"',   w: 2064, h: 2752 },
  { label: '12.9"', w: 2048, h: 2732 },
] as const;

// ─── iPhone mockup measurements ───────────────────────────────────────────────
const MK_W = 1022; const MK_H = 2082;
const SC_L  = (52   / MK_W) * 100;
const SC_T  = (46   / MK_H) * 100;
const SC_W  = (918  / MK_W) * 100;
const SC_H  = (1990 / MK_H) * 100;
const SC_RX = (126  / 918 ) * 100;
const SC_RY = (126  / 1990) * 100;

// ─── Locales & copy ───────────────────────────────────────────────────────────
const LOCALES = ["en", "ja", "zh"] as const;
type Locale = (typeof LOCALES)[number];

type SlideCopy = { label: string; line1: string; line2: string };

const COPY: Record<Locale, [SlideCopy, SlideCopy, SlideCopy]> = {
  en: [
    { label: "WORLD MAP",       line1: "See Your World",  line2: "From Above"    },
    { label: "LEVELDB EDITOR",  line1: "Full Access",     line2: "to LevelDB"    },
    { label: "NBT EDITOR",      line1: "Edit NBT",        line2: "Freely"        },
  ],
  ja: [
    { label: "ワールドマップ",      line1: "ワールドを、",     line2: "俯瞰せよ"      },
    { label: "LEVELDB エディタ", line1: "LevelDBを",       line2: "そのまま扱える"  },
    { label: "NBT エディタ",     line1: "NBTを",           line2: "自在に編集"    },
  ],
  zh: [
    { label: "世界地图",          line1: "俯瞰",            line2: "你的世界"      },
    { label: "LEVELDB 编辑器",   line1: "完整访问",         line2: "LevelDB"      },
    { label: "NBT 编辑器",       line1: "自由编辑",         line2: "NBT"          },
  ],
};

// ─── Image preloading ─────────────────────────────────────────────────────────
const IMAGE_PATHS = [
  "/mockup.png",
  "/gradation.png",
  "/screenshots/iphone/01.png",
  "/screenshots/ipad/01.png",
  ...LOCALES.flatMap((l) => [
    `/screenshots/iphone/${l}/02.png`,
    `/screenshots/iphone/${l}/03.png`,
    `/screenshots/ipad/${l}/02.png`,
    `/screenshots/ipad/${l}/03.png`,
  ]),
];

const imageCache: Record<string, string> = {};

async function preloadAllImages() {
  await Promise.all(
    IMAGE_PATHS.map(async (path) => {
      try {
        const resp = await fetch(path);
        const blob = await resp.blob();
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
        imageCache[path] = dataUrl;
      } catch {
        /* skip on error */
      }
    })
  );
}

function img(path: string): string {
  return imageCache[path] ?? path;
}

// ─── Pixel decorations ────────────────────────────────────────────────────────
type Dot = { x: number; y: number; s: number; c: string; o: number };

const PIXEL_LAYERS: Dot[][] = [
  // slide 1 — grass + water
  [
    // top-left cluster
    { x: 3.5, y: 5.5, s: 3.6, c: "#5BA058", o: 0.75 },
    { x: 5.2, y: 7.2, s: 2.2, c: "#3D7039", o: 0.55 },
    { x: 7.0, y: 6.3, s: 1.6, c: "#7EC850", o: 0.40 },
    { x: 4.0, y: 9.0, s: 1.2, c: "#4A8A46", o: 0.30 },
    { x: 2.0, y: 11,  s: 2.8, c: "#5BA058", o: 0.45 },
    { x: 8.5, y: 4.5, s: 1.8, c: "#3D7039", o: 0.35 },
    // top-right cluster
    { x: 88,  y: 4.5, s: 3.2, c: "#2A4F8A", o: 0.70 },
    { x: 90,  y: 6.4, s: 2.0, c: "#3A6BAA", o: 0.50 },
    { x: 92,  y: 5.5, s: 1.4, c: "#4A80C0", o: 0.38 },
    { x: 86,  y: 7.5, s: 2.6, c: "#2A4F8A", o: 0.45 },
    { x: 94,  y: 3.5, s: 1.8, c: "#3A6BAA", o: 0.35 },
    // below caption (center → diagonally right)
    { x: 57,  y: 30,  s: 2.4, c: "#7EC850", o: 0.45 },
    { x: 61,  y: 33,  s: 1.8, c: "#5BA058", o: 0.35 },
    { x: 65,  y: 31,  s: 1.2, c: "#3D7039", o: 0.28 },
    { x: 69,  y: 35,  s: 2.0, c: "#2A4F8A", o: 0.38 },
    { x: 73,  y: 32,  s: 1.4, c: "#3A6BAA", o: 0.28 },
    // mid-left
    { x: 1.5, y: 35,  s: 2.4, c: "#7EC850", o: 0.30 },
    { x: 3.0, y: 37,  s: 1.6, c: "#5BA058", o: 0.22 },
    { x: 1.0, y: 42,  s: 3.0, c: "#2A4F8A", o: 0.28 },
    // mid-right
    { x: 95,  y: 32,  s: 2.2, c: "#3A6BAA", o: 0.28 },
    { x: 93,  y: 38,  s: 1.8, c: "#4A80C0", o: 0.22 },
    // bottom-left cluster
    { x: 2.5, y: 75,  s: 2.6, c: "#5BA058", o: 0.40 },
    { x: 4.5, y: 77,  s: 1.8, c: "#3D7039", o: 0.30 },
    { x: 1.5, y: 79,  s: 1.2, c: "#7EC850", o: 0.22 },
    // bottom-right cluster
    { x: 93,  y: 78,  s: 2.8, c: "#2A4F8A", o: 0.38 },
    { x: 95,  y: 80,  s: 1.6, c: "#4A80C0", o: 0.28 },
    { x: 91,  y: 82,  s: 2.0, c: "#3A6BAA", o: 0.25 },
  ],
  // slide 2 — stone + diamond
  [
    // top-left cluster
    { x: 3.0, y: 5.0, s: 3.8, c: "#808080", o: 0.68 },
    { x: 4.8, y: 7.0, s: 2.2, c: "#6A6A6A", o: 0.52 },
    { x: 6.5, y: 6.0, s: 1.6, c: "#9A9A9A", o: 0.38 },
    { x: 3.5, y: 8.8, s: 1.2, c: "#707070", o: 0.30 },
    { x: 1.5, y: 10,  s: 2.8, c: "#808080", o: 0.42 },
    { x: 8.0, y: 4.2, s: 1.8, c: "#9A9A9A", o: 0.32 },
    // top-right cluster
    { x: 89,  y: 4.0, s: 3.4, c: "#45B8C8", o: 0.75 },
    { x: 91,  y: 5.8, s: 2.2, c: "#60C5D8", o: 0.55 },
    { x: 93,  y: 5.0, s: 1.6, c: "#38A0B0", o: 0.42 },
    { x: 87,  y: 7.0, s: 2.6, c: "#45B8C8", o: 0.48 },
    { x: 95,  y: 3.0, s: 1.8, c: "#60C5D8", o: 0.35 },
    // beside caption (right of left-aligned caption, now at bottom)
    { x: 72,  y: 74,  s: 3.2, c: "#45B8C8", o: 0.55 },
    { x: 76,  y: 77,  s: 2.0, c: "#9A9A9A", o: 0.42 },
    { x: 80,  y: 75,  s: 1.4, c: "#60C5D8", o: 0.32 },
    { x: 74,  y: 80,  s: 2.6, c: "#808080", o: 0.38 },
    { x: 83,  y: 78,  s: 1.8, c: "#38A0B0", o: 0.30 },
    { x: 78,  y: 83,  s: 1.2, c: "#45B8C8", o: 0.28 },
    // above caption (diagonally up-right from bottom caption)
    { x: 35,  y: 63,  s: 2.4, c: "#9A9A9A", o: 0.45 },
    { x: 40,  y: 60,  s: 1.8, c: "#45B8C8", o: 0.40 },
    { x: 44,  y: 62,  s: 1.2, c: "#60C5D8", o: 0.30 },
    { x: 49,  y: 59,  s: 2.0, c: "#808080", o: 0.35 },
    { x: 53,  y: 61,  s: 1.4, c: "#38A0B0", o: 0.28 },
    // mid-left
    { x: 1.5, y: 33,  s: 2.4, c: "#9A9A9A", o: 0.28 },
    { x: 3.2, y: 36,  s: 1.6, c: "#808080", o: 0.22 },
    { x: 1.0, y: 44,  s: 3.0, c: "#45B8C8", o: 0.25 },
    // mid-right
    { x: 95,  y: 30,  s: 2.2, c: "#60C5D8", o: 0.28 },
    { x: 93,  y: 40,  s: 1.8, c: "#38A0B0", o: 0.22 },
    // bottom-left cluster
    { x: 2.0, y: 76,  s: 2.6, c: "#808080", o: 0.38 },
    { x: 4.0, y: 78,  s: 1.8, c: "#6A6A6A", o: 0.28 },
    { x: 1.2, y: 80,  s: 1.2, c: "#9A9A9A", o: 0.20 },
    // bottom-right cluster
    { x: 93,  y: 79,  s: 3.0, c: "#45B8C8", o: 0.42 },
    { x: 95,  y: 81,  s: 1.6, c: "#60C5D8", o: 0.28 },
    { x: 91,  y: 83,  s: 2.0, c: "#38A0B0", o: 0.25 },
  ],
  // slide 3 — gold + emerald
  [
    // top-left cluster
    { x: 3.5, y: 5.0, s: 3.8, c: "#E8C040", o: 0.68 },
    { x: 5.2, y: 7.0, s: 2.2, c: "#C8A020", o: 0.52 },
    { x: 7.0, y: 6.0, s: 1.6, c: "#F0D060", o: 0.38 },
    { x: 4.0, y: 8.8, s: 1.2, c: "#D0B030", o: 0.30 },
    { x: 2.0, y: 10,  s: 2.8, c: "#E8C040", o: 0.42 },
    { x: 8.5, y: 4.2, s: 1.8, c: "#F0D060", o: 0.32 },
    // top-right cluster
    { x: 88,  y: 4.5, s: 3.4, c: "#40B860", o: 0.68 },
    { x: 90,  y: 6.5, s: 2.2, c: "#58D078", o: 0.50 },
    { x: 92,  y: 5.5, s: 1.6, c: "#30A050", o: 0.38 },
    { x: 86,  y: 7.5, s: 2.6, c: "#40B860", o: 0.48 },
    { x: 94,  y: 3.5, s: 1.8, c: "#58D078", o: 0.35 },
    // beside caption (left of right-aligned caption, at top)
    { x: 16,  y: 11,  s: 3.2, c: "#40B860", o: 0.55 },
    { x: 20,  y: 14,  s: 2.0, c: "#E8C040", o: 0.42 },
    { x: 12,  y: 13,  s: 1.4, c: "#58D078", o: 0.32 },
    { x: 24,  y: 18,  s: 2.6, c: "#F0D060", o: 0.38 },
    { x: 14,  y: 20,  s: 1.8, c: "#30A050", o: 0.30 },
    { x: 20,  y: 24,  s: 1.2, c: "#E8C040", o: 0.28 },
    // below caption (right-aligned → diagonally left-down)
    { x: 45,  y: 30,  s: 2.4, c: "#E8C040", o: 0.45 },
    { x: 50,  y: 33,  s: 1.8, c: "#40B860", o: 0.40 },
    { x: 55,  y: 31,  s: 1.2, c: "#58D078", o: 0.30 },
    { x: 60,  y: 34,  s: 2.0, c: "#F0D060", o: 0.35 },
    { x: 64,  y: 31,  s: 1.4, c: "#30A050", o: 0.28 },
    // mid-left
    { x: 1.5, y: 34,  s: 2.4, c: "#F0D060", o: 0.28 },
    { x: 3.0, y: 37,  s: 1.6, c: "#E8C040", o: 0.22 },
    { x: 1.0, y: 45,  s: 3.0, c: "#40B860", o: 0.25 },
    // mid-right
    { x: 95,  y: 31,  s: 2.2, c: "#58D078", o: 0.28 },
    { x: 93,  y: 41,  s: 1.8, c: "#30A050", o: 0.22 },
    // bottom-left cluster
    { x: 2.5, y: 76,  s: 2.8, c: "#E8C040", o: 0.38 },
    { x: 4.5, y: 78,  s: 1.8, c: "#C8A020", o: 0.28 },
    { x: 1.5, y: 80,  s: 1.2, c: "#F0D060", o: 0.20 },
    // bottom-right cluster
    { x: 93,  y: 78,  s: 3.0, c: "#40B860", o: 0.38 },
    { x: 95,  y: 80,  s: 1.8, c: "#58D078", o: 0.28 },
    { x: 91,  y: 82,  s: 2.0, c: "#30A050", o: 0.25 },
  ],
];

function PixelDots({ dots, cW }: { dots: Dot[]; cW: number }) {
  return (
    <>
      {dots.map((d, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: (d.s / 100) * cW,
            height: (d.s / 100) * cW,
            background: d.c,
            opacity: d.o,
            imageRendering: "pixelated" as const,
          }}
        />
      ))}
    </>
  );
}

// ─── Device frames ────────────────────────────────────────────────────────────
type FrameProps = { src: string; alt: string; style?: React.CSSProperties };

function Phone({ src, alt, style }: FrameProps) {
  return (
    <div style={{ position: "relative", aspectRatio: `${MK_W}/${MK_H}`, ...style }}>
      <img
        src={img("/mockup.png")}
        alt=""
        style={{ display: "block", width: "100%", height: "100%" }}
        draggable={false}
      />
      <div
        style={{
          position: "absolute", zIndex: 10, overflow: "hidden",
          left: `${SC_L}%`, top: `${SC_T}%`,
          width: `${SC_W}%`, height: `${SC_H}%`,
          borderRadius: `${SC_RX}% / ${SC_RY}%`,
        }}
      >
        <img
          src={src}
          alt={alt}
          style={{ display: "block", width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }}
          draggable={false}
        />
      </div>
    </div>
  );
}

function IPad({ src, alt, style }: FrameProps) {
  return (
    <div style={{ position: "relative", aspectRatio: "770/1000", ...style }}>
      <div
        style={{
          width: "100%", height: "100%", borderRadius: "5%/3.6%",
          background: "linear-gradient(180deg,#2C2C2E 0%,#1C1C1E 100%)",
          position: "relative", overflow: "hidden",
          boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.1),0 8px 40px rgba(0,0,0,0.6)",
        }}
      >
        <div
          style={{
            position: "absolute", top: "1.2%", left: "50%",
            transform: "translateX(-50%)", width: "0.9%", height: "0.65%",
            borderRadius: "50%", background: "#111113",
            border: "1px solid rgba(255,255,255,0.08)", zIndex: 20,
          }}
        />
        <div
          style={{
            position: "absolute", inset: 0, borderRadius: "5%/3.6%",
            border: "1px solid rgba(255,255,255,0.06)", pointerEvents: "none", zIndex: 15,
          }}
        />
        <div
          style={{
            position: "absolute", left: "4%", top: "2.8%",
            width: "92%", height: "94.4%",
            borderRadius: "2.2%/1.6%", overflow: "hidden", background: "#000",
          }}
        >
          <img
            src={src}
            alt={alt}
            style={{ display: "block", width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }}
            draggable={false}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Width helpers ────────────────────────────────────────────────────────────
const MK_RATIO   = MK_W / MK_H;        // ~0.491
const IPAD_RATIO = 0.770;

function phoneW(cW: number, cH: number, clamp = 0.91): number {
  return Math.min(clamp, 0.72 * (cH / cW) * MK_RATIO);
}
function ipadW(cW: number, cH: number, clamp = 0.78): number {
  return Math.min(clamp, 0.72 * (cH / cW) * IPAD_RATIO);
}

// ─── Caption ──────────────────────────────────────────────────────────────────
function Caption({
  cW, label, line1, line2, align = "center", locale,
}: {
  cW: number; label: string; line1: string; line2: string;
  align?: "center" | "left" | "right"; locale: Locale;
}) {
  const isCJK = locale === "ja" || locale === "zh";
  return (
    <div style={{ textAlign: align, fontFamily: "var(--font-sans), var(--font-mono), sans-serif" }}>
      <div
        style={{
          fontSize: cW * 0.028,
          fontWeight: 700,
          letterSpacing: "0.18em",
          color: "rgba(176,206,238,0.88)",
          fontFamily: "var(--font-mono), monospace",
          marginBottom: cW * 0.02,
          textTransform: "uppercase" as const,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: isCJK ? cW * 0.095 : cW * 0.1,
          fontWeight: 900,
          lineHeight: 1.0,
          color: "#FFFFFF",
          textShadow: "0 2px 28px rgba(0,0,0,0.45)",
          letterSpacing: isCJK ? "0.02em" : "-0.02em",
        }}
      >
        <div>{line1}</div>
        <div>{line2}</div>
      </div>
    </div>
  );
}

// ─── Shared background ────────────────────────────────────────────────────────
function Background() {
  return (
    <>
      <img
        src={img("/gradation.png")}
        alt=""
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
        draggable={false}
      />
      <div
        style={{
          position: "absolute", inset: 0,
          background:
            "linear-gradient(180deg,rgba(0,0,0,0.22) 0%,rgba(0,0,0,0.04) 40%,rgba(0,0,0,0.32) 100%)",
        }}
      />
    </>
  );
}

// ─── Slide components ─────────────────────────────────────────────────────────
type SlideProps = { cW: number; cH: number; locale: Locale; isIpad: boolean };

function Slide1({ cW, cH, locale, isIpad }: SlideProps) {
  const copy = COPY[locale][0];
  const base = isIpad ? "/screenshots/ipad" : "/screenshots/iphone";
  const Comp = isIpad ? IPad : Phone;
  const fw   = (isIpad ? ipadW : phoneW)(cW, cH) * 100;
  return (
    <div style={{ width: "100%", height: "100%", position: "relative", overflow: "hidden" }}>
      <Background />
      <PixelDots dots={PIXEL_LAYERS[0]} cW={cW} />
      <div style={{ position: "absolute", top: "10%", left: "50%", transform: "translateX(-50%)", width: "82%", zIndex: 10 }}>
        <Caption cW={cW} label={copy.label} line1={copy.line1} line2={copy.line2} locale={locale} />
      </div>
      <Comp
        src={img(`${base}/01.png`)}
        alt="World Map"
        style={{
          position: "absolute", bottom: 0,
          width: `${fw}%`,
          left: "50%", transform: "translateX(-50%) translateY(12%)",
          zIndex: 5,
          filter: "drop-shadow(0 32px 56px rgba(0,0,0,0.6))",
        }}
      />
    </div>
  );
}

function Slide2({ cW, cH, locale, isIpad }: SlideProps) {
  const copy = COPY[locale][1];
  const base = isIpad ? "/screenshots/ipad" : "/screenshots/iphone";
  const Comp = isIpad ? IPad : Phone;
  const fw   = (isIpad ? ipadW : phoneW)(cW, cH, isIpad ? 0.73 : 0.87) * 100;
  return (
    <div style={{ width: "100%", height: "100%", position: "relative", overflow: "hidden" }}>
      <Background />
      <PixelDots dots={PIXEL_LAYERS[1]} cW={cW} />
      {/* Device — top */}
      <Comp
        src={img(`${base}/${locale}/02.png`)}
        alt="LevelDB Editor"
        style={{
          position: "absolute", top: 0,
          width: `${fw}%`,
          left: "50%",
          transform: "translateX(-50%) translateY(-10%) rotate(-4deg)",
          zIndex: 5,
          filter: "drop-shadow(0 32px 56px rgba(0,0,0,0.6))",
        }}
      />
      {/* Caption — bottom */}
      <div style={{ position: "absolute", bottom: "9%", left: "8%", width: "78%", zIndex: 10 }}>
        <Caption cW={cW} label={copy.label} line1={copy.line1} line2={copy.line2} align="left" locale={locale} />
      </div>
    </div>
  );
}

function Slide3({ cW, cH, locale, isIpad }: SlideProps) {
  const copy = COPY[locale][2];
  const base = isIpad ? "/screenshots/ipad" : "/screenshots/iphone";
  const Comp = isIpad ? IPad : Phone;
  const fw   = (isIpad ? ipadW : phoneW)(cW, cH, isIpad ? 0.73 : 0.87) * 100;
  return (
    <div style={{ width: "100%", height: "100%", position: "relative", overflow: "hidden" }}>
      <Background />
      <PixelDots dots={PIXEL_LAYERS[2]} cW={cW} />
      <div style={{ position: "absolute", top: "10%", right: "8%", width: "78%", zIndex: 10 }}>
        <Caption cW={cW} label={copy.label} line1={copy.line1} line2={copy.line2} align="right" locale={locale} />
      </div>
      <Comp
        src={img(`${base}/${locale}/03.png`)}
        alt="NBT Editor"
        style={{
          position: "absolute", bottom: 0,
          width: `${fw}%`,
          left: "50%",
          transform: "translateX(-50%) translateY(12%) rotate(3.5deg)",
          zIndex: 5,
          filter: "drop-shadow(0 32px 56px rgba(0,0,0,0.6))",
        }}
      />
    </div>
  );
}

// ─── Slide registry ───────────────────────────────────────────────────────────
type SlideDef = { id: string; Component: (p: SlideProps) => React.JSX.Element };

const SLIDES: SlideDef[] = [
  { id: "01-map",     Component: Slide1 },
  { id: "02-leveldb", Component: Slide2 },
  { id: "03-nbt",     Component: Slide3 },
];

// ─── Preview card ─────────────────────────────────────────────────────────────
function SlideCard({ cW, cH, children }: { cW: number; cH: number; children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.15);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setScale(entry.contentRect.width / cW);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [cW]);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%", aspectRatio: `${cW}/${cH}`,
        position: "relative", overflow: "hidden",
        borderRadius: 8, background: "#1e293b",
        boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
      }}
    >
      <div
        style={{
          position: "absolute", top: 0, left: 0,
          width: cW, height: cH,
          transformOrigin: "top left",
          transform: `scale(${scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
type Device = "iphone" | "ipad";

export default function ScreenshotsPage() {
  const [ready, setReady]       = useState(false);
  const [locale, setLocale]     = useState<Locale>("en");
  const [device, setDevice]     = useState<Device>("iphone");
  const [sizeIdx, setSizeIdx]   = useState(0);
  const [exporting, setExporting] = useState<string | null>(null);

  const exportRefs = useRef<(HTMLDivElement | null)[]>([null, null, null]);

  useEffect(() => { preloadAllImages().then(() => setReady(true)); }, []);

  const isIpad        = device === "ipad";
  const cW            = isIpad ? IPAD_W : IPHONE_W;
  const cH            = isIpad ? IPAD_H : IPHONE_H;
  const currentSizes  = isIpad ? IPAD_SIZES : IPHONE_SIZES;

  const exportAll = useCallback(async () => {
    const size = currentSizes[sizeIdx];
    for (let i = 0; i < SLIDES.length; i++) {
      setExporting(`${i + 1}/${SLIDES.length}`);
      const el = exportRefs.current[i];
      if (!el) continue;

      el.style.left    = "0px";
      el.style.opacity = "1";
      el.style.zIndex  = "9999";

      const opts = { width: size.w, height: size.h, pixelRatio: 1, cacheBust: true };
      await toPng(el, opts); // warm up
      const dataUrl = await toPng(el, opts);

      el.style.left    = "-9999px";
      el.style.opacity = "0";
      el.style.zIndex  = "-1";

      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${String(i + 1).padStart(2, "0")}-${SLIDES[i].id}-${locale}-${device}-${size.w}x${size.h}.png`;
      a.click();
      await new Promise<void>((r) => setTimeout(r, 350));
    }
    setExporting(null);
  }, [currentSizes, sizeIdx, locale, device]);

  if (!ready) {
    return (
      <div style={{
        minHeight: "100vh", display: "flex", alignItems: "center",
        justifyContent: "center", background: "#0f172a",
        color: "#64748b", fontFamily: "var(--font-mono), monospace", fontSize: 14,
      }}>
        Loading images…
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", position: "relative", overflowX: "hidden" }}>

      {/* ── Offscreen export elements (at page root to avoid overflow:hidden clipping) ── */}
      {SLIDES.map(({ Component }, i) => (
        <div
          key={`export-${i}`}
          ref={(el) => { exportRefs.current[i] = el; }}
          style={{
            position: "fixed",
            left: "-9999px", top: 0,
            width: cW, height: cH,
            opacity: 0, zIndex: -1,
          }}
        >
          <Component cW={cW} cH={cH} locale={locale} isIpad={isIpad} />
        </div>
      ))}

      {/* ── Toolbar ── */}
      <div style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "#1e293b", borderBottom: "1px solid #334155",
        display: "flex", alignItems: "center",
      }}>
        {/* Scrollable controls */}
        <div style={{
          flex: 1, display: "flex", alignItems: "center",
          gap: 10, padding: "10px 16px", overflowX: "auto", minWidth: 0,
        }}>
          <span style={{
            fontWeight: 700, fontSize: 13, color: "#f1f5f9",
            whiteSpace: "nowrap", fontFamily: "var(--font-mono), monospace",
          }}>
            BlockGraver
          </span>

          {/* Locale */}
          <select
            value={locale}
            onChange={(e) => setLocale(e.target.value as Locale)}
            style={{
              fontSize: 12, background: "#334155", color: "#f1f5f9",
              border: "1px solid #475569", borderRadius: 6, padding: "5px 10px",
            }}
          >
            <option value="en">EN</option>
            <option value="ja">JA</option>
            <option value="zh">ZH</option>
          </select>

          {/* Device tabs */}
          <div style={{ display: "flex", gap: 3, background: "#0f172a", borderRadius: 8, padding: 3, flexShrink: 0 }}>
            {(["iphone", "ipad"] as Device[]).map((d) => (
              <button
                key={d}
                onClick={() => { setDevice(d); setSizeIdx(0); }}
                style={{
                  padding: "4px 14px", borderRadius: 6, border: "none", cursor: "pointer",
                  fontSize: 12, fontWeight: 600, whiteSpace: "nowrap",
                  background: device === d ? "#3b82f6" : "transparent",
                  color: device === d ? "white" : "#64748b",
                  transition: "all 0.15s",
                }}
              >
                {d === "iphone" ? "iPhone" : "iPad"}
              </button>
            ))}
          </div>

          {/* Export size */}
          <select
            value={sizeIdx}
            onChange={(e) => setSizeIdx(Number(e.target.value))}
            style={{
              fontSize: 12, background: "#334155", color: "#f1f5f9",
              border: "1px solid #475569", borderRadius: 6, padding: "4px 10px",
            }}
          >
            {currentSizes.map((s, i) => (
              <option key={i} value={i}>{s.label} — {s.w}×{s.h}</option>
            ))}
          </select>
        </div>

        {/* Export button — fixed right */}
        <div style={{ flexShrink: 0, padding: "10px 16px", borderLeft: "1px solid #334155" }}>
          <button
            onClick={exportAll}
            disabled={!!exporting}
            style={{
              padding: "7px 20px",
              background: exporting ? "#1e40af" : "#3b82f6",
              color: "white", border: "none", borderRadius: 8,
              fontSize: 12, fontWeight: 600,
              cursor: exporting ? "default" : "pointer",
              whiteSpace: "nowrap", opacity: exporting ? 0.75 : 1,
            }}
          >
            {exporting ? `Exporting ${exporting}…` : "Export All"}
          </button>
        </div>
      </div>

      {/* ── Slides grid ── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
        gap: 16,
        padding: 20,
      }}>
        {SLIDES.map(({ id, Component }) => (
          <SlideCard key={`${device}-${locale}-${id}`} cW={cW} cH={cH}>
            <Component cW={cW} cH={cH} locale={locale} isIpad={isIpad} />
          </SlideCard>
        ))}
      </div>

      {/* ── Footer note ── */}
      <div style={{ padding: "0 20px 24px", color: "#475569", fontSize: 11, fontFamily: "var(--font-mono), monospace" }}>
        Switch locale + device, then click Export All. Files are saved as numbered PNGs.
      </div>
    </div>
  );
}
