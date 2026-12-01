import type { Point } from '../models/drawing';

export type PathSample = {
  x: number;
  y: number;
  angleDeg: number;
};

export type NativeMeasuredPath = {
  totalLength: number;
  reverse: boolean;
  checkpoints: Point[];
  getSampleAtProgress: (progress: number) => PathSample;
};

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Measures any SVG path using the browser's native C++ SVGPathElement geometry engine.
 * Provides exact totalLength, start point, directional tangent angle, and tracing checkpoints.
 */
export function measureNativeSvgPath(d: string, reverse = false): NativeMeasuredPath {
  if (typeof document === 'undefined') {
    return {
      totalLength: 0,
      reverse,
      checkpoints: [],
      getSampleAtProgress: () => ({ x: 150, y: 150, angleDeg: 0 }),
    };
  }

  const pathEl = document.createElementNS(SVG_NS, 'path');
  pathEl.setAttribute('d', d);

  let totalLength = 0;
  try {
    totalLength = pathEl.getTotalLength();
  } catch {
    totalLength = 0;
  }

  const getSampleAtProgress = (progressIn: number): PathSample => {
    if (totalLength <= 0) return { x: 150, y: 150, angleDeg: 0 };
    const p = Math.max(0, Math.min(1, progressIn));
    const effectiveP = reverse ? 1 - p : p;
    const dist = effectiveP * totalLength;
    const pt = pathEl.getPointAtLength(dist);

    const delta = Math.min(3, totalLength * 0.04);
    const beforeDist = Math.max(0, dist - delta);
    const afterDist = Math.min(totalLength, dist + delta);
    const ptA = pathEl.getPointAtLength(beforeDist);
    const ptB = pathEl.getPointAtLength(afterDist);

    const dx = reverse ? ptA.x - ptB.x : ptB.x - ptA.x;
    const dy = reverse ? ptA.y - ptB.y : ptB.y - ptA.y;
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

    return { x: pt.x, y: pt.y, angleDeg };
  };

  // Sample evenly spaced checkpoints along the stroke for forgiving kids guided tracing
  const checkpointCount = Math.max(8, Math.min(32, Math.round(totalLength / 18)));
  const checkpoints: Point[] = [];
  if (totalLength > 0) {
    for (let i = 0; i <= checkpointCount; i++) {
      const sample = getSampleAtProgress(i / checkpointCount);
      checkpoints.push({ x: sample.x, y: sample.y });
    }
  }

  return {
    totalLength,
    reverse,
    checkpoints,
    getSampleAtProgress,
  };
}

/**
 * Computes how much of the active guide checkpoints the child's strokes covered (0..1).
 */
export function computeTracingCoverage(
  checkpoints: Point[],
  userPoints: Point[],
  toleranceSvgUnits = 24
): number {
  if (checkpoints.length === 0 || userPoints.length === 0) return 0;
  const tolSq = toleranceSvgUnits * toleranceSvgUnits;
  let hit = 0;

  for (const cp of checkpoints) {
    for (const up of userPoints) {
      const dx = cp.x - up.x;
      const dy = cp.y - up.y;
      if (dx * dx + dy * dy <= tolSq) {
        hit += 1;
        break;
      }
    }
  }

  return hit / checkpoints.length;
}

export function parseViewBox(viewBox = '0 0 300 300'): {
  minX: number;
  minY: number;
  width: number;
  height: number;
} {
  const nums = viewBox
    .trim()
    .split(/[\s,]+/)
    .map((n) => parseFloat(n));
  if (nums.length === 4 && nums.every((n) => Number.isFinite(n))) {
    return { minX: nums[0], minY: nums[1], width: nums[2], height: nums[3] };
  }
  return { minX: 0, minY: 0, width: 300, height: 300 };
}
