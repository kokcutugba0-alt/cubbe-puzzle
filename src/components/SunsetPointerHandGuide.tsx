import React, { useEffect, useRef, useState } from "react";
import BlockTile from "./BlockTile";

interface SunsetPointerHandGuideProps {
  visible: boolean;
  frameRef: React.RefObject<HTMLDivElement | null>;
  getLogicalRect: (el: Element) => DOMRect;
  layoutKey: string;
}

interface GuideMetrics {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  ctrlX: number;
  ctrlY: number;
  cellSize: number;
  gap: number;
}

const PURPLE_3X3 = [
  [0, 0], [0, 1], [0, 2],
  [1, 0], [1, 1], [1, 2],
  [2, 0], [2, 1], [2, 2],
];

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

export const SunsetPointerHandGuide: React.FC<SunsetPointerHandGuideProps> = ({
  visible,
  frameRef,
  getLogicalRect,
  layoutKey,
}) => {
  const [m, setM] = useState<GuideMetrics | null>(null);
  const carrierRef = useRef<HTMLDivElement | null>(null);
  const handRef = useRef<HTMLDivElement | null>(null);
  const ribbonRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    if (!visible) {
      setM(null);
      return;
    }

    let rafId = 0;
    const measure = () => {
      const frame = frameRef.current;
      const slot = document.getElementById("tray-slot-0");
      const topLeftCell = document.getElementById("cell-5-3");
      const bottomRightCell = document.getElementById("cell-7-5");
      if (!frame || !slot || !topLeftCell || !bottomRightCell) {
        return false;
      }
      const fRect = getLogicalRect(frame);
      const sRect = getLogicalRect(slot);
      const tlRect = getLogicalRect(topLeftCell);
      const brRect = getLogicalRect(bottomRightCell);
      if (fRect.width <= 0 || sRect.width <= 0 || tlRect.width <= 0) {
        return false;
      }
      const fromX = sRect.left + sRect.width * 0.5 - fRect.left;
      const fromY = sRect.top + sRect.height * 0.5 - fRect.top;
      const toX = (tlRect.left + brRect.right) * 0.5 - fRect.left;
      const toY = (tlRect.top + brRect.bottom) * 0.5 - fRect.top;
      const cellSize = tlRect.width;
      const gap = Math.max(0.5, (brRect.right - tlRect.left - cellSize * 3) / 2);

      // Yumuşak sola doğru kavisli yay (tepsi sol kartından orta 3x3 alana kesintisiz kıvrılır)
      const ctrlX = fromX - Math.min(28, (toX - fromX) * 0.24);
      const ctrlY = (fromY + toY) * 0.5 + 8;

      setM({ fromX, fromY, toX, toY, ctrlX, ctrlY, cellSize, gap });
      return true;
    };

    if (!measure()) {
      rafId = window.requestAnimationFrame(() => measure());
    }
    const timer = window.setTimeout(measure, 160);
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
    };
  }, [visible, frameRef, getLogicalRect, layoutKey]);

  // Tek kesintisiz 60fps requestAnimationFrame döngüsü: sıfır duraksama, sıfır adım hissi!
  useEffect(() => {
    if (!visible || !m) return;

    const CYCLE_MS = 2300;
    const trayScale = 0.54;
    let rafId = 0;
    let startTs: number | null = null;

    const tick = (now: number) => {
      if (startTs === null) startTs = now;
      const p = ((now - startTs) % CYCLE_MS) / CYCLE_MS;

      // 0.00 - 0.12: Sol alttan yumuşak belirme + parmak basma
      // 0.12 - 0.78: Tek kesintisiz kavisli Bezier kayışı (sıfır duraksama!)
      // 0.78 - 0.90: Hedefte kısa yumuşak oturma + parmak kaldırma
      // 0.90 - 1.00: Yumuşak sönüm ve başa dönüş
      let u = 0;
      let opacity = 1;
      let blockScale = trayScale;
      let handScale = 1;
      let handRot = 0;
      let ribbonOpacity = 0.2;

      if (p < 0.12) {
        const k = clamp01(p / 0.12);
        const ek = easeOutCubic(k);
        u = 0;
        opacity = ek;
        blockScale = trayScale + 0.05 * ek;
        handScale = 1.06 - 0.14 * ek;
        handRot = -4 * ek;
        ribbonOpacity = 0.15 + 0.55 * ek;
      } else if (p < 0.78) {
        const k = clamp01((p - 0.12) / 0.66);
        u = easeInOutCubic(k);
        opacity = 1;
        blockScale = trayScale + 0.05 + (1 - (trayScale + 0.05)) * u;
        handScale = 0.92 + 0.04 * u;
        handRot = -4 + 3 * u;
        ribbonOpacity = 0.7 + 0.16 * Math.sin(k * Math.PI);
      } else if (p < 0.9) {
        const k = clamp01((p - 0.78) / 0.12);
        const ek = easeOutCubic(k);
        u = 1;
        opacity = 1;
        blockScale = 1;
        handScale = 0.96 + 0.1 * ek;
        handRot = -1 + 4 * ek;
        ribbonOpacity = 0.7 * (1 - 0.5 * ek);
      } else {
        const k = clamp01((p - 0.9) / 0.1);
        u = 1;
        opacity = 1 - k;
        blockScale = 1;
        handScale = 1.06;
        handRot = 3;
        ribbonOpacity = 0.35 * (1 - k);
      }

      const inv = 1 - u;
      const x = inv * inv * m.fromX + 2 * inv * u * m.ctrlX + u * u * m.toX;
      const y = inv * inv * m.fromY + 2 * inv * u * m.ctrlY + u * u * m.toY;

      if (carrierRef.current) {
        carrierRef.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${blockScale.toFixed(4)})`;
        carrierRef.current.style.opacity = opacity.toFixed(3);
      }
      if (handRef.current) {
        handRef.current.style.transform = `scale(${handScale.toFixed(4)}) rotate(${handRot.toFixed(2)}deg)`;
      }
      if (ribbonRef.current) {
        ribbonRef.current.style.opacity = ribbonOpacity.toFixed(3);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [visible, m]);

  if (!visible || !m) return null;

  const blockSpan = m.cellSize * 3 + m.gap * 2;
  const halfBlock = blockSpan * 0.5;
  const ribbonWidth = Math.max(46, Math.round(blockSpan * 0.68));
  const ribbonPath = `M ${m.fromX.toFixed(1)} ${(m.fromY + 18).toFixed(1)} Q ${m.ctrlX.toFixed(1)} ${m.ctrlY.toFixed(1)} ${m.toX.toFixed(1)} ${m.toY.toFixed(1)}`;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none select-none z-[75] overflow-hidden"
    >
      {/* Yumuşak kavisli mor-beyaz hareket şeridi */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
        <defs>
          <linearGradient
            id="sunsetRibbonGrad"
            gradientUnits="userSpaceOnUse"
            x1={m.fromX}
            y1={m.fromY + 18}
            x2={m.toX}
            y2={m.toY}
          >
            <stop offset="0%" stopColor="rgba(255,255,255,0)" />
            <stop offset="28%" stopColor="rgba(233,213,255,0.34)" />
            <stop offset="72%" stopColor="rgba(192,132,252,0.42)" />
            <stop offset="100%" stopColor="rgba(168,85,247,0.18)" />
          </linearGradient>
        </defs>
        <path
          ref={ribbonRef}
          d={ribbonPath}
          fill="none"
          stroke="url(#sunsetRibbonGrad)"
          strokeWidth={ribbonWidth}
          strokeLinecap="round"
          style={{ opacity: 0.2, willChange: "opacity" }}
        />
      </svg>

      {/* Gösterici elin kesintisiz kaydırdığı görsel mor 3x3 blok kopyası (gerçek blok sabit kalır!) */}
      <div
        ref={carrierRef}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: `${blockSpan}px`,
          height: `${blockSpan}px`,
          marginLeft: `${-halfBlock}px`,
          marginTop: `${-halfBlock}px`,
          opacity: 0,
          willChange: "transform, opacity",
        }}
      >
        <div
          className="grid grid-cols-3 grid-rows-3 w-full h-full"
          style={{
            gap: `${m.gap}px`,
            filter: "drop-shadow(0 10px 18px rgba(0, 0, 0, 0.45))",
          }}
        >
          {PURPLE_3X3.map(([r, c]) => (
            <div key={`demo-p-${r}-${c}`} className="w-full h-full aspect-square">
              <BlockTile
                color="#9336b7"
                theme="ORANGE"
                hasBottomNeighbor={r < 2}
              />
            </div>
          ))}
        </div>

        {/* Beyaz eldivenli çizgi film işaretçi el */}
        <div
          ref={handRef}
          style={{
            position: "absolute",
            left: "52%",
            top: "52%",
            marginLeft: "-10px",
            marginTop: "-4px",
            transformOrigin: "14px 8px",
            willChange: "transform",
          }}
        >
          <svg
            width={Math.max(48, Math.round(m.cellSize * 1.38))}
            height={Math.max(48, Math.round(m.cellSize * 1.38))}
            viewBox="0 0 80 80"
            fill="none"
            style={{ filter: "drop-shadow(0 5px 8px rgba(0,0,0,0.48))" }}
          >
            <path
              d="M17 12C14.5 14.5 15 18.8 17.8 21.8L31.5 36.2C28.8 36.5 26 38.2 25.1 41C23.8 45.1 26.2 49.4 29.8 52.8L37.8 60.2C43.2 65.2 51.8 66.2 58.6 62.6C65.4 59 69.8 51.8 69.2 44C68.6 37.6 65 32.8 60.2 29.6C58.8 26.6 56.1 24.4 52.6 24.2C51.2 21.5 48.2 20 45 20.6C43 18.6 39.8 18 37.2 19.2L26.8 11.4C23.5 8.9 19.4 9.6 17 12Z"
              fill="#ffffff"
              stroke="#141414"
              strokeWidth="4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <path
              d="M42.5 28.5C45 26 48.5 26.5 50.8 29L55.5 34"
              stroke="#141414"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M49.5 24.5C52.2 22.8 55.6 23.8 57.6 26.4L61.2 31.2"
              stroke="#141414"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M46 66C52 67.5 60 65.5 65.5 60.5L70.8 65.6C64.5 72.5 54 75 44.5 72.5L46 66Z"
              fill="#f4f4f5"
              stroke="#141414"
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <path d="M46 39L55 49" stroke="#141414" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M52 36L60.5 45.5" stroke="#141414" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M57.5 34L64.5 41.5" stroke="#141414" strokeWidth="2.8" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </div>
  );
};

export default SunsetPointerHandGuide;
