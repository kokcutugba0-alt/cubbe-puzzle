import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { CosmicCubeHeroWordmark } from "./MenuPlushArt";
import { BLUE_TILE_ASSETS, type TileColorKey } from "../utils/bundledAssets";

interface OpeningSplashOverlayProps {
  menuBgSrc?: string;
  onComplete: () => void;
}

interface PieceDef {
  id: string;
  color: TileColorKey;
  fallbackMain: string;
  fallbackLight: string;
  fallbackDark: string;
  cells: Array<[number, number]>; // [col, row] on 4x4 grid
  fromX: number; // relative units from center
  fromY: number;
  startAt: number; // seconds
  dropDur: number; // seconds
  isHeroFinal?: boolean;
}

interface TileExplosionState {
  color: TileColorKey;
  col: number;
  row: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  vr: number;
  initRot: number;
  scaleBias: number;
  delay: number;
}

interface ShardSpec {
  angle: number;
  speed: number;
  size: number;
  spin: number;
  color: string;
  delay: number;
}

interface SparkSpec {
  angle: number;
  speed: number;
  len: number;
  color: string;
}

interface DustSpec {
  nx: number;
  ny: number;
  r: number;
  alpha: number;
  speedY: number;
  phase: number;
  tint: string;
}

const TILE_FALLBACK_HEX: Record<TileColorKey, { main: string; light: string; dark: string }> = {
  blue: { main: "#2c74ff", light: "#8ec5ff", dark: "#1339a8" },
  cyan: { main: "#12c2f5", light: "#a5f3ff", dark: "#0b6e99" },
  green: { main: "#18c973", light: "#a7f3d0", dark: "#0c6e42" },
  orange: { main: "#ff8c1a", light: "#fed7aa", dark: "#a84405" },
  purple: { main: "#9b51f5", light: "#e9d5ff", dark: "#4e1d96" },
  red: { main: "#f43f5e", light: "#fecdd3", dark: "#91152f" },
  yellow: { main: "#facc15", light: "#fef9c3", dark: "#a16207" },
};

// Kusursuz 4x4 = 16 karelik bulmaca yerleşimi (çakışma yok, boşluk yok):
// 1x 2x2 Mavi kare + 4x klasik L3 parçası (final parça: ortadaki Altın Sarı L3!)
const PUZZLE_PIECES: PieceDef[] = [
  {
    id: "blue-2x2",
    color: "blue",
    fallbackMain: TILE_FALLBACK_HEX.blue.main,
    fallbackLight: TILE_FALLBACK_HEX.blue.light,
    fallbackDark: TILE_FALLBACK_HEX.blue.dark,
    cells: [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ],
    fromX: -240,
    fromY: -220,
    startAt: 0.34,
    dropDur: 0.28,
  },
  {
    id: "cyan-l",
    color: "cyan",
    fallbackMain: TILE_FALLBACK_HEX.cyan.main,
    fallbackLight: TILE_FALLBACK_HEX.cyan.light,
    fallbackDark: TILE_FALLBACK_HEX.cyan.dark,
    cells: [
      [2, 0],
      [3, 0],
      [3, 1],
    ],
    fromX: 255,
    fromY: -210,
    startAt: 0.54,
    dropDur: 0.27,
  },
  {
    id: "purple-l",
    color: "purple",
    fallbackMain: TILE_FALLBACK_HEX.purple.main,
    fallbackLight: TILE_FALLBACK_HEX.purple.light,
    fallbackDark: TILE_FALLBACK_HEX.purple.dark,
    cells: [
      [0, 2],
      [0, 3],
      [1, 3],
    ],
    fromX: -250,
    fromY: 225,
    startAt: 0.72,
    dropDur: 0.27,
  },
  {
    id: "red-l",
    color: "red",
    fallbackMain: TILE_FALLBACK_HEX.red.main,
    fallbackLight: TILE_FALLBACK_HEX.red.light,
    fallbackDark: TILE_FALLBACK_HEX.red.dark,
    cells: [
      [2, 3],
      [3, 3],
      [3, 2],
    ],
    fromX: 255,
    fromY: 230,
    startAt: 0.89,
    dropDur: 0.27,
  },
  {
    id: "gold-hero-l",
    color: "yellow",
    fallbackMain: TILE_FALLBACK_HEX.yellow.main,
    fallbackLight: TILE_FALLBACK_HEX.yellow.light,
    fallbackDark: TILE_FALLBACK_HEX.yellow.dark,
    cells: [
      [2, 1],
      [1, 2],
      [2, 2],
    ],
    fromX: 0,
    fromY: -310,
    startAt: 1.06,
    dropDur: 0.44,
    isHeroFinal: true,
  },
];

const NEEDED_COLORS: TileColorKey[] = ["blue", "cyan", "green", "purple", "red", "yellow"];

const SHARD_COLORS = [
  "#fef08a",
  "#7dd3fc",
  "#c4b5fd",
  "#fda4af",
  "#67e8f9",
  "#fde047",
  "#ffffff",
];

const SHARDS: ShardSpec[] = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2 + Math.sin(i * 3.1) * 0.16;
  return {
    angle,
    speed: 220 + ((i * 73) % 280),
    size: 6 + ((i * 19) % 10),
    spin: (i % 2 === 0 ? 1 : -1) * (6 + (i % 6) * 1.4),
    color: SHARD_COLORS[i % SHARD_COLORS.length],
    delay: (i % 4) * 0.015,
  };
});

const SPARKS: SparkSpec[] = Array.from({ length: 20 }, (_, i) => ({
  angle: (i / 20) * Math.PI * 2 + ((i % 3) - 1) * 0.04,
  speed: 280 + ((i * 59) % 230),
  len: 16 + ((i * 17) % 18),
  color: i % 3 === 0 ? "#fef08a" : i % 3 === 1 ? "#bae6fd" : "#f9a8d4",
}));

const DUST_MOTES: DustSpec[] = Array.from({ length: 22 }, (_, i) => ({
  nx: ((i * 41 + 7) % 100) / 100,
  ny: ((i * 67 + 13) % 100) / 100,
  r: 1.0 + (i % 3) * 0.75,
  alpha: 0.18 + (i % 4) * 0.09,
  speedY: 10 + (i % 5) * 4.5,
  phase: i * 1.7,
  tint: i % 4 === 0 ? "254, 240, 138" : "186, 230, 253",
}));

// Logo çevresinde taç, yazı ve yükleme çizgisini kapatmadan köşeleri ve yanları çerçeveleyen 6 blok
const ORBIT_TILES: Array<{
  key: TileColorKey;
  fx: number; // -1..1 yatay yön çarpanı
  fy: number; // -1..1 dikey yön çarpanı
  sizeFactor: number;
  tilt: number;
}> = [
  { key: "blue", fx: -0.92, fy: -0.92, sizeFactor: 0.44, tilt: -0.22 },
  { key: "green", fx: 0.92, fy: -0.9, sizeFactor: 0.42, tilt: 0.24 },
  { key: "cyan", fx: -1.16, fy: -0.02, sizeFactor: 0.34, tilt: 0.15 },
  { key: "purple", fx: 1.16, fy: 0.04, sizeFactor: 0.34, tilt: -0.18 },
  { key: "red", fx: -0.88, fy: 0.96, sizeFactor: 0.42, tilt: 0.2 },
  { key: "yellow", fx: 0.88, fy: 0.94, sizeFactor: 0.41, tilt: -0.14 },
];

const SPARKLE_SPECS = [
  { fx: -1.04, fy: -0.58, r: 9, color: "#fef08a", speed: 3.6, phase: 0 },
  { fx: 1.04, fy: -0.62, r: 10, color: "#bae6fd", speed: 3.2, phase: 1.2 },
  { fx: -0.98, fy: 0.56, r: 8, color: "#bae6fd", speed: 3.9, phase: 2.3 },
  { fx: 0.98, fy: 0.58, r: 9, color: "#fde047", speed: 3.5, phase: 0.7 },
  { fx: -0.44, fy: -1.06, r: 7, color: "#ffffff", speed: 4.2, phase: 1.8 },
  { fx: 0.46, fy: -1.04, r: 7.5, color: "#fef08a", speed: 3.8, phase: 2.9 },
];

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
const easeOutQuint = (t: number): number => 1 - Math.pow(1 - t, 5);
const easeInCubic = (t: number): number => t * t * t;
const easeOutBack = (t: number): number => {
  const c1 = 1.55;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
};

const createOffscreenCanvas = (width: number, height: number): HTMLCanvasElement | null => {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(width));
  c.height = Math.max(1, Math.round(height));
  return c;
};

const bakeProceduralTileCanvas = (
  color: TileColorKey,
  size = 128
): HTMLCanvasElement | null => {
  const c = createOffscreenCanvas(size, size);
  if (!c) return null;
  const octx = c.getContext("2d");
  if (!octx) return null;
  const fb = TILE_FALLBACK_HEX[color];
  const radius = Math.max(4, size * 0.17);

  const bodyGrad = octx.createLinearGradient(0, 0, size, size);
  bodyGrad.addColorStop(0, fb.light);
  bodyGrad.addColorStop(0.28, fb.main);
  bodyGrad.addColorStop(1, fb.dark);
  drawRoundedRect(octx, 0, 0, size, size, radius);
  octx.fillStyle = bodyGrad;
  octx.fill();

  drawRoundedRect(octx, size * 0.1, size * 0.08, size * 0.8, size * 0.34, radius * 0.65);
  const sheen = octx.createLinearGradient(0, 0, 0, size * 0.42);
  sheen.addColorStop(0, "rgba(255,255,255,0.58)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  octx.fillStyle = sheen;
  octx.fill();

  octx.strokeStyle = "rgba(255,255,255,0.34)";
  octx.lineWidth = Math.max(1, size * 0.032);
  drawRoundedRect(octx, 1, 1, size - 2, size - 2, radius);
  octx.stroke();

  return c;
};

const bakeImageTileCanvas = (
  img: HTMLImageElement,
  size = 128
): HTMLCanvasElement | null => {
  const c = createOffscreenCanvas(size, size);
  if (!c) return null;
  const octx = c.getContext("2d");
  if (!octx) return null;
  const radius = Math.max(4, size * 0.17);

  drawRoundedRect(octx, 0, 0, size, size, radius);
  octx.clip();
  octx.drawImage(img, 0, 0, size, size);
  return c;
};

const bakeFlashTileCanvas = (size = 128): HTMLCanvasElement | null => {
  const c = createOffscreenCanvas(size, size);
  if (!c) return null;
  const octx = c.getContext("2d");
  if (!octx) return null;
  const radius = Math.max(4, size * 0.17);
  drawRoundedRect(octx, 0, 0, size, size, radius);
  octx.fillStyle = "#fffce0";
  octx.fill();
  return c;
};

const bakeRadialSprite = (
  size: number,
  stops: Array<[number, string]>
): HTMLCanvasElement | null => {
  const c = createOffscreenCanvas(size, size);
  if (!c) return null;
  const octx = c.getContext("2d");
  if (!octx) return null;
  const half = size * 0.5;
  const grad = octx.createRadialGradient(half, half, 2, half, half, half);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  return c;
};

const bakeSunburstCanvas = (radius: number): HTMLCanvasElement | null => {
  const size = Math.ceil(radius * 2);
  const c = createOffscreenCanvas(size, size);
  if (!c) return null;
  const octx = c.getContext("2d");
  if (!octx) return null;
  const half = size * 0.5;
  const rayCount = 12;

  octx.translate(half, half);
  for (let i = 0; i < rayCount; i++) {
    const a0 = (i / rayCount) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2) / (rayCount * 2.55);
    const isWarm = i % 2 === 0;
    const rayGrad = octx.createRadialGradient(0, 0, 12, 0, 0, radius);
    rayGrad.addColorStop(
      0,
      isWarm ? "rgba(254, 240, 138, 0.16)" : "rgba(125, 211, 252, 0.16)"
    );
    rayGrad.addColorStop(
      0.55,
      isWarm ? "rgba(250, 204, 21, 0.05)" : "rgba(56, 189, 248, 0.055)"
    );
    rayGrad.addColorStop(1, "rgba(0,0,0,0)");
    octx.fillStyle = rayGrad;
    octx.beginPath();
    octx.moveTo(0, 0);
    octx.arc(0, 0, radius, a0, a1);
    octx.closePath();
    octx.fill();
  }
  return c;
};

const bakeBgCanvas = (w: number, h: number): HTMLCanvasElement | null => {
  const c = createOffscreenCanvas(w, h);
  if (!c) return null;
  const octx = c.getContext("2d");
  if (!octx) return null;
  const bg = octx.createRadialGradient(
    w * 0.5,
    h * 0.44,
    20,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78
  );
  bg.addColorStop(0, "#173ea3");
  bg.addColorStop(0.36, "#0b1f5e");
  bg.addColorStop(0.74, "#040b26");
  bg.addColorStop(1, "#020512");
  octx.fillStyle = bg;
  octx.fillRect(0, 0, w, h);
  return c;
};

const bakeBeamsCanvas = (minDim: number, h: number): HTMLCanvasElement | null => {
  const bw = Math.ceil(minDim * 0.7);
  const bh = Math.ceil(h * 2.1);
  const c = createOffscreenCanvas(bw, bh);
  if (!c) return null;
  const octx = c.getContext("2d");
  if (!octx) return null;
  const cx = bw * 0.5;

  const beam1 = octx.createLinearGradient(0, 0, 0, bh);
  beam1.addColorStop(0, "rgba(125, 211, 252, 0)");
  beam1.addColorStop(0.5, "rgba(125, 211, 252, 0.09)");
  beam1.addColorStop(1, "rgba(125, 211, 252, 0)");
  octx.fillStyle = beam1;
  octx.fillRect(cx - minDim * 0.19, 0, minDim * 0.16, bh);

  const beam2 = octx.createLinearGradient(0, 0, 0, bh);
  beam2.addColorStop(0, "rgba(253, 224, 71, 0)");
  beam2.addColorStop(0.5, "rgba(253, 224, 71, 0.065)");
  beam2.addColorStop(1, "rgba(253, 224, 71, 0)");
  octx.fillStyle = beam2;
  octx.fillRect(cx + minDim * 0.08, 0, minDim * 0.11, bh);
  return c;
};

const bakeBoardBaseCanvas = (
  cellSize: number,
  gap: number,
  pad: number,
  dpr: number
): HTMLCanvasElement | null => {
  const boardSpan = cellSize * 4 + gap * 3;
  const boardSize = boardSpan + pad * 2;
  const canvasW = Math.ceil(boardSize * 1.32);
  const canvasH = Math.ceil(boardSize * 1.38);
  const c = createOffscreenCanvas(canvasW * dpr, canvasH * dpr);
  if (!c) return null;
  const octx = c.getContext("2d");
  if (!octx) return null;
  octx.setTransform(dpr, 0, 0, dpr, 0, 0);
  octx.translate(canvasW * 0.5, canvasH * 0.46);

  // Yumuşak taban gölgesi (tek seferlik fırınlanmış)
  const shadowGrad = octx.createRadialGradient(
    0,
    boardSize * 0.54,
    boardSize * 0.08,
    0,
    boardSize * 0.54,
    boardSize * 0.62
  );
  shadowGrad.addColorStop(0, "rgba(0, 3, 15, 0.62)");
  shadowGrad.addColorStop(1, "rgba(0, 3, 15, 0)");
  octx.fillStyle = shadowGrad;
  octx.beginPath();
  octx.ellipse(0, boardSize * 0.54, boardSize * 0.62, boardSize * 0.16, 0, 0, Math.PI * 2);
  octx.fill();

  const bx = -boardSize * 0.5;
  const by = -boardSize * 0.5;
  const outerR = Math.round(cellSize * 0.34);
  const boardFill = octx.createLinearGradient(bx, by, bx, by + boardSize);
  boardFill.addColorStop(0, "#18337a");
  boardFill.addColorStop(0.5, "#0d1f54");
  boardFill.addColorStop(1, "#071236");
  drawRoundedRect(octx, bx, by, boardSize, boardSize, outerR);
  octx.fillStyle = boardFill;
  octx.fill();

  const slotOriginX = -boardSpan * 0.5;
  const slotOriginY = -boardSpan * 0.5;
  const gridStep = cellSize + gap;
  const slotR = Math.max(4, cellSize * 0.16);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const sx = slotOriginX + col * gridStep;
      const sy = slotOriginY + row * gridStep;
      drawRoundedRect(octx, sx, sy, cellSize, cellSize, slotR);
      octx.fillStyle = "#061133";
      octx.fill();
      octx.strokeStyle = "rgba(96, 165, 250, 0.15)";
      octx.lineWidth = 1;
      drawRoundedRect(octx, sx + 0.5, sy + 0.5, cellSize - 1, cellSize - 1, slotR);
      octx.stroke();
    }
  }

  return c;
};

const drawCachedTile = (
  ctx: CanvasRenderingContext2D,
  bitmap: HTMLCanvasElement | null | undefined,
  flashBitmap: HTMLCanvasElement | null,
  x: number,
  y: number,
  size: number,
  flashWhite = 0,
  alpha = 1
) => {
  if (alpha <= 0.01 || !bitmap) return;
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = prevAlpha * alpha;
  ctx.drawImage(bitmap, x, y, size, size);
  if (flashWhite > 0.01 && flashBitmap) {
    ctx.globalAlpha = prevAlpha * alpha * Math.min(0.92, flashWhite);
    ctx.drawImage(flashBitmap, x, y, size, size);
  }
  ctx.globalAlpha = prevAlpha;
};

export const OpeningSplashOverlay: React.FC<OpeningSplashOverlayProps> = ({
  menuBgSrc,
  onComplete,
}) => {
  const prefersReducedMotion = useMemo(() => {
    try {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return false;
    }
  }, []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const finishedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const [showLogo, setShowLogo] = useState(prefersReducedMotion);
  const [isExiting, setIsExiting] = useState(false);

  const triggerExit = (immediate = false) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    setIsExiting(true);
    exitTimerRef.current = window.setTimeout(() => onComplete(), immediate ? 180 : 320);
  };

  useEffect(() => {
    if (prefersReducedMotion) {
      exitTimerRef.current = window.setTimeout(() => triggerExit(true), 520);
      return () => {
        if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      };
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 60fps sıfır clip / sıfır gradient maliyeti için önceden fırınlanmış blok ve efekt dokuları
    const tileBitmaps: Partial<Record<TileColorKey, HTMLCanvasElement | null>> = {};
    for (const c of NEEDED_COLORS) {
      tileBitmaps[c] = bakeProceduralTileCanvas(c, 128);
    }
    const flashBitmap = bakeFlashTileCanvas(128);
    const haloSprite = bakeRadialSprite(256, [
      [0, "rgba(56, 189, 248, 1)"],
      [0.45, "rgba(37, 99, 235, 0.28)"],
      [1, "rgba(0, 0, 0, 0)"],
    ]);
    const flashSprite = bakeRadialSprite(256, [
      [0, "rgba(255, 255, 255, 1)"],
      [0.28, "rgba(254, 240, 138, 0.68)"],
      [0.62, "rgba(56, 189, 248, 0.25)"],
      [1, "rgba(0, 0, 0, 0)"],
    ]);

    // Gerçek PNG dokularını istek patlaması ve decode takılması olmadan arka planda hazırla
    let preloadDisposed = false;
    let preloadTimer: number | null = null;
    let preloadIndex = 0;
    const upgradeTileBitmap = (c: TileColorKey, img: HTMLImageElement) => {
      if (preloadDisposed) return;
      if (!img.complete || img.naturalWidth <= 0) return;
      const baked = bakeImageTileCanvas(img, 128);
      if (baked) {
        tileBitmaps[c] = baked;
      }
    };
    const loadNextTileBatch = () => {
      if (preloadDisposed) return;
      const batch = NEEDED_COLORS.slice(preloadIndex, preloadIndex + 2);
      preloadIndex += 2;
      for (const c of batch) {
        const img = new Image();
        img.decoding = "async";
        img.src = BLUE_TILE_ASSETS[c].normal;
        if (typeof img.decode === "function") {
          img
            .decode()
            .then(() => upgradeTileBitmap(c, img))
            .catch(() => {
              if (img.complete && img.naturalWidth > 0) upgradeTileBitmap(c, img);
            });
        } else {
          img.onload = () => upgradeTileBitmap(c, img);
        }
      }
      if (preloadIndex < NEEDED_COLORS.length) {
        preloadTimer = window.setTimeout(loadNextTileBatch, 65);
      }
    };
    loadNextTileBatch();

    // Boyuta bağlı önbelleğe alınan arka plan / ışın çarkı / tahta tabanı katmanları
    let cachedW = 0;
    let cachedH = 0;
    let cachedDpr = 1;
    let cachedCellSize = 56;
    let cachedGap = 6;
    let cachedBoardSpan = 0;
    let cachedBoardSize = 0;
    let bgCanvas: HTMLCanvasElement | null = null;
    let beamsCanvas: HTMLCanvasElement | null = null;
    let sunburstCanvas: HTMLCanvasElement | null = null;
    let boardBaseCanvas: HTMLCanvasElement | null = null;

    const rebuildSizeCaches = (w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      // Tablet ve yüksek DPI ekranlarda GPU doluluk tıkanmasını önlemek için DPR tavanı 1.5
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const minDim = Math.min(w, h);
      const cellSize = Math.round(Math.min(68, Math.max(44, minDim * 0.145)));
      const gap = Math.max(5, Math.round(cellSize * 0.1));
      const pad = Math.max(11, Math.round(cellSize * 0.22));
      const boardSpan = cellSize * 4 + gap * 3;
      const boardSize = boardSpan + pad * 2;

      cachedW = w;
      cachedH = h;
      cachedDpr = dpr;
      cachedCellSize = cellSize;
      cachedGap = gap;
      cachedBoardSpan = boardSpan;
      cachedBoardSize = boardSize;

      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      bgCanvas = bakeBgCanvas(w, h);
      beamsCanvas = bakeBeamsCanvas(minDim, h);
      sunburstCanvas = bakeSunburstCanvas(Math.max(w, h) * 0.62);
      boardBaseCanvas = bakeBoardBaseCanvas(cellSize, gap, pad, dpr);
    };

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      if (w <= 0 || h <= 0) return;
      rebuildSizeCaches(w, h);
    };

    resize();
    window.addEventListener("resize", resize);
    const safetyExitTimer = window.setTimeout(() => triggerExit(true), 5400);

    // 16 karelik patlama vektörlerini önceden hesapla
    const explosionTiles: TileExplosionState[] = [];
    for (const piece of PUZZLE_PIECES) {
      for (const [col, row] of piece.cells) {
        const ox = col - 1.5;
        const oy = row - 1.5;
        const dist = Math.hypot(ox, oy) || 0.6;
        const nx = ox / dist;
        const ny = oy / dist;
        const jitterAngle = (col * 7 + row * 13) * 0.11;
        const rx = nx * Math.cos(jitterAngle) - ny * Math.sin(jitterAngle);
        const ry = nx * Math.sin(jitterAngle) + ny * Math.cos(jitterAngle);
        const speedBase = piece.isHeroFinal ? 410 : 310 + dist * 135;

        explosionTiles.push({
          color: piece.color,
          col,
          row,
          originX: ox,
          originY: oy,
          vx: rx * speedBase,
          vy: ry * speedBase - 115,
          vr: ((col + row) % 2 === 0 ? 1 : -1) * (5.2 + dist * 2.1),
          initRot: 0,
          scaleBias: piece.isHeroFinal ? 1.08 : 0.96,
          delay: piece.isHeroFinal ? 0.0 : dist * 0.022,
        });
      }
    }

    // Zaman çizelgesi (saniye):
    const T_IMPACT = 1.5;
    const T_EXPLODE = 1.56;
    const T_LOGO = 1.88;
    const T_EXIT = 3.85;

    let rafId = 0;
    let logoTriggered = false;
    let lastNow: number | null = null;
    let elapsed = 0;

    const render = (now: number) => {
      try {
        if (lastNow === null) {
          lastNow = now;
        } else {
          // İlk açılış veya kısa GC takılmalarında kare atlamasını önle
          const frameDt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
          lastNow = now;
          elapsed += frameDt;
        }
        const t = elapsed;

        const parent = canvas.parentElement;
        const w = parent ? parent.clientWidth : window.innerWidth;
        const h = parent ? parent.clientHeight : window.innerHeight;
        if (w <= 0 || h <= 0) {
          if (t >= T_EXIT) {
            triggerExit(false);
            return;
          }
          rafId = window.requestAnimationFrame(render);
          return;
        }
        if (w !== cachedW || h !== cachedH) {
          rebuildSizeCaches(w, h);
        }

        const minDim = Math.min(w, h);
        const cellSize = cachedCellSize;
        const gap = cachedGap;
        const boardSpan = cachedBoardSpan;
        const boardSize = cachedBoardSize;
        const gridStep = cellSize + gap;
        const scaleUnit = cellSize / 58;

        // Sabit merkez (arka plan sarsılmaz -> kenar boşluğu veya titreşim olmaz)
        const baseCx = w * 0.5;
        const baseCy = h * 0.5;

        // Patlama darbesinde kısa, tok kamera sarsıntısı (sadece ön plan katmanı)
        let shakeX = 0;
        let shakeY = 0;
        if (t >= T_IMPACT && t < T_IMPACT + 0.28) {
          const sp = 1 - (t - T_IMPACT) / 0.28;
          shakeX = Math.sin(t * 105) * 8.5 * sp * sp;
          shakeY = Math.cos(t * 92) * 7.5 * sp * sp;
        }
        const cx = baseCx + shakeX;
        const cy = baseCy + shakeY;

        // 1) Önceden fırınlanmış derin gece mavisi arka plan (sıfır gradient maliyeti)
        if (bgCanvas) {
          ctx.drawImage(bgCanvas, 0, 0, w, h);
        } else {
          ctx.fillStyle = "#040b26";
          ctx.fillRect(0, 0, w, h);
        }

        // Önceden fırınlanmış yumuşak diyagonal ışık hüzmeleri
        if (beamsCanvas) {
          ctx.save();
          ctx.translate(baseCx, baseCy);
          ctx.rotate(-0.46 + Math.sin(t * 0.55) * 0.05);
          ctx.drawImage(beamsCanvas, -beamsCanvas.width * 0.5, -beamsCanvas.height * 0.5);
          ctx.restore();
        }

        // Merkez ışıklı atmosfer halesi (sprite drawImage)
        if (haloSprite) {
          const coreBoost =
            t >= T_IMPACT && t < T_EXPLODE + 0.52
              ? 0.58 * (1 - clamp01((t - T_IMPACT) / 0.58)) + 0.24
              : t >= T_LOGO
              ? 0.34
              : 0.24;
          const haloSize = minDim * 1.12;
          ctx.globalAlpha = coreBoost;
          ctx.drawImage(haloSprite, baseCx - haloSize * 0.5, baseCy - haloSize * 0.5, haloSize, haloSize);
          ctx.globalAlpha = 1;
        }

        // Süzülen yıldız tozu parçacıkları
        for (const m of DUST_MOTES) {
          const px = m.nx * w + Math.sin(t * 0.8 + m.phase) * 9;
          const py = (((m.ny * h - t * m.speedY) % h) + h) % h;
          const tw = 0.65 + 0.35 * Math.sin(t * 2.4 + m.phase);
          ctx.fillStyle = `rgba(${m.tint}, ${(m.alpha * tw).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, m.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Tahta altındaki sahne halkası (T_LOGO öncesinde tamamen kaybolur)
        if (t < T_EXPLODE + 0.26) {
          const ringFade = t < T_EXPLODE ? 0.34 : 0.34 * (1 - clamp01((t - T_EXPLODE) / 0.26));
          ctx.save();
          ctx.strokeStyle = `rgba(125, 211, 252, ${ringFade})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(
            cx,
            cy + boardSize * 0.56,
            boardSize * 0.62,
            boardSize * 0.1,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();

          ctx.strokeStyle = `rgba(253, 224, 71, ${ringFade * 0.66})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(
            cx,
            cy + boardSize * 0.56,
            boardSize * 0.43,
            boardSize * 0.07,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }

        // 2) 4x4 Gece Mavisi Cam Çerçeveli Tahta + Önceden Fırınlanmış Gerçek Oyun Blokları
        const boardEnter = easeOutBack(clamp01(t / 0.44));
        const boardExitProg = clamp01((t - T_EXPLODE) / 0.34);
        const boardAlpha = t < T_EXPLODE ? clamp01(t / 0.22) : 1 - easeOutCubic(boardExitProg);
        const impactSqueeze =
          t >= T_IMPACT && t < T_EXPLODE
            ? lerp(1, 0.945, Math.sin(clamp01((t - T_IMPACT) / (T_EXPLODE - T_IMPACT)) * Math.PI))
            : 1;
        const boardScale =
          t < T_EXPLODE
            ? lerp(0.7, 1, boardEnter) * impactSqueeze
            : lerp(1, 1.18, easeOutCubic(boardExitProg));
        const boardLiftY = t < T_EXPLODE ? lerp(46, 0, easeOutCubic(clamp01(t / 0.4))) : 0;

        const slotOriginX = -boardSpan * 0.5;
        const slotOriginY = -boardSpan * 0.5;

        if (boardAlpha > 0.01) {
          ctx.save();
          ctx.translate(cx, cy + boardLiftY);
          ctx.scale(boardScale, boardScale);
          ctx.globalAlpha = boardAlpha;

          const bx = -boardSize * 0.5;
          const by = -boardSize * 0.5;
          const outerR = Math.round(cellSize * 0.34);
          const slotR = Math.max(4, cellSize * 0.16);

          // Tek drawImage ile gölge + tahta gövde + 16 boş yuva!
          if (boardBaseCanvas) {
            const logicalW = boardBaseCanvas.width / cachedDpr;
            const logicalH = boardBaseCanvas.height / cachedDpr;
            ctx.drawImage(
              boardBaseCanvas,
              -logicalW * 0.5,
              -logicalH * 0.46,
              logicalW,
              logicalH
            );
          }

          // Dış parlak çerçeve çizgisi
          ctx.strokeStyle =
            t >= T_IMPACT - 0.04 && t < T_EXPLODE + 0.15
              ? "rgba(254, 240, 138, 0.9)"
              : "rgba(125, 211, 252, 0.44)";
          ctx.lineWidth = t >= T_IMPACT && t < T_EXPLODE ? 3.2 : 2.1;
          drawRoundedRect(ctx, bx + 1, by + 1, boardSize - 2, boardSize - 2, outerR);
          ctx.stroke();

          // İlk saniyede diyagonal yuva parıltı dalgası
          if (t < 0.95) {
            for (let row = 0; row < 4; row++) {
              for (let col = 0; col < 4; col++) {
                const wave = clamp01(1 - Math.abs((col + row) * 0.08 - (t - 0.16) * 1.45) * 2.2);
                if (wave > 0.03) {
                  const sx = slotOriginX + col * gridStep;
                  const sy = slotOriginY + row * gridStep;
                  drawRoundedRect(ctx, sx, sy, cellSize, cellSize, slotR);
                  ctx.fillStyle = `rgba(125, 211, 252, ${(wave * 0.18).toFixed(3)})`;
                  ctx.fill();
                }
              }
            }
          }

          // Final altın parçanın süzülüşü sırasında ortadaki hedef yuvaları altın çizgiyle vurgula
          if (t >= 0.98 && t < T_IMPACT) {
            const pulse = 0.55 + 0.45 * Math.sin(t * 20);
            const heroPiece = PUZZLE_PIECES[PUZZLE_PIECES.length - 1];
            for (const [col, row] of heroPiece.cells) {
              const sx = slotOriginX + col * gridStep;
              const sy = slotOriginY + row * gridStep;
              drawRoundedRect(ctx, sx + 1.5, sy + 1.5, cellSize - 3, cellSize - 3, slotR);
              ctx.fillStyle = `rgba(250, 204, 21, ${(0.12 + pulse * 0.16).toFixed(3)})`;
              ctx.fill();
              ctx.strokeStyle = `rgba(254, 240, 138, ${(0.55 + pulse * 0.4).toFixed(3)})`;
              ctx.lineWidth = 2;
              ctx.stroke();
            }
          }

          // Patlama öncesi 5 parçanın tek tek sahneye inişi ve yerine oturması
          if (t < T_EXPLODE) {
            for (const piece of PUZZLE_PIECES) {
              const rawP = clamp01((t - piece.startAt) / piece.dropDur);
              if (rawP <= 0) continue;

              let offsetX = 0;
              let offsetY = 0;
              let pScale = 1;
              const pAlpha = clamp01(rawP * 4.2);
              let flash = 0;

              if (piece.isHeroFinal) {
                if (rawP < 0.58) {
                  const hp = rawP / 0.58;
                  const he = easeOutCubic(hp);
                  offsetX = lerp(piece.fromX * scaleUnit, 0, he);
                  offsetY = lerp(piece.fromY * scaleUnit, -42 * scaleUnit, he);
                  pScale = lerp(1.38, 1.15, he);
                } else {
                  const sp = (rawP - 0.58) / 0.42;
                  const se = easeInCubic(sp);
                  offsetY = lerp(-42 * scaleUnit, 0, se);
                  pScale = lerp(1.15, 1.0, se);
                  if (rawP >= 0.94) {
                    flash = 0.85 * ((rawP - 0.94) / 0.06);
                  }
                }
              } else {
                const easeP = easeOutBack(rawP);
                offsetX = lerp(piece.fromX * scaleUnit, 0, easeP);
                offsetY = lerp(piece.fromY * scaleUnit, 0, easeP);
                pScale =
                  rawP < 0.85
                    ? lerp(1.26, 0.98, easeOutCubic(rawP / 0.85))
                    : lerp(0.98, 1, (rawP - 0.85) / 0.15);
                const landTime = piece.startAt + piece.dropDur;
                if (t >= landTime - 0.02 && t < landTime + 0.14) {
                  flash = (1 - Math.abs(t - landTime) / 0.14) * 0.42;
                }
              }

              if (t >= T_IMPACT && t < T_EXPLODE) {
                flash = Math.max(
                  flash,
                  lerp(0.88, 1, clamp01((t - T_IMPACT) / (T_EXPLODE - T_IMPACT)))
                );
              }

              let sumX = 0;
              let sumY = 0;
              for (const [c, r] of piece.cells) {
                sumX += slotOriginX + c * gridStep + cellSize * 0.5;
                sumY += slotOriginY + r * gridStep + cellSize * 0.5;
              }
              const pcx = sumX / piece.cells.length;
              const pcy = sumY / piece.cells.length;

              ctx.save();
              ctx.translate(pcx + offsetX, pcy + offsetY);
              ctx.scale(pScale, pScale);
              const bmp = tileBitmaps[piece.color];
              for (const [c, r] of piece.cells) {
                const tx = slotOriginX + c * gridStep - pcx;
                const ty = slotOriginY + r * gridStep - pcy;
                drawCachedTile(ctx, bmp, flashBitmap, tx, ty, cellSize, flash, pAlpha);
              }
              ctx.restore();
            }
          }

          // Darbe anında tam tahta iç parlaması
          if (t >= T_IMPACT && t < T_EXPLODE + 0.1) {
            const glowA =
              t < T_EXPLODE
                ? lerp(0.25, 0.78, clamp01((t - T_IMPACT) / (T_EXPLODE - T_IMPACT)))
                : lerp(0.78, 0, clamp01((t - T_EXPLODE) / 0.1));
            drawRoundedRect(ctx, bx, by, boardSize, boardSize, outerR);
            ctx.fillStyle = `rgba(255, 250, 220, ${glowA})`;
            ctx.fill();
          }

          ctx.restore();
        }

        // Her küçük parça yerine oturduğunda zarif halka darbesi
        for (const piece of PUZZLE_PIECES) {
          if (piece.isHeroFinal) continue;
          const landT = piece.startAt + piece.dropDur;
          if (t >= landT && t < landT + 0.28) {
            const rp = (t - landT) / 0.28;
            let sumX = 0;
            let sumY = 0;
            for (const [c, r] of piece.cells) {
              sumX += slotOriginX + c * gridStep + cellSize * 0.5;
              sumY += slotOriginY + r * gridStep + cellSize * 0.5;
            }
            const rx = cx + sumX / piece.cells.length;
            const ry = cy + sumY / piece.cells.length;
            ctx.save();
            ctx.strokeStyle = piece.fallbackLight;
            ctx.globalAlpha = (1 - rp) * 0.72;
            ctx.lineWidth = lerp(3.4, 0.8, rp);
            ctx.beginPath();
            ctx.arc(rx, ry, lerp(cellSize * 0.35, cellSize * 1.15, easeOutCubic(rp)), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        // 3) Çapraz Işık Şeridi + İki Halkalı Şok Dalgası + 16 Gerçek Blok Süpernovası
        if (t >= T_EXPLODE && t < T_EXPLODE + 0.92) {
          const dt = t - T_EXPLODE;
          const ep = clamp01(dt / 0.88);

          // Süpernova flaşı (sprite drawImage)
          if (dt < 0.32 && flashSprite) {
            const fl = (1 - dt / 0.32) * 0.72;
            const flSize = Math.max(w, h) * 1.04;
            ctx.globalAlpha = fl;
            ctx.drawImage(flashSprite, cx - flSize * 0.5, cy - flSize * 0.5, flSize, flSize);
            ctx.globalAlpha = 1;
          }

          // Çapraz süpürme ışık şeridi (sadece ilk 0.42s)
          if (dt < 0.42) {
            const bp = dt / 0.42;
            const sweepX = lerp(-w * 0.55, w * 0.55, easeOutCubic(bp));
            ctx.save();
            ctx.translate(cx + sweepX, cy);
            ctx.rotate(-0.55);
            ctx.globalAlpha = 1 - bp;
            ctx.fillStyle = "rgba(254, 240, 138, 0.32)";
            ctx.fillRect(-38, -h, 76, h * 2);
            ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
            ctx.fillRect(-12, -h, 24, h * 2);
            ctx.restore();
          }

          // Çift şok dalgası halkası
          ctx.save();
          const outerRingR = lerp(boardSize * 0.24, Math.min(w, h) * 0.72, easeOutQuint(ep));
          ctx.strokeStyle = `rgba(186, 230, 253, ${(1 - ep) * 0.88})`;
          ctx.lineWidth = lerp(8.5, 1.2, ep);
          ctx.beginPath();
          ctx.ellipse(cx, cy, outerRingR, outerRingR * 0.86, 0, 0, Math.PI * 2);
          ctx.stroke();

          const innerRingR = lerp(boardSize * 0.14, Math.min(w, h) * 0.5, easeOutCubic(ep));
          ctx.strokeStyle = `rgba(253, 224, 71, ${(1 - ep) * 0.9})`;
          ctx.lineWidth = lerp(5, 1, ep);
          ctx.beginPath();
          ctx.ellipse(cx, cy, innerRingR, innerRingR * 0.84, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Kıvılcım çizgileri
          ctx.save();
          ctx.lineCap = "round";
          ctx.lineWidth = 2.6;
          for (const sp of SPARKS) {
            const dist = sp.speed * easeOutCubic(ep) * scaleUnit * 0.86;
            const x1 = cx + Math.cos(sp.angle) * dist;
            const y1 = cy + Math.sin(sp.angle) * dist;
            const tail = sp.len * (1 - ep * 0.68) * scaleUnit;
            ctx.strokeStyle = sp.color;
            ctx.globalAlpha = clamp01(1 - ep * 1.15);
            ctx.beginPath();
            ctx.moveTo(x1 - Math.cos(sp.angle) * tail, y1 - Math.sin(sp.angle) * tail);
            ctx.lineTo(x1, y1);
            ctx.stroke();
          }
          ctx.restore();

          // Parlayan elmas kıymıklar
          for (const sh of SHARDS) {
            const sdt = dt - sh.delay;
            if (sdt <= 0) continue;
            const sp = clamp01(sdt / 0.82);
            const dist = sh.speed * easeOutCubic(sp) * scaleUnit * 0.84;
            const sx = cx + Math.cos(sh.angle) * dist;
            const sy = cy + Math.sin(sh.angle) * dist + 190 * sdt * sdt * scaleUnit;
            const sSize = sh.size * (1 - sp * 0.55) * scaleUnit;

            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(sh.spin * sdt);
            ctx.globalAlpha = clamp01(1 - Math.max(0, sp - 0.12) / 0.88);
            ctx.fillStyle = sh.color;
            ctx.beginPath();
            ctx.moveTo(0, -sSize);
            ctx.lineTo(sSize * 0.62, 0);
            ctx.lineTo(0, sSize);
            ctx.lineTo(-sSize * 0.62, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // 16 gerçek oyun bloğunun fizikle patlayıp dönerek dağılması (sıfır clip, tek drawImage!)
          const gravity = 540 * scaleUnit;
          for (const tile of explosionTiles) {
            const tdt = dt - tile.delay;
            if (tdt < 0) continue;
            const tp = clamp01(tdt / 0.86);
            const startX = cx + tile.originX * gridStep;
            const startY = cy + tile.originY * gridStep;
            const tx = startX + tile.vx * tdt * scaleUnit;
            const ty = startY + tile.vy * tdt * scaleUnit + 0.5 * gravity * tdt * tdt;
            const rot = tile.initRot + tile.vr * tdt;
            const tileScale = tile.scaleBias * lerp(1.06, 0.48, tp);
            const tileAlpha = clamp01(1 - Math.max(0, tp - 0.25) / 0.75);
            const tileFlash = tdt < 0.14 ? (1 - tdt / 0.14) * 0.68 : 0;

            ctx.save();
            ctx.translate(tx, ty);
            ctx.rotate(rot);
            ctx.scale(tileScale, tileScale);
            drawCachedTile(
              ctx,
              tileBitmaps[tile.color],
              flashBitmap,
              -cellSize * 0.5,
              -cellSize * 0.5,
              cellSize,
              tileFlash,
              tileAlpha
            );
            ctx.restore();
          }
        }

        // 4) Logo finali: tek drawImage ışın çarkı + logo çevresini temiz çerçeveleyen 6 blok + yıldızlar
        if (t >= T_LOGO - 0.04) {
          const lt = Math.max(0, t - T_LOGO);
          const op = clamp01(lt / 0.45);

          // Önceden fırınlanmış dönen ışın çarkı (12 gradient yerine 1 drawImage!)
          if (sunburstCanvas) {
            ctx.save();
            ctx.globalAlpha = op;
            ctx.translate(baseCx, baseCy - 8);
            ctx.rotate(lt * 0.22);
            ctx.drawImage(
              sunburstCanvas,
              -sunburstCanvas.width * 0.5,
              -sunburstCanvas.height * 0.5
            );
            ctx.restore();
          }

          // Logo kartı, taç, slogan ve yükleme çubuğundan güvenli dış çember mesafeleri
          const safeHalfW = Math.min(w * 0.4, 184);
          const safeHalfH = Math.min(h * 0.24, 148);

          for (let i = 0; i < ORBIT_TILES.length; i++) {
            const s = ORBIT_TILES[i];
            const delay = i * 0.045;
            const localOp = clamp01((lt - delay) / 0.38);
            if (localOp <= 0.01) continue;
            const popScale = easeOutBack(localOp);
            const swayX = Math.sin(lt * 1.45 + i * 1.3) * 5;
            const swayY = Math.cos(lt * 2.1 + i * 1.1) * 6.5;
            const miniSize = Math.max(20, Math.round(cellSize * s.sizeFactor));
            const margin = miniSize * 0.65;
            const rawX = baseCx + s.fx * safeHalfW + swayX;
            const rawY = baseCy + s.fy * safeHalfH + swayY;
            const mx = Math.max(margin, Math.min(w - margin, rawX));
            const my = Math.max(margin, Math.min(h - margin, rawY));

            ctx.save();
            ctx.translate(mx, my);
            ctx.rotate(s.tilt + Math.sin(lt * 1.85 + i) * 0.11);
            ctx.scale(Math.max(0.01, popScale), Math.max(0.01, popScale));
            drawCachedTile(
              ctx,
              tileBitmaps[s.key],
              flashBitmap,
              -miniSize * 0.5,
              -miniSize * 0.5,
              miniSize,
              localOp < 0.22 ? (1 - localOp / 0.22) * 0.42 : 0,
              localOp * 0.92
            );
            ctx.restore();
          }

          // Logo dış çerçevesinde parıldayan 4-köşeli yıldız kıvılcımları
          ctx.save();
          for (const sp of SPARKLE_SPECS) {
            const tw = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(lt * sp.speed + sp.phase)), 2);
            const sr = sp.r * scaleUnit * (0.65 + 0.45 * tw);
            const sx = Math.max(12, Math.min(w - 12, baseCx + sp.fx * safeHalfW));
            const sy = Math.max(12, Math.min(h - 12, baseCy + sp.fy * safeHalfH));
            ctx.globalAlpha = op * tw;
            ctx.fillStyle = sp.color;
            ctx.beginPath();
            ctx.moveTo(sx, sy - sr);
            ctx.quadraticCurveTo(sx + sr * 0.16, sy - sr * 0.16, sx + sr, sy);
            ctx.quadraticCurveTo(sx + sr * 0.16, sy + sr * 0.16, sx, sy + sr);
            ctx.quadraticCurveTo(sx - sr * 0.16, sy + sr * 0.16, sx - sr, sy);
            ctx.quadraticCurveTo(sx - sr * 0.16, sy - sr * 0.16, sx, sy - sr);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        if (!logoTriggered && t >= T_LOGO) {
          logoTriggered = true;
          setShowLogo(true);
        }

        if (t >= T_EXIT) {
          triggerExit(false);
          return;
        }

        rafId = window.requestAnimationFrame(render);
      } catch (err) {
        console.warn("OpeningSplash render fallback:", err);
        triggerExit(true);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      preloadDisposed = true;
      if (preloadTimer !== null) window.clearTimeout(preloadTimer);
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(safetyExitTimer);
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefersReducedMotion]);

  return (
    <motion.div
      aria-label="Cube Puzzle açılış animasyonu"
      initial={{ opacity: 1 }}
      animate={{ opacity: isExiting ? 0 : 1 }}
      transition={{ duration: isExiting ? 0.32 : 0.14, ease: "easeOut" }}
      style={{ willChange: "opacity", backgroundColor: "#020512" }}
      className="absolute inset-0 z-[90] flex flex-col items-center justify-center overflow-hidden select-none"
    >
      {/* Çıkışta sıfır atlama için ana menü arka planını ana iş parçacığını tıkamadan hazırla */}
      {menuBgSrc && (
        <img
          src={menuBgSrc}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-0 pointer-events-none select-none"
        />
      )}

      {/* 60fps HiDPI 2D Canvas */}
      {!prefersReducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      )}

      {/* Zenginleştirilmiş CUBE PUZZLE Logo Finali */}
      <motion.div
        initial={
          prefersReducedMotion
            ? { opacity: 1, scale: 1, y: 0 }
            : { opacity: 0, scale: 0.72, y: 20 }
        }
        animate={showLogo ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.72, y: 20 }}
        transition={{ type: "spring", stiffness: 340, damping: 21 }}
        style={{ willChange: "transform, opacity" }}
        className="relative z-20 w-full max-w-[356px] sm:max-w-[396px] px-7 flex flex-col items-center pointer-events-none"
      >
        {/* Parlak altın taç ikonu (ağır CSS drop-shadow yerine hafif GPU dostu hale) */}
        <motion.div
          aria-hidden="true"
          initial={
            prefersReducedMotion
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 12, scale: 0.56, rotate: -8 }
          }
          animate={
            showLogo
              ? prefersReducedMotion
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 1, y: [0, -3.5, 0], scale: 1, rotate: [-2, 2, -2] }
              : { opacity: 0, y: 12, scale: 0.56, rotate: -8 }
          }
          transition={{
            opacity: { duration: 0.26, delay: 0.12 },
            scale: { type: "spring", stiffness: 360, damping: 18, delay: 0.1 },
            y: { duration: 1.9, repeat: Infinity, ease: "easeInOut" },
            rotate: { duration: 2.2, repeat: Infinity, ease: "easeInOut" },
          }}
          style={{ willChange: "transform, opacity" }}
          className="relative -mb-2 z-20"
        >
          <span
            aria-hidden="true"
            className="absolute -inset-x-3 -inset-y-1.5 rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(circle, rgba(250,204,21,0.42) 0%, rgba(250,204,21,0) 72%)",
            }}
          />
          <svg className="relative" width="56" height="39" viewBox="0 0 64 44" fill="none">
            <defs>
              <linearGradient id="splashCrownFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="48%" stopColor="#facc15" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
            </defs>
            <path
              d="M8 35L4 14L20 22L32 7L44 22L60 14L56 35C56 37.2 54.2 39 52 39H12C9.8 39 8 37.2 8 35Z"
              fill="url(#splashCrownFill)"
              stroke="#78350f"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <circle cx="4" cy="12" r="3.4" fill="#fef08a" stroke="#78350f" strokeWidth="2" />
            <circle cx="32" cy="5" r="4" fill="#fef9c3" stroke="#78350f" strokeWidth="2" />
            <circle cx="60" cy="12" r="3.4" fill="#fef08a" stroke="#78350f" strokeWidth="2" />
            <rect x="12" y="31" width="40" height="4" rx="2" fill="#fef9c3" fillOpacity="0.65" />
          </svg>
        </motion.div>

        {/* Yan altın enerji patlama ışınları + ana logo */}
        <div className="relative w-full flex items-center justify-center">
          {/* Sol yan altın vurgular */}
          {!prefersReducedMotion && (
            <motion.svg
              aria-hidden="true"
              width="20"
              height="38"
              viewBox="0 0 22 40"
              initial={{ opacity: 0, x: 8, scale: 0.6 }}
              animate={showLogo ? { opacity: 1, x: 0, scale: 1 } : { opacity: 0, x: 8, scale: 0.6 }}
              transition={{ type: "spring", stiffness: 360, damping: 18, delay: 0.14 }}
              style={{ willChange: "transform, opacity" }}
              className="absolute -left-5 top-1/2 -translate-y-1/2 z-20 shrink-0"
            >
              <path
                d="M20 14L3 6L18 19Z"
                fill="#facc15"
                stroke="#78350f"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <path
                d="M20 26L4 34L18 22Z"
                fill="#fbbf24"
                stroke="#78350f"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </motion.svg>
          )}

          <div className="relative w-full overflow-hidden rounded-2xl">
            <CosmicCubeHeroWordmark />
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                initial={{ x: "-135%" }}
                animate={showLogo ? { x: "185%" } : { x: "-135%" }}
                transition={{ duration: 0.78, delay: 0.14, ease: "easeOut" }}
                style={{
                  background:
                    "linear-gradient(108deg, transparent 28%, rgba(255,255,255,0.58) 50%, transparent 72%)",
                  willChange: "transform",
                }}
                className="absolute inset-0 pointer-events-none"
              />
            )}
          </div>

          {/* Sağ yan altın vurgular */}
          {!prefersReducedMotion && (
            <motion.svg
              aria-hidden="true"
              width="20"
              height="38"
              viewBox="0 0 22 40"
              initial={{ opacity: 0, x: -8, scale: 0.6 }}
              animate={showLogo ? { opacity: 1, x: 0, scale: 1 } : { opacity: 0, x: -8, scale: 0.6 }}
              transition={{ type: "spring", stiffness: 360, damping: 18, delay: 0.14 }}
              style={{ willChange: "transform, opacity" }}
              className="absolute -right-5 top-1/2 -translate-y-1/2 z-20 shrink-0"
            >
              <path
                d="M2 14L19 6L4 19Z"
                fill="#facc15"
                stroke="#78350f"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <path
                d="M2 26L18 34L4 22Z"
                fill="#fbbf24"
                stroke="#78350f"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </motion.svg>
          )}
        </div>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={showLogo ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          transition={{ duration: 0.28, delay: 0.12 }}
          className="mt-1.5 text-[13px] sm:text-[14.5px] font-bold tracking-wide text-sky-50 text-center"
          style={{ textShadow: "0 2px 6px rgba(2,6,23,0.85)" }}
        >
          Bağımlılık Yapan Zeka Bulmacası
        </motion.p>

        {/* Yumuşak parlak yükleme çizgisi */}
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={showLogo ? { opacity: 1, y: 0 } : { opacity: 0, y: 4 }}
          transition={{ duration: 0.24, delay: 0.16 }}
          className="mt-5 w-48 h-1.5 rounded-full bg-white/22 overflow-hidden"
        >
          <motion.div
            initial={{ scaleX: 0 }}
            animate={showLogo ? { scaleX: 1 } : { scaleX: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.35 : 1.58,
              delay: 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ transformOrigin: "left center", willChange: "transform" }}
            className="w-full h-full rounded-full bg-gradient-to-r from-cyan-300 via-white to-amber-300"
          />
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default OpeningSplashOverlay;
