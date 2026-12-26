import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  Maximize2,
  Minimize2,
  Move,
  RotateCcw,
  RotateCw,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { I_LOVE_YOU_LANGUAGES, RIYA_PORTRAIT_SOURCE } from '../data/iLoveYouLanguages';

// High-DPI logical canvas sizes for both portrait phones (edge-to-edge top-to-bottom)
// and landscape screens / YouTube-rotate mode.
const PORTRAIT_CANVAS = { w: 1440, h: 2160 };
const LANDSCAPE_CANVAS = { w: 2400, h: 1350 };

// Extended crop on /assets/aistudio/10_857abc13.png (438 × 532)
// Extends smoothly from hair crown down past neck, blue school collar, twin braids & uniform chest.
const PORTRAIT_CROP = {
  cx: 0.478,
  // Exact mouth ellipse measured from pixel RGB scan
  lipCx: 0.485,
  lipCy: 0.347,
  lipRx: 0.068,
  lipRy: 0.024,
};

const REVEAL_DURATION_MS = 4600;

interface WordCell {
  x: number;
  y: number;
  w: number;
  h: number;
  lang: string;
  text: string;
}

interface MosaicAssets {
  width: number;
  height: number;
  portraitCanvas: HTMLCanvasElement;
  glowCanvas: HTMLCanvasElement;
  rows: WordCell[][];
  rowHeight: number;
  wordCount: number;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeInOutQuart(t: number): number {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function buildWeightedPhrases(): { lang: string; text: string }[] {
  const list: { lang: string; text: string }[] = [];
  const heroCycle: { lang: string; text: string }[] = [
    { lang: 'English', text: 'I love you' },
    { lang: 'Hindi', text: 'मैं तुमसे प्यार करता हूँ' },
    { lang: 'Bengali', text: 'आमि तोमाके भालोबाशि' },
    { lang: 'Gujarati', text: 'हुँ तने प्रेम करूँ छुँ' },
    { lang: 'Bhojpuri', text: 'हम तोहरा से प्यार करीला' },
    { lang: 'Punjabi', text: 'मैं तैनूं प्यार करदा हां' },
  ];
  const regionalBonus = new Set([
    'Marathi',
    'Awadhi',
    'Maithili',
    'Rajasthani',
    'Haryanvi',
    'Urdu',
    'Sanskrit',
    'Tamil',
    'Telugu',
    'Kannada',
    'Malayalam',
    'Odia',
    'Assamese',
    'Nepali',
    'Konkani',
    'Garhwali',
    'Kumaoni',
    'Chhattisgarhi',
    'Bundeli',
    'Magahi',
    'Dogri',
    'Sindhi',
  ]);

  let heroPtr = 0;
  for (let i = 0; i < I_LOVE_YOU_LANGUAGES.length; i++) {
    const entry = I_LOVE_YOU_LANGUAGES[i];
    list.push(entry);

    // Extra repetition for regional Indian languages so they stand out across the canvas
    if (regionalBonus.has(entry.lang)) {
      list.push(entry);
    }

    // High repetition for English + Hindi + Bengali + Gujarati + Bhojpuri + Punjabi
    list.push(heroCycle[heroPtr % heroCycle.length]);
    heroPtr++;
    if (i % 2 === 0) {
      list.push(heroCycle[heroPtr % heroCycle.length]);
      heroPtr++;
    }
  }
  return list;
}

const WEIGHTED_PHRASES = buildWeightedPhrases();

/**
 * Generates an edge-to-edge dense typographic portrait mosaic from Riya's photo.
 * - Vertical mode (portrait mobile): extends from hair crown down past collar, braids & uniform chest (y: 0.01..0.90)
 * - Landscape mode (desktop / rotated): extends from hair crown down past collar & upper uniform (y: 0.01..0.76)
 * Keeps natural muted dusty-rose lips with zero artificial glare.
 */
function buildMosaicAssets(
  img: HTMLImageElement,
  orientation: 'portrait' | 'landscape',
  scaleFactor = 1,
  includeWordGrid = true
): MosaicAssets {
  const target = orientation === 'portrait' ? PORTRAIT_CANVAS : LANDSCAPE_CANVAS;
  const CW = Math.round(target.w * scaleFactor);
  const CH = Math.round(target.h * scaleFactor);
  const srcW = img.naturalWidth || 438;
  const srcH = img.naturalHeight || 532;

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) throw new Error('Unable to initialize 2D context');
  sCtx.drawImage(img, 0, 0, srcW, srcH);
  const srcData = sCtx.getImageData(0, 0, srcW, srcH).data;

  // Adaptive cheek baseline for accurate natural lip detection
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let skinSamples = 0;
  for (let y = Math.floor(srcH * 0.28); y < Math.floor(srcH * 0.33); y++) {
    for (let x = Math.floor(srcW * 0.36); x < Math.floor(srcW * 0.42); x++) {
      const i = (y * srcW + x) * 4;
      sr += srcData[i];
      sg += srcData[i + 1];
      sb += srcData[i + 2];
      skinSamples++;
    }
  }
  if (skinSamples > 0) {
    sr /= skinSamples;
    sg /= skinSamples;
    sb /= skinSamples;
  } else {
    sr = 145;
    sg = 99;
    sb = 85;
  }
  const skinRG = sr - sg;
  const skinRB = sr - sb;

  // Raw luminance + separable box blur for crisp unsharp edge clarity
  const lumRaw = new Float32Array(srcW * srcH);
  for (let i = 0; i < srcW * srcH; i++) {
    const p = i * 4;
    lumRaw[i] = (0.299 * srcData[p] + 0.587 * srcData[p + 1] + 0.114 * srcData[p + 2]) / 255;
  }

  const blurTmp = new Float32Array(srcW * srcH);
  const blurOut = new Float32Array(srcW * srcH);
  const rBlur = 2;
  for (let y = 0; y < srcH; y++) {
    const rowOff = y * srcW;
    for (let x = 0; x < srcW; x++) {
      let sum = 0;
      let cnt = 0;
      for (let k = -rBlur; k <= rBlur; k++) {
        sum += lumRaw[rowOff + clamp(x + k, 0, srcW - 1)];
        cnt++;
      }
      blurTmp[rowOff + x] = sum / cnt;
    }
  }
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      let sum = 0;
      let cnt = 0;
      for (let k = -rBlur; k <= rBlur; k++) {
        sum += blurTmp[clamp(y + k, 0, srcH - 1) * srcW + x];
        cnt++;
      }
      blurOut[y * srcW + x] = sum / cnt;
    }
  }

  // Smooth high-res luminance & color field (sharper sampling during Ultra-HD export)
  const colorScale = scaleFactor > 1 ? 0.6 : 0.5;
  const colorW = Math.round(CW * colorScale);
  const colorH = Math.round(CH * colorScale);
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = colorW;
  colorCanvas.height = colorH;
  const cCtx = colorCanvas.getContext('2d')!;
  const cImg = cCtx.createImageData(colorW, colorH);
  const out = cImg.data;

  // Exact second-version crop: hair crown down through neck & blue school collar
  const mappedHeightNorm = 0.625;
  const cy = 0.322;
  const cx = 0.476;
  const srcAspect = srcW / srcH;
  const stageAspect = CW / CH;
  const mappedWidthNorm = (mappedHeightNorm * stageAspect) / srcAspect;
  const startNormX = cx - mappedWidthNorm / 2;
  const startNormY = cy - mappedHeightNorm / 2;

  for (let py = 0; py < colorH; py++) {
    const ny = startNormY + (py / colorH) * mappedHeightNorm;
    const wingWave = 0.86 + 0.14 * Math.sin(py * 0.22);

    for (let px = 0; px < colorW; px++) {
      const nx = startNormX + (px / colorW) * mappedWidthNorm;
      const outIdx = (py * colorW + px) * 4;

      let portraitWeight = 0;
      let lum = 0.045;
      let lipMask = 0;
      let rawLum = 0.045;

      if (nx >= 0 && nx < 1 && ny >= 0 && ny < 1) {
        const dx = nx - cx;
        const dy = ny - cy;
        const ryInner = dy < 0 ? 0.255 : 0.248;
        const ryOuter = dy < 0 ? 0.312 : 0.315;
        const dInner = Math.sqrt((dx / 0.215) ** 2 + (dy / ryInner) ** 2);
        const dOuter = Math.sqrt((dx / 0.325) ** 2 + (dy / ryOuter) ** 2);

        if (dOuter < 1) {
          portraitWeight = dInner <= 1 ? 1 : 1 - smoothstep(0, 1, (dOuter - 0.56) / 0.44);

          // Gently fade out bottom edge cleanly at school collar
          const bottomFade = 1 - smoothstep(0.575, 0.635, ny);
          portraitWeight *= bottomFade;

          // Fade out orange/white flag background on upper sides behind hair crown
          const flagTopFade = 1 - smoothstep(0.185, 0.285, Math.abs(dx) + Math.max(0, 0.14 - ny) * 0.92);
          portraitWeight *= clamp(flagTopFade, 0, 1);

          // Fade out bright white backdrop flanking upper cheeks & neck
          if (ny > 0.12 && ny < 0.46) {
            const sideFade = 1 - smoothstep(0.175, 0.255, Math.abs(dx));
            portraitWeight *= sideFade;
          }

          // Bilinear sample source luminance + crisp edge boost
          const sx = clamp(nx * (srcW - 1), 0, srcW - 1);
          const sy = clamp(ny * (srcH - 1), 0, srcH - 1);
          const x0 = Math.floor(sx);
          const y0 = Math.floor(sy);
          const x1 = Math.min(x0 + 1, srcW - 1);
          const y1 = Math.min(y0 + 1, srcH - 1);
          const fx = sx - x0;
          const fy = sy - y0;

          const i00 = y0 * srcW + x0;
          const i10 = y0 * srcW + x1;
          const i01 = y1 * srcW + x0;
          const i11 = y1 * srcW + x1;

          const sampleLum =
            (lumRaw[i00] * (1 - fx) + lumRaw[i10] * fx) * (1 - fy) +
            (lumRaw[i01] * (1 - fx) + lumRaw[i11] * fx) * fy;
          const sampleBlur =
            (blurOut[i00] * (1 - fx) + blurOut[i10] * fx) * (1 - fy) +
            (blurOut[i01] * (1 - fx) + blurOut[i11] * fx) * fy;
          rawLum = sampleLum;

          let sharpened = sampleLum + (sampleLum - sampleBlur) * 1.15;

          // Keep lower uniform white shirt softly balanced so Riya's face shines brightest
          if (ny > 0.48 && sharpened > 0.7) {
            sharpened = 0.7 + (sharpened - 0.7) * 0.42;
          }

          // Softly tone down the left-bottom certificate edge so it blends gracefully
          if (ny > 0.68 && nx < 0.46) {
            sharpened *= 0.84;
          }

          sharpened = clamp((sharpened - 0.06) / 0.88, 0, 1);
          sharpened = Math.pow(sharpened, 0.9);
          const sCurve = sharpened * sharpened * (3 - 2 * sharpened);
          lum = clamp(0.18 * sharpened + 0.82 * sCurve, 0, 1);

          // Keep dark hair & twin braids textured in glowing warm amber letters
          if ((ny < 0.25 || (ny > 0.44 && Math.abs(dx) > 0.08 && Math.abs(dx) < 0.22)) && lum < 0.2) {
            lum = Math.max(lum, 0.08 + sampleLum * 0.36);
          }

          // Rich velvet-sepia separation for the blue school collar & sleeve cuffs
          if (ny > 0.43 && ny < 0.72) {
            const p00 = i00 * 4;
            const r = srcData[p00];
            const b = srcData[p00 + 2];
            if (b > r + 35 && b > 110) {
              lum = clamp(lum * 0.72, 0.14, 0.64);
            }
          }

          // Subtle natural lip mask (zero neon glare, preserves exact lip shadow & crease)
          const ldx = (nx - PORTRAIT_CROP.lipCx) / PORTRAIT_CROP.lipRx;
          const ldy = (ny - PORTRAIT_CROP.lipCy) / PORTRAIT_CROP.lipRy;
          const lipDist = Math.sqrt(ldx * ldx + ldy * ldy);
          if (lipDist < 1.1) {
            const p00 = i00 * 4;
            const r = srcData[p00];
            const g = srcData[p00 + 1];
            const b = srcData[p00 + 2];
            const rednessDiff = r - g - skinRG + 0.52 * (r - b - skinRB);
            const colorScore = smoothstep(10, 34, rednessDiff);
            const geomMask = 1 - smoothstep(0.45, 1.0, lipDist);
            lipMask = clamp(colorScore * geomMask, 0, 1) * portraitWeight;
          }
        }
      }

      // Rich textured micro-letter backdrop so zero blank/dead space shows on any phone screen!
      const edgeFadeX = 1 - smoothstep(0.28, 0.52, Math.abs(px / colorW - 0.5));
      const edgeFadeY = 1 - smoothstep(0.36, 0.54, Math.abs(py / colorH - 0.5));
      const wingBase = (0.068 + 0.042 * edgeFadeX * edgeFadeY) * wingWave;

      const haloDx = (px / colorW - 0.5) / 0.34;
      const haloDy = (py / colorH - 0.38) / 0.45;
      const halo = Math.max(0, 1 - Math.sqrt(haloDx * haloDx + haloDy * haloDy));
      const ambient = wingBase + halo * halo * 0.05;

      const finalLum = clamp(
        ambient * (1 - portraitWeight) + Math.max(lum, ambient * 0.58) * portraitWeight,
        0,
        1
      );

      // Warm sepia-champagne luminance gradient
      let red: number;
      let green: number;
      let blue: number;
      if (finalLum < 0.35) {
        const t = finalLum / 0.35;
        red = 38 + t * 102;
        green = 22 + t * 62;
        blue = 12 + t * 34;
      } else if (finalLum < 0.72) {
        const t = (finalLum - 0.35) / 0.37;
        red = 140 + t * 88;
        green = 84 + t * 92;
        blue = 46 + t * 78;
      } else {
        const t = (finalLum - 0.72) / 0.28;
        red = 228 + t * 26;
        green = 176 + t * 66;
        blue = 124 + t * 92;
      }

      // Organic restrained dusty-rose lip tint
      if (lipMask > 0.01) {
        const lipShade = 0.84 + 0.16 * smoothstep(0.18, 0.78, rawLum);
        const hi = smoothstep(0.4, 0.88, rawLum);
        const targetR = (176 + hi * 52) * lipShade;
        const targetG = (88 + hi * 58) * lipShade;
        const targetB = (86 + hi * 54) * lipShade;
        const pm = clamp(lipMask * 0.46, 0, 0.48);
        red = red * (1 - pm) + targetR * pm;
        green = green * (1 - pm) + targetG * pm;
        blue = blue * (1 - pm) + targetB * pm;
      }

      out[outIdx] = clamp(Math.round(red), 0, 255);
      out[outIdx + 1] = clamp(Math.round(green), 0, 255);
      out[outIdx + 2] = clamp(Math.round(blue), 0, 255);
      out[outIdx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);

  // Step 3: Dense crisp typographic text mask with prominent "I love you" letters
  // Scales font size, row height & spacing proportionally so Ultra-HD exports render razor-sharp vector glyphs!
  const textMaskCanvas = document.createElement('canvas');
  textMaskCanvas.width = CW;
  textMaskCanvas.height = CH;
  const tCtx = textMaskCanvas.getContext('2d')!;
  const fontSize = (orientation === 'portrait' ? 9.4 : 8.9) * scaleFactor;
  const rowHeight = (orientation === 'portrait' ? 9.6 : 9.0) * scaleFactor;
  tCtx.font = `700 ${fontSize}px "Noto Sans Devanagari", "Noto Serif", Georgia, "Segoe UI", system-ui, sans-serif`;
  tCtx.textBaseline = 'top';
  tCtx.fillStyle = '#FFFFFF';

  const rows: WordCell[][] = [];
  let phraseIdx = 0;
  let totalWords = 0;

  let seed = 2027;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const widths = WEIGHTED_PHRASES.map((p) => ({
    ...p,
    w: tCtx.measureText(p.text).width,
  }));

  for (let y = 0; y < CH; y += rowHeight) {
    const row: WordCell[] = [];
    let x = -nextRand() * 52 * scaleFactor;
    phraseIdx = (phraseIdx + 5 + Math.floor(nextRand() * 9)) % widths.length;

    while (x < CW + 30 * scaleFactor) {
      const entry = widths[phraseIdx % widths.length];
      phraseIdx = (phraseIdx + 1) % widths.length;
      tCtx.fillText(entry.text, x, y);
      if (x + entry.w > 0 && x < CW) {
        if (includeWordGrid) {
          row.push({ x, y, w: entry.w, h: rowHeight, lang: entry.lang, text: entry.text });
        }
        totalWords++;
      }
      x += entry.w + (2.3 + nextRand() * 1.3) * scaleFactor;
    }
    if (includeWordGrid) rows.push(row);
  }

  // Step 4: Composite high-res portrait color field strictly through dense text strokes
  const portraitCanvas = document.createElement('canvas');
  portraitCanvas.width = CW;
  portraitCanvas.height = CH;
  const pCtx = portraitCanvas.getContext('2d')!;
  pCtx.imageSmoothingEnabled = true;
  pCtx.imageSmoothingQuality = 'high';
  pCtx.drawImage(textMaskCanvas, 0, 0);
  pCtx.globalCompositeOperation = 'source-in';
  pCtx.drawImage(colorCanvas, 0, 0, CW, CH);
  pCtx.globalCompositeOperation = 'source-over';

  // Free large temp canvases early to keep mobile memory clean
  textMaskCanvas.width = 0;
  textMaskCanvas.height = 0;
  colorCanvas.width = 0;
  colorCanvas.height = 0;

  // Step 5: Subtle warm ambient cinema bloom
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = Math.round(CW / 4);
  glowCanvas.height = Math.round(CH / 4);
  const gCtx = glowCanvas.getContext('2d')!;
  gCtx.filter = `blur(${Math.round(6 * Math.min(scaleFactor, 1.5))}px) brightness(1.14)`;
  gCtx.drawImage(portraitCanvas, 0, 0, glowCanvas.width, glowCanvas.height);
  gCtx.filter = 'none';

  return { width: CW, height: CH, portraitCanvas, glowCanvas, rows, rowHeight, wordCount: totalWords };
}

/**
 * Generates and downloads an Ultra-HD lossless PNG (up to 6000×3375 / 3600×5400 px)
 * where every single word is rendered as crisp high-res glyphs so zooming in stays razor sharp.
 */
function downloadMosaicPng(
  assets: MosaicAssets,
  filename = 'riya-i-love-you-portrait.png',
  glowAlpha = 0.14
): Promise<void> {
  return new Promise((resolve) => {
    const out = document.createElement('canvas');
    out.width = assets.width;
    out.height = assets.height;
    const ctx = out.getContext('2d');
    if (!ctx) {
      resolve();
      return;
    }

    const bgGrad = ctx.createRadialGradient(
      out.width / 2,
      out.height * 0.42,
      out.width * 0.05,
      out.width / 2,
      out.height / 2,
      Math.max(out.width, out.height) * 0.72
    );
    bgGrad.addColorStop(0, '#140905');
    bgGrad.addColorStop(0.55, '#0A0503');
    bgGrad.addColorStop(1, '#040201');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, out.width, out.height);

    // Restrained soft bloom keeps every individual micro letter crystal clear when zoomed 500%+
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = glowAlpha;
    ctx.drawImage(assets.glowCanvas, 0, 0, out.width, out.height);
    ctx.restore();

    ctx.drawImage(assets.portraitCanvas, 0, 0);

    const trigger = (url: string, revoke: boolean) => {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (revoke) {
        setTimeout(() => URL.revokeObjectURL(url), 2500);
      }
      resolve();
    };

    if (out.toBlob) {
      out.toBlob((blob) => {
        if (blob) {
          trigger(URL.createObjectURL(blob), true);
        } else {
          trigger(out.toDataURL('image/png'), false);
        }
      }, 'image/png');
    } else {
      trigger(out.toDataURL('image/png'), false);
    }
  });
}

function downloadUltraHdPortrait(
  img: HTMLImageElement | null,
  orientation: 'portrait' | 'landscape',
  fallbackAssets: MosaicAssets | null,
  onDone: () => void
) {
  window.setTimeout(async () => {
    try {
      if (img) {
        // Try 2.5x Ultra-HD (~6K landscape / 3600×5400 portrait), fallback cleanly to 2.0x if memory constrained
        for (const factor of [2.5, 2.0]) {
          try {
            const hdAssets = buildMosaicAssets(img, orientation, factor, false);
            if (hdAssets.width > 0 && hdAssets.height > 0) {
              await downloadMosaicPng(hdAssets, 'riya-i-love-you-portrait-uhd.png', 0.13);
              hdAssets.portraitCanvas.width = 0;
              hdAssets.portraitCanvas.height = 0;
              hdAssets.glowCanvas.width = 0;
              hdAssets.glowCanvas.height = 0;
              return;
            }
          } catch {
            // Try lower supersampling factor
          }
        }
      }
      if (fallbackAssets) {
        await downloadMosaicPng(fallbackAssets, 'riya-i-love-you-portrait.png', 0.14);
      }
    } finally {
      onDone();
    }
  }, 24);
}

interface SpotlightState {
  active: boolean;
  canvasX: number;
  canvasY: number;
  screenX: number;
  screenY: number;
  lang: string;
  text: string;
}

interface StageProps {
  onClose?: () => void;
  startInFullscreenRotate?: boolean;
}

export const RiyaLovePortraitModal: React.FC<StageProps> = ({
  onClose,
  startInFullscreenRotate = false,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<MosaicAssets | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const [ready, setReady] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [touchMode, setTouchMode] = useState<'lens' | 'pan'>('lens');
  const [isRotatedFallback, setIsRotatedFallback] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [zoomDisplay, setZoomDisplay] = useState(100);
  // Pure zero-chrome default on open: ONLY the sketch fills top-to-bottom!
  // Single tap anywhere briefly shows floating controls (Close, Download, Rotate, Zoom).
  const [controlsVisible, setControlsVisible] = useState(false);
  const [orientationMode, setOrientationMode] = useState<'portrait' | 'landscape'>(() =>
    typeof window !== 'undefined' && window.innerHeight > window.innerWidth
      ? 'portrait'
      : 'landscape'
  );

  const animStartRef = useRef<number>(0);
  const userTookControlRef = useRef(false);
  const camRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });
  const targetCamRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });
  const spotlightRef = useRef<SpotlightState>({
    active: false,
    canvasX: 700,
    canvasY: 700,
    screenX: 0,
    screenY: 0,
    lang: 'English',
    text: 'I love you',
  });
  const stageSizeRef = useRef({ w: 800, h: 600 });
  const lastUiSyncRef = useRef(0);
  const tapMetaRef = useRef({ x: 0, y: 0, time: 0, moved: false });

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startOffX: number;
    startOffY: number;
    pinching: boolean;
    pinchDist: number;
    pinchScale: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    startOffX: 0,
    startOffY: 0,
    pinching: false,
    pinchDist: 0,
    pinchScale: 1,
  });

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 4200);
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

  // Recompute desired orientation when rotated fullscreen toggles or window resizes
  useEffect(() => {
    const syncOrientation = () => {
      if (isRotatedFallback) {
        setOrientationMode('landscape');
      } else {
        setOrientationMode(window.innerHeight > window.innerWidth ? 'portrait' : 'landscape');
      }
    };
    syncOrientation();
    window.addEventListener('resize', syncOrientation);
    return () => window.removeEventListener('resize', syncOrientation);
  }, [isRotatedFallback]);

  // Build mosaic once image loads & rebuild seamlessly if portrait <-> landscape switches
  const rebuildForOrientation = useCallback((mode: 'portrait' | 'landscape') => {
    if (!imgRef.current) return;
    try {
      assetsRef.current = buildMosaicAssets(imgRef.current, mode);
      setReady(true);
    } catch {
      // Guard against canvas error
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = RIYA_PORTRAIT_SOURCE;
    img.onload = async () => {
      if (cancelled) return;
      imgRef.current = img;
      try {
        if (document.fonts && document.fonts.ready) {
          await Promise.race([
            document.fonts.ready,
            new Promise((resolve) => setTimeout(resolve, 600)),
          ]);
        }
      } catch {
        // Proceed with system fonts
      }
      if (cancelled) return;
      rebuildForOrientation(orientationMode);
      animStartRef.current = performance.now();
    };
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (imgRef.current && ready) {
      rebuildForOrientation(orientationMode);
    }
  }, [orientationMode, ready, rebuildForOrientation]);

  const findWordAt = useCallback((cx: number, cy: number): WordCell | null => {
    const assets = assetsRef.current;
    if (!assets) return null;
    const rowIdx = Math.floor(cy / assets.rowHeight);
    const row = assets.rows[rowIdx];
    if (!row) return null;
    for (let i = 0; i < row.length; i++) {
      const cell = row[i];
      if (cx >= cell.x && cx <= cell.x + cell.w) return cell;
    }
    return row[Math.floor(row.length / 2)] ?? null;
  }, []);

  const clientToStage = useCallback(
    (clientX: number, clientY: number) => {
      const stage = stageRef.current;
      if (!stage) return { x: 0, y: 0, w: 1, h: 1 };
      const rect = stage.getBoundingClientRect();
      if (isRotatedFallback) {
        const stageW = stage.offsetWidth || rect.height;
        const stageH = stage.offsetHeight || rect.width;
        return { x: clientY - rect.top, y: rect.right - clientX, w: stageW, h: stageH };
      }
      return { x: clientX - rect.left, y: clientY - rect.top, w: rect.width || 1, h: rect.height || 1 };
    },
    [isRotatedFallback]
  );

  const stageToMosaic = useCallback((sx: number, sy: number, sw: number, sh: number) => {
    const assets = assetsRef.current;
    if (!assets) return { cx: 0, cy: 0 };
    const { scale, offsetX, offsetY } = camRef.current;
    // Full-bleed edge-to-edge COVER scale so zero empty background bars ever show!
    const baseScale = Math.max(sw / assets.width, sh / assets.height);
    const effScale = baseScale * scale;
    const drawX = sw / 2 + offsetX - (assets.width * effScale) / 2;
    const drawY = sh / 2 + offsetY - (assets.height * effScale) / 2;
    return {
      cx: (sx - drawX) / effScale,
      cy: (sy - drawY) / effScale,
    };
  }, []);

  const enterFullscreenRotate = useCallback(async () => {
    const outer = outerRef.current;
    try {
      if (outer && outer.requestFullscreen && !document.fullscreenElement) {
        await outer.requestFullscreen();
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock('landscape');
        setIsRotatedFallback(false);
        return;
      }
    } catch {
      // Seamless CSS 90° rotate fallback
    }
    if (window.innerWidth < window.innerHeight) {
      setIsRotatedFallback(true);
    }
  }, []);

  const exitFullscreenRotate = useCallback(async () => {
    setIsRotatedFallback(false);
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        unlock?: () => void;
      };
      orientation?.unlock?.();
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore
    }
  }, []);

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

  const toggleFullscreenRotate = useCallback(() => {
    revealControlsBriefly();
    if (isRotatedFallback || isNativeFullscreen) {
      void exitFullscreenRotate();
    } else {
      void enterFullscreenRotate();
    }
  }, [
    revealControlsBriefly,
    isRotatedFallback,
    isNativeFullscreen,
    enterFullscreenRotate,
    exitFullscreenRotate,
  ]);

  const handleClose = useCallback(() => {
    setIsRotatedFallback(false);
    try {
      const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void };
      orientation?.unlock?.();
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore
    }
    onClose?.();
  }, [onClose]);

  const handleDownload = useCallback(() => {
    if (downloading) return;
    setDownloading(true);
    revealControlsBriefly();
    downloadUltraHdPortrait(imgRef.current, orientationMode, assetsRef.current, () => {
      setDownloading(false);
    });
  }, [downloading, orientationMode, revealControlsBriefly]);

  useEffect(() => {
    const onFsChange = () => setIsNativeFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (startInFullscreenRotate) {
      void enterFullscreenRotate();
    }
  }, [startInFullscreenRotate, enterFullscreenRotate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isRotatedFallback) setIsRotatedFallback(false);
        else handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isRotatedFallback, handleClose]);

  const clampOffsets = useCallback((scale: number, offX: number, offY: number) => {
    const { w, h } = stageSizeRef.current;
    const maxPanX = Math.max(w * 0.42, w * (scale - 0.72) * 0.65);
    const maxPanY = Math.max(h * 0.42, h * (scale - 0.72) * 0.65);
    return { x: clamp(offX, -maxPanX, maxPanX), y: clamp(offY, -maxPanY, maxPanY) };
  }, []);

  const applyZoom = useCallback(
    (factor: number, pivotStageX?: number, pivotStageY?: number) => {
      userTookControlRef.current = true;
      revealControlsBriefly();
      const { w, h } = stageSizeRef.current;
      const oldScale = targetCamRef.current.scale;
      const newScale = clamp(oldScale * factor, 1.0, 9.5);
      const ratio = newScale / oldScale;
      const px = (pivotStageX ?? w / 2) - w / 2;
      const py = (pivotStageY ?? h / 2) - h / 2;
      const clamped = clampOffsets(
        newScale,
        px - (px - targetCamRef.current.offsetX) * ratio,
        py - (py - targetCamRef.current.offsetY) * ratio
      );
      targetCamRef.current = { scale: newScale, offsetX: clamped.x, offsetY: clamped.y };
      setZoomDisplay(Math.round(newScale * 100));
    },
    [clampOffsets, revealControlsBriefly]
  );

  const handleResetView = useCallback(() => {
    userTookControlRef.current = true;
    revealControlsBriefly();
    targetCamRef.current = { scale: 1, offsetX: 0, offsetY: 0 };
    setZoomDisplay(100);
  }, [revealControlsBriefly]);

  const handleReplay = useCallback(() => {
    userTookControlRef.current = false;
    setControlsVisible(false);
    targetCamRef.current = { scale: 1, offsetX: 0, offsetY: 0 };
    camRef.current = { scale: 4.8, offsetX: 0, offsetY: -8 };
    setZoomDisplay(100);
    spotlightRef.current.active = false;
    animStartRef.current = performance.now();
  }, []);

  // Main 60fps pure edge-to-edge full-bleed render loop
  useEffect(() => {
    if (!ready) return;
    let rafId = 0;

    const renderFrame = (now: number) => {
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      const assets = assetsRef.current;
      if (!canvas || !stage || !assets) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const cssW = stage.offsetWidth || 800;
      const cssH = stage.offsetHeight || 600;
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
      const elapsed = Math.max(0, now - animStartRef.current);
      const tSec = now * 0.001;

      let introHeroAlpha = 0;
      if (!userTookControlRef.current) {
        if (elapsed < 1150) {
          const p = elapsed / 1150;
          const zoom = 4.9 - 0.45 * easeOutCubic(p);
          introHeroAlpha = 1 - smoothstep(0.66, 1.0, p);
          camRef.current = { scale: zoom, offsetX: 0, offsetY: 0 };
        } else if (elapsed < REVEAL_DURATION_MS) {
          const p = (elapsed - 1150) / (REVEAL_DURATION_MS - 1150);
          const zoom = 1 + 3.45 * (1 - easeInOutQuart(p));
          camRef.current = { scale: zoom, offsetX: 0, offsetY: 0 };
        } else {
          camRef.current.scale += (targetCamRef.current.scale - camRef.current.scale) * 0.14;
          camRef.current.offsetX += (targetCamRef.current.offsetX - camRef.current.offsetX) * 0.14;
          camRef.current.offsetY += (targetCamRef.current.offsetY - camRef.current.offsetY) * 0.14;
        }
      } else {
        camRef.current.scale += (targetCamRef.current.scale - camRef.current.scale) * 0.16;
        camRef.current.offsetX += (targetCamRef.current.offsetX - camRef.current.offsetX) * 0.16;
        camRef.current.offsetY += (targetCamRef.current.offsetY - camRef.current.offsetY) * 0.16;
      }

      if (now - lastUiSyncRef.current > 110 && !userTookControlRef.current && elapsed < REVEAL_DURATION_MS) {
        lastUiSyncRef.current = now;
        setZoomDisplay(Math.round(camRef.current.scale * 100));
      }

      // Rich deep espresso canvas fill underneath dense letters
      ctx.fillStyle = '#070302';
      ctx.fillRect(0, 0, cssW, cssH);

      // Edge-to-edge full-bleed COVER scaling: ZERO empty margins top-to-bottom on phones!
      const { scale, offsetX, offsetY } = camRef.current;
      const baseScale = Math.max(cssW / assets.width, cssH / assets.height);
      const effScale = baseScale * scale;
      const drawW = assets.width * effScale;
      const drawH = assets.height * effScale;
      const drawX = cssW / 2 + offsetX - drawW / 2;
      const drawY = cssH / 2 + offsetY - drawH / 2;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.21 + 0.05 * Math.sin(tSec * 1.1);
      ctx.drawImage(assets.glowCanvas, drawX, drawY, drawW, drawH);
      ctx.restore();

      ctx.drawImage(assets.portraitCanvas, drawX, drawY, drawW, drawH);

      // Opening glowing "I love you" reveal
      if (introHeroAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = introHeroAlpha;
        ctx.fillStyle = 'rgba(10, 5, 3, 0.52)';
        ctx.fillRect(0, 0, cssW, cssH);

        const echoes = [
          { t: 'मुझे तुमसे प्यार है', x: 0.25, y: 0.32, s: 0.044 },
          { t: 'Ti amo', x: 0.76, y: 0.3, s: 0.045 },
          { t: 'Aš tave myliu', x: 0.28, y: 0.68, s: 0.042 },
          { t: '사랑해', x: 0.76, y: 0.67, s: 0.042 },
        ];
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const e of echoes) {
          const fs = Math.max(18, Math.min(42, Math.min(cssW, cssH) * e.s * 1.4));
          ctx.font = `600 ${fs}px "Noto Sans Devanagari", Georgia, serif`;
          ctx.fillStyle = 'rgba(220, 165, 112, 0.3)';
          ctx.fillText(e.t, cssW * e.x, cssH * e.y);
        }

        const heroSize = Math.max(42, Math.min(110, Math.min(cssW, cssH) * 0.145));
        ctx.font = `700 ${heroSize}px Georgia, "Noto Serif", serif`;
        ctx.shadowColor = 'rgba(255, 195, 118, 0.9)';
        ctx.shadowBlur = 30;
        ctx.fillStyle = '#FFF4DF';
        ctx.fillText('I love you', cssW / 2, cssH * 0.49);
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('I love you', cssW / 2, cssH * 0.49);
        ctx.restore();
      }

      // Interactive glowing circular magnifier lens + language name badge
      const spot = spotlightRef.current;
      if (spot.active && introHeroAlpha < 0.15) {
        const lx = spot.screenX;
        const ly = spot.screenY;
        const lensRadius = clamp(Math.min(cssW, cssH) * 0.105, 42, 68);
        const magZoom = 2.6;

        ctx.save();
        const haloGrad = ctx.createRadialGradient(lx, ly, lensRadius * 0.35, lx, ly, lensRadius * 2.0);
        haloGrad.addColorStop(0, 'rgba(255, 224, 186, 0.16)');
        haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(lx, ly, lensRadius * 2.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';

        ctx.beginPath();
        ctx.arc(lx, ly, lensRadius, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = '#0B0503';
        ctx.fillRect(lx - lensRadius, ly - lensRadius, lensRadius * 2, lensRadius * 2);

        const srcHalfW = lensRadius / (effScale * magZoom);
        const srcHalfH = lensRadius / (effScale * magZoom);
        ctx.filter = 'brightness(1.22) contrast(1.1)';
        ctx.drawImage(
          assets.portraitCanvas,
          spot.canvasX - srcHalfW,
          spot.canvasY - srcHalfH,
          srcHalfW * 2,
          srcHalfH * 2,
          lx - lensRadius,
          ly - lensRadius,
          lensRadius * 2,
          lensRadius * 2
        );
        ctx.filter = 'none';
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = 'rgba(255, 244, 224, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.shadowColor = 'rgba(255, 210, 155, 0.65)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(lx, ly, lensRadius, 0, Math.PI * 2);
        ctx.stroke();

        const pillText = spot.lang;
        ctx.font = '600 11.5px "Noto Sans Devanagari", system-ui, sans-serif';
        const pillW = Math.max(64, ctx.measureText(pillText).width + 20);
        const pillH = 22;
        const pillX = clamp(lx - pillW / 2, 10, cssW - pillW - 10);
        const pillY = ly - lensRadius - 30 > 12 ? ly - lensRadius - 30 : ly + lensRadius + 10;

        ctx.shadowBlur = 8;
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.fillStyle = 'rgba(20, 11, 8, 0.82)';
        ctx.strokeStyle = 'rgba(255, 224, 185, 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 999);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFF4E0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pillText, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [ready]);

  const updateSpotlightAtClient = useCallback(
    (clientX: number, clientY: number) => {
      const { x, y, w, h } = clientToStage(clientX, clientY);
      const { cx, cy } = stageToMosaic(x, y, w, h);
      const cell = findWordAt(cx, cy);
      spotlightRef.current = {
        active: true,
        canvasX: cx,
        canvasY: cy,
        screenX: x,
        screenY: y,
        lang: cell?.lang ?? 'English',
        text: cell?.text ?? 'I love you',
      };
    },
    [clientToStage, stageToMosaic, findWordAt]
  );

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      const { x, y } = clientToStage(e.clientX, e.clientY);
      applyZoom(e.deltaY < 0 ? 1.18 : 1 / 1.18, x, y);
    },
    [clientToStage, applyZoom]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (dragRef.current.active) {
        const { x, y } = clientToStage(e.clientX, e.clientY);
        const dx = x - dragRef.current.startX;
        const dy = y - dragRef.current.startY;
        if (Math.hypot(dx, dy) > 6) tapMetaRef.current.moved = true;
        const clamped = clampOffsets(
          targetCamRef.current.scale,
          dragRef.current.startOffX + dx,
          dragRef.current.startOffY + dy
        );
        targetCamRef.current.offsetX = clamped.x;
        targetCamRef.current.offsetY = clamped.y;
      }
      updateSpotlightAtClient(e.clientX, e.clientY);
    },
    [clientToStage, clampOffsets, updateSpotlightAtClient]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const { x, y } = clientToStage(e.clientX, e.clientY);
      tapMetaRef.current = { x, y, time: performance.now(), moved: false };
      userTookControlRef.current = true;
      dragRef.current = {
        active: true,
        startX: x,
        startY: y,
        startOffX: targetCamRef.current.offsetX,
        startOffY: targetCamRef.current.offsetY,
        pinching: false,
        pinchDist: 0,
        pinchScale: targetCamRef.current.scale,
      };
    },
    [clientToStage]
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
        userTookControlRef.current = true;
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
        spotlightRef.current.active = false;
      } else if (e.touches.length === 1) {
        const t = e.touches[0];
        const { x, y } = clientToStage(t.clientX, t.clientY);
        tapMetaRef.current = { x, y, time: performance.now(), moved: false };
        const shouldPan = touchMode === 'pan' || targetCamRef.current.scale > 1.18;
        if (shouldPan) {
          userTookControlRef.current = true;
          dragRef.current = {
            active: true,
            startX: x,
            startY: y,
            startOffX: targetCamRef.current.offsetX,
            startOffY: targetCamRef.current.offsetY,
            pinching: false,
            pinchDist: 0,
            pinchScale: targetCamRef.current.scale,
          };
        }
        if (touchMode === 'lens') {
          updateSpotlightAtClient(t.clientX, t.clientY);
        }
      }
    },
    [clientToStage, touchMode, updateSpotlightAtClient]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (e.touches.length === 2 && dragRef.current.pinching) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy) || 1;
        const newScale = clamp(dragRef.current.pinchScale * (dist / dragRef.current.pinchDist), 1.0, 9.5);
        const clamped = clampOffsets(newScale, targetCamRef.current.offsetX, targetCamRef.current.offsetY);
        targetCamRef.current = { scale: newScale, offsetX: clamped.x, offsetY: clamped.y };
        setZoomDisplay(Math.round(newScale * 100));
      } else if (e.touches.length === 1) {
        const t = e.touches[0];
        const { x, y } = clientToStage(t.clientX, t.clientY);
        if (Math.hypot(x - tapMetaRef.current.x, y - tapMetaRef.current.y) > 8) {
          tapMetaRef.current.moved = true;
        }
        if (dragRef.current.active && (touchMode === 'pan' || targetCamRef.current.scale > 1.18)) {
          const clamped = clampOffsets(
            targetCamRef.current.scale,
            dragRef.current.startOffX + (x - dragRef.current.startX),
            dragRef.current.startOffY + (y - dragRef.current.startY)
          );
          targetCamRef.current.offsetX = clamped.x;
          targetCamRef.current.offsetY = clamped.y;
        }
        if (touchMode === 'lens') {
          updateSpotlightAtClient(t.clientX, t.clientY);
        }
      }
    },
    [clientToStage, clampOffsets, touchMode, updateSpotlightAtClient]
  );

  const handleTouchEnd = useCallback(() => {
    dragRef.current.active = false;
    dragRef.current.pinching = false;
    if (!tapMetaRef.current.moved && performance.now() - tapMetaRef.current.time < 320) {
      spotlightRef.current.active = false;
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

  const isFullscreenLandscape = isRotatedFallback || isNativeFullscreen;

  const modalNode = (
    <div
      ref={outerRef}
      style={outerContainerStyle}
      className="bg-[#070302] select-none overflow-hidden"
    >
      {/* Pure 100% Full-Screen Edge-to-Edge Canvas Stage — ZERO app bars! */}
      <div
        ref={stageRef}
        onWheel={handleWheel}
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          dragRef.current.active = false;
          spotlightRef.current.active = false;
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="w-full h-full touch-none cursor-crosshair overflow-hidden"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#070302]">
            <div className="w-8 h-8 rounded-full border-2 border-[#E5B883]/30 border-t-[#E5B883] animate-spin" />
          </div>
        )}
      </div>

      {/* Always-visible top-right Replay circle + crisp White X close button */}
      <div
        className="absolute z-50 flex items-center gap-2.5"
        style={{
          position: 'absolute',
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
          aria-label="Replay reveal"
          title="Replay"
        >
          <RotateCcw className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
        </button>

        {onClose && (
          <button
            type="button"
            onClick={handleClose}
            className="w-10 h-10 rounded-full bg-black/65 hover:bg-white border-2 border-white text-white hover:text-black flex items-center justify-center shadow-[0_4px_16px_rgba(0,0,0,0.65)] transition-colors"
            aria-label="Close and return to folder"
            title="Close"
          >
            <X className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
          </button>
        )}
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
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#120A07]/85 hover:bg-[#24140E] border border-[#E5B883]/50 text-[#FFE9CA] text-xs font-ui-hi backdrop-blur-md shadow-xl transition-colors disabled:opacity-70"
          aria-label="Download Ultra-HD portrait"
          title="Download Ultra-HD PNG"
        >
          {downloading ? (
            <span className="w-4 h-4 rounded-full border-2 border-[#FFE9CA]/30 border-t-[#FFE9CA] animate-spin" />
          ) : (
            <Download className="w-4 h-4" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{downloading ? 'Saving HD…' : 'HD Download'}</span>
        </button>

        <button
          type="button"
          onClick={toggleFullscreenRotate}
          className="p-2 rounded-full bg-[#120A07]/85 hover:bg-[#24140E] border border-[#E5B883]/45 text-[#FFE9CA] backdrop-blur-md shadow-xl transition-colors"
          aria-label="Rotate full screen"
          title="Rotate full screen"
        >
          {isFullscreenLandscape ? (
            <Minimize2 className="w-4 h-4" aria-hidden="true" />
          ) : (
            <RotateCw className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Tap-to-Reveal Bottom Zoom & Mode Pill (Hidden by default on mobile!) */}
      <div
        className={`absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-30 flex items-center gap-1.5 transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            revealControlsBriefly();
            setTouchMode((m) => (m === 'lens' ? 'pan' : 'lens'));
          }}
          className="sm:hidden inline-flex items-center gap-1 px-2.5 py-2 rounded-full bg-[#120A07]/85 border border-[#E5B883]/45 text-[11px] font-ui-hi text-[#FFE9CA] backdrop-blur-md shadow-xl"
        >
          {touchMode === 'lens' ? (
            <>
              <Search className="w-3.5 h-3.5 text-[#E5B883]" aria-hidden="true" />
              <span>Lens</span>
            </>
          ) : (
            <>
              <Move className="w-3.5 h-3.5 text-[#E5B883]" aria-hidden="true" />
              <span>Pan</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-0.5 p-1 rounded-full bg-[#120A07]/85 border border-[#E5B883]/40 backdrop-blur-md shadow-xl">
          <button
            type="button"
            onClick={() => applyZoom(1 / 1.35)}
            className="p-2 rounded-full hover:bg-[#2F1A11] text-[#FFE8C8] transition-colors"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="px-1.5 text-[11px] font-mono tabular-nums text-[#E9CBA3] min-w-[40px] text-center">
            {zoomDisplay}%
          </span>
          <button
            type="button"
            onClick={() => applyZoom(1.35)}
            className="p-2 rounded-full hover:bg-[#2F1A11] text-[#FFE8C8] transition-colors"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="p-2 rounded-full hover:bg-[#2F1A11] text-[#FFE8C8] transition-colors"
            aria-label="Reset zoom"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};

/**
 * Clean, text-free interactive portrait preview inside Riya's folder with Download, Rotate, and Fullscreen icons.
 */
export const RiyaLovePortraitCard: React.FC = () => {
  const thumbRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<MosaicAssets | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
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
        const assets = buildMosaicAssets(img, 'landscape');
        assetsRef.current = assets;
        const c = thumbRef.current;
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#070302';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.22;
        ctx.drawImage(assets.glowCanvas, 0, 0, c.width, c.height);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.drawImage(assets.portraitCanvas, 0, 0, c.width, c.height);
        setThumbReady(true);
      } catch {
        // Leave clean dark frame
      }
    };
    return () => {
      cancelled = true;
    };
  }, []);

  const openPortrait = (rotateOnOpen: boolean) => {
    setAutoRotate(rotateOnOpen);
    setModalOpen(true);
  };

  const handleQuickDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    downloadUltraHdPortrait(imgRef.current, 'landscape', assetsRef.current, () => {
      setDownloading(false);
    });
  };

  return (
    <>
      <section className="relative overflow-hidden rounded-2xl border border-[#C9A042]/45 bg-[#070302] shadow-[0_18px_48px_rgba(18,27,54,0.28)] max-w-2xl mx-auto">
        <div
          role="button"
          tabIndex={0}
          onClick={() => openPortrait(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openPortrait(false);
            }
          }}
          className="group relative aspect-[16/9] w-full cursor-pointer overflow-hidden focus:outline-none focus:ring-2 focus:ring-[#C9A042]"
          aria-label="Open portrait"
        >
          <canvas
            ref={thumbRef}
            width={1200}
            height={675}
            className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02] ${
              thumbReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {!thumbReady && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 rounded-full border-2 border-[#E5B883]/30 border-t-[#E5B883] animate-spin" />
            </div>
          )}

          {/* Minimal floating icons only — Download, Rotate Full, Fullscreen */}
          <div className="absolute right-3 bottom-3 sm:right-4 sm:bottom-4 z-10 flex items-center gap-2">
            <button
              type="button"
              onClick={handleQuickDownload}
              disabled={downloading}
              className="p-2.5 rounded-full bg-[#120A07]/82 hover:bg-[#2B1710] border border-[#E5B883]/50 text-[#FFE7C6] backdrop-blur-md shadow-lg transition-colors disabled:opacity-70"
              aria-label="Download Ultra-HD portrait"
              title="Download Ultra-HD PNG"
            >
              {downloading ? (
                <span className="block w-4 h-4 rounded-full border-2 border-[#FFE7C6]/30 border-t-[#FFE7C6] animate-spin" />
              ) : (
                <Download className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openPortrait(true);
              }}
              className="p-2.5 rounded-full bg-[#120A07]/82 hover:bg-[#2B1710] border border-[#E5B883]/50 text-[#FFE7C6] backdrop-blur-md shadow-lg transition-colors"
              aria-label="Full screen rotate"
              title="Full screen rotate"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openPortrait(false);
              }}
              className="p-2.5 rounded-full bg-[#120A07]/82 hover:bg-[#2B1710] border border-[#E5B883]/50 text-[#FFE7C6] backdrop-blur-md shadow-lg transition-colors"
              aria-label="Full screen"
              title="Full screen"
            >
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {modalOpen && (
        <RiyaLovePortraitModal
          onClose={() => setModalOpen(false)}
          startInFullscreenRotate={autoRotate}
        />
      )}
    </>
  );
};
