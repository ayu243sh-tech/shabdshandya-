import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { RIYA_PORTRAIT_SOURCE } from '../data/iLoveYouLanguages';

// High-resolution horizontal stage matching the iconic ASCII eyes video aesthetic
const ASCII_CANVAS = { w: 2240, h: 1260 };

// Measured directly from /assets/aistudio/10_857abc13.png (438 × 532, straight-on zero-filter portrait)
// Left iris: (170.6, 125.3), Right iris: (227.0, 122.6), inter-eye dist: 56.4px, tilt: -2.79 deg
// Rotating sample frame by -2.79 deg levels both eyes & eyebrows dead horizontal!
const EYE_GEOMETRY = {
  cx: 198.8,
  cy: 122.2,
  tiltRad: (-2.79 * Math.PI) / 180,
  spanX: 114.0, // outer left brow tail -> outer right brow tail with gentle temple fade
  spanY: 46.5, // upper eyebrow arch -> soft lower eyelid / tear-trough fade
  // Exact normalized iris positions in leveled eye frame (for subtle living catchlight shimmer)
  leftIrisNorm: { x: 0.252, y: 0.562 },
  rightIrisNorm: { x: 0.748, y: 0.562 },
};

// Authentic terminal density ramp (sparse dark voids -> razor-crisp bright highlights)
const ASCII_RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
const SWIRL_GLYPHS = ['@', '#', '%', '&', '*', '+', '=', '-', ':', ';', '/', '\\', '|', 'X', '0', 'O', '~'];

// Exact animation timeline matching the reference video (0.0s -> 9.2s + living rest loop)
const PHASE_BOOT_END = 1050;
const PHASE_SPINDLES_END = 4150;
const PHASE_SCATTER_END = 6100;
const PHASE_REVEAL_END = 9150;

interface AsciiCell {
  col: number;
  row: number;
  targetX: number;
  targetY: number;
  scatterX: number;
  scatterY: number;
  scatterVx: number;
  scatterVy: number;
  char: string;
  lum: number; // 0..1 brightness
  edgeMask: number;
  phaseOffset: number;
  revealThreshold: number; // 0..1 left-to-right magnetic wave lock-in time
  spinFreq: number;
  shimmerSeed: number;
}

interface SpindlePoint {
  spindleIdx: number;
  u: number; // longitude -1..1 along horizontal strip
  v: number; // latitude -1..1 top..bottom
  x: number;
  y: number;
  z: number;
  char: string;
  lum: number;
}

interface EyeAsciiData {
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  fontSize: number;
  gridLeft: number;
  gridTop: number;
  gridW: number;
  gridH: number;
  cells: AsciiCell[];
  restingCanvas: HTMLCanvasElement;
  glowCanvas: HTMLCanvasElement;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Deterministic PRNG so every animation frame & download looks identical & curated. */
function makeRng(seedStart: number) {
  let s = seedStart >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates the three 3D spinning ASCII almond/spindle shapes seen in the reference video (00:10-00:13).
 * Constructed from stacked horizontal ASCII character ridges so they rotate cleanly in 3D space.
 */
function buildSpindlePoints(): SpindlePoint[] {
  const pts: SpindlePoint[] = [];
  const rows = 15;
  const maxCols = 26;
  const glyphs = ['=', '-', ':', '~', '*', '+', '#', '@'];
  for (let si = 0; si < 3; si++) {
    for (let r = 0; r < rows; r++) {
      const v = (r / (rows - 1)) * 2 - 1; // -1..1
      // Pointed almond/eye-leaf profile matching the video
      const profile = Math.max(0, Math.cos((v * Math.PI) / 2));
      const radius = Math.pow(profile, 0.78);
      const count = Math.max(3, Math.round(maxCols * radius));
      for (let c = 0; c < count; c++) {
        const u = count === 1 ? 0 : (c / (count - 1)) * 2 - 1;
        const shellX = u * radius;
        const shellY = v;
        const thickness = Math.sqrt(Math.max(0, 1 - u * u)) * radius * 0.42;
        const gIdx = Math.min(glyphs.length - 1, Math.floor((1 - Math.abs(v) * 0.72) * glyphs.length));
        // Front shell
        pts.push({
          spindleIdx: si,
          u,
          v,
          x: shellX,
          y: shellY * 0.56,
          z: thickness,
          char: r % 2 === 0 ? glyphs[gIdx] : '=',
          lum: 0.72 + 0.28 * profile,
        });
        // Back shell for volumetric 3D flip
        if (Math.abs(u) < 0.85 && c % 2 === 0) {
          pts.push({
            spindleIdx: si,
            u,
            v,
            x: shellX,
            y: shellY * 0.56,
            z: -thickness,
            char: '-',
            lum: 0.42 + 0.22 * profile,
          });
        }
      }
    }
  }
  return pts;
}

const SPINDLE_POINTS = buildSpindlePoints();

/**
 * Samples Riya's straight-on real photo (/assets/aistudio/10_857abc13.png), rotates it level,
 * balances left-right ambient room shadow, sharpens brow/lash/iris/catchlight clarity,
 * and builds a crisp high-density monochrome ASCII eye grid + cached resting canvas.
 */
function buildEyeAsciiData(img: HTMLImageElement, cols = 152, rows = 54, scale = 1): EyeAsciiData {
  const CW = Math.round(ASCII_CANVAS.w * scale);
  const CH = Math.round(ASCII_CANVAS.h * scale);
  const srcW = img.naturalWidth || 438;
  const srcH = img.naturalHeight || 532;

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) throw new Error('Could not initialize 2D context');
  sCtx.drawImage(img, 0, 0, srcW, srcH);
  const srcData = sCtx.getImageData(0, 0, srcW, srcH).data;

  const sampleLum = (sx: number, sy: number): number => {
    const cx = clamp(sx, 0, srcW - 1.001);
    const cy = clamp(sy, 0, srcH - 1.001);
    const x0 = Math.floor(cx);
    const y0 = Math.floor(cy);
    const fx = cx - x0;
    const fy = cy - y0;
    const lumAt = (xx: number, yy: number) => {
      const i = (yy * srcW + xx) * 4;
      return (0.299 * srcData[i] + 0.587 * srcData[i + 1] + 0.114 * srcData[i + 2]) / 255;
    };
    return (
      (lumAt(x0, y0) * (1 - fx) + lumAt(x0 + 1, y0) * fx) * (1 - fy) +
      (lumAt(x0, y0 + 1) * (1 - fx) + lumAt(x0 + 1, y0 + 1) * fx) * fy
    );
  };

  // Sample leveled luminance grid matching Riya's real eyes & eyebrows
  const cosA = Math.cos(EYE_GEOMETRY.tiltRad);
  const sinA = Math.sin(EYE_GEOMETRY.tiltRad);
  const rawGrid = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    const vy = (r / (rows - 1) - 0.5) * EYE_GEOMETRY.spanY;
    for (let c = 0; c < cols; c++) {
      const vx = (c / (cols - 1) - 0.5) * EYE_GEOMETRY.spanX;
      const sx = EYE_GEOMETRY.cx + vx * cosA - vy * sinA;
      const sy = EYE_GEOMETRY.cy + vx * sinA + vy * cosA;
      rawGrid[r * cols + c] = sampleLum(sx, sy);
    }
  }

  // Balance left vs right side lighting so both eyes glow evenly while keeping 100% real anatomy
  let leftSum = 0;
  let leftCnt = 0;
  let rightSum = 0;
  let rightCnt = 0;
  const third = Math.floor(cols / 3);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < third; c++) {
      leftSum += rawGrid[r * cols + c];
      leftCnt++;
    }
    for (let c = cols - third; c < cols; c++) {
      rightSum += rawGrid[r * cols + c];
      rightCnt++;
    }
  }
  const leftMean = leftSum / Math.max(1, leftCnt);
  const rightMean = rightSum / Math.max(1, rightCnt);
  const targetMean = 0.5 * (leftMean + rightMean);

  // Subtle unsharp detail boost so eyebrow hairs, eyelashes, iris edges & catchlights stay razor crisp
  const balanced = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const vxNorm = c / (cols - 1);
      const localBase = leftMean + (rightMean - leftMean) * vxNorm;
      balanced[r * cols + c] = rawGrid[r * cols + c] + (targetMean - localBase) * 0.68;
    }
  }

  const sharpened = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const center = balanced[r * cols + c];
      let neighborSum = 0;
      let cnt = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = clamp(r + dr, 0, rows - 1);
          const nc = clamp(c + dc, 0, cols - 1);
          neighborSum += balanced[nr * cols + nc];
          cnt++;
        }
      }
      const blur = neighborSum / cnt;
      sharpened[r * cols + c] = center + (center - blur) * 1.12;
    }
  }

  // Percentile contrast stretch for dramatic pitch-black terminal ASCII pop
  const sorted = Array.from(sharpened).sort((a, b) => a - b);
  const pLow = sorted[Math.floor(sorted.length * 0.04)];
  const pHigh = sorted[Math.floor(sorted.length * 0.96)];
  const span = Math.max(0.15, pHigh - pLow * 0.88);

  // Layout grid filling horizontal widescreen cleanly with breathing terminal framing
  const gridW = CW * 0.86;
  const gridH = CH * 0.64;
  const cellW = gridW / cols;
  const cellH = gridH / rows;
  const gridLeft = (CW - gridW) / 2;
  const gridTop = (CH - gridH) / 2;
  const fontSize = Math.min(cellH * 0.98, cellW * 1.66);

  const rng = makeRng(202701);
  const cells: AsciiCell[] = [];

  for (let r = 0; r < rows; r++) {
    const vyNorm = r / (rows - 1);
    // Clean feathered top/bottom edges matching the reference video's horizontal window strip
    const edgeY = 1 - smoothstep(0.35, 0.5, Math.abs(vyNorm - 0.5));
    for (let c = 0; c < cols; c++) {
      const vxNorm = c / (cols - 1);
      const edgeX = 1 - smoothstep(0.39, 0.5, Math.abs(vxNorm - 0.5));
      const edgeMask = Math.pow(clamp(edgeX, 0, 1), 1.15) * Math.pow(clamp(edgeY, 0, 1), 1.25);

      const val = clamp((sharpened[r * cols + c] - pLow * 0.92) / span, 0, 1);
      // Gentle S-curve deepens pupils/lashes/brows while keeping forehead/cheeks softly luminous
      const sCurve = val * val * (3 - 2 * val);
      let lum = clamp(0.26 * val + 0.74 * sCurve, 0, 1);

      // Enhance subtle white catchlights inside both irises so her gaze feels unmistakably alive!
      const dLeft = Math.hypot((vxNorm - EYE_GEOMETRY.leftIrisNorm.x) / 0.11, (vyNorm - EYE_GEOMETRY.leftIrisNorm.y) / 0.16);
      const dRight = Math.hypot((vxNorm - EYE_GEOMETRY.rightIrisNorm.x) / 0.11, (vyNorm - EYE_GEOMETRY.rightIrisNorm.y) / 0.16);
      if ((dLeft < 1 || dRight < 1) && val > 0.52) {
        lum = clamp(lum * 1.24 + 0.08, 0, 1);
      }

      const finalLum = clamp(lum * edgeMask, 0, 1);
      const charIdx = clamp(Math.floor(finalLum * (ASCII_RAMP.length - 1)), 0, ASCII_RAMP.length - 1);
      const targetX = gridLeft + (c + 0.5) * cellW;
      const targetY = gridTop + (r + 0.5) * cellH;

      // Swirling scattered start positions across the full frame (Phase 3 -> Phase 4)
      const angle = rng() * Math.PI * 2;
      const dist = (0.08 + rng() * 0.62) * Math.max(CW, CH) * 0.5;
      const scatterX = CW * 0.5 + Math.cos(angle) * dist * 1.12;
      const scatterY = CH * 0.5 + Math.sin(angle) * dist * 0.64;

      // Crisp left-to-right magnetic lock-in wave (matching 00:17-00:20 of the reference video!)
      const revealThreshold = clamp(vxNorm * 0.84 + (rng() - 0.5) * 0.13 + Math.abs(vyNorm - 0.5) * 0.06, 0, 0.99);

      cells.push({
        col: c,
        row: r,
        targetX,
        targetY,
        scatterX,
        scatterY,
        scatterVx: (rng() - 0.5) * CW * 0.16,
        scatterVy: (rng() - 0.5) * CH * 0.16,
        char: ASCII_RAMP[charIdx],
        lum: finalLum,
        edgeMask,
        phaseOffset: rng() * Math.PI * 2,
        revealThreshold,
        spinFreq: 0.7 + rng() * 1.4,
        shimmerSeed: rng(),
      });
    }
  }

  // Pre-render ultra-crisp resting canvas (used at rest, card thumbnail, & lossless 4K PNG download)
  const restingCanvas = document.createElement('canvas');
  restingCanvas.width = CW;
  restingCanvas.height = CH;
  const rCtx = restingCanvas.getContext('2d')!;
  rCtx.fillStyle = '#030406';
  rCtx.fillRect(0, 0, CW, CH);

  // Subtle horizontal CRT scanline strips just like the glowing monitor in the video
  rCtx.fillStyle = 'rgba(255, 255, 255, 0.018)';
  for (let r = 0; r < rows; r++) {
    const sy = gridTop + r * cellH;
    rCtx.fillRect(gridLeft, sy, gridW, Math.max(1, cellH * 0.18));
  }

  rCtx.font = `600 ${fontSize}px "JetBrains Mono", "Fira Code", "Cascadia Mono", Consolas, ui-monospace, SFMono-Regular, monospace`;
  rCtx.textAlign = 'center';
  rCtx.textBaseline = 'middle';

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    if (cell.lum < 0.03 || cell.char === ' ') continue;
    const tone = Math.round(clamp(78 + cell.lum * 177, 0, 255));
    const alpha = clamp(0.24 + cell.lum * 0.76, 0, 1);
    rCtx.fillStyle = `rgba(${tone}, ${Math.min(255, tone + 2)}, ${Math.min(255, tone + 8)}, ${alpha})`;
    rCtx.fillText(cell.char, cell.targetX, cell.targetY);
  }

  // Pre-render subtle silver-white phosphor glow bloom
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = Math.round(CW / 4);
  glowCanvas.height = Math.round(CH / 4);
  const gCtx = glowCanvas.getContext('2d')!;
  gCtx.filter = `blur(${Math.round(4.5 * Math.min(scale, 1.5))}px) brightness(1.18)`;
  gCtx.drawImage(restingCanvas, 0, 0, glowCanvas.width, glowCanvas.height);
  gCtx.filter = 'none';

  return { cols, rows, cellW, cellH, fontSize, gridLeft, gridTop, gridW, gridH, cells, restingCanvas, glowCanvas };
}

/** Downloads a razor-sharp 4K (3840×2160) lossless PNG of Riya's ASCII eyes. */
function downloadUltraHdAsciiEyes(img: HTMLImageElement | null, fallback: EyeAsciiData | null, onDone: () => void) {
  window.setTimeout(() => {
    try {
      let data = fallback;
      let isTemp = false;
      if (img) {
        try {
          data = buildEyeAsciiData(img, 152, 54, 1.72); // ~3852 × 2167 crisp vector-rendered glyphs!
          isTemp = true;
        } catch {
          data = fallback;
        }
      }
      if (!data) {
        onDone();
        return;
      }

      const out = document.createElement('canvas');
      out.width = data.restingCanvas.width;
      out.height = data.restingCanvas.height;
      const ctx = out.getContext('2d');
      if (!ctx) {
        onDone();
        return;
      }
      ctx.fillStyle = '#030406';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.24;
      ctx.drawImage(data.glowCanvas, 0, 0, out.width, out.height);
      ctx.restore();
      ctx.drawImage(data.restingCanvas, 0, 0);

      const trigger = (url: string, revoke: boolean) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = 'riya-ascii-eyes-4k.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (revoke) setTimeout(() => URL.revokeObjectURL(url), 2500);
        if (isTemp && data) {
          data.restingCanvas.width = 0;
          data.restingCanvas.height = 0;
          data.glowCanvas.width = 0;
          data.glowCanvas.height = 0;
        }
        onDone();
      };

      if (out.toBlob) {
        out.toBlob((blob) => {
          if (blob) trigger(URL.createObjectURL(blob), true);
          else trigger(out.toDataURL('image/png'), false);
        }, 'image/png');
      } else {
        trigger(out.toDataURL('image/png'), false);
      }
    } catch {
      onDone();
    }
  }, 24);
}

interface ModalProps {
  onClose: () => void;
}

/**
 * Fullscreen horizontal-first animated ASCII eyes experience matching the exact video:
 * 1) Terminal boot stream -> 2) 3 spinning 3D ASCII spindles -> 3) Particle scatter vortex
 * -> 4) Magnetic left-to-right sweep reveal -> 5) Crystal-clear living Riya ASCII eyes.
 * Automatically opens in horizontal landscape mode on phones!
 */
export const RiyaAsciiEyesModal: React.FC<ModalProps> = ({ onClose }) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dataRef = useRef<EyeAsciiData | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const [ready, setReady] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [zoomDisplay, setZoomDisplay] = useState(100);
  // Automatically start rotated horizontally on portrait phones so the eyes open wide & crystal-clear!
  const [isRotatedFallback, setIsRotatedFallback] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

  const animStartRef = useRef<number>(0);
  const camRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });
  const targetCamRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });
  const stageSizeRef = useRef({ w: 800, h: 450 });
  const tapMetaRef = useRef({ x: 0, y: 0, time: 0, moved: false });
  const pointerRef = useRef({ active: false, sx: 0, sy: 0 });

  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startOffX: 0,
    startOffY: 0,
    pinching: false,
    pinchDist: 1,
    pinchScale: 1,
  });

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => setControlsVisible(false), 4200);
  }, []);

  const revealControlsBriefly = useCallback(() => {
    setControlsVisible(true);
    scheduleHideControls();
  }, [scheduleHideControls]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  // Automatically enter native horizontal fullscreen when possible; seamlessly keep CSS 90°-rotated fallback on portrait phones
  const enterHorizontalFullscreen = useCallback(async () => {
    const outer = outerRef.current;
    try {
      if (outer && outer.requestFullscreen && !document.fullscreenElement) {
        await outer.requestFullscreen();
      }
      const orient = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      if (orient?.lock) {
        await orient.lock('landscape');
        setIsRotatedFallback(false);
        return;
      }
    } catch {
      // iOS Safari / desktop browsers without orientation.lock use seamless CSS landscape rotation below
    }
    setIsRotatedFallback(window.innerWidth < window.innerHeight);
  }, []);

  const exitHorizontalFullscreen = useCallback(async () => {
    setIsRotatedFallback(false);
    try {
      const orient = screen.orientation as ScreenOrientation & { unlock?: () => void };
      orient?.unlock?.();
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore
    }
  }, []);

  const toggleOrientation = useCallback(() => {
    revealControlsBriefly();
    if (isRotatedFallback || isNativeFullscreen) {
      void exitHorizontalFullscreen();
    } else {
      void enterHorizontalFullscreen();
    }
  }, [isRotatedFallback, isNativeFullscreen, revealControlsBriefly, enterHorizontalFullscreen, exitHorizontalFullscreen]);

  const handleClose = useCallback(() => {
    setIsRotatedFallback(false);
    try {
      const orient = screen.orientation as ScreenOrientation & { unlock?: () => void };
      orient?.unlock?.();
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore
    }
    onClose();
  }, [onClose]);

  useEffect(() => {
    // Auto-engage horizontal fullscreen immediately on open
    void enterHorizontalFullscreen();

    const onFsChange = () => setIsNativeFullscreen(Boolean(document.fullscreenElement));
    const onResize = () => {
      // If user physically turns their phone sideways, drop CSS rotation automatically so it doesn't double-rotate!
      if (window.innerWidth > window.innerHeight) {
        setIsRotatedFallback(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [enterHorizontalFullscreen, handleClose]);

  // Lock background page scroll while true fullscreen modal is open
  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  // Load Riya's photo and build the crisp ASCII eyes dataset
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = RIYA_PORTRAIT_SOURCE;
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      try {
        dataRef.current = buildEyeAsciiData(img, 152, 54, 1);
        animStartRef.current = performance.now();
        setReady(true);
      } catch {
        // Ignore
      }
    };
    return () => {
      cancelled = true;
    };
  }, []);

  const clientToStage = useCallback(
    (clientX: number, clientY: number) => {
      const stage = stageRef.current;
      if (!stage) return { x: 0, y: 0, w: 1, h: 1 };
      const rect = stage.getBoundingClientRect();
      if (isRotatedFallback) {
        return {
          x: clientY - rect.top,
          y: rect.right - clientX,
          w: stage.offsetWidth || rect.height || 1,
          h: stage.offsetHeight || rect.width || 1,
        };
      }
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
        w: rect.width || 1,
        h: rect.height || 1,
      };
    },
    [isRotatedFallback]
  );

  const clampOffsets = useCallback((scale: number, ox: number, oy: number) => {
    const { w, h } = stageSizeRef.current;
    const maxPanX = Math.max(w * 0.25, w * (scale - 0.85) * 0.65);
    const maxPanY = Math.max(h * 0.25, h * (scale - 0.85) * 0.65);
    return { x: clamp(ox, -maxPanX, maxPanX), y: clamp(oy, -maxPanY, maxPanY) };
  }, []);

  const applyZoom = useCallback(
    (factor: number, pivotX?: number, pivotY?: number) => {
      revealControlsBriefly();
      const { w, h } = stageSizeRef.current;
      const oldScale = targetCamRef.current.scale;
      const newScale = clamp(oldScale * factor, 0.9, 7.5);
      const ratio = newScale / oldScale;
      const px = (pivotX ?? w / 2) - w / 2;
      const py = (pivotY ?? h / 2) - h / 2;
      const c = clampOffsets(
        newScale,
        px - (px - targetCamRef.current.offsetX) * ratio,
        py - (py - targetCamRef.current.offsetY) * ratio
      );
      targetCamRef.current = { scale: newScale, offsetX: c.x, offsetY: c.y };
      setZoomDisplay(Math.round(newScale * 100));
    },
    [clampOffsets, revealControlsBriefly]
  );

  const handleResetView = useCallback(() => {
    revealControlsBriefly();
    targetCamRef.current = { scale: 1, offsetX: 0, offsetY: 0 };
    setZoomDisplay(100);
  }, [revealControlsBriefly]);

  const handleReplay = useCallback(() => {
    setControlsVisible(false);
    targetCamRef.current = { scale: 1, offsetX: 0, offsetY: 0 };
    camRef.current = { scale: 1, offsetX: 0, offsetY: 0 };
    setZoomDisplay(100);
    animStartRef.current = performance.now();
  }, []);

  const handleDownload = useCallback(() => {
    if (downloading) return;
    setDownloading(true);
    revealControlsBriefly();
    downloadUltraHdAsciiEyes(imgRef.current, dataRef.current, () => setDownloading(false));
  }, [downloading, revealControlsBriefly]);

  // Main 60fps animation engine reproducing the exact video choreography
  useEffect(() => {
    if (!ready) return;
    let rafId = 0;

    const renderFrame = (now: number) => {
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      const data = dataRef.current;
      if (!canvas || !stage || !data) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const cssW = stage.offsetWidth || 800;
      const cssH = stage.offsetHeight || 450;
      stageSizeRef.current = { w: cssW, h: cssH };
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bufW = Math.round(cssW * dpr);
      const bufH = Math.round(cssH * dpr);
      if (canvas.width !== bufW || canvas.height !== bufH) {
        canvas.width = bufW;
        canvas.height = bufH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Smooth camera interpolation
      camRef.current.scale += (targetCamRef.current.scale - camRef.current.scale) * 0.16;
      camRef.current.offsetX += (targetCamRef.current.offsetX - camRef.current.offsetX) * 0.16;
      camRef.current.offsetY += (targetCamRef.current.offsetY - camRef.current.offsetY) * 0.16;

      // Pure pitch-black Python terminal canvas
      ctx.fillStyle = '#030406';
      ctx.fillRect(0, 0, cssW, cssH);

      // Faint CRT phosphor scanlines across the whole terminal viewport
      ctx.fillStyle = 'rgba(255, 255, 255, 0.015)';
      for (let sy = 0; sy < cssH; sy += 4) {
        ctx.fillRect(0, sy, cssW, 1);
      }

      const { scale, offsetX, offsetY } = camRef.current;
      // Fit horizontal ASCII eyes cleanly with maximum width clarity
      const baseScale = Math.min(cssW / ASCII_CANVAS.w, cssH / ASCII_CANVAS.h) * 1.04;
      const effScale = baseScale * scale;
      const drawW = ASCII_CANVAS.w * effScale;
      const drawH = ASCII_CANVAS.h * effScale;
      const drawX = cssW / 2 + offsetX - drawW / 2;
      const drawY = cssH / 2 + offsetY - drawH / 2;

      const elapsed = Math.max(0, now - animStartRef.current);
      const tSec = now * 0.001;

      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.scale(effScale, effScale);

      const CW = ASCII_CANVAS.w;
      const CH = ASCII_CANVAS.h;

      if (elapsed < PHASE_BOOT_END) {
        // PHASE 1: Rapid terminal stdout burst lines sweeping in (video 00:08-00:09)
        const p = elapsed / PHASE_BOOT_END;
        ctx.font = '600 18px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lineCount = 34;
        for (let i = 0; i < lineCount; i++) {
          const frac = i / (lineCount - 1);
          const y = CH * (0.14 + frac * 0.72);
          const wave = Math.sin(p * Math.PI * 1.8 - Math.abs(frac - 0.5) * 4);
          const len = Math.max(0, (easeOutCubic(p) * 320 + wave * 90) * (1 - smoothstep(0.75, 1.0, p) * 0.35));
          const chars = Math.floor(len / 13);
          if (chars < 2) continue;
          const glyphStr = i % 3 === 0 ? '='.repeat(chars) : i % 2 === 0 ? '-'.repeat(chars) : ':'.repeat(chars);
          const alpha = clamp(0.18 + 0.72 * (1 - Math.abs(frac - 0.5) * 1.65) * easeOutCubic(p), 0, 0.92);
          ctx.fillStyle = `rgba(244, 248, 255, ${alpha})`;
          ctx.fillText(glyphStr, CW * 0.5 + (i % 2 === 0 ? -1 : 1) * (1 - p) * 260, y);
        }
      } else if (elapsed < PHASE_SPINDLES_END) {
        // PHASE 2: Three spinning 3D ASCII leaf/eye ellipsoids in triangle formation (video 00:10-00:13)
        const p = (elapsed - PHASE_BOOT_END) / (PHASE_SPINDLES_END - PHASE_BOOT_END);
        const fadeIn = smoothstep(0, 0.16, p);
        const expandOut = smoothstep(0.78, 1.0, p);

        const anchors = [
          { x: CW * 0.33, y: CH * 0.35, tilt: -0.52, rx: 280, ry: 220, speed: 1.9, phase: 0.2 },
          { x: CW * 0.67, y: CH * 0.37, tilt: 0.54, rx: 280, ry: 220, speed: -1.75, phase: 1.6 },
          { x: CW * 0.49, y: CH * 0.68, tilt: 0.08, rx: 310, ry: 175, speed: 2.15, phase: 3.1 },
        ];

        ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const rotTime = p * 5.2;
        for (let i = 0; i < SPINDLE_POINTS.length; i++) {
          const sp = SPINDLE_POINTS[i];
          const a = anchors[sp.spindleIdx];
          const yaw = rotTime * a.speed + a.phase;
          const pitch = Math.sin(rotTime * 1.15 + a.phase) * 0.42;

          // 3D rotation (yaw around Y, pitch around X, tilt around Z)
          const cosY = Math.cos(yaw);
          const sinY = Math.sin(yaw);
          const x1 = sp.x * cosY + sp.z * sinY;
          const z1 = -sp.x * sinY + sp.z * cosY;

          const cosP = Math.cos(pitch);
          const sinP = Math.sin(pitch);
          const y2 = sp.y * cosP - z1 * sinP;
          const z2 = sp.y * sinP + z1 * cosP;

          const cosT = Math.cos(a.tilt);
          const sinT = Math.sin(a.tilt);
          const xr = x1 * cosT - y2 * sinT;
          const yr = x1 * sinT + y2 * cosT;

          const persp = 1 / (1 - z2 * 0.26);
          const burst = 1 + expandOut * 0.45;
          const px = a.x + xr * a.rx * persp * burst;
          const py = a.y + yr * a.ry * persp * burst;
          const depthAlpha = clamp(0.28 + (z2 + 0.5) * 0.72, 0.16, 1) * fadeIn * sp.lum;

          ctx.fillStyle = `rgba(246, 250, 255, ${depthAlpha})`;
          ctx.fillText(sp.char, px, py);
        }
      } else if (elapsed < PHASE_SCATTER_END) {
        // PHASE 3: Explosive swirling dissolve into thousands of drifting ASCII particles (video 00:14-00:16)
        const p = (elapsed - PHASE_SPINDLES_END) / (PHASE_SCATTER_END - PHASE_SPINDLES_END);
        const ease = easeOutCubic(p);

        const anchors = [
          { x: CW * 0.33, y: CH * 0.35 },
          { x: CW * 0.67, y: CH * 0.37 },
          { x: CW * 0.49, y: CH * 0.68 },
        ];

        ctx.font = '600 17px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const step = 3; // super smooth 60fps mobile swarm (~2,700 crisp flying glyphs!)
        for (let i = 0; i < data.cells.length; i += step) {
          const cell = data.cells[i];
          const src = anchors[i % 3];
          const swirlAngle = ease * Math.PI * (cell.shimmerSeed > 0.5 ? 1.15 : -1.15);
          const dx = cell.scatterX - src.x;
          const dy = cell.scatterY - src.y;
          const rx = src.x + (dx * Math.cos(swirlAngle) - dy * Math.sin(swirlAngle)) * ease;
          const ry = src.y + (dx * Math.sin(swirlAngle) + dy * Math.cos(swirlAngle)) * ease;
          const driftX = Math.sin(tSec * cell.spinFreq + cell.phaseOffset) * 34 * p;
          const driftY = Math.cos(tSec * cell.spinFreq * 0.9 + cell.phaseOffset) * 26 * p;

          const glyph = SWIRL_GLYPHS[(Math.floor(tSec * 8 + i) % SWIRL_GLYPHS.length)];
          const alpha = clamp(0.18 + 0.72 * cell.shimmerSeed, 0.14, 0.92);
          ctx.fillStyle = `rgba(242, 247, 255, ${alpha})`;
          ctx.fillText(glyph, rx + driftX, ry + driftY);
        }
      } else if (elapsed < PHASE_REVEAL_END) {
        // PHASE 4: Magnetic LEFT-TO-RIGHT sweep assembling Riya's EXACT ASCII eyes (video 00:17-00:20)
        const p = (elapsed - PHASE_SCATTER_END) / (PHASE_REVEAL_END - PHASE_SCATTER_END);
        const sweepFront = p * 1.18; // sweeps 0 -> 1.18 across left-to-right width

        // Subtle settled phosphor glow behind locked-in left region
        if (sweepFront > 0.08) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, CW * clamp(sweepFront - 0.14, 0, 1), CH);
          ctx.clip();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = 0.22;
          ctx.drawImage(data.glowCanvas, 0, 0, CW, CH);
          ctx.restore();
        }

        // Faint horizontal CRT guide lines behind revealed region
        ctx.fillStyle = 'rgba(255, 255, 255, 0.016)';
        const revealPxW = data.gridW * clamp(sweepFront, 0, 1);
        for (let r = 0; r < data.rows; r++) {
          ctx.fillRect(data.gridLeft, data.gridTop + r * data.cellH, revealPxW, Math.max(1, data.cellH * 0.18));
        }

        ctx.font = `600 ${data.fontSize}px "JetBrains Mono", "Fira Code", Consolas, ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (let i = 0; i < data.cells.length; i++) {
          const cell = data.cells[i];
          const localProgress = clamp((sweepFront - cell.revealThreshold) / 0.24, 0, 1);

          if (localProgress >= 1) {
            // Crisp locked-in pixel of Riya's real eyes!
            if (cell.lum < 0.03 || cell.char === ' ') continue;
            const tone = Math.round(clamp(78 + cell.lum * 177, 0, 255));
            const alpha = clamp(0.24 + cell.lum * 0.76, 0, 1);
            ctx.fillStyle = `rgba(${tone}, ${Math.min(255, tone + 2)}, ${Math.min(255, tone + 8)}, ${alpha})`;
            ctx.fillText(cell.char, cell.targetX, cell.targetY);
          } else if (localProgress > 0) {
            // Magnetically snapping in along the iconic leading frontier!
            const pull = easeInOutCubic(localProgress);
            const driftX = (1 - pull) * (cell.scatterX - cell.targetX) * 0.65;
            const driftY = (1 - pull) * (cell.scatterY - cell.targetY) * 0.55;
            const px = cell.targetX + driftX;
            const py = cell.targetY + driftY;
            const flash = Math.sin(localProgress * Math.PI);
            const glyph = localProgress > 0.68 ? cell.char : SWIRL_GLYPHS[(Math.floor(tSec * 12 + i) % SWIRL_GLYPHS.length)];
            if (localProgress > 0.68 && cell.lum < 0.03) continue;
            const alpha = clamp(0.32 + flash * 0.62 + cell.lum * 0.35, 0.2, 1);
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.fillText(glyph, px, py);
          } else if (i % 3 === 0) {
            // Swirling chaotic particles ahead of the frontier (right side!)
            const dx = Math.sin(tSec * cell.spinFreq + cell.phaseOffset) * 32;
            const dy = Math.cos(tSec * cell.spinFreq * 0.8 + cell.phaseOffset) * 24;
            const glyph = SWIRL_GLYPHS[(Math.floor(tSec * 10 + i) % SWIRL_GLYPHS.length)];
            ctx.fillStyle = `rgba(225, 232, 245, ${0.24 + cell.shimmerSeed * 0.45})`;
            ctx.fillText(glyph, cell.scatterX + dx, cell.scatterY + dy);
          }
        }
      } else {
        // PHASE 5: Living razor-sharp ASCII eyes & eyebrows at rest (video 00:21-00:28)
        const breath = 0.22 + 0.045 * Math.sin(tSec * 1.15);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = breath;
        ctx.drawImage(data.glowCanvas, 0, 0, CW, CH);
        ctx.restore();

        ctx.drawImage(data.restingCanvas, 0, 0, CW, CH);

        // Subtle sweeping vertical CRT phosphor band (very gentle so eyes stay 100% razor sharp)
        const scanY = ((tSec * 0.14) % 1.3 - 0.15) * CH;
        const scanGrad = ctx.createLinearGradient(0, scanY - 68, 0, scanY + 68);
        scanGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        scanGrad.addColorStop(0.5, 'rgba(240, 246, 255, 0.06)');
        scanGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = scanGrad;
        ctx.fillRect(0, scanY - 68, CW, 136);

        // Delicate living shimmer catchlight glow on both real pupils (matches 10_857abc13 geometry!)
        const eyeSparkle = 0.08 + 0.055 * Math.sin(tSec * 2.1);
        for (const iris of [EYE_GEOMETRY.leftIrisNorm, EYE_GEOMETRY.rightIrisNorm]) {
          const ix = data.gridLeft + iris.x * data.gridW;
          const iy = data.gridTop + (iris.y - 0.04) * data.gridH;
          const rad = data.gridW * 0.055;
          const sg = ctx.createRadialGradient(ix, iy, 0, ix, iy, rad);
          sg.addColorStop(0, `rgba(255, 255, 255, ${eyeSparkle})`);
          sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(ix, iy, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Ultra-subtle outer edge character pulse so it feels alive like live Python terminal art
        ctx.font = `600 ${data.fontSize}px "JetBrains Mono", Consolas, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tick = Math.floor(tSec * 7);
        for (let k = 0; k < 18; k++) {
          const idx = Math.floor(((tick * 73 + k * 499) % data.cells.length));
          const cell = data.cells[idx];
          if (cell.lum < 0.08 || cell.edgeMask > 0.72) continue;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.fillText(SWIRL_GLYPHS[(tick + k) % SWIRL_GLYPHS.length], cell.targetX, cell.targetY);
        }
      }

      ctx.restore();

      // Subtle interactive phosphor cursor glow on hover/touch
      if (pointerRef.current.active && elapsed >= PHASE_REVEAL_END) {
        const px = pointerRef.current.sx;
        const py = pointerRef.current.sy;
        const hg = ctx.createRadialGradient(px, py, 0, px, py, 72);
        hg.addColorStop(0, 'rgba(255, 255, 255, 0.085)');
        hg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(px, py, 72, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [ready]);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      const { x, y } = clientToStage(e.clientX, e.clientY);
      applyZoom(e.deltaY < 0 ? 1.18 : 1 / 1.18, x, y);
    },
    [clientToStage, applyZoom]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const { x, y } = clientToStage(e.clientX, e.clientY);
      tapMetaRef.current = { x, y, time: performance.now(), moved: false };
      dragRef.current = {
        active: true,
        startX: x,
        startY: y,
        startOffX: targetCamRef.current.offsetX,
        startOffY: targetCamRef.current.offsetY,
        pinching: false,
        pinchDist: 1,
        pinchScale: targetCamRef.current.scale,
      };
    },
    [clientToStage]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const { x, y } = clientToStage(e.clientX, e.clientY);
      pointerRef.current = { active: true, sx: x, sy: y };
      if (dragRef.current.active) {
        const dx = x - dragRef.current.startX;
        const dy = y - dragRef.current.startY;
        if (Math.hypot(dx, dy) > 6) tapMetaRef.current.moved = true;
        const c = clampOffsets(
          targetCamRef.current.scale,
          dragRef.current.startOffX + dx,
          dragRef.current.startOffY + dy
        );
        targetCamRef.current.offsetX = c.x;
        targetCamRef.current.offsetY = c.y;
      }
    },
    [clientToStage, clampOffsets]
  );

  const handleMouseUp = useCallback(() => {
    dragRef.current.active = false;
    if (!tapMetaRef.current.moved && performance.now() - tapMetaRef.current.time < 320) {
      setControlsVisible((v) => {
        if (!v) scheduleHideControls();
        return !v;
      });
    }
  }, [scheduleHideControls]);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (e.touches.length === 2) {
        tapMetaRef.current.moved = true;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        dragRef.current = {
          active: false,
          startX: 0,
          startY: 0,
          startOffX: targetCamRef.current.offsetX,
          startOffY: targetCamRef.current.offsetY,
          pinching: true,
          pinchDist: Math.hypot(dx, dy) || 1,
          pinchScale: targetCamRef.current.scale,
        };
      } else if (e.touches.length === 1) {
        const t = e.touches[0];
        const { x, y } = clientToStage(t.clientX, t.clientY);
        tapMetaRef.current = { x, y, time: performance.now(), moved: false };
        pointerRef.current = { active: true, sx: x, sy: y };
        dragRef.current = {
          active: true,
          startX: x,
          startY: y,
          startOffX: targetCamRef.current.offsetX,
          startOffY: targetCamRef.current.offsetY,
          pinching: false,
          pinchDist: 1,
          pinchScale: targetCamRef.current.scale,
        };
      }
    },
    [clientToStage]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (e.touches.length === 2 && dragRef.current.pinching) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy) || 1;
        const newScale = clamp(dragRef.current.pinchScale * (dist / dragRef.current.pinchDist), 0.9, 7.5);
        const c = clampOffsets(newScale, targetCamRef.current.offsetX, targetCamRef.current.offsetY);
        targetCamRef.current = { scale: newScale, offsetX: c.x, offsetY: c.y };
        setZoomDisplay(Math.round(newScale * 100));
      } else if (e.touches.length === 1 && dragRef.current.active) {
        const t = e.touches[0];
        const { x, y } = clientToStage(t.clientX, t.clientY);
        pointerRef.current = { active: true, sx: x, sy: y };
        if (Math.hypot(x - tapMetaRef.current.x, y - tapMetaRef.current.y) > 8) {
          tapMetaRef.current.moved = true;
        }
        if (targetCamRef.current.scale > 1.05) {
          const c = clampOffsets(
            targetCamRef.current.scale,
            dragRef.current.startOffX + (x - dragRef.current.startX),
            dragRef.current.startOffY + (y - dragRef.current.startY)
          );
          targetCamRef.current.offsetX = c.x;
          targetCamRef.current.offsetY = c.y;
        }
      }
    },
    [clientToStage, clampOffsets]
  );

  const handleTouchEnd = useCallback(() => {
    dragRef.current.active = false;
    dragRef.current.pinching = false;
    pointerRef.current.active = false;
    if (!tapMetaRef.current.moved && performance.now() - tapMetaRef.current.time < 320) {
      setControlsVisible((v) => {
        if (!v) scheduleHideControls();
        return !v;
      });
    }
  }, [scheduleHideControls]);

  const outerContainerStyle: React.CSSProperties = useMemo(() => {
    if (isRotatedFallback) {
      return {
        position: 'fixed',
        top: '50%',
        left: '50%',
        width: '100dvh',
        height: '100dvw',
        transform: 'translate(-50%, -50%) rotate(90deg)',
        zIndex: 99999,
      };
    }
    return {
      position: 'fixed',
      inset: 0,
      width: '100vw',
      height: '100dvh',
      zIndex: 99999,
    };
  }, [isRotatedFallback]);

  const isHorizontal = isRotatedFallback || isNativeFullscreen;

  const modalNode = (
    <div
      ref={outerRef}
      style={outerContainerStyle}
      className="bg-[#030406] select-none overflow-hidden"
    >
      <div
        ref={stageRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          dragRef.current.active = false;
          pointerRef.current.active = false;
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="w-full h-full touch-none cursor-crosshair overflow-hidden"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#030406]">
            <div className="w-8 h-8 rounded-full border-2 border-white/25 border-t-white animate-spin" />
          </div>
        )}
      </div>

      {/* Always-visible top-right Replay circle + crisp White X close button */}
      <div
        className="absolute z-50 flex items-center gap-2.5"
        style={{
          top: 'max(14px, env(safe-area-inset-top))',
          right: 'max(14px, env(safe-area-inset-right))',
        }}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleReplay}
          className="w-10 h-10 rounded-full bg-black/65 hover:bg-black/90 border border-white/70 text-white flex items-center justify-center shadow-[0_4px_16px_rgba(0,0,0,0.65)] transition-colors"
          aria-label="Replay animation"
          title="Replay"
        >
          <RotateCcw className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={handleClose}
          className="w-10 h-10 rounded-full bg-black/65 hover:bg-white border-2 border-white text-white hover:text-black flex items-center justify-center shadow-[0_4px_16px_rgba(0,0,0,0.65)] transition-colors"
          aria-label="Close and return to folder"
          title="Close"
        >
          <X className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
        </button>
      </div>

      {/* Tap-to-Reveal extra tools (Download & Rotate) in top-left corner */}
      <div
        className={`absolute z-30 flex items-center gap-2 transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        style={{
          top: 'max(14px, env(safe-area-inset-top))',
          left: 'max(14px, env(safe-area-inset-left))',
        }}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#0C0F16]/88 hover:bg-[#1B2130] border border-white/30 text-white text-xs font-ui-hi backdrop-blur-md shadow-xl transition-colors disabled:opacity-70"
          aria-label="Download 4K ASCII Eyes PNG"
          title="Download 4K PNG"
        >
          {downloading ? (
            <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{downloading ? 'Saving…' : '4K PNG'}</span>
        </button>

        <button
          type="button"
          onClick={toggleOrientation}
          className="p-2 rounded-full bg-[#0C0F16]/88 hover:bg-[#1B2130] border border-white/30 text-white backdrop-blur-md shadow-xl transition-colors"
          aria-label="Toggle landscape rotation"
          title="Rotate"
        >
          {isHorizontal ? (
            <Minimize2 className="w-4 h-4" aria-hidden="true" />
          ) : (
            <RotateCw className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Tap-to-Reveal Bottom Zoom Pill */}
      <div
        className={`absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-30 flex items-center gap-0.5 p-1 rounded-full bg-[#0C0F16]/88 border border-white/25 backdrop-blur-md shadow-xl transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => applyZoom(1 / 1.35)}
          className="p-2 rounded-full hover:bg-white/10 text-white transition-colors"
          aria-label="Zoom out"
        >
          <ZoomOut className="w-4 h-4" aria-hidden="true" />
        </button>
        <span className="px-1.5 text-[11px] font-mono tabular-nums text-white/85 min-w-[40px] text-center">
          {zoomDisplay}%
        </span>
        <button
          type="button"
          onClick={() => applyZoom(1.35)}
          className="p-2 rounded-full hover:bg-white/10 text-white transition-colors"
          aria-label="Zoom in"
        >
          <ZoomIn className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleResetView}
          className="p-2 rounded-full hover:bg-white/10 text-white transition-colors"
          aria-label="Reset zoom"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};

/**
 * Clean, text-free 16:9 preview card placed beneath Riya's love portrait sketch.
 * Clicking anywhere automatically opens in horizontal landscape fullscreen & replays the exact video animation!
 */
export const RiyaAsciiEyesCard: React.FC = () => {
  const thumbRef = useRef<HTMLCanvasElement | null>(null);
  const dataRef = useRef<EyeAsciiData | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [thumbReady, setThumbReady] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = RIYA_PORTRAIT_SOURCE;
    img.onload = () => {
      if (cancelled || !thumbRef.current) return;
      imgRef.current = img;
      try {
        const data = buildEyeAsciiData(img, 152, 54, 1);
        dataRef.current = data;
        const c = thumbRef.current;
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#030406';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.24;
        ctx.drawImage(data.glowCanvas, 0, 0, c.width, c.height);
        ctx.restore();
        ctx.drawImage(data.restingCanvas, 0, 0, c.width, c.height);
        setThumbReady(true);
      } catch {
        // Leave clean dark frame
      }
    };
    return () => {
      cancelled = true;
    };
  }, []);

  const handleQuickDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    downloadUltraHdAsciiEyes(imgRef.current, dataRef.current, () => setDownloading(false));
  };

  return (
    <>
      <section className="relative overflow-hidden rounded-2xl border border-white/25 bg-[#030406] shadow-[0_18px_48px_rgba(3,6,14,0.42)] max-w-2xl mx-auto">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setModalOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setModalOpen(true);
            }
          }}
          className="group relative aspect-[16/9] w-full cursor-pointer overflow-hidden focus:outline-none focus:ring-2 focus:ring-white/70"
          aria-label="Open ASCII eyes animation in horizontal fullscreen"
        >
          <canvas
            ref={thumbRef}
            width={1280}
            height={720}
            className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02] ${
              thumbReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {!thumbReady && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 rounded-full border-2 border-white/25 border-t-white animate-spin" />
            </div>
          )}

          {/* Subtle CRT vignette */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 80% 74% at 50% 50%, transparent 55%, rgba(0,0,0,0.68) 100%)',
            }}
          />

          {/* Minimal floating icons only — Play, Download 4K, Horizontal Fullscreen */}
          <div className="absolute right-3 bottom-3 sm:right-4 sm:bottom-4 z-10 flex items-center gap-2">
            <button
              type="button"
              onClick={handleQuickDownload}
              disabled={downloading}
              className="p-2.5 rounded-full bg-[#0C0F16]/85 hover:bg-[#1E2534] border border-white/35 text-white backdrop-blur-md shadow-lg transition-colors disabled:opacity-70"
              aria-label="Download 4K ASCII eyes PNG"
              title="Download 4K PNG"
            >
              {downloading ? (
                <span className="block w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              ) : (
                <Download className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setModalOpen(true);
              }}
              className="p-2.5 rounded-full bg-[#0C0F16]/85 hover:bg-[#1E2534] border border-white/35 text-white backdrop-blur-md shadow-lg transition-colors"
              aria-label="Play eyes animation in horizontal fullscreen"
              title="Play horizontal fullscreen"
            >
              <Play className="w-4 h-4 fill-white/85" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {modalOpen && <RiyaAsciiEyesModal onClose={() => setModalOpen(false)} />}
    </>
  );
};
