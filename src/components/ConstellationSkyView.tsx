import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  Compass,
  RotateCcw,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Poem } from '../types/poetry';

interface ConstellationSkyViewProps {
  poems: Poem[];
  onOpenPoem: (poem: Poem) => void;
  onBack: () => void;
}

interface StarNode {
  poem: Poem;
  // World coordinates in centered cosmic space (roughly [-1100..1100, -700..700])
  wx: number;
  wy: number;
  color: string;
  coreSize: number;
  twinkleOffset: number;
  twinkleSpeed: number;
  clusterKey: string;
  clusterLabel: string;
  featuredCouplet: string[];
}

interface ClusterInfo {
  key: string;
  label: string;
  cx: number;
  cy: number;
  color: string;
  starIndices: number[];
}

interface BgStar {
  x: number;
  y: number;
  size: number;
  alpha: number;
  speed: number;
  phase: number;
  color: string;
  depth: number; // Parallax factor 0.16..1.35
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
}

// Mood-to-spectral-starlight palette (New Year 2027 Midnight Galaxy)
const MOOD_META: Record<string, { color: string; label: string }> = {
  प्रेम: { color: '#FF9AB8', label: 'प्रेम मंडल' },
  विछोह: { color: '#8BC8FF', label: 'विरह मंडल' },
  विरह: { color: '#8BC8FF', label: 'विरह मंडल' },
  प्रकृति: { color: '#7AEAD0', label: 'प्रकृति मंडल' },
  दार्शनिक: { color: '#FFD980', label: 'दर्शन मंडल' },
  उत्साह: { color: '#FFB870', label: 'उमंग मंडल' },
  शांति: { color: '#B8D4FF', label: 'शांति मंडल' },
  श्रृंगार: { color: '#FFA8C8', label: 'श्रृंगार मंडल' },
  भक्ति: { color: '#FFE099', label: 'भक्ति मंडल' },
  यादें: { color: '#C6B3FF', label: 'स्मृति मंडल' },
};

const DEFAULT_STAR_COLOR = '#FFF1CC';

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRand(seedRef: { s: number }): number {
  seedRef.s = (Math.imul(seedRef.s, 1664525) + 1013904223) >>> 0;
  return seedRef.s / 4294967296;
}

/**
 * Selects the 2 most poetic consecutive lines from a poem to display when touching its star.
 */
function pickFeaturedCouplet(poem: Poem): string[] {
  const clean = poem.lines.map((l) => l.trim()).filter((l) => l.length > 0 && !l.startsWith('—'));
  if (clean.length === 0) return [poem.title];
  if (clean.length <= 2) return clean;
  // Prefer a resonant opening couplet (skipping overly short headers)
  let bestIdx = 0;
  let bestScore = -1;
  const maxStart = Math.min(clean.length - 2, 6);
  for (let i = 0; i <= maxStart; i++) {
    const l1 = clean[i];
    const l2 = clean[i + 1];
    const lenSum = l1.length + l2.length;
    const score = lenSum >= 28 && lenSum <= 110 ? 100 - Math.abs(68 - lenSum) : 30;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return [clean[bestIdx], clean[bestIdx + 1]];
}

/**
 * Builds poetic deep-space constellations grouped gracefully by mood around a galactic spiral.
 */
function buildConstellationMap(poems: Poem[]): {
  stars: StarNode[];
  clusters: ClusterInfo[];
} {
  if (poems.length === 0) return { stars: [], clusters: [] };

  const groups = new Map<string, Poem[]>();
  for (const p of poems) {
    const primaryMood = Array.isArray(p.moods) ? p.moods[0] : '';
    const key = primaryMood && MOOD_META[primaryMood] ? primaryMood : 'अन्य';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(p);
  }

  const groupEntries = Array.from(groups.entries()).sort((a, b) => b[1].length - a[1].length);
  const clusterCount = groupEntries.length;
  const stars: StarNode[] = [];
  const clusters: ClusterInfo[] = [];

  // Place constellations along a spacious sweeping elliptical galaxy sky
  groupEntries.forEach(([key, groupPoems], gIdx) => {
    const meta = MOOD_META[key] ?? { color: DEFAULT_STAR_COLOR, label: `${key} मंडल` };
    const angle = (gIdx / Math.max(1, clusterCount)) * Math.PI * 2 - Math.PI * 0.65;
    const isSingle = clusterCount === 1;
    const ringX = isSingle ? 0 : Math.cos(angle) * (540 + (gIdx % 2) * 195);
    const ringY = isSingle ? 0 : Math.sin(angle) * (310 + (gIdx % 3) * 85);

    const starIndices: number[] = [];
    const rng = { s: hashString(key + '_2027') };

    // Arrange stars in organic constellation arcs (never overlapping labels!)
    const spread = Math.max(145, Math.sqrt(groupPoems.length) * 86);
    groupPoems.forEach((poem, pIdx) => {
      let wx = ringX;
      let wy = ringY;

      if (groupPoems.length === 1) {
        wx = ringX;
        wy = ringY;
      } else {
        // Golden-angle spiral + gentle jitter so stars never stack on top of each other
        const golden = pIdx * 2.3999632;
        const radius = 58 + Math.sqrt((pIdx + 0.5) / groupPoems.length) * spread;
        wx = ringX + Math.cos(golden) * radius * 1.18 + (seededRand(rng) - 0.5) * 38;
        wy = ringY + Math.sin(golden) * radius * 0.86 + (seededRand(rng) - 0.5) * 30;
      }

      // Gently repel against already placed stars for crystal-clear readability
      for (let attempt = 0; attempt < 8; attempt++) {
        let pushed = false;
        for (const existing of stars) {
          const dx = wx - existing.wx;
          const dy = wy - existing.wy;
          const dist = Math.hypot(dx, dy) || 1;
          const minSep = 86;
          if (dist < minSep) {
            const push = (minSep - dist) * 0.62;
            wx += (dx / dist) * push;
            wy += (dy / dist) * push;
            pushed = true;
          }
        }
        if (!pushed) break;
      }

      const h = hashString(poem.id);
      const starIdx = stars.length;
      starIndices.push(starIdx);
      stars.push({
        poem,
        wx,
        wy,
        color: meta.color,
        coreSize: clamp(3.6 + Math.min(poem.lines.length, 16) * 0.14 + (h % 3) * 0.45, 3.6, 6.8),
        twinkleOffset: (h % 1000) * 0.00628,
        twinkleSpeed: 1.4 + ((h >> 8) % 100) * 0.018,
        clusterKey: key,
        clusterLabel: meta.label,
        featuredCouplet: pickFeaturedCouplet(poem),
      });
    });

    // Re-center cluster label above actual average position
    let sumX = 0;
    let sumY = 0;
    for (const idx of starIndices) {
      sumX += stars[idx].wx;
      sumY += stars[idx].wy;
    }
    clusters.push({
      key,
      label: meta.label,
      cx: sumX / Math.max(1, starIndices.length),
      cy: sumY / Math.max(1, starIndices.length),
      color: meta.color,
      starIndices,
    });
  });

  return { stars, clusters };
}

/**
 * Generates multi-layer deep-space background stars & cosmic dust motes with realistic parallax.
 */
function buildBgStars(count = 720): BgStar[] {
  const palette = ['#FFFFFF', '#DCE8FF', '#FFF3D4', '#C4D9FF', '#FFE2B8', '#E9D5FF', '#B7F0E4'];
  const rng = { s: 20270101 };
  const out: BgStar[] = [];
  for (let i = 0; i < count; i++) {
    const r = seededRand(rng);
    let depth = 0.2;
    let size = 0.7;
    if (r > 0.88) {
      depth = 1.15 + seededRand(rng) * 0.25; // Close floating cosmic dust motes
      size = 1.4 + seededRand(rng) * 1.4;
    } else if (r > 0.56) {
      depth = 0.48 + seededRand(rng) * 0.32;
      size = 0.95 + seededRand(rng) * 1.1;
    } else {
      depth = 0.16 + seededRand(rng) * 0.26;
      size = 0.55 + seededRand(rng) * 0.75;
    }
    out.push({
      x: (seededRand(rng) - 0.5) * 3200,
      y: (seededRand(rng) - 0.5) * 2000,
      size,
      alpha: 0.25 + seededRand(rng) * 0.7,
      speed: 0.8 + seededRand(rng) * 2.1,
      phase: seededRand(rng) * Math.PI * 2,
      color: palette[Math.floor(seededRand(rng) * palette.length)],
      depth,
    });
  }
  return out;
}

/**
 * Pre-renders a lush volumetric Milky Way & multi-hued nebula canvas ONCE for silky 60fps.
 */
function createNebulaBackdrop(): HTMLCanvasElement {
  const w = 1600;
  const h = 1000;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const clouds = [
    // Deep sapphire Milky Way river sweeping diagonally
    { x: 0.18, y: 0.78, rx: 0.55, ry: 0.26, rot: -0.45, color: 'rgba(28, 62, 138, 0.34)' },
    { x: 0.48, y: 0.52, rx: 0.65, ry: 0.28, rot: -0.42, color: 'rgba(42, 34, 112, 0.36)' },
    { x: 0.82, y: 0.24, rx: 0.55, ry: 0.25, rot: -0.4, color: 'rgba(24, 68, 128, 0.32)' },
    // Soft violet & rose-nebula cosmic blooms
    { x: 0.34, y: 0.34, rx: 0.32, ry: 0.22, rot: 0.2, color: 'rgba(116, 48, 128, 0.22)' },
    { x: 0.72, y: 0.64, rx: 0.34, ry: 0.2, rot: -0.25, color: 'rgba(148, 52, 96, 0.17)' },
    // Warm New Year 2027 champagne-gold galactic core glows
    { x: 0.52, y: 0.48, rx: 0.26, ry: 0.16, rot: -0.42, color: 'rgba(218, 168, 82, 0.16)' },
    { x: 0.25, y: 0.68, rx: 0.2, ry: 0.12, rot: -0.35, color: 'rgba(232, 182, 96, 0.11)' },
    { x: 0.78, y: 0.28, rx: 0.22, ry: 0.13, rot: -0.45, color: 'rgba(196, 158, 92, 0.12)' },
    // Subtle aurora-cyan outer wisp
    { x: 0.62, y: 0.22, rx: 0.28, ry: 0.14, rot: 0.15, color: 'rgba(54, 152, 166, 0.14)' },
  ];

  for (const cl of clouds) {
    ctx.save();
    ctx.translate(cl.x * w, cl.y * h);
    ctx.rotate(cl.rot);
    ctx.scale(1, cl.ry / cl.rx);
    const r = cl.rx * w;
    const g = ctx.createRadialGradient(0, 0, r * 0.04, 0, 0, r);
    g.addColorStop(0, cl.color);
    g.addColorStop(0.55, cl.color.replace(/[\d.]+\)$/, (m) => `${parseFloat(m) * 0.38})`));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return c;
}

/**
 * Computes Minimum Spanning Tree edges within a constellation so lines form an authentic star map.
 */
function buildClusterEdges(starIndices: number[], stars: StarNode[]): [number, number][] {
  if (starIndices.length < 2) return [];
  const connected = new Set<number>([starIndices[0]]);
  const remaining = new Set<number>(starIndices.slice(1));
  const edges: [number, number][] = [];

  while (remaining.size > 0) {
    let bestU = -1;
    let bestV = -1;
    let bestDist = Infinity;
    for (const u of connected) {
      for (const v of remaining) {
        const d = Math.hypot(stars[u].wx - stars[v].wx, stars[u].wy - stars[v].wy);
        if (d < bestDist) {
          bestDist = d;
          bestU = u;
          bestV = v;
        }
      }
    }
    if (bestV === -1) break;
    edges.push([bestU, bestV]);
    connected.add(bestV);
    remaining.delete(bestV);
  }
  return edges;
}

export const ConstellationSkyView: React.FC<ConstellationSkyViewProps> = ({
  poems,
  onOpenPoem,
  onBack,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nebulaRef = useRef<HTMLCanvasElement | null>(null);
  const bgStarsRef = useRef<BgStar[]>(buildBgStars(760));
  const meteorsRef = useRef<Meteor[]>([]);
  const nextMeteorRef = useRef<number>(2.5);

  const [selectedStarIdx, setSelectedStarIdx] = useState<number | null>(null);
  const [hoveredStarIdx, setHoveredStarIdx] = useState<number | null>(null);
  const [moodFilter, setMoodFilter] = useState<string>('सभी');
  const [hintVisible, setHintVisible] = useState(true);
  const [zoomPct, setZoomPct] = useState(100);

  // Camera state (world coords at viewport center + zoom scale)
  const camRef = useRef({ x: 0, y: 0, zoom: 0.92 });
  const targetCamRef = useRef({ x: 0, y: 0, zoom: 0.92 });
  const velRef = useRef({ vx: 0, vy: 0 });
  const hoveredRef = useRef<number | null>(null);
  const selectedRef = useRef<number | null>(null);
  const sizeRef = useRef({ w: 1200, h: 720 });
  const pointerTiltRef = useRef({ x: 0, y: 0 });

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    pinching: boolean;
    pinchDist: number;
    pinchZoom: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    pinching: false,
    pinchDist: 0,
    pinchZoom: 1,
  });

  const { stars, clusters } = useMemo(() => buildConstellationMap(poems), [poems]);
  const clusterEdges = useMemo(
    () =>
      clusters.map((cl) => ({
        ...cl,
        edges: buildClusterEdges(cl.starIndices, stars),
      })),
    [clusters, stars]
  );

  // Available mood filters derived from real stars
  const moodOptions = useMemo(() => {
    const keys = clusters.map((c) => c.key);
    return ['सभी', ...keys];
  }, [clusters]);

  // Keep refs synced for 60fps render loop
  useEffect(() => {
    hoveredRef.current = hoveredStarIdx;
  }, [hoveredStarIdx]);

  useEffect(() => {
    selectedRef.current = selectedStarIdx;
  }, [selectedStarIdx]);

  // Pre-build volumetric nebula once
  useEffect(() => {
    nebulaRef.current = createNebulaBackdrop();
  }, []);

  // Compute responsive initial zoom so the whole galaxy fits beautifully on first load
  useEffect(() => {
    const computeFitZoom = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const fit = w < 640 ? 0.56 : w < 1024 ? 0.72 : 0.86;
      camRef.current = { x: 0, y: -20, zoom: fit };
      targetCamRef.current = { x: 0, y: -20, zoom: fit };
      setZoomPct(Math.round(fit * 100));
      void h;
    };
    computeFitZoom();
  }, []);

  const flyToStar = useCallback(
    (idx: number) => {
      const star = stars[idx];
      if (!star) return;
      setSelectedStarIdx(idx);
      setHintVisible(false);
      velRef.current = { vx: 0, vy: 0 };
      const targetZoom = Math.max(targetCamRef.current.zoom, window.innerWidth < 640 ? 1.38 : 1.52);
      targetCamRef.current = {
        x: star.wx,
        // Slightly lift star upward on mobile so the floating poem card never hides the glowing star
        y: star.wy + (window.innerWidth < 640 ? 75 : 22) / targetZoom,
        zoom: clamp(targetZoom, 0.45, 3.6),
      };
      setZoomPct(Math.round(targetCamRef.current.zoom * 100));
    },
    [stars]
  );

  const handleSelectMood = useCallback(
    (mood: string) => {
      setMoodFilter(mood);
      setHintVisible(false);
      velRef.current = { vx: 0, vy: 0 };
      if (mood === 'सभी') {
        const fit = window.innerWidth < 640 ? 0.56 : window.innerWidth < 1024 ? 0.72 : 0.86;
        targetCamRef.current = { x: 0, y: -20, zoom: fit };
        setZoomPct(Math.round(fit * 100));
      } else {
        const target = clusters.find((c) => c.key === mood);
        if (target) {
          const z = window.innerWidth < 640 ? 1.05 : 1.25;
          targetCamRef.current = { x: target.cx, y: target.cy, zoom: z };
          setZoomPct(Math.round(z * 100));
        }
      }
    },
    [clusters]
  );

  const adjustZoom = useCallback((factor: number) => {
    setHintVisible(false);
    const next = clamp(targetCamRef.current.zoom * factor, 0.42, 3.8);
    targetCamRef.current.zoom = next;
    setZoomPct(Math.round(next * 100));
  }, []);

  const handleReset = useCallback(() => {
    setMoodFilter('सभी');
    setSelectedStarIdx(null);
    velRef.current = { vx: 0, vy: 0 };
    const fit = window.innerWidth < 640 ? 0.56 : window.innerWidth < 1024 ? 0.72 : 0.86;
    targetCamRef.current = { x: 0, y: -20, zoom: fit };
    setZoomPct(Math.round(fit * 100));
  }, []);

  // World <-> Screen helpers
  const screenToWorld = useCallback((sx: number, sy: number) => {
    const { w, h } = sizeRef.current;
    const { x, y, zoom } = camRef.current;
    return {
      wx: (sx - w / 2) / zoom + x,
      wy: (sy - h / 2) / zoom + y,
    };
  }, []);

  const findNearestStar = useCallback(
    (sx: number, sy: number, maxPx = 30): number | null => {
      const { w, h } = sizeRef.current;
      const { x, y, zoom } = camRef.current;
      let bestIdx: number | null = null;
      let bestD = maxPx;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (moodFilter !== 'सभी' && s.clusterKey !== moodFilter) continue;
        const px = (s.wx - x) * zoom + w / 2;
        const py = (s.wy - y) * zoom + h / 2;
        const d = Math.hypot(sx - px, sy - py);
        if (d < bestD) {
          bestD = d;
          bestIdx = i;
        }
      }
      return bestIdx;
    },
    [stars, moodFilter]
  );

  // Close card on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedStarIdx !== null) setSelectedStarIdx(null);
        else onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedStarIdx, onBack]);

  // Main silky 60fps volumetric space render loop
  useEffect(() => {
    let rafId = 0;
    let lastNow = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const tSec = now * 0.001;

      const stage = stageRef.current;
      const canvas = canvasRef.current;
      if (!stage || !canvas) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const cssW = stage.offsetWidth || window.innerWidth;
      const cssH = stage.offsetHeight || window.innerHeight;
      sizeRef.current = { w: cssW, h: cssH };
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Weightless inertia drift when user releases drag
      if (!dragRef.current.active && (Math.abs(velRef.current.vx) > 0.2 || Math.abs(velRef.current.vy) > 0.2)) {
        targetCamRef.current.x = clamp(targetCamRef.current.x + velRef.current.vx * dt, -1150, 1150);
        targetCamRef.current.y = clamp(targetCamRef.current.y + velRef.current.vy * dt, -760, 760);
        velRef.current.vx *= Math.pow(0.06, dt);
        velRef.current.vy *= Math.pow(0.06, dt);
      }

      // Smooth cinematic camera lerp (feels like floating/warping through deep space!)
      const lerp = 1 - Math.pow(0.0018, dt);
      camRef.current.x += (targetCamRef.current.x - camRef.current.x) * lerp;
      camRef.current.y += (targetCamRef.current.y - camRef.current.y) * lerp;
      camRef.current.zoom += (targetCamRef.current.zoom - camRef.current.zoom) * lerp;

      const { x: camX, y: camY, zoom } = camRef.current;

      // 1. Deep Cosmic Abyss gradient
      const abyss = ctx.createRadialGradient(
        cssW * 0.5,
        cssH * 0.45,
        cssW * 0.04,
        cssW * 0.5,
        cssH * 0.5,
        Math.max(cssW, cssH) * 0.78
      );
      abyss.addColorStop(0, '#0B1330');
      abyss.addColorStop(0.45, '#05091B');
      abyss.addColorStop(1, '#010208');
      ctx.fillStyle = abyss;
      ctx.fillRect(0, 0, cssW, cssH);

      // 2. Volumetric Nebula & Milky Way Band with gentle parallax depth
      if (nebulaRef.current) {
        const nebW = Math.max(cssW * 1.48, 1700);
        const nebH = nebW * 0.625;
        const px = cssW / 2 - nebW / 2 - camX * 0.14 + pointerTiltRef.current.x * -18;
        const py = cssH / 2 - nebH / 2 - camY * 0.14 + pointerTiltRef.current.y * -14;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.92;
        ctx.drawImage(nebulaRef.current, px, py, nebW, nebH);
        ctx.restore();
      }

      // 3. Distant Ringed Planet rim-lit in Champagne Gold (adds dramatic close-up space scale!)
      const planetX = cssW * 0.8 - camX * 0.18 + pointerTiltRef.current.x * -12;
      const planetY = cssH * 0.24 - camY * 0.18 + pointerTiltRef.current.y * -10;
      const planetR = clamp(Math.min(cssW, cssH) * 0.068, 30, 56);
      ctx.save();
      ctx.translate(planetX, planetY);
      // Soft atmospheric corona
      const pHalo = ctx.createRadialGradient(0, 0, planetR * 0.7, 0, 0, planetR * 2.2);
      pHalo.addColorStop(0, 'rgba(218, 180, 108, 0.16)');
      pHalo.addColorStop(0.5, 'rgba(72, 114, 198, 0.08)');
      pHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pHalo;
      ctx.beginPath();
      ctx.arc(0, 0, planetR * 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Tilted ring behind sphere
      ctx.save();
      ctx.rotate(-0.34);
      ctx.strokeStyle = 'rgba(235, 204, 138, 0.22)';
      ctx.lineWidth = planetR * 0.13;
      ctx.beginPath();
      ctx.ellipse(0, 0, planetR * 1.95, planetR * 0.36, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // Sphere with crescent golden rim-light
      const pBody = ctx.createRadialGradient(
        -planetR * 0.45,
        -planetR * 0.42,
        planetR * 0.1,
        0,
        0,
        planetR
      );
      pBody.addColorStop(0, '#5B76B8');
      pBody.addColorStop(0.32, '#1D2C56');
      pBody.addColorStop(0.76, '#080C1F');
      pBody.addColorStop(1, '#040610');
      ctx.fillStyle = pBody;
      ctx.beginPath();
      ctx.arc(0, 0, planetR, 0, Math.PI * 2);
      ctx.fill();
      // Warm rim edge arc
      ctx.strokeStyle = 'rgba(255, 224, 152, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, planetR, Math.PI * 0.92, Math.PI * 1.62);
      ctx.stroke();
      // Front tilted ring arc
      ctx.save();
      ctx.rotate(-0.34);
      ctx.strokeStyle = 'rgba(242, 214, 150, 0.34)';
      ctx.lineWidth = planetR * 0.11;
      ctx.beginPath();
      ctx.ellipse(0, 0, planetR * 1.95, planetR * 0.36, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // 4. Multi-depth twinkling parallax starfield + drifting foreground cosmic dust
      const bgStars = bgStarsRef.current;
      for (let i = 0; i < bgStars.length; i++) {
        const bs = bgStars[i];
        const parZoom = 1 + (zoom - 0.85) * bs.depth * 0.36;
        const sx =
          ((bs.x - camX * bs.depth * 0.45) * parZoom + cssW * 1.5 + pointerTiltRef.current.x * -22 * bs.depth) %
          (cssW * 1.6);
        const sy =
          ((bs.y - camY * bs.depth * 0.45) * parZoom + cssH * 1.5 + pointerTiltRef.current.y * -16 * bs.depth) %
          (cssH * 1.6);
        const drawX = sx < 0 ? sx + cssW * 1.6 - cssW * 0.3 : sx - cssW * 0.3;
        const drawY = sy < 0 ? sy + cssH * 1.6 - cssH * 0.3 : sy - cssH * 0.3;
        if (drawX < -8 || drawX > cssW + 8 || drawY < -8 || drawY > cssH + 8) continue;

        const tw = 0.55 + 0.45 * Math.sin(tSec * bs.speed + bs.phase);
        ctx.globalAlpha = bs.alpha * tw;
        ctx.fillStyle = bs.color;
        ctx.beginPath();
        ctx.arc(drawX, drawY, bs.size * (bs.depth > 1 ? 1.15 : 1), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 5. Graceful shooting stars streaking diagonally across the cosmos
      nextMeteorRef.current -= dt;
      if (nextMeteorRef.current <= 0) {
        nextMeteorRef.current = 3.6 + Math.random() * 4.5;
        meteorsRef.current.push({
          x: Math.random() * cssW * 0.85,
          y: Math.random() * cssH * 0.38,
          vx: 360 + Math.random() * 200,
          vy: 155 + Math.random() * 110,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.45,
          length: 90 + Math.random() * 80,
        });
      }
      for (let i = meteorsRef.current.length - 1; i >= 0; i--) {
        const m = meteorsRef.current[i];
        m.life += dt;
        if (m.life >= m.maxLife) {
          meteorsRef.current.splice(i, 1);
          continue;
        }
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const p = m.life / m.maxLife;
        const alpha = Math.sin(p * Math.PI) * 0.88;
        const mag = Math.hypot(m.vx, m.vy) || 1;
        const tx = m.x - (m.vx / mag) * m.length;
        const ty = m.y - (m.vy / mag) * m.length;
        const grad = ctx.createLinearGradient(tx, ty, m.x, m.y);
        grad.addColorStop(0, 'rgba(255, 224, 152, 0)');
        grad.addColorStop(0.7, `rgba(255, 232, 180, ${alpha * 0.55})`);
        grad.addColorStop(1, `rgba(255, 255, 255, ${alpha})`);
        ctx.save();
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
        ctx.restore();
      }

      // Helper to transform world coordinates -> screen pixels
      const toScreen = (wx: number, wy: number) => ({
        sx: (wx - camX) * zoom + cssW / 2,
        sy: (wy - camY) * zoom + cssH / 2,
      });

      // 6. Constellation connecting lines & poetic Devanagari cluster names
      const activeIdx = selectedRef.current ?? hoveredRef.current;
      const activeClusterKey = activeIdx !== null ? stars[activeIdx]?.clusterKey : null;

      for (const cl of clusterEdges) {
        const dimmed = moodFilter !== 'सभी' && cl.key !== moodFilter;
        const highlighted = activeClusterKey === cl.key || (moodFilter !== 'सभी' && cl.key === moodFilter);

        ctx.save();
        ctx.strokeStyle = cl.color;
        ctx.lineWidth = highlighted ? 1.35 : 0.9;
        ctx.globalAlpha = dimmed ? 0.05 : highlighted ? 0.42 : 0.16;
        ctx.setLineDash(highlighted ? [] : [4, 5]);
        ctx.beginPath();
        for (const [u, v] of cl.edges) {
          const p1 = toScreen(stars[u].wx, stars[u].wy);
          const p2 = toScreen(stars[v].wx, stars[v].wy);
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Floating golden constellation title
        if (!dimmed && zoom >= 0.46) {
          const cp = toScreen(cl.cx, cl.cy);
          ctx.globalAlpha = highlighted ? 0.88 : 0.46;
          ctx.font = `600 ${clamp(12.5 * Math.min(zoom, 1.2), 11, 16)}px "Noto Sans Devanagari", Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(0,0,0,0.85)';
          ctx.shadowBlur = 10;
          ctx.fillStyle = cl.color;
          ctx.fillText(cl.label, cp.sx, cp.sy - clamp(110 * zoom, 56, 128));
        }
        ctx.restore();
      }

      // 7. Interactive Glowing Poem Stars with realistic diffraction spikes
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const { sx, sy } = toScreen(s.wx, s.wy);
        if (sx < -90 || sx > cssW + 90 || sy < -90 || sy > cssH + 90) continue;

        const dimmed = moodFilter !== 'सभी' && s.clusterKey !== moodFilter;
        const isSelected = selectedRef.current === i;
        const isHovered = hoveredRef.current === i;
        const pulse = 0.88 + 0.12 * Math.sin(tSec * s.twinkleSpeed + s.twinkleOffset);
        const radius = s.coreSize * Math.min(Math.max(zoom, 0.72), 1.65) * pulse * (isSelected ? 1.55 : isHovered ? 1.38 : 1);

        ctx.save();
        ctx.globalAlpha = dimmed ? 0.12 : 1;

        // Wide luminous radial corona
        const glowR = radius * (isSelected ? 7.2 : isHovered ? 5.8 : 4.4);
        const corona = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowR);
        corona.addColorStop(0, '#FFFFFF');
        corona.addColorStop(0.16, s.color);
        corona.addColorStop(0.45, `${s.color}44`);
        corona.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(sx, sy, glowR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp 4-point starlight diffraction spikes
        const spikeLen = radius * (isSelected ? 5.6 : isHovered ? 4.4 : 2.9);
        const spGradH = ctx.createLinearGradient(sx - spikeLen, sy, sx + spikeLen, sy);
        spGradH.addColorStop(0, 'rgba(255,255,255,0)');
        spGradH.addColorStop(0.5, isSelected || isHovered ? '#FFFFFF' : `${s.color}DD`);
        spGradH.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = spGradH;
        ctx.lineWidth = isSelected ? 1.9 : 1.15;
        ctx.beginPath();
        ctx.moveTo(sx - spikeLen, sy);
        ctx.lineTo(sx + spikeLen, sy);
        ctx.stroke();

        const spGradV = ctx.createLinearGradient(sx, sy - spikeLen, sx, sy + spikeLen);
        spGradV.addColorStop(0, 'rgba(255,255,255,0)');
        spGradV.addColorStop(0.5, isSelected || isHovered ? '#FFFFFF' : `${s.color}DD`);
        spGradV.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = spGradV;
        ctx.beginPath();
        ctx.moveTo(sx, sy - spikeLen);
        ctx.lineTo(sx, sy + spikeLen);
        ctx.stroke();

        // Orbiting fine gold selection ring
        if (isSelected) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = 'rgba(242, 210, 130, 0.85)';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(sx, sy, radius * 2.55, tSec * 0.5, tSec * 0.5 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Pure glowing star nucleus
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(2, radius * 0.62), 0, Math.PI * 2);
        ctx.fill();

        // Clear poem title label on hover/selection OR when zoomed close!
        const showLabel = !dimmed && (isSelected || isHovered || zoom >= 1.22);
        if (showLabel) {
          const fs = isSelected || isHovered ? 13 : clamp(10.5 * Math.min(zoom, 1.25), 10, 12.5);
          ctx.font = `${isSelected || isHovered ? 600 : 500} ${fs}px "Noto Sans Devanagari", Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.shadowColor = 'rgba(2, 4, 14, 0.95)';
          ctx.shadowBlur = 10;
          ctx.fillStyle = isSelected || isHovered ? '#FFF8E6' : 'rgba(241, 245, 255, 0.82)';
          const shortTitle = s.poem.title.length > 26 ? `${s.poem.title.slice(0, 25)}…` : s.poem.title;
          ctx.fillText(shortTitle, sx, sy + radius * 1.9 + 5);
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [stars, clusterEdges, moodFilter]);

  // Mouse & touch navigation (weightless pan + pinch zoom + hover + click star!)
  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    setHintVisible(false);
    const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
    const nextZoom = clamp(targetCamRef.current.zoom * factor, 0.42, 3.8);
    targetCamRef.current.zoom = nextZoom;
    setZoomPct(Math.round(nextZoom * 100));
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    velRef.current = { vx: 0, vy: 0 };
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: performance.now(),
      pinching: false,
      pinchDist: 0,
      pinchZoom: targetCamRef.current.zoom,
    };
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      // Gentle subtle parallax tilt following cursor
      pointerTiltRef.current = {
        x: (sx / rect.width - 0.5) * 2,
        y: (sy / rect.height - 0.5) * 2,
      };

      if (dragRef.current.active) {
        const dx = e.clientX - dragRef.current.lastX;
        const dy = e.clientY - dragRef.current.lastY;
        const now = performance.now();
        const dt = Math.max(8, now - dragRef.current.lastTime) / 1000;
        if (Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY) > 6) {
          dragRef.current.moved = true;
          setHintVisible(false);
        }
        const z = camRef.current.zoom;
        targetCamRef.current.x = clamp(targetCamRef.current.x - dx / z, -1150, 1150);
        targetCamRef.current.y = clamp(targetCamRef.current.y - dy / z, -760, 760);
        velRef.current = { vx: -(dx / z) / dt * 0.45, vy: -(dy / z) / dt * 0.45 };
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;
        dragRef.current.lastTime = now;
        return;
      }

      const hit = findNearestStar(sx, sy, 28);
      setHoveredStarIdx(hit);
    },
    [findNearestStar]
  );

  const handleMouseUp = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const wasMoved = dragRef.current.moved;
      dragRef.current.active = false;
      if (!wasMoved) {
        const rect = stageRef.current?.getBoundingClientRect();
        if (!rect) return;
        const hit = findNearestStar(e.clientX - rect.left, e.clientY - rect.top, 32);
        if (hit !== null) {
          flyToStar(hit);
        } else {
          setSelectedStarIdx(null);
        }
      }
    },
    [findNearestStar, flyToStar]
  );

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    velRef.current = { vx: 0, vy: 0 };
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      dragRef.current = {
        ...dragRef.current,
        active: false,
        moved: true,
        pinching: true,
        pinchDist: Math.hypot(dx, dy) || 1,
        pinchZoom: targetCamRef.current.zoom,
      };
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      dragRef.current = {
        active: true,
        moved: false,
        startX: t.clientX,
        startY: t.clientY,
        lastX: t.clientX,
        lastY: t.clientY,
        lastTime: performance.now(),
        pinching: false,
        pinchDist: 0,
        pinchZoom: targetCamRef.current.zoom,
      };
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && dragRef.current.pinching) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy) || 1;
      const nextZoom = clamp(dragRef.current.pinchZoom * (dist / dragRef.current.pinchDist), 0.42, 3.8);
      targetCamRef.current.zoom = nextZoom;
      setZoomPct(Math.round(nextZoom * 100));
      setHintVisible(false);
    } else if (e.touches.length === 1 && dragRef.current.active) {
      const t = e.touches[0];
      const dx = t.clientX - dragRef.current.lastX;
      const dy = t.clientY - dragRef.current.lastY;
      const now = performance.now();
      const dt = Math.max(8, now - dragRef.current.lastTime) / 1000;
      if (Math.hypot(t.clientX - dragRef.current.startX, t.clientY - dragRef.current.startY) > 8) {
        dragRef.current.moved = true;
        setHintVisible(false);
      }
      const z = camRef.current.zoom;
      targetCamRef.current.x = clamp(targetCamRef.current.x - dx / z, -1150, 1150);
      targetCamRef.current.y = clamp(targetCamRef.current.y - dy / z, -760, 760);
      velRef.current = { vx: -(dx / z) / dt * 0.45, vy: -(dy / z) / dt * 0.45 };
      dragRef.current.lastX = t.clientX;
      dragRef.current.lastY = t.clientY;
      dragRef.current.lastTime = now;
    }
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const wasMoved = dragRef.current.moved;
      const wasPinch = dragRef.current.pinching;
      dragRef.current.active = false;
      dragRef.current.pinching = false;
      if (!wasMoved && !wasPinch && e.changedTouches[0]) {
        const rect = stageRef.current?.getBoundingClientRect();
        if (!rect) return;
        const t = e.changedTouches[0];
        const hit = findNearestStar(t.clientX - rect.left, t.clientY - rect.top, 40);
        if (hit !== null) {
          flyToStar(hit);
        } else {
          setSelectedStarIdx(null);
        }
      }
    },
    [findNearestStar, flyToStar]
  );

  // Use unused helper cleanly if needed
  void screenToWorld;

  const selectedStar = selectedStarIdx !== null ? stars[selectedStarIdx] : null;
  const visibleStarsList = useMemo(
    () =>
      stars
        .map((s, idx) => ({ s, idx }))
        .filter(({ s }) => moodFilter === 'सभी' || s.clusterKey === moodFilter),
    [stars, moodFilter]
  );

  const hopStar = (dir: -1 | 1) => {
    if (visibleStarsList.length === 0) return;
    const pos = visibleStarsList.findIndex((item) => item.idx === selectedStarIdx);
    const nextPos = pos === -1 ? 0 : (pos + dir + visibleStarsList.length) % visibleStarsList.length;
    flyToStar(visibleStarsList[nextPos].idx);
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#010208] text-[#F8F3E6] overflow-hidden select-none">
      {/* Full-Screen Volumetric Deep Space Canvas */}
      <div
        ref={stageRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          dragRef.current.active = false;
          setHoveredStarIdx(null);
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`w-full h-full touch-none overflow-hidden ${
          hoveredStarIdx !== null ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      {/* Minimal Floating Top Bar */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 z-20 p-3.5 sm:p-5 flex items-start justify-between gap-3 bg-gradient-to-b from-[#02040D]/80 via-[#02040D]/30 to-transparent">
        <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#0C142B]/80 hover:bg-[#17254D] border border-[#C9A042]/45 text-xs sm:text-sm font-ui-hi text-[#F8EED8] backdrop-blur-md shadow-lg transition-colors shrink-0"
          >
            <ChevronLeft className="w-4 h-4 text-[#E8C872]" aria-hidden="true" />
            <span>वापस</span>
          </button>

          <div className="min-w-0">
            <h1 className="font-display-hi text-lg sm:text-2xl text-[#FFF4DC] leading-tight inline-flex items-center gap-1.5 truncate">
              <Sparkles className="w-4 h-4 text-[#E8C872] shrink-0" aria-hidden="true" />
              <span className="truncate">रात का आसमान</span>
            </h1>
            <p className="text-[10.5px] sm:text-xs font-ui-hi text-[#B8C4E0] tabular-nums">
              {stars.length} कविता-तारे · {clusters.length} नक्षत्र-मंडल
            </p>
          </div>
        </div>

        {/* Right Zoom Controls */}
        <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-full bg-[#0C142B]/80 border border-[#C9A042]/35 backdrop-blur-md shadow-lg shrink-0">
          <button
            type="button"
            onClick={() => adjustZoom(1 / 1.28)}
            className="p-2 rounded-full hover:bg-[#1A2952] text-[#F5E6C4] transition-colors"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="hidden sm:inline px-1.5 text-[11px] font-mono tabular-nums text-[#E8C872] min-w-[42px] text-center">
            {zoomPct}%
          </span>
          <button
            type="button"
            onClick={() => adjustZoom(1.28)}
            className="p-2 rounded-full hover:bg-[#1A2952] text-[#F5E6C4] transition-colors"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="p-2 rounded-full hover:bg-[#1A2952] text-[#F5E6C4] transition-colors"
            aria-label="Reset sky view"
            title="पूरा आकाश देखें"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Subtle Scrollable Constellation Filter Chips (Left-Bottom on Desktop, Top-Sub on Mobile) */}
      <div className="pointer-events-none absolute top-16 sm:top-[76px] left-0 right-0 z-10 px-3.5 sm:px-5 flex items-center gap-1.5 overflow-x-auto book-page-scroll">
        <div className="pointer-events-auto flex items-center gap-1.5">
          {moodOptions.map((m) => {
            const active = moodFilter === m;
            const dotColor = m === 'सभी' ? '#E8C872' : (MOOD_META[m]?.color ?? '#FFF1CC');
            return (
              <button
                key={m}
                type="button"
                onClick={() => handleSelectMood(m)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-ui-hi whitespace-nowrap backdrop-blur-md border transition-colors ${
                  active
                    ? 'bg-[#192852]/90 border-[#E8C872]/70 text-[#FFF4DC]'
                    : 'bg-[#090F24]/65 border-white/15 text-[#BCC8E3] hover:text-white hover:border-[#E8C872]/40'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: dotColor }}
                  aria-hidden="true"
                />
                <span>{m}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Whisper Navigation Hint (fades after first interaction) */}
      {!selectedStar && hintVisible && (
        <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 z-10 px-4 py-1.5 rounded-full bg-[#090F24]/70 border border-[#C9A042]/30 text-[11px] sm:text-xs font-ui-hi text-[#DCE3F5]/90 backdrop-blur-md whitespace-nowrap flex items-center gap-2">
          <Compass className="w-3.5 h-3.5 text-[#E8C872]" aria-hidden="true" />
          <span>किसी भी तारे को छुएँ · घुमाने के लिए खींचें · ज़ूम करें</span>
        </div>
      )}

      {/* Floating Star-Hop Quick Button when no card is open */}
      {!selectedStar && visibleStarsList.length > 0 && (
        <button
          type="button"
          onClick={() => hopStar(1)}
          className="absolute bottom-5 right-4 sm:right-6 z-20 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111D3E]/85 hover:bg-[#1B2C5C] border border-[#E8C872]/50 text-xs font-ui-hi text-[#FFF4DC] backdrop-blur-md shadow-xl transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#E8C872]" aria-hidden="true" />
          <span>कोई तारा चुनें</span>
        </button>
      )}

      {/* Translucent Cosmic Star Poem Card (Opens when touching any star!) */}
      {selectedStar && (
        <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-lg rounded-2xl bg-[#0A1128]/88 border border-[#C9A042]/55 backdrop-blur-xl shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden">
          {/* Thin spectral glow line along top */}
          <div
            className="h-[2px] w-full"
            style={{
              background: `linear-gradient(90deg, transparent, ${selectedStar.color}, #E8C872, transparent)`,
            }}
            aria-hidden="true"
          />

          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p
                  className="text-[11px] font-ui-hi font-medium inline-flex items-center gap-1.5"
                  style={{ color: selectedStar.color }}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: selectedStar.color,
                      boxShadow: `0 0 10px ${selectedStar.color}`,
                    }}
                    aria-hidden="true"
                  />
                  <span>{selectedStar.clusterLabel}</span>
                  <span aria-hidden="true" className="opacity-50">·</span>
                  <span className="text-[#D4DCF0]">{selectedStar.poem.form}</span>
                </p>
                <h2 className="font-display-hi text-2xl sm:text-[26px] text-[#FFF4DC] leading-snug">
                  {selectedStar.poem.title}
                </h2>
                <p className="text-xs font-ui-hi text-[#AEBAE0]">
                  — {selectedStar.poem.poetName}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStarIdx(null)}
                className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-[#DCE3F5] transition-colors shrink-0"
                aria-label="बंद करें"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Two most beautiful glowing lines */}
            <blockquote
              className="font-prose-hi text-base sm:text-lg leading-[1.85] text-[#FFF5E2] pl-4 border-l-2 italic whitespace-pre-line"
              style={{ borderColor: selectedStar.color }}
            >
              {selectedStar.featuredCouplet.join('\n')}
            </blockquote>

            <div className="pt-1 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => hopStar(-1)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-ui-hi text-[#E4EBF9] transition-colors"
                  aria-label="पिछला तारा"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">पिछला</span>
                </button>
                <button
                  type="button"
                  onClick={() => hopStar(1)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-ui-hi text-[#E4EBF9] transition-colors"
                  aria-label="अगला तारा"
                >
                  <span className="hidden sm:inline">अगला तारा</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onOpenPoem(selectedStar.poem)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C9A042] hover:bg-[#DFB95E] text-[#0B1126] text-xs sm:text-sm font-ui-hi font-semibold shadow-lg transition-colors"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>पूरी कविता पढ़ें</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
