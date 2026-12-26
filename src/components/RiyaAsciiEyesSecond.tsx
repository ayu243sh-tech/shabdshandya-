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

// Same exact photo of Riya used previously for the flower sketch (160 × 286 RGB PNG)
const RIYA_YELLOW_PHOTO_SOURCE = '/assets/aistudio/1_8e35d53c.png';

// High-resolution horizontal stage matching the iconic monochrome ASCII eyes aesthetic
const ASCII_CANVAS = { w: 2240, h: 1260 };

// Expanded upper-face crop measured pixel-by-pixel from /public/assets/aistudio/1_8e35d53c.png (160 × 286):
// Left iris center: (57.8, 108.5), Right iris center: (90.8, 110.5)
// Rotating sampling frame by +3.47° levels BOTH eyes dead horizontal.
// Generously expands TOP (forehead & hair fringe), SIDES (temples, cheeks & flowing hair),
// and BOTTOM (nose bridge, upper nose & soft glowing cheekbones) while preserving 99.5% true aspect ratio!
const GRID_W_FRAC = 0.87;
const GRID_H_FRAC = 0.9;

const EYE_GEOMETRY = {
  cx: 73.5,
  cy: 106.5,
  tiltRad: (3.47 * Math.PI) / 180,
  spanX: 106.0, // wide left hair/temple -> right temple/cheek fade
  spanY: 62.0, // forehead/hairline -> nose bridge & soft cheeks
  // Exact mathematically remapped almond eye apertures inside the leveled (cols × rows) grid
  leftEye: { cx: 0.352, cy: 0.5468, rx: 0.0777, ryTop: 0.0552, ryBot: 0.0412 },
  rightEye: { cx: 0.6627, cy: 0.5468, rx: 0.0751, ryTop: 0.0538, ryBot: 0.0398 },
  // Exact specular catchlights inside both irises
  leftCatch: { x: 0.3392, y: 0.5393 },
  rightCatch: { x: 0.6526, y: 0.5393 },
};

// Authentic terminal density ramp (sparse dark voids -> razor-crisp bright highlights)
const ASCII_RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
const LID_SKIN_GLYPHS = ['.', ',', "'", ':', '-', '`', ';', '^'];
const LASH_GLYPHS = ['_', '~', '—', '-', '_', '~', '-'];
const SWIRL_GLYPHS = ['@', '#', '%', '&', '*', '+', '=', '-', ':', ';', '/', '\\', '|', 'X', '0', 'O', '~'];

// Animation choreography (0.0s -> 6.2s reveal, then soft shy eyes blinking gracefully every ~3.6s!)
const PHASE_BOOT_END = 850;
const PHASE_SWIRL_END = 2950;
const PHASE_REVEAL_END = 6200;
const BLINK_PERIOD_MS = 3600;
const BLINK_CLOSE_MS = 360; // gentle lowering of upper eyelids ("palke dheere se jhukna")
const BLINK_HOLD_MS = 280; // clearly visible softly closed eyes ("palke band rehna dikhe")
const BLINK_OPEN_MS = 620; // slow, shy lingering open back to full gaze ("sharmake dheere khulna")
const BLINK_DURATION_MS = BLINK_CLOSE_MS + BLINK_HOLD_MS + BLINK_OPEN_MS; // 1260ms total graceful blink

interface EyeAperture {
  cx: number;
  cy: number;
  rx: number;
  ryTop: number;
  ryBot: number;
}

interface AsciiCell {
  col: number;
  row: number;
  nx: number; // 0..1 across leveled grid
  ny: number; // 0..1 top..bottom
  targetX: number;
  targetY: number;
  scatterX: number;
  scatterY: number;
  scatterVx: number;
  scatterVy: number;
  char: string;
  lum: number; // 0..1 brightness
  edgeMask: number;
  revealThreshold: number;
  shimmerSeed: number;
  eyeSide: -1 | 0 | 1; // -1 left eye, +1 right eye, 0 outside aperture
  isBrow: boolean;
}

interface EyeAsciiData {
  canvasW: number;
  canvasH: number;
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
  eyeCells: AsciiCell[]; // fast subset redrawn ONLY during the blink window!
  browCells: AsciiCell[];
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

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

/**
 * Computes a slow, graceful, shy feminine blink (0 = open, 1 = softly closed).
 * You clearly see the eyelashes lower gently, linger closed, and shyly flutter back open!
 */
function getNaturalBlinkAmount(timeSinceStartMs: number): number {
  if (timeSinceStartMs < 0) return 0;
  const cycle = timeSinceStartMs % BLINK_PERIOD_MS;
  if (cycle >= BLINK_DURATION_MS) return 0;

  // 1) Gentle weighted lowering (0..360ms) — silky ease-in-out
  if (cycle < BLINK_CLOSE_MS) {
    const t = cycle / BLINK_CLOSE_MS;
    return Math.pow(easeInOutSine(t), 1.12);
  }

  // 2) Peaceful softly closed hold (360..640ms) — clearly visible closed eyes!
  if (cycle < BLINK_CLOSE_MS + BLINK_HOLD_MS) {
    return 1.0;
  }

  // 3) Slow, shy lingering opening (640..1260ms) — soft hesitation before revealing the full gaze
  const tOpen = (cycle - (BLINK_CLOSE_MS + BLINK_HOLD_MS)) / BLINK_OPEN_MS;
  const smoothOpen = easeInOutSine(tOpen);
  const linger = smoothOpen * 0.62 + Math.pow(smoothOpen, 1.35) * 0.38;
  return clamp(1 - linger, 0, 1);
}

/** Returns vertical almond arch envelope (0 at corners, 1 at eye center) */
function eyeArch(nx: number, eye: EyeAperture): number | null {
  const u = (nx - eye.cx) / eye.rx;
  if (Math.abs(u) >= 1) return null;
  return Math.pow(Math.max(0, 1 - u * u), 0.72);
}

function makeRng(seedStart: number) {
  let s = seedStart >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Samples Riya's yellow-dupatta photo (/assets/aistudio/1_8e35d53c.png), rotates it +3.47° level,
 * balances asymmetric room lighting across left/right eyes, applies multi-radius crisp sharpening
 * specifically tailored for a compact source photo (160×286), and constructs a razor-sharp ASCII grid
 * with exact almond eye aperture metadata for realistic 3-second blinking!
 */
function buildSecondEyeAsciiData(img: HTMLImageElement, cols = 176, rows = 80, scale = 1): EyeAsciiData {
  const CW = Math.round(ASCII_CANVAS.w * scale);
  const CH = Math.round(ASCII_CANVAS.h * scale);
  const srcW = img.naturalWidth || 160;
  const srcH = img.naturalHeight || 286;

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) throw new Error('Could not initialize 2D context');
  sCtx.drawImage(img, 0, 0, srcW, srcH);
  const srcData = sCtx.getImageData(0, 0, srcW, srcH).data;

  // Catmull-Rom bicubic sampler so upsampling 160×286 preserves silky eyelid curves & brow arches
  const lumAtPx = (xx: number, yy: number) => {
    const cx = clamp(xx, 0, srcW - 1);
    const cy = clamp(yy, 0, srcH - 1);
    const i = (cy * srcW + cx) * 4;
    return (0.299 * srcData[i] + 0.587 * srcData[i + 1] + 0.114 * srcData[i + 2]) / 255;
  };

  const cubic = (p0: number, p1: number, p2: number, p3: number, t: number) => {
    const a = -0.5 * p0 + 1.5 * p1 - 1.5 * p2 + 0.5 * p3;
    const b = p0 - 2.5 * p1 + 2.0 * p2 - 0.5 * p3;
    const c = -0.5 * p0 + 0.5 * p2;
    const d = p1;
    return a * t * t * t + b * t * t + c * t + d;
  };

  const sampleLumBicubic = (sx: number, sy: number): number => {
    const ix = Math.floor(sx);
    const iy = Math.floor(sy);
    const fx = sx - ix;
    const fy = sy - iy;
    const colVals = [0, 0, 0, 0];
    for (let m = -1; m <= 2; m++) {
      colVals[m + 1] = cubic(
        lumAtPx(ix - 1, iy + m),
        lumAtPx(ix, iy + m),
        lumAtPx(ix + 1, iy + m),
        lumAtPx(ix + 2, iy + m),
        fx
      );
    }
    return clamp(cubic(colVals[0], colVals[1], colVals[2], colVals[3], fy), 0, 1);
  };

  // Sample dead-horizontal leveled eye & eyebrow grid
  const cosA = Math.cos(EYE_GEOMETRY.tiltRad);
  const sinA = Math.sin(EYE_GEOMETRY.tiltRad);
  const rawGrid = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    const vy = (r / (rows - 1) - 0.5) * EYE_GEOMETRY.spanY;
    for (let c = 0; c < cols; c++) {
      const vx = (c / (cols - 1) - 0.5) * EYE_GEOMETRY.spanX;
      const sx = EYE_GEOMETRY.cx + vx * cosA - vy * sinA;
      const sy = EYE_GEOMETRY.cy + vx * sinA + vy * cosA;
      rawGrid[r * cols + c] = sampleLumBicubic(sx, sy);
    }
  }

  // Balance left vs right room shadow (left side is ~25% brighter in original photo!)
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

  const balanced = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const vxNorm = c / (cols - 1);
      const localBase = leftMean + (rightMean - leftMean) * vxNorm;
      balanced[r * cols + c] = rawGrid[r * cols + c] + (targetMean - localBase) * 0.72;
    }
  }

  // Crisp multi-scale unsharp mask so brow hairs, upper lash line, dark irises & sclera pop sharply!
  const sharpened = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const center = balanced[r * cols + c];
      let sumSmall = 0;
      let cntSmall = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          sumSmall += balanced[clamp(r + dr, 0, rows - 1) * cols + clamp(c + dc, 0, cols - 1)];
          cntSmall++;
        }
      }
      let sumWide = 0;
      let cntWide = 0;
      for (let dr = -3; dr <= 3; dr += 2) {
        for (let dc = -3; dc <= 3; dc += 2) {
          sumWide += balanced[clamp(r + dr, 0, rows - 1) * cols + clamp(c + dc, 0, cols - 1)];
          cntWide++;
        }
      }
      const detailSmall = center - sumSmall / cntSmall;
      const detailWide = center - sumWide / cntWide;
      sharpened[r * cols + c] = center + detailSmall * 1.45 + detailWide * 0.65;
    }
  }

  // Percentile stretch across central eye band for crisp pure-black -> crisp-white dynamic range
  const samples: number[] = [];
  for (let r = 4; r < rows - 4; r++) {
    for (let c = 8; c < cols - 8; c++) {
      samples.push(sharpened[r * cols + c]);
    }
  }
  samples.sort((a, b) => a - b);
  const pLow = samples[Math.floor(samples.length * 0.04)] ?? 0.14;
  const pHigh = samples[Math.floor(samples.length * 0.96)] ?? 0.88;
  const range = Math.max(0.18, pHigh - pLow);

  const gridW = CW * GRID_W_FRAC;
  const gridH = CH * GRID_H_FRAC;
  const cellW = gridW / cols;
  const cellH = gridH / rows;
  const gridLeft = (CW - gridW) / 2;
  const gridTop = (CH - gridH) / 2;
  const fontSize = Math.max(7, Math.min(cellW * 1.44, cellH * 1.18));

  const rng = makeRng(20261226);
  const cells: AsciiCell[] = [];
  const eyeCells: AsciiCell[] = [];
  const browCells: AsciiCell[] = [];

  for (let r = 0; r < rows; r++) {
    const ny = r / (rows - 1);
    for (let c = 0; c < cols; c++) {
      const nx = c / (cols - 1);

      // Wide, graceful fine-art elliptical vignette showing forehead, hair edges, temples, cheeks & nose bridge!
      const dx = (nx - 0.5) / 0.495;
      const dy = (ny - 0.5) / 0.495;
      const edgeDist = Math.hypot(dx, dy);
      const edgeMask = 1 - smoothstep(0.7, 1.0, edgeDist);
      if (edgeMask <= 0.02) continue;

      let normLum = clamp((sharpened[r * cols + c] - pLow) / range, 0, 1);

      // Detect exact left/right eye apertures & eyebrow bands inside expanded upper-face grid
      const lArch = eyeArch(nx, EYE_GEOMETRY.leftEye);
      const rArch = eyeArch(nx, EYE_GEOMETRY.rightEye);
      let eyeSide: -1 | 0 | 1 = 0;
      if (
        lArch !== null &&
        ny >= EYE_GEOMETRY.leftEye.cy - EYE_GEOMETRY.leftEye.ryTop * lArch - 0.018 &&
        ny <= EYE_GEOMETRY.leftEye.cy + EYE_GEOMETRY.leftEye.ryBot * lArch + 0.016
      ) {
        eyeSide = -1;
      } else if (
        rArch !== null &&
        ny >= EYE_GEOMETRY.rightEye.cy - EYE_GEOMETRY.rightEye.ryTop * rArch - 0.018 &&
        ny <= EYE_GEOMETRY.rightEye.cy + EYE_GEOMETRY.rightEye.ryBot * rArch + 0.016
      ) {
        eyeSide = 1;
      }

      const isBrow =
        ny >= 0.31 && ny <= 0.47 && ((nx >= 0.22 && nx <= 0.47) || (nx >= 0.55 && nx <= 0.8));

      // Gentle contrast curve so dark pupils/brows stay rich velvet black while sclera, cheeks & catchlights glow!
      normLum = Math.pow(normLum, 1.05);
      if (eyeSide !== 0) {
        normLum = clamp((normLum - 0.46) * 1.28 + 0.48, 0, 1);
      } else if (isBrow) {
        normLum = clamp((normLum - 0.44) * 1.2 + 0.46, 0, 1);
      }

      // Tiny real specular catchlight sparkle boost inside each iris
      const dlC = Math.hypot((nx - EYE_GEOMETRY.leftCatch.x) * 2.05, ny - EYE_GEOMETRY.leftCatch.y);
      const drC = Math.hypot((nx - EYE_GEOMETRY.rightCatch.x) * 2.05, ny - EYE_GEOMETRY.rightCatch.y);
      if (dlC < 0.025) normLum = Math.max(normLum, 0.96 * (1 - dlC / 0.025) + 0.35);
      if (drC < 0.025) normLum = Math.max(normLum, 0.94 * (1 - drC / 0.025) + 0.35);

      const finalLum = clamp(normLum * edgeMask, 0, 1);
      if (finalLum < 0.045) continue;

      const rampIdx = Math.min(ASCII_RAMP.length - 1, Math.floor(finalLum * (ASCII_RAMP.length - 1)));
      const char = ASCII_RAMP[rampIdx];

      const targetX = gridLeft + (c + 0.5) * cellW;
      const targetY = gridTop + (r + 0.5) * cellH;
      const scatterAng = rng() * Math.PI * 2;
      const scatterDist = (0.14 + rng() * 0.46) * Math.min(CW, CH);

      const cell: AsciiCell = {
        col: c,
        row: r,
        nx,
        ny,
        targetX,
        targetY,
        scatterX: CW / 2 + Math.cos(scatterAng) * scatterDist,
        scatterY: CH / 2 + Math.sin(scatterAng) * scatterDist * 0.65,
        scatterVx: (rng() - 0.5) * 42 * scale,
        scatterVy: (rng() - 0.5) * 32 * scale,
        char,
        lum: finalLum,
        edgeMask,
        revealThreshold: clamp(nx * 0.72 + (rng() - 0.5) * 0.14, 0, 0.88),
        shimmerSeed: rng() * Math.PI * 2,
        eyeSide,
        isBrow,
      };

      cells.push(cell);
      if (eyeSide !== 0) eyeCells.push(cell);
      if (isBrow) browCells.push(cell);
    }
  }

  // Pre-render ultra-crisp resting canvas (open eyes!)
  const restingCanvas = document.createElement('canvas');
  restingCanvas.width = CW;
  restingCanvas.height = CH;
  const rCtx = restingCanvas.getContext('2d')!;
  rCtx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  rCtx.textAlign = 'center';
  rCtx.textBaseline = 'middle';

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    const v = Math.round(clamp(70 + cell.lum * 185, 0, 255));
    const a = clamp(0.16 + cell.lum * 0.84, 0, 1);
    rCtx.fillStyle = `rgba(${v},${v},${v},${a.toFixed(3)})`;
    rCtx.fillText(cell.char, cell.targetX, cell.targetY);
  }

  // Soft monochrome CRT phosphor bloom cache
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = Math.round(CW / 4);
  glowCanvas.height = Math.round(CH / 4);
  const gCtx = glowCanvas.getContext('2d')!;
  gCtx.filter = 'blur(6px)';
  gCtx.drawImage(restingCanvas, 0, 0, glowCanvas.width, glowCanvas.height);
  gCtx.filter = 'none';

  return {
    canvasW: CW,
    canvasH: CH,
    cols,
    rows,
    cellW,
    cellH,
    fontSize,
    gridLeft,
    gridTop,
    gridW,
    gridH,
    cells,
    eyeCells,
    browCells,
    restingCanvas,
    glowCanvas,
  };
}

/**
 * Renders silky-smooth, anti-aliased blinking eyelids with soft downward shy curved lashes!
 * Uses smooth fractional edge coverage so closing, holding closed, and slow opening glide seamlessly.
 */
function renderBlinkingEyesOverlay(
  ctx: CanvasRenderingContext2D,
  data: EyeAsciiData,
  blinkAmt: number,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number
) {
  if (blinkAmt <= 0.004) return;

  const scaleX = drawW / data.canvasW;
  const scaleY = drawH / data.canvasH;
  const fontSz = data.fontSize * Math.min(scaleX, scaleY);
  const cw = data.cellW * scaleX;
  const ch = data.cellH * scaleY;

  ctx.save();
  ctx.font = `600 ${fontSz}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Soft shy eyebrow relaxation dip (2-pass erase -> draw so shifted rows never clip each other!)
  const browDip = blinkAmt * 0.0085 * data.gridH * scaleY;
  if (browDip > 0.2) {
    ctx.fillStyle = '#030406';
    for (let i = 0; i < data.browCells.length; i++) {
      const bc = data.browCells[i];
      const bx = drawX + bc.targetX * scaleX;
      const by = drawY + bc.targetY * scaleY;
      ctx.fillRect(bx - cw * 0.54, by - ch * 0.54, cw * 1.08, ch * 1.08);
    }
    for (let i = 0; i < data.browCells.length; i++) {
      const bc = data.browCells[i];
      const bx = drawX + bc.targetX * scaleX;
      const by = drawY + bc.targetY * scaleY;
      const v = Math.round(clamp(70 + bc.lum * 185, 0, 255));
      ctx.fillStyle = `rgba(${v},${v},${v},${(0.16 + bc.lum * 0.84).toFixed(2)})`;
      ctx.fillText(bc.char, bx, by + browDip);
    }
  }

  // Pass 1: Smoothly dim/erase open eye cells underneath descending/ascending lids
  const pendingDraws: Array<{
    cell: AsciiCell;
    arch: number;
    topOpen: number;
    curTop: number;
    upperCover: number;
    lowerCover: number;
    lashAlpha: number;
    lowerLashAlpha: number;
    px: number;
    py: number;
  }> = [];

  for (let i = 0; i < data.eyeCells.length; i++) {
    const cell = data.eyeCells[i];
    const eye = cell.eyeSide === -1 ? EYE_GEOMETRY.leftEye : EYE_GEOMETRY.rightEye;
    const arch = eyeArch(cell.nx, eye);
    if (arch === null) continue;

    const topOpen = eye.cy - eye.ryTop * arch;
    const botOpen = eye.cy + eye.ryBot * arch;
    const eyeSpan = Math.max(0.01, botOpen - topOpen);

    // Subtle shy downward-curved closed lash resting line (lowers slightly more in the center)
    const closeLineY = topOpen + eyeSpan * (0.84 + 0.06 * arch);
    const curTop = topOpen + (closeLineY - topOpen) * blinkAmt;
    const curBot = botOpen - (botOpen - closeLineY) * blinkAmt;

    // Smooth fractional edge coverage across ~1 cell height so lids glide silky-smooth with zero flicker!
    const upperCover = clamp((curTop - cell.ny + 0.01) / 0.018, 0, 1);
    const lowerCover = clamp((cell.ny - curBot + 0.008) / 0.015, 0, 1);
    const lidCover = Math.max(upperCover, lowerCover);

    const distTopLash = Math.abs(cell.ny - curTop);
    const distBotLash = Math.abs(cell.ny - curBot);
    const lashBand = 0.012 + 0.006 * blinkAmt;
    const lashAlpha = clamp(1 - distTopLash / lashBand, 0, 1);
    const lowerLashAlpha = blinkAmt > 0.35 ? clamp(1 - distBotLash / 0.009, 0, 1) * 0.55 : 0;

    if (lidCover <= 0.02 && lashAlpha <= 0.02 && lowerLashAlpha <= 0.02) continue;

    const px = drawX + cell.targetX * scaleX;
    const py = drawY + cell.targetY * scaleY;

    const eraseAlpha = clamp(Math.max(lidCover, lashAlpha * 0.96), 0, 1);
    ctx.fillStyle = `rgba(3,4,6,${eraseAlpha.toFixed(3)})`;
    ctx.fillRect(px - cw * 0.56, py - ch * 0.58, cw * 1.12, ch * 1.16);

    pendingDraws.push({
      cell,
      arch,
      topOpen,
      curTop,
      upperCover,
      lowerCover,
      lashAlpha,
      lowerLashAlpha,
      px,
      py,
    });
  }

  // Pass 2: Draw silky rounded eyelid skin shading & curved downward shy eyelashes cleanly on top
  for (let i = 0; i < pendingDraws.length; i++) {
    const p = pendingDraws[i];
    const { cell, arch, topOpen, curTop, upperCover, lowerCover, lashAlpha, lowerLashAlpha, px, py } = p;

    if (upperCover > 0.1 && lashAlpha < 0.72) {
      const lidFrac = clamp((curTop - cell.ny) / Math.max(0.015, curTop - topOpen + 0.015), 0, 1);
      const skinDome = Math.sin(lidFrac * Math.PI * 0.88);
      const skinLum = 0.32 + 0.28 * skinDome * arch;
      const v = Math.round(clamp(72 + skinLum * 150, 0, 255));
      const glyph = LID_SKIN_GLYPHS[(cell.col * 7 + cell.row * 13) % LID_SKIN_GLYPHS.length];
      ctx.fillStyle = `rgba(${v},${v},${v},${((0.36 + skinLum * 0.54) * upperCover).toFixed(3)})`;
      ctx.fillText(glyph, px, py);
    } else if (lowerCover > 0.15 && lashAlpha < 0.5) {
      const glyph = LID_SKIN_GLYPHS[(cell.col * 11 + cell.row * 5) % LID_SKIN_GLYPHS.length];
      ctx.fillStyle = `rgba(145,145,145,${(0.45 * lowerCover).toFixed(3)})`;
      ctx.fillText(glyph, px, py);
    }

    if (lashAlpha > 0.05) {
      const glyph = LASH_GLYPHS[cell.col % LASH_GLYPHS.length];
      const bright = Math.round(175 + 65 * arch * (0.35 + 0.65 * blinkAmt));
      ctx.fillStyle = `rgba(${bright},${bright},${bright},${(lashAlpha * 0.94).toFixed(3)})`;
      ctx.fillText(glyph, px, py);
    } else if (lowerLashAlpha > 0.08) {
      ctx.fillStyle = `rgba(155,155,155,${lowerLashAlpha.toFixed(3)})`;
      ctx.fillText('.', px, py);
    }
  }

  ctx.restore();
}

/** Downloads a razor-sharp 4K lossless PNG (3840 × 2160) of Riya's exact ASCII eyes & eyebrows! */
function downloadUltraHdSecondAsciiEyes(
  img: HTMLImageElement | null,
  fallbackData: EyeAsciiData | null,
  onDone: () => void
) {
  window.setTimeout(() => {
    try {
      const W = 3840;
      const H = 2160;
      const out = document.createElement('canvas');
      out.width = W;
      out.height = H;
      const ctx = out.getContext('2d');
      if (!ctx) {
        onDone();
        return;
      }

      ctx.fillStyle = '#030406';
      ctx.fillRect(0, 0, W, H);

      const hd = img ? buildSecondEyeAsciiData(img, 184, 84, W / ASCII_CANVAS.w) : fallbackData;
      if (hd) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.28;
        ctx.drawImage(hd.glowCanvas, 0, 0, W, H);
        ctx.restore();
        ctx.drawImage(hd.restingCanvas, 0, 0, W, H);
      }

      // Subtle CRT scanline sheen
      ctx.fillStyle = 'rgba(255,255,255,0.018)';
      for (let y = 0; y < H; y += 6) {
        ctx.fillRect(0, y, W, 1.5);
      }

      const trigger = (url: string, revoke: boolean) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = 'riya-ascii-eyes-2-4k.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (revoke) setTimeout(() => URL.revokeObjectURL(url), 2500);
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
  }, 20);
}

interface ModalProps {
  onClose: () => void;
}

/**
 * Fullscreen horizontal experience for Riya's SECOND ASCII Eyes sketch (from /assets/aistudio/1_8e35d53c.png).
 * Portaled directly onto document.body so NO app bar/header/scrollbar is ever visible!
 * Features natural realistic eye blinking EVERY 3.0 seconds + always-visible Replay & crisp white X close buttons.
 */
export const RiyaAsciiEyesYellowModal: React.FC<ModalProps> = ({ onClose }) => {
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
  const [isRotatedFallback, setIsRotatedFallback] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

  const animStartRef = useRef(0);
  const camRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });
  const targetCamRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });
  const stageSizeRef = useRef({ w: 800, h: 500 });
  const tapMetaRef = useRef({ x: 0, y: 0, time: 0, moved: false });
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
    hideTimerRef.current = window.setTimeout(() => setControlsVisible(false), 3800);
  }, []);

  const revealControlsBriefly = useCallback(() => {
    setControlsVisible(true);
    scheduleHideControls();
  }, [scheduleHideControls]);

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
      // Seamless CSS 90° horizontal rotate fallback for mobile browsers/iframes
    }
    if (window.innerWidth < window.innerHeight) {
      setIsRotatedFallback(true);
    }
  }, []);

  const exitHorizontalFullscreen = useCallback(async () => {
    setIsRotatedFallback(false);
    try {
      const orient = screen.orientation as ScreenOrientation & { unlock?: () => void };
      orient?.unlock?.();
      if (document.fullscreenElement) await document.exitFullscreen();
    } catch {
      // Ignore
    }
  }, []);

  const toggleOrientation = useCallback(() => {
    revealControlsBriefly();
    if (isRotatedFallback || isNativeFullscreen) void exitHorizontalFullscreen();
    else void enterHorizontalFullscreen();
  }, [isRotatedFallback, isNativeFullscreen, revealControlsBriefly, enterHorizontalFullscreen, exitHorizontalFullscreen]);

  const handleClose = useCallback(() => {
    setIsRotatedFallback(false);
    try {
      const orient = screen.orientation as ScreenOrientation & { unlock?: () => void };
      orient?.unlock?.();
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    } catch {
      // Ignore
    }
    onClose();
  }, [onClose]);

  useEffect(() => {
    const onFsChange = () => setIsNativeFullscreen(Boolean(document.fullscreenElement));
    const onResize = () => {
      if (!document.fullscreenElement && window.innerWidth >= window.innerHeight) {
        setIsRotatedFallback(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    void enterHorizontalFullscreen();
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [enterHorizontalFullscreen, handleClose]);

  // Lock background page scroll so NO scrollbar or header shows behind true fullscreen modal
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

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = RIYA_YELLOW_PHOTO_SOURCE;
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      try {
        dataRef.current = buildSecondEyeAsciiData(img, 176, 80, 1);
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
      return { x: clientX - rect.left, y: clientY - rect.top, w: rect.width || 1, h: rect.height || 1 };
    },
    [isRotatedFallback]
  );

  const clampOffsets = useCallback((scale: number, ox: number, oy: number) => {
    const { w, h } = stageSizeRef.current;
    const maxPanX = Math.max(w * 0.28, w * (scale - 0.85) * 0.6);
    const maxPanY = Math.max(h * 0.28, h * (scale - 0.85) * 0.6);
    return { x: clamp(ox, -maxPanX, maxPanX), y: clamp(oy, -maxPanY, maxPanY) };
  }, []);

  const applyZoom = useCallback(
    (factor: number, pxIn?: number, pyIn?: number) => {
      revealControlsBriefly();
      const { w, h } = stageSizeRef.current;
      const oldScale = targetCamRef.current.scale;
      const newScale = clamp(oldScale * factor, 1.0, 6.5);
      const ratio = newScale / oldScale;
      const px = (pxIn ?? w / 2) - w / 2;
      const py = (pyIn ?? h / 2) - h / 2;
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
    downloadUltraHdSecondAsciiEyes(imgRef.current, dataRef.current, () => setDownloading(false));
  }, [downloading, revealControlsBriefly]);

  // 60fps monochrome ASCII reveal + realistic 3-second eye-blinking animation loop!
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
      const cssH = stage.offsetHeight || 500;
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

      camRef.current.scale += (targetCamRef.current.scale - camRef.current.scale) * 0.16;
      camRef.current.offsetX += (targetCamRef.current.offsetX - camRef.current.offsetX) * 0.16;
      camRef.current.offsetY += (targetCamRef.current.offsetY - camRef.current.offsetY) * 0.16;

      ctx.fillStyle = '#030406';
      ctx.fillRect(0, 0, cssW, cssH);

      const elapsed = Math.max(0, now - animStartRef.current);
      const tSec = now * 0.001;

      const fitScale = Math.min(cssW / ASCII_CANVAS.w, cssH / ASCII_CANVAS.h) * 0.99;
      const dw = ASCII_CANVAS.w * fitScale;
      const dh = ASCII_CANVAS.h * fitScale;
      const dx = (cssW - dw) / 2;
      const dy = (cssH - dh) / 2;

      ctx.save();
      ctx.translate(cssW / 2 + camRef.current.offsetX, cssH / 2 + camRef.current.offsetY);
      ctx.scale(camRef.current.scale, camRef.current.scale);
      ctx.translate(-cssW / 2, -cssH / 2);

      // Phase 1: Terminal glyph boot shimmer
      if (elapsed < PHASE_BOOT_END) {
        const p = elapsed / PHASE_BOOT_END;
        const lines = 22;
        ctx.font = `500 ${Math.max(9, fitScale * 15)}px "JetBrains Mono", ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const showRows = Math.ceil(lines * p);
        for (let r = 0; r < showRows; r++) {
          const y = dy + ((r + 0.5) / lines) * dh;
          for (let c = 0; c < 46; c++) {
            const seed = (r * 73 + c * 31 + Math.floor(elapsed / 55)) % SWIRL_GLYPHS.length;
            const alpha = (0.14 + 0.36 * Math.sin(r * 0.7 + c * 0.4 + tSec * 12)) * (1 - p * 0.35);
            if (alpha <= 0.05) continue;
            ctx.fillStyle = `rgba(235,235,235,${alpha.toFixed(2)})`;
            ctx.fillText(SWIRL_GLYPHS[seed], dx + ((c + 0.5) / 46) * dw, y);
          }
        }
      }
      // Phase 2: Swirling ASCII storm gathering into twin eye vortices
      else if (elapsed < PHASE_SWIRL_END) {
        const p = (elapsed - PHASE_BOOT_END) / (PHASE_SWIRL_END - PHASE_BOOT_END);
        const fontSz = Math.max(7, data.fontSize * fitScale);
        ctx.font = `600 ${fontSz}px "JetBrains Mono", ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const swirlSpin = p * Math.PI * 2.4;
        const focus = easeOutCubic(p);

        for (let i = 0; i < data.cells.length; i += 2) {
          const cell = data.cells[i];
          const pull = focus * 0.52;
          const sx = cell.scatterX * (1 - pull) + cell.targetX * pull;
          const sy = cell.scatterY * (1 - pull) + cell.targetY * pull;
          const cx0 = ASCII_CANVAS.w / 2;
          const cy0 = ASCII_CANVAS.h / 2;
          const rx = sx - cx0;
          const ry = sy - cy0;
          const ang = swirlSpin * (1 - focus * 0.65) + cell.shimmerSeed * 0.25;
          const fx = dx + (cx0 + rx * Math.cos(ang) - ry * Math.sin(ang) * 0.5) * fitScale;
          const fy = dy + (cy0 + rx * Math.sin(ang) * 0.25 + ry * Math.cos(ang)) * fitScale;
          const v = Math.round(clamp(100 + cell.lum * 155, 0, 255));
          const ch = SWIRL_GLYPHS[(i + Math.floor(elapsed / 90)) % SWIRL_GLYPHS.length];
          ctx.fillStyle = `rgba(${v},${v},${v},${(0.22 + cell.lum * 0.62).toFixed(2)})`;
          ctx.fillText(ch, fx, fy);
        }
      }
      // Phase 3: Left-to-right magnetic ASCII sweep locking Riya's exact eyes & eyebrows into place
      else if (elapsed < PHASE_REVEAL_END) {
        const p = (elapsed - PHASE_SWIRL_END) / (PHASE_REVEAL_END - PHASE_SWIRL_END);
        const fontSz = Math.max(6.5, data.fontSize * fitScale);
        ctx.font = `600 ${fontSz}px "JetBrains Mono", ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const settle = smoothstep(0.72, 1.0, p);
        if (settle > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = settle * 0.24;
          ctx.drawImage(data.glowCanvas, dx, dy, dw, dh);
          ctx.restore();
          ctx.save();
          ctx.globalAlpha = settle;
          ctx.drawImage(data.restingCanvas, dx, dy, dw, dh);
          ctx.restore();
        }

        const stride = p < 0.55 ? 1 : 2;
        const flyingFade = 1 - smoothstep(0.84, 1.0, p) * 0.85;
        for (let i = 0; i < data.cells.length; i += stride) {
          const cell = data.cells[i];
          const local = clamp((p - cell.revealThreshold * 0.55) / 0.45, 0, 1);
          const ease = easeOutCubic(local);
          const x = dx + (cell.scatterX * (1 - ease) + cell.targetX * ease) * fitScale;
          const y = dy + (cell.scatterY * (1 - ease) + cell.targetY * ease) * fitScale;
          const ch = local < 0.82 ? SWIRL_GLYPHS[(i + Math.floor(elapsed / 70)) % SWIRL_GLYPHS.length] : cell.char;
          const v = Math.round(clamp(75 + cell.lum * 180, 0, 255));
          ctx.fillStyle = `rgba(${v},${v},${v},${((0.2 + cell.lum * 0.8) * flyingFade).toFixed(2)})`;
          ctx.fillText(ch, x, y);
        }
      }
      // Phase 4: Living razor-sharp ASCII eyes softly blinking with a shy romantic cadence!
      else {
        const livingMs = elapsed - PHASE_REVEAL_END;
        // Let her open eyes greet clearly for ~900ms before her first slow shy blink
        const blinkAmt = getNaturalBlinkAmount(livingMs - 900);

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.24 + 0.04 * Math.sin(tSec * 1.6);
        ctx.drawImage(data.glowCanvas, dx, dy, dw, dh);
        ctx.restore();

        ctx.drawImage(data.restingCanvas, dx, dy, dw, dh);

        if (blinkAmt > 0.004) {
          renderBlinkingEyesOverlay(ctx, data, blinkAmt, dx, dy, dw, dh);
        }
      }

      ctx.restore();

      // Subtle CRT scanline texture
      ctx.fillStyle = 'rgba(255,255,255,0.015)';
      for (let y = 0; y < cssH; y += 4) {
        ctx.fillRect(0, y, cssW, 1);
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
      if (!dragRef.current.active) return;
      const { x, y } = clientToStage(e.clientX, e.clientY);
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
        const newScale = clamp(dragRef.current.pinchScale * (dist / dragRef.current.pinchDist), 1.0, 6.5);
        const c = clampOffsets(newScale, targetCamRef.current.offsetX, targetCamRef.current.offsetY);
        targetCamRef.current = { scale: newScale, offsetX: c.x, offsetY: c.y };
        setZoomDisplay(Math.round(newScale * 100));
      } else if (e.touches.length === 1 && dragRef.current.active) {
        const t = e.touches[0];
        const { x, y } = clientToStage(t.clientX, t.clientY);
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
 * Clean, text-free 16:9 preview card placed beneath RiyaAsciiEyesCard.
 * Displays Riya's exact ASCII eyes from /assets/aistudio/1_8e35d53c.png blinking naturally every 3.0 seconds!
 */
export const RiyaAsciiEyesYellowCard: React.FC = () => {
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
    img.src = RIYA_YELLOW_PHOTO_SOURCE;
    img.onload = () => {
      if (cancelled || !thumbRef.current) return;
      imgRef.current = img;
      try {
        const data = buildSecondEyeAsciiData(img, 176, 80, 1);
        dataRef.current = data;
        setThumbReady(true);
      } catch {
        // Leave dark frame
      }
    };
    return () => {
      cancelled = true;
    };
  }, []);

  // Lightweight 3-second realistic blink loop on the card preview (skips redraw when eyes are resting open!)
  useEffect(() => {
    if (!thumbReady) return;
    let rafId = 0;
    let lastDrawnBlink = -1;
    const start = performance.now();

    const drawCardFrame = (now: number) => {
      const c = thumbRef.current;
      const data = dataRef.current;
      if (!c || !data) {
        rafId = requestAnimationFrame(drawCardFrame);
        return;
      }

      const blinkAmt = getNaturalBlinkAmount(now - start - 650);
      // Skip repaint completely during the resting open gaze -> ~0% idle CPU!
      if (blinkAmt === 0 && lastDrawnBlink === 0) {
        rafId = requestAnimationFrame(drawCardFrame);
        return;
      }
      lastDrawnBlink = blinkAmt;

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

      if (blinkAmt > 0.004) {
        renderBlinkingEyesOverlay(ctx, data, blinkAmt, 0, 0, c.width, c.height);
      }

      rafId = requestAnimationFrame(drawCardFrame);
    };

    rafId = requestAnimationFrame(drawCardFrame);
    return () => cancelAnimationFrame(rafId);
  }, [thumbReady]);

  const handleQuickDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    downloadUltraHdSecondAsciiEyes(imgRef.current, dataRef.current, () => setDownloading(false));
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
          aria-label="Open blinking ASCII eyes in horizontal fullscreen"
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

          {/* Minimal floating icons only — Download 4K + Play */}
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
              aria-label="Play blinking eyes animation in horizontal fullscreen"
              title="Play horizontal fullscreen"
            >
              <Play className="w-4 h-4 fill-white/85" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {modalOpen && <RiyaAsciiEyesYellowModal onClose={() => setModalOpen(false)} />}
    </>
  );
};
