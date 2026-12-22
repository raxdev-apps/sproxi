import { useEffect, useState } from 'react';
import { PREMADE_CUTOUTS } from './hdAssets';

const cutoutCache = new Map<string, Promise<string>>();
const resolvedUrlCache = new Map<string, string>(Object.entries(PREMADE_CUTOUTS));

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Strips the flat studio backdrop from HD Kalček renders into crisp alpha
 * transparency using a 4-edge BFS flood-fill + anti-halo edge feathering.
 * Preserves the exact square framing so wearable anchors never drift.
 */
async function buildCutoutDataUrl(src: string): Promise<string> {
  const img = await loadImage(src);
  const maxDim = 768;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 512) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 512) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return src;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Sample average studio backdrop color from 8 perimeter corner points
  const samplePts: [number, number][] = [
    [2, 2],
    [w - 3, 2],
    [2, h - 3],
    [w - 3, h - 3],
    [Math.floor(w * 0.5), 2],
    [Math.floor(w * 0.5), h - 3],
    [2, Math.floor(h * 0.5)],
    [w - 3, Math.floor(h * 0.5)],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const [sx, sy] of samplePts) {
    const idx = (sy * w + sx) * 4;
    sumR += data[idx];
    sumG += data[idx + 1];
    sumB += data[idx + 2];
  }
  const bgR = sumR / samplePts.length;
  const bgG = sumG / samplePts.length;
  const bgB = sumB / samplePts.length;

  const total = w * h;
  const visited = new Uint8Array(total);
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  // Color distance & low-chroma check against flat warm off-white backdrop
  const isBackgroundPixel = (pIdx: number): boolean => {
    const o = pIdx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const dr = r - bgR;
    const dg = g - bgG;
    const db = b - bgB;
    const distSq = dr * dr + dg * dg + db * db;
    // Fast accept for close studio cream tones (including gentle vignetting)
    if (distSq <= 34 * 34) {
      const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
      const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
      const sat = maxC - minC;
      // Warm peach skin has higher red-blue chroma; studio cream is low-chroma neutral warm
      if (sat <= 34 && r - b <= 30) return true;
    }
    return false;
  };

  const enqueueIfBg = (x: number, y: number) => {
    const pIdx = y * w + x;
    if (visited[pIdx]) return;
    if (isBackgroundPixel(pIdx)) {
      visited[pIdx] = 1;
      bgMask[pIdx] = 1;
      queue[tail++] = pIdx;
    }
  };

  // Seed flood-fill along all 4 image edges
  for (let x = 0; x < w; x++) {
    enqueueIfBg(x, 0);
    enqueueIfBg(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    enqueueIfBg(0, y);
    enqueueIfBg(w - 1, y);
  }

  // 4-connected BFS flood fill
  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;

    if (cx > 0) {
      const n = cur - 1;
      if (!visited[n] && isBackgroundPixel(n)) {
        visited[n] = 1;
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
    if (cx < w - 1) {
      const n = cur + 1;
      if (!visited[n] && isBackgroundPixel(n)) {
        visited[n] = 1;
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
    if (cy > 0) {
      const n = cur - w;
      if (!visited[n] && isBackgroundPixel(n)) {
        visited[n] = 1;
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
    if (cy < h - 1) {
      const n = cur + w;
      if (!visited[n] && isBackgroundPixel(n)) {
        visited[n] = 1;
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  // Pass 1: Clear full background pixels
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // Pass 2: Anti-alias & defringe 2px boundary ring so dark-room edges look silky
  const edgeRing = new Uint8Array(total);
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = row + x;
      if (bgMask[idx]) continue;
      if (bgMask[idx - 1] || bgMask[idx + 1] || bgMask[idx - w] || bgMask[idx + w]) {
        edgeRing[idx] = 1;
      }
    }
  }

  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = row + x;
      if (!edgeRing[idx]) {
        // Secondary outer ring check (distance 2 from bg)
        if (
          !bgMask[idx] &&
          (edgeRing[idx - 1] || edgeRing[idx + 1] || edgeRing[idx - w] || edgeRing[idx + w])
        ) {
          const o = idx * 4;
          const dr = data[o] - bgR;
          const dg = data[o + 1] - bgG;
          const db = data[o + 2] - bgB;
          const dist = Math.sqrt(dr * dr + dg * dg + db * db);
          if (dist < 42) {
            const t = Math.max(0.35, Math.min(1, (dist - 18) / 24));
            data[o + 3] = Math.round(255 * t);
          }
        }
        continue;
      }

      const o = idx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const dr = r - bgR;
      const dg = g - bgG;
      const db = b - bgB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);

      // Soft alpha ramp based on contrast against backdrop
      const alphaNorm = Math.max(0, Math.min(1, (dist - 20) / 34));
      data[o + 3] = Math.round(255 * alphaNorm * alphaNorm * (3 - 2 * alphaNorm));

      // Gentle color un-premultiply / defringe against cream backdrop
      if (alphaNorm > 0.15 && alphaNorm < 0.95) {
        const pull = (1 - alphaNorm) * 0.45;
        data[o] = Math.max(0, Math.min(255, Math.round(r - (bgR - r) * pull)));
        data[o + 1] = Math.max(0, Math.min(255, Math.round(g - (bgG - g) * pull)));
        data[o + 2] = Math.max(0, Math.min(255, Math.round(b - (bgB - b) * pull)));
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  const outUrl = canvas.toDataURL('image/png');
  resolvedUrlCache.set(src, outUrl);
  return outUrl;
}

export function getCutoutSpriteUrl(src: string): Promise<string> {
  const premade = PREMADE_CUTOUTS[src];
  if (premade) return Promise.resolve(premade);
  const cached = cutoutCache.get(src);
  if (cached) return cached;
  const promise = buildCutoutDataUrl(src).catch(() => src);
  cutoutCache.set(src, promise);
  return promise;
}

export function preloadCutoutSprites(srcs: string[]): void {
  for (const s of srcs) {
    void getCutoutSpriteUrl(s);
  }
}

export function useCutoutSprite(src: string): { displayUrl: string; ready: boolean } {
  const [state, setState] = useState<{ displayUrl: string; ready: boolean }>(() => {
    const immediate = resolvedUrlCache.get(src);
    return immediate ? { displayUrl: immediate, ready: true } : { displayUrl: src, ready: false };
  });

  useEffect(() => {
    const immediate = resolvedUrlCache.get(src);
    if (immediate) {
      setState({ displayUrl: immediate, ready: true });
      return;
    }

    let cancelled = false;
    getCutoutSpriteUrl(src).then((url) => {
      if (!cancelled) {
        setState({ displayUrl: url, ready: true });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [src]);

  return state;
}
