import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Maximize2,
  Minimize2,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import macroRoseUrl from '../assets/images/macro_white_rose_1798193235434.jpg';
import macroDaisyUrl from '../assets/images/macro_white_daisy_1798193237560.jpg';
import macroPeonyUrl from '../assets/images/macro_white_peony_1798193237240.jpg';
import macroDahliaUrl from '../assets/images/macro_white_dahlia_1798193238033.jpg';
import macroJasmineUrl from '../assets/images/macro_white_jasmine_1798193277299.jpg';
import macroMarigoldUrl from '../assets/images/macro_white_marigold_1798193277876.jpg';

// Exact user-supplied photo of Riya (160 × 286)
const RIYA_GARDEN_SOURCE = '/assets/aistudio/1_8e35d53c.png';

// Master resolution for ultra-sharp real-flower portrait (zero animation — pure static art!)
const MASTER_W = 2000;
const MASTER_H = 2600;
const SPRITE_SZ = 64; // crisp supersampled detail + fast mobile render

// Exact normalized coordinates from full 160×286 photo (y=0.128..0.935 cuts only top Instagram bar)
const CROP_Y0_FRAC = 0.126;
const CROP_Y1_FRAC = 0.935;

interface MosaicCache {
  canvas: HTMLCanvasElement;
  flowerCount: number;
}

let sharedMosaicPromise: Promise<MosaicCache | null> | null = null;
let sharedMosaicResult: MosaicCache | null = null;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function makeRng(seedStart: number) {
  let s = seedStart >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Extracts a razor-clean RGBA flower sprite from a real macro studio photograph on pure black (#000000).
 * Border flood-fill keeps dark shadow crevices INSIDE real petals/centers opaque while stripping the outer
 * black background completely cleanly (zero halo, zero holes!).
 * Neutralizes RGB to crisp high-contrast luminance so tinting with Riya's exact photo colors preserves
 * every real vein, petal fold, stamen, and depth shadow!
 */
function extractRealFlowerSprite(img: HTMLImageElement, keepWarmCenter = false): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = SPRITE_SZ;
  c.height = SPRITE_SZ;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, SPRITE_SZ, SPRITE_SZ);

  const imgData = ctx.getImageData(0, 0, SPRITE_SZ, SPRITE_SZ);
  const d = imgData.data;
  const total = SPRITE_SZ * SPRITE_SZ;

  // Flood-fill from all 4 outer borders through dark background pixels
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isDarkBg = (idx: number) => {
    const i = idx * 4;
    const mx = Math.max(d[i], d[i + 1], d[i + 2]);
    return mx < 22;
  };

  const push = (idx: number) => {
    if (isBg[idx]) return;
    if (isDarkBg(idx)) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < SPRITE_SZ; x++) {
    push(x);
    push((SPRITE_SZ - 1) * SPRITE_SZ + x);
  }
  for (let y = 0; y < SPRITE_SZ; y++) {
    push(y * SPRITE_SZ);
    push(y * SPRITE_SZ + SPRITE_SZ - 1);
  }

  while (head < tail) {
    const cur = queue[head++];
    const x = cur % SPRITE_SZ;
    const y = (cur - x) / SPRITE_SZ;
    if (x > 0) push(cur - 1);
    if (x < SPRITE_SZ - 1) push(cur + 1);
    if (y > 0) push(cur - SPRITE_SZ);
    if (y < SPRITE_SZ - 1) push(cur + SPRITE_SZ);
  }

  // Convert outer edges cleanly & preserve crisp photographic shading inside petals
  for (let idx = 0; idx < total; idx++) {
    const i = idx * 4;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const mx = Math.max(r, g, b);

    if (isBg[idx]) {
      d[i + 3] = 0;
      continue;
    }

    // Soft anti-aliased edge on pixels bordering background
    const x = idx % SPRITE_SZ;
    const y = (idx - x) / SPRITE_SZ;
    const touchesBg =
      (x > 0 && isBg[idx - 1]) ||
      (x < SPRITE_SZ - 1 && isBg[idx + 1]) ||
      (y > 0 && isBg[idx - SPRITE_SZ]) ||
      (y < SPRITE_SZ - 1 && isBg[idx + SPRITE_SZ]);

    let alpha = 255;
    if (touchesBg && mx < 90) {
      alpha = Math.round(smoothstep(16, 78, mx) * 255);
    }

    // Preserve real petal depth shadows with crisp normalized luminance
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const norm = clamp(Math.pow(lum / 236, 0.78) * 255, 0, 255);

    if (keepWarmCenter) {
      // Gently retain daisy's subtle golden pollen texture in neutral range
      const sat = mx - Math.min(r, g, b);
      const warmMix = clamp(sat / 160, 0, 0.35);
      d[i] = clamp(Math.round(norm * (1 - warmMix) + Math.min(255, r * 1.12) * warmMix), 0, 255);
      d[i + 1] = clamp(Math.round(norm * (1 - warmMix) + Math.min(255, g * 1.05) * warmMix), 0, 255);
      d[i + 2] = clamp(Math.round(norm * (1 - warmMix) + b * warmMix), 0, 255);
    } else {
      d[i] = Math.round(norm);
      d[i + 1] = Math.round(norm);
      d[i + 2] = Math.round(norm);
    }
    d[i + 3] = alpha;
  }

  ctx.putImageData(imgData, 0, 0);
  return c;
}

/**
 * Cleanly separates Riya's complete silhouette (full top hair crown, lush flowing left hair,
 * right hair sweep behind her cheek, complete face, neck & yellow dupatta) from the flat wooden door
 * on the right/top-right corner — ZERO holes punched in her dark brown hair!
 */
function silhouetteAlpha(ox: number, oy: number): number {
  // Top hair crown contour (starts softly beneath cropped top bar at oy=0.126)
  if (oy < 0.25) {
    const crownXCenter = 0.42;
    const dx = (ox - crownXCenter) / (0.31 + (oy - 0.126) * 0.9);
    const crownDist = Math.abs(dx);
    if (oy < 0.138) return 0;
    const yArch = 0.138 + Math.pow(crownDist, 2.2) * 0.105;
    if (oy < yArch - 0.015) return 0;
    if (oy < yArch + 0.015) return smoothstep(yArch - 0.015, yArch + 0.015, oy);
  }

  // Right silhouette boundary (exact contour separating hair/shoulder from wooden door panel)
  let rightEdge = 1.0;
  if (oy < 0.20) {
    rightEdge = 0.61 + smoothstep(0.14, 0.20, oy) * 0.08;
  } else if (oy < 0.34) {
    rightEdge = 0.69 + smoothstep(0.20, 0.34, oy) * 0.04;
  } else if (oy < 0.50) {
    rightEdge = 0.73 + smoothstep(0.34, 0.50, oy) * 0.03;
  } else if (oy < 0.61) {
    // Hair gently curves into right yellow dupatta shoulder
    rightEdge = 0.76 + smoothstep(0.50, 0.61, oy) * 0.24;
  } else {
    rightEdge = 1.0;
  }

  if (ox > rightEdge + 0.025) return 0;
  let alpha = ox > rightEdge - 0.025 ? 1 - smoothstep(rightEdge - 0.025, rightEdge + 0.025, ox) : 1;

  // Tiny upper-left sliver above hair sweep
  if (oy < 0.24) {
    const leftEdge = 0.16 - smoothstep(0.14, 0.24, oy) * 0.16;
    if (ox < leftEdge - 0.02) return 0;
    if (ox < leftEdge + 0.02) alpha *= smoothstep(leftEdge - 0.02, leftEdge + 0.02, ox);
  }

  // Soft natural vignette along very bottom dupatta edge
  if (oy > 0.89) {
    alpha *= 1 - smoothstep(0.89, 0.935, oy) * 0.45;
  }

  return alpha;
}

/** Stamps a single real photographic flower tinted with exact local RGB onto the target canvas */
function stampRealFlower(
  ctx: CanvasRenderingContext2D,
  tempCanvas: HTMLCanvasElement,
  tempCtx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  x: number,
  y: number,
  size: number,
  angle: number,
  r: number,
  g: number,
  b: number,
  alpha: number
) {
  tempCtx.globalCompositeOperation = 'source-over';
  tempCtx.clearRect(0, 0, SPRITE_SZ, SPRITE_SZ);
  tempCtx.drawImage(sprite, 0, 0);
  tempCtx.globalCompositeOperation = 'multiply';
  tempCtx.fillStyle = `rgb(${r},${g},${b})`;
  tempCtx.fillRect(0, 0, SPRITE_SZ, SPRITE_SZ);
  tempCtx.globalCompositeOperation = 'destination-in';
  tempCtx.drawImage(sprite, 0, 0);
  tempCtx.globalCompositeOperation = 'source-over';

  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(tempCanvas, -size / 2, -size / 2, size, size);
  ctx.restore();
}

/** Subtle rich midnight background behind the pure flower sketch */
function drawCleanMidnightBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number) {
  const bg = ctx.createRadialGradient(w * 0.48, h * 0.36, w * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  bg.addColorStop(0, '#18111E');
  bg.addColorStop(0.55, '#0B0812');
  bg.addColorStop(1, '#040308');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft warm rim-aura right behind her dark brown hair crown so the full hairstyle separates crisply!
  const aura = ctx.createRadialGradient(w * 0.42, h * 0.32, w * 0.08, w * 0.44, h * 0.38, w * 0.52);
  aura.addColorStop(0, 'rgba(255, 224, 198, 0.20)');
  aura.addColorStop(0.5, 'rgba(186, 146, 134, 0.09)');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, w, h);

  // Very delicate faint stardust (kept minimal so sketch stays 100% the hero!)
  for (let i = 0; i < 110; i++) {
    const sx = rng() * w;
    const sy = rng() * h;
    const sr = 0.7 + Math.pow(rng(), 2.8) * 2.2;
    ctx.fillStyle = `rgba(255, 246, 232, ${0.14 + rng() * 0.34})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Generates an ultra-dense (~17,000+ flowers), razor-sharp portrait of Riya
 * constructed 100% from 6 REAL macro studio photographs of flowers (Rose, Daisy, Peony, Dahlia, Jasmine, Marigold).
 *
 * ZERO animation, ZERO flat photo overlay, ZERO cartoon circles!
 * Complete hair crown + flowing left/right hair + razor-sharp eyes/eyebrows/catchlights +
 * vivid natural berry-rose lips + golden earring + full neck + yellow mirror-work dupatta!
 */
function buildUltraDenseRealFlowerPortrait(
  riyaImg: HTMLImageElement,
  sprites: HTMLCanvasElement[]
): MosaicCache {
  const rng = makeRng(20270518);
  const srcW = riyaImg.naturalWidth || 160;
  const srcH = riyaImg.naturalHeight || 286;

  const cropY0 = Math.round(srcH * CROP_Y0_FRAC);
  const cropY1 = Math.round(srcH * CROP_Y1_FRAC);
  const cropH = cropY1 - cropY0;
  const cropW = srcW;

  // High-res upsampled pixel map of Riya's cropped portrait
  const sampleW = 360;
  const sampleH = Math.round(sampleW * (cropH / cropW));
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = sampleW;
  sampleCanvas.height = sampleH;
  const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true })!;
  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = 'high';
  sCtx.drawImage(riyaImg, 0, cropY0, cropW, cropH, 0, 0, sampleW, sampleH);
  const rawPixels = sCtx.getImageData(0, 0, sampleW, sampleH).data;

  // Build an unsharp-masked copy so eyes, brows, lashes, nose & lips stay razor crisp even as flowers!
  const sharpPixels = new Uint8ClampedArray(rawPixels.length);
  for (let y = 0; y < sampleH; y++) {
    for (let x = 0; x < sampleW; x++) {
      const idx = (y * sampleW + x) * 4;
      if (x === 0 || y === 0 || x === sampleW - 1 || y === sampleH - 1) {
        sharpPixels[idx] = rawPixels[idx];
        sharpPixels[idx + 1] = rawPixels[idx + 1];
        sharpPixels[idx + 2] = rawPixels[idx + 2];
        sharpPixels[idx + 3] = 255;
        continue;
      }
      const l = idx - 4;
      const r = idx + 4;
      const u = idx - sampleW * 4;
      const d = idx + sampleW * 4;
      for (let c = 0; c < 3; c++) {
        const blur = (rawPixels[l + c] + rawPixels[r + c] + rawPixels[u + c] + rawPixels[d + c]) * 0.25;
        const val = rawPixels[idx + c];
        sharpPixels[idx + c] = clamp(Math.round(val + (val - blur) * 1.45), 0, 255);
      }
      sharpPixels[idx + 3] = 255;
    }
  }

  // Output master canvas
  const out = document.createElement('canvas');
  out.width = MASTER_W;
  out.height = MASTER_H;
  const ctx = out.getContext('2d')!;
  drawCleanMidnightBackdrop(ctx, MASTER_W, MASTER_H, rng);

  // Fit portrait generously inside 2000×2600 keeping full hair crown, left/right hair, neck & dupatta
  const portraitAspect = cropW / cropH;
  let drawH = MASTER_H * 0.96;
  let drawW = drawH * portraitAspect;
  if (drawW > MASTER_W * 0.94) {
    drawW = MASTER_W * 0.94;
    drawH = drawW / portraitAspect;
  }
  const offX = (MASTER_W - drawW) / 2;
  const offY = (MASTER_H - drawH) / 2;

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = SPRITE_SZ;
  tempCanvas.height = SPRITE_SZ;
  const tempCtx = tempCanvas.getContext('2d')!;

  const sampleRGB = (nx: number, ny: number) => {
    const px = clamp(Math.floor(nx * (sampleW - 1)), 0, sampleW - 1);
    const py = clamp(Math.floor(ny * (sampleH - 1)), 0, sampleH - 1);
    const i = (py * sampleW + px) * 4;
    return [sharpPixels[i], sharpPixels[i + 1], sharpPixels[i + 2]] as const;
  };

  // Exact anatomy detectors using original full-image coordinates (ox, oy)
  const classifyRegion = (ox: number, oy: number, r: number, g: number, b: number) => {
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const isLeftBrow = ox >= 0.275 && ox <= 0.44 && oy >= 0.305 && oy <= 0.352;
    const isRightBrow = ox >= 0.50 && ox <= 0.645 && oy >= 0.322 && oy <= 0.368;
    const isLeftEye = ox >= 0.295 && ox <= 0.432 && oy >= 0.356 && oy <= 0.422;
    const isRightEye = ox >= 0.502 && ox <= 0.618 && oy >= 0.37 && oy <= 0.428;
    const isEye = isLeftEye || isRightEye;
    const isBrow = isLeftBrow || isRightBrow;
    const isLip = ox >= 0.34 && ox <= 0.555 && oy >= 0.488 && oy <= 0.556 && r - g > 20;
    const isLipZone = ox >= 0.335 && ox <= 0.565 && oy >= 0.482 && oy <= 0.562;
    const isNoseTip = ox >= 0.39 && ox <= 0.53 && oy >= 0.41 && oy <= 0.482;
    const isEarring = ox >= 0.14 && ox <= 0.205 && oy >= 0.425 && oy <= 0.478;
    const isFace = ox >= 0.155 && ox <= 0.715 && oy >= 0.245 && oy <= 0.65;
    const isYellowDupatta = oy >= 0.57 && r > 118 && g > 96 && b < 125;
    const isHair =
      !isEye &&
      !isBrow &&
      !isLip &&
      !isYellowDupatta &&
      !isEarring &&
      (oy < 0.30 || ox < 0.26 || ox > 0.64 || (lum < 0.38 && oy < 0.60));
    return { lum, isEye, isBrow, isLip, isLipZone, isNoseTip, isEarring, isFace, isYellowDupatta, isHair };
  };

  /** Natural photo-faithful color balancing with crisp separation for hair, eyes & lips */
  const adjustFlowerColor = (
    r: number,
    g: number,
    b: number,
    reg: ReturnType<typeof classifyRegion>,
    jit: number
  ): [number, number, number] => {
    let pr = r;
    let pg = g;
    let pb = b;

    if (reg.isLip) {
      // Exact vibrant natural berry-rose lips from Riya's photo with crisp definition
      pr = Math.round(r * 1.18 + 14);
      pg = Math.round(g * 0.88);
      pb = Math.round(b * 1.08 + 4);
    } else if (reg.isEye) {
      if (reg.lum < 0.28) {
        // Deep crisp dark brown iris, pupil & lash line
        pr = Math.round(r * 0.72);
        pg = Math.round(g * 0.68);
        pb = Math.round(b * 0.68);
      } else if (reg.lum > 0.58) {
        // Sparkling crisp white sclera & catchlights!
        pr = Math.round(r * 1.16 + 18);
        pg = Math.round(g * 1.14 + 16);
        pb = Math.round(b * 1.14 + 16);
      } else {
        // Soft warm iris amber/brown ring & lid fold
        pr = Math.round(r * 1.06 + 6);
        pg = Math.round(g * 1.02 + 2);
        pb = Math.round(b * 0.98 + 2);
      }
    } else if (reg.isBrow) {
      // Defined arched dark espresso eyebrows
      if (reg.lum < 0.42) {
        pr = Math.round(r * 0.74);
        pg = Math.round(g * 0.70);
        pb = Math.round(b * 0.68);
      } else {
        pr = Math.round(r * 1.08 + 6);
        pg = Math.round(g * 1.06 + 4);
        pb = Math.round(b * 1.04 + 2);
      }
    } else if (reg.isEarring) {
      pr = Math.round(r * 1.18 + 14);
      pg = Math.round(g * 1.12 + 10);
      pb = Math.round(b * 0.96);
    } else if (reg.isYellowDupatta) {
      // Rich sunlit golden-yellow dupatta & floral border
      pr = Math.round(r * 1.12 + 10);
      pg = Math.round(g * 1.08 + 6);
      pb = Math.round(b * 0.95 + 2);
    } else if (reg.isHair) {
      // Clearly sculpted espresso-brown / warm chestnut hair waves (visible against dark midnight sky!)
      const silkyLift = reg.lum < 0.20 ? 34 : reg.lum < 0.32 ? 26 : 16;
      pr = Math.round(r * 1.28 + silkyLift);
      pg = Math.round(g * 1.20 + silkyLift * 0.84);
      pb = Math.round(b * 1.22 + silkyLift * 0.88);
    } else {
      // Warm cream-peach natural skin tone across forehead, cheeks, nose, chin & neck
      pr = Math.round(r * 1.09 + 10);
      pg = Math.round(g * 1.06 + 6);
      pb = Math.round(b * 1.05 + 4);
    }

    return [
      clamp(Math.round(pr + jit), 0, 255),
      clamp(Math.round(pg + jit * 0.86), 0, 255),
      clamp(Math.round(pb + jit * 0.82), 0, 255),
    ];
  };

  /** Picks one of the 6 REAL photographic flower species naturally by anatomy */
  // 0=Rose, 1=Daisy, 2=Peony, 3=Dahlia, 4=Jasmine, 5=Marigold
  const pickSpecies = (reg: ReturnType<typeof classifyRegion>): number => {
    if (reg.isLip) {
      return rng() > 0.42 ? 0 : 2; // Velvet Roses & Peonies for lips!
    }
    if (reg.isEye) {
      if (reg.lum > 0.62) return 4; // Pure crisp white Jasmine for catchlights & sclera!
      if (reg.lum < 0.28) return rng() > 0.5 ? 3 : 0; // Dark Dahlias & Roses for pupil/iris/lashes
      return rng() > 0.5 ? 2 : 0;
    }
    if (reg.isBrow) {
      return rng() > 0.5 ? 3 : 5; // Tight Dahlias & Marigolds for brow texture
    }
    if (reg.isYellowDupatta) {
      const r = rng();
      return r < 0.42 ? 5 : r < 0.72 ? 1 : r < 0.88 ? 0 : 2; // Marigolds, Daisies & Roses!
    }
    if (reg.isHair) {
      const pool = [0, 3, 2, 5, 1]; // Lush Roses, Dahlias, Peonies & Chrysanthemums for silky hair waves!
      return pool[Math.floor(rng() * pool.length)];
    }
    // Delicate varied bouquet across face, cheeks, forehead, chin & neck
    const skinPool = [2, 0, 4, 1, 5];
    return skinPool[Math.floor(rng() * skinPool.length)];
  };

  let totalPlaced = 0;

  // Tightly-packed multi-scale jittered grid layers (~17,500 ultra-dense real flowers, zero gaps!)
  const layers = [
    // Layer 0: Solid lush base cushion covering complete hair, face, neck & yellow dupatta
    {
      stepX: 28,
      stepY: 26,
      sizeMin: 39,
      sizeMax: 49,
      jitter: 0.42,
      colorJit: 18,
      filter: () => true,
    },
    // Layer 1: Dense mid-resolution real flowers across full hair strands, neck & dupatta
    {
      stepX: 18.5,
      stepY: 17.5,
      sizeMin: 24,
      sizeMax: 31,
      jitter: 0.40,
      colorJit: 14,
      filter: (reg: ReturnType<typeof classifyRegion>) => !reg.isEye && !reg.isLipZone,
    },
    // Layer 2: Fine tight facial sculpting across forehead, cheeks, chin, nose, neck & crown highlight
    {
      stepX: 11.5,
      stepY: 11,
      sizeMin: 14.5,
      sizeMax: 19,
      jitter: 0.36,
      colorJit: 9,
      filter: (reg: ReturnType<typeof classifyRegion>, ox: number, oy: number) =>
        reg.isFace || reg.isEarring || (oy >= 0.14 && oy <= 0.62 && ox >= 0.05 && ox <= 0.74 && rng() > 0.35),
    },
    // Layer 3: RAZOR-SHARP micro real flowers for Eyes, Eyebrows, Eyelashes, Nose Tip, Lips & Earring!
    {
      stepX: 6.2,
      stepY: 5.8,
      sizeMin: 8.2,
      sizeMax: 11,
      jitter: 0.26,
      colorJit: 4,
      filter: (reg: ReturnType<typeof classifyRegion>) =>
        reg.isEye || reg.isBrow || reg.isLipZone || reg.isNoseTip || reg.isEarring,
    },
  ];

  // Collect & shuffle jittered positions within each layer for organic real bouquet blending
  for (let li = 0; li < layers.length; li++) {
    const L = layers[li];
    const items: Array<{ nx: number; ny: number; ox: number; oy: number; silAlpha: number }> = [];

    for (let py = 0; py < drawH; py += L.stepY) {
      for (let px = 0; px < drawW; px += L.stepX) {
        const jx = px + (rng() - 0.5) * L.stepX * L.jitter * 2;
        const jy = py + (rng() - 0.5) * L.stepY * L.jitter * 2;
        const nx = clamp(jx / drawW, 0, 1);
        const ny = clamp(jy / drawH, 0, 1);
        const ox = nx;
        const oy = CROP_Y0_FRAC + ny * (CROP_Y1_FRAC - CROP_Y0_FRAC);
        const silAlpha = silhouetteAlpha(ox, oy);
        if (silAlpha <= 0.04) continue;
        items.push({ nx, ny, ox, oy, silAlpha });
      }
    }

    // Fisher-Yates shuffle so overlapping flowers look naturally interwoven, never gridded!
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const [r, g, b] = sampleRGB(it.nx, it.ny);
      const reg = classifyRegion(it.ox, it.oy, r, g, b);
      if (!L.filter(reg, it.ox, it.oy)) continue;

      const [cr, cg, cb] = adjustFlowerColor(r, g, b, reg, (rng() - 0.5) * L.colorJit);
      const species = pickSpecies(reg);
      const sz = L.sizeMin + rng() * (L.sizeMax - L.sizeMin);
      const x = offX + it.nx * drawW;
      const y = offY + it.ny * drawH;
      const alpha = (li === 3 ? 0.99 : 0.96) * it.silAlpha;

      stampRealFlower(
        ctx,
        tempCanvas,
        tempCtx,
        sprites[species],
        x,
        y,
        sz,
        rng() * Math.PI * 2,
        cr,
        cg,
        cb,
        alpha
      );
      totalPlaced++;
    }
  }

  // Final razor-crisp eye catchlight sparkle florets (tiny pure ivory real jasmine blossoms!)
  for (const catchPt of [
    { ox: 0.355, oy: 0.388, sz: 6.4 },
    { ox: 0.548, oy: 0.398, sz: 6.2 },
  ]) {
    const ny = (catchPt.oy - CROP_Y0_FRAC) / (CROP_Y1_FRAC - CROP_Y0_FRAC);
    stampRealFlower(
      ctx,
      tempCanvas,
      tempCtx,
      sprites[4],
      offX + catchPt.ox * drawW,
      offY + ny * drawH,
      catchPt.sz,
      rng() * Math.PI * 2,
      255,
      252,
      246,
      0.92
    );
    totalPlaced++;
  }

  return { canvas: out, flowerCount: totalPlaced };
}

/** Ensures the 2000×2600 ultra-dense real-flower portrait is generated only once and cached! */
function getOrBuildSharedMosaic(): Promise<MosaicCache | null> {
  if (sharedMosaicResult) return Promise.resolve(sharedMosaicResult);
  if (sharedMosaicPromise) return sharedMosaicPromise;

  sharedMosaicPromise = Promise.all([
    loadImg(RIYA_GARDEN_SOURCE),
    loadImg(macroRoseUrl),
    loadImg(macroDaisyUrl),
    loadImg(macroPeonyUrl),
    loadImg(macroDahliaUrl),
    loadImg(macroJasmineUrl),
    loadImg(macroMarigoldUrl),
  ]).then(([riyaImg, rose, daisy, peony, dahlia, jasmine, marigold]) => {
    if (!riyaImg || !rose || !daisy || !peony || !dahlia || !jasmine || !marigold) {
      sharedMosaicPromise = null;
      return null;
    }
    try {
      const sprites = [
        extractRealFlowerSprite(rose, false),
        extractRealFlowerSprite(daisy, true),
        extractRealFlowerSprite(peony, false),
        extractRealFlowerSprite(dahlia, false),
        extractRealFlowerSprite(jasmine, false),
        extractRealFlowerSprite(marigold, false),
      ];
      const result = buildUltraDenseRealFlowerPortrait(riyaImg, sprites);
      sharedMosaicResult = result;
      return result;
    } catch {
      sharedMosaicPromise = null;
      return null;
    }
  });

  return sharedMosaicPromise;
}

/** Downloads the exact 2000×2600 lossless Ultra-HD PNG showing every individual real flower petal! */
function downloadUltraHdPortrait(mosaic: MosaicCache | null, onDone: () => void) {
  window.setTimeout(() => {
    try {
      if (!mosaic) {
        onDone();
        return;
      }
      const trigger = (url: string, revoke: boolean) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = 'riya-real-flowers-portrait-hd.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (revoke) setTimeout(() => URL.revokeObjectURL(url), 2500);
        onDone();
      };

      if (mosaic.canvas.toBlob) {
        mosaic.canvas.toBlob((blob) => {
          if (blob) trigger(URL.createObjectURL(blob), true);
          else trigger(mosaic.canvas.toDataURL('image/png'), false);
        }, 'image/png');
      } else {
        trigger(mosaic.canvas.toDataURL('image/png'), false);
      }
    } catch {
      onDone();
    }
  }, 16);
}

interface ModalProps {
  onClose: () => void;
}

/**
 * Pure static Ultra-HD fullscreen viewer for Riya's dense real-flower portrait.
 * ZERO animation — opens instantly at full 2000×2600 clarity with 800% zoom/pan & lossless HD PNG download!
 */
export const RiyaFlowerGardenModal: React.FC<ModalProps> = ({ onClose }) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mosaicRef = useRef<MosaicCache | null>(sharedMosaicResult);
  const hideTimerRef = useRef<number | null>(null);

  const [ready, setReady] = useState(Boolean(sharedMosaicResult));
  const [downloading, setDownloading] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [zoomDisplay, setZoomDisplay] = useState(100);
  const [isRotatedFallback, setIsRotatedFallback] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

  const camRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });
  const targetCamRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });
  const stageSizeRef = useRef({ w: 800, h: 900 });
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

  useEffect(() => {
    scheduleHideControls();
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [scheduleHideControls]);

  useEffect(() => {
    let cancelled = false;
    getOrBuildSharedMosaic().then((res) => {
      if (cancelled || !res) return;
      mosaicRef.current = res;
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const enterFullscreenRotate = useCallback(async () => {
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
      // Seamless CSS rotate fallback
    }
    if (window.innerWidth < window.innerHeight) setIsRotatedFallback(true);
  }, []);

  const exitFullscreenRotate = useCallback(async () => {
    setIsRotatedFallback(false);
    try {
      const orient = screen.orientation as ScreenOrientation & { unlock?: () => void };
      orient?.unlock?.();
      if (document.fullscreenElement) await document.exitFullscreen();
    } catch {
      // Ignore
    }
  }, []);

  const toggleRotate = useCallback(() => {
    revealControlsBriefly();
    if (isRotatedFallback || isNativeFullscreen) void exitFullscreenRotate();
    else void enterFullscreenRotate();
  }, [isRotatedFallback, isNativeFullscreen, revealControlsBriefly, enterFullscreenRotate, exitFullscreenRotate]);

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
    const onFs = () => setIsNativeFullscreen(Boolean(document.fullscreenElement));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    document.addEventListener('fullscreenchange', onFs);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      window.removeEventListener('keydown', onKey);
    };
  }, [handleClose]);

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
    const maxPanX = Math.max(w * 0.25, w * (scale - 0.85) * 0.65);
    const maxPanY = Math.max(h * 0.25, h * (scale - 0.85) * 0.65);
    return { x: clamp(ox, -maxPanX, maxPanX), y: clamp(oy, -maxPanY, maxPanY) };
  }, []);

  const applyZoom = useCallback(
    (factor: number, pxIn?: number, pyIn?: number) => {
      revealControlsBriefly();
      const { w, h } = stageSizeRef.current;
      const oldScale = targetCamRef.current.scale;
      const newScale = clamp(oldScale * factor, 1.0, 8.0);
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

  const handleDownload = useCallback(() => {
    if (downloading) return;
    setDownloading(true);
    revealControlsBriefly();
    downloadUltraHdPortrait(mosaicRef.current, () => setDownloading(false));
  }, [downloading, revealControlsBriefly]);

  // Smooth zoom/pan renderer drawing the cached 2000×2600 real-flower masterpiece cleanly
  useEffect(() => {
    if (!ready) return;
    let rafId = 0;

    const renderFrame = () => {
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      const mosaic = mosaicRef.current;
      if (!canvas || !stage || !mosaic) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const cssW = stage.offsetWidth || 800;
      const cssH = stage.offsetHeight || 900;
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

      camRef.current.scale += (targetCamRef.current.scale - camRef.current.scale) * 0.2;
      camRef.current.offsetX += (targetCamRef.current.offsetX - camRef.current.offsetX) * 0.2;
      camRef.current.offsetY += (targetCamRef.current.offsetY - camRef.current.offsetY) * 0.2;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#040308';
      ctx.fillRect(0, 0, cssW, cssH);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      ctx.save();
      ctx.translate(cssW / 2 + camRef.current.offsetX, cssH / 2 + camRef.current.offsetY);
      ctx.scale(camRef.current.scale, camRef.current.scale);

      const fitScale = Math.min(cssW / MASTER_W, cssH / MASTER_H) * 0.985;
      const dw = MASTER_W * fitScale;
      const dh = MASTER_H * fitScale;
      ctx.drawImage(mosaic.canvas, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [ready]);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      const { x, y } = clientToStage(e.clientX, e.clientY);
      applyZoom(e.deltaY < 0 ? 1.22 : 1 / 1.22, x, y);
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
        const newScale = clamp(dragRef.current.pinchScale * (dist / dragRef.current.pinchDist), 1.0, 8.0);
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
        zIndex: 9999,
      };
    }
    return {
      position: 'fixed',
      inset: 0,
      width: '100dvw',
      height: '100dvh',
      zIndex: 9999,
    };
  }, [isRotatedFallback]);

  const isHorizontal = isRotatedFallback || isNativeFullscreen;

  return (
    <div
      ref={outerRef}
      style={outerContainerStyle}
      className="bg-[#040308] select-none overflow-hidden"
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
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing overflow-hidden"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#040308]">
            <div className="w-9 h-9 rounded-full border-2 border-[#FFD79A]/30 border-t-[#FFD79A] animate-spin" />
          </div>
        )}
      </div>

      {/* Tap-to-Reveal Minimal Floating Controls */}
      <div
        className={`absolute top-3 right-3 sm:top-4 sm:right-4 z-30 flex items-center gap-2 transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading || !ready}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#120D22]/88 hover:bg-[#23193D] border border-[#FFE1B3]/40 text-[#FFF6EB] text-xs font-ui-hi backdrop-blur-md shadow-xl transition-colors disabled:opacity-70"
          aria-label="Download HD flower portrait PNG"
          title="Download HD PNG"
        >
          {downloading ? (
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#FFF6EB]/30 border-t-[#FFF6EB] animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{downloading ? 'Saving…' : 'HD PNG'}</span>
        </button>

        <button
          type="button"
          onClick={toggleRotate}
          className="p-2 rounded-full bg-[#120D22]/88 hover:bg-[#23193D] border border-[#FFE1B3]/40 text-[#FFF6EB] backdrop-blur-md shadow-xl transition-colors"
          aria-label="Rotate screen"
          title="Rotate"
        >
          {isHorizontal ? (
            <Minimize2 className="w-4 h-4" aria-hidden="true" />
          ) : (
            <RotateCw className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={handleClose}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#361426]/90 hover:bg-[#521D3A] border border-rose-300/45 text-white text-xs font-ui-hi font-medium backdrop-blur-md shadow-xl transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4" aria-hidden="true" />
          <span>Close</span>
        </button>
      </div>

      {/* Tap-to-Reveal Bottom Zoom Bar */}
      <div
        className={`absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-30 flex items-center gap-0.5 p-1 rounded-full bg-[#120D22]/88 border border-[#FFE1B3]/35 backdrop-blur-md shadow-xl transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={() => applyZoom(1 / 1.4)}
          className="p-2 rounded-full hover:bg-white/10 text-[#FFF6EB] transition-colors"
          aria-label="Zoom out"
        >
          <ZoomOut className="w-4 h-4" aria-hidden="true" />
        </button>
        <span className="px-1.5 text-[11px] font-mono tabular-nums text-[#F2DFC4] min-w-[44px] text-center">
          {zoomDisplay}%
        </span>
        <button
          type="button"
          onClick={() => applyZoom(1.4)}
          className="p-2 rounded-full hover:bg-white/10 text-[#FFF6EB] transition-colors"
          aria-label="Zoom in"
        >
          <ZoomIn className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleResetView}
          className="p-2 rounded-full hover:bg-white/10 text-[#FFF6EB] transition-colors"
          aria-label="Reset zoom"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

/**
 * Clean static portrait card placed directly beneath RiyaAsciiEyesCard.
 * Displays Riya's complete ultra-dense real-flower sketch immediately — zero intro animation!
 */
export const RiyaFlowerGardenCard: React.FC = () => {
  const thumbRef = useRef<HTMLCanvasElement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [thumbReady, setThumbReady] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getOrBuildSharedMosaic().then((mosaic) => {
      if (cancelled || !mosaic || !thumbRef.current) return;
      const c = thumbRef.current;
      const ctx = c.getContext('2d');
      if (!ctx) return;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#040308';
      ctx.fillRect(0, 0, c.width, c.height);

      const fit = Math.min(c.width / MASTER_W, c.height / MASTER_H) * 0.985;
      const dw = MASTER_W * fit;
      const dh = MASTER_H * fit;
      ctx.drawImage(mosaic.canvas, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
      setThumbReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleQuickDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    downloadUltraHdPortrait(sharedMosaicResult, () => setDownloading(false));
  };

  return (
    <>
      <section className="relative overflow-hidden rounded-2xl border border-[#FFE1B3]/35 bg-[#040308] shadow-[0_18px_48px_rgba(24,10,36,0.44)] max-w-xl mx-auto">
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
          className="group relative aspect-[10/13] w-full cursor-pointer overflow-hidden focus:outline-none focus:ring-2 focus:ring-[#FFE1B3]"
          aria-label="Open full resolution real flowers portrait"
        >
          <canvas
            ref={thumbRef}
            width={1000}
            height={1300}
            className={`w-full h-full object-contain transition-transform duration-500 group-hover:scale-[1.015] ${
              thumbReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {!thumbReady && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 rounded-full border-2 border-[#FFD79A]/30 border-t-[#FFD79A] animate-spin" />
            </div>
          )}

          {/* Minimal floating controls — HD Download + Fullscreen */}
          <div className="absolute right-3 bottom-3 sm:right-4 sm:bottom-4 z-10 flex items-center gap-2">
            <button
              type="button"
              onClick={handleQuickDownload}
              disabled={downloading || !thumbReady}
              className="p-2.5 rounded-full bg-[#120D22]/85 hover:bg-[#23193D] border border-[#FFE1B3]/45 text-[#FFF6EB] backdrop-blur-md shadow-lg transition-colors disabled:opacity-70"
              aria-label="Download HD flower portrait PNG"
              title="Download HD PNG"
            >
              {downloading ? (
                <span className="block w-4 h-4 rounded-full border-2 border-[#FFF6EB]/30 border-t-[#FFF6EB] animate-spin" />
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
              className="p-2.5 rounded-full bg-[#120D22]/85 hover:bg-[#23193D] border border-[#FFE1B3]/45 text-[#FFF6EB] backdrop-blur-md shadow-lg transition-colors"
              aria-label="View full resolution"
              title="Full View"
            >
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {modalOpen && <RiyaFlowerGardenModal onClose={() => setModalOpen(false)} />}
    </>
  );
};
