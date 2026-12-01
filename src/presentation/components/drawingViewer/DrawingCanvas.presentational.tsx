import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  ColorFill,
  DrawingMode,
  Point,
  StrokeGuide,
  UserStroke,
} from '../../../domain/models/drawing';
import {
  parseViewBox,
  type NativeMeasuredPath,
} from '../../../domain/utils/svgPathMeasure';

export type DrawingCanvasPresentationalProps = {
  viewBox: string;
  mode: DrawingMode;
  showGhostGuide: boolean;
  ghostStrokes: StrokeGuide[];
  completedStrokes: StrokeGuide[];
  activeStroke: StrokeGuide | null;
  activeStrokeNumber: number;
  activeMeasured: NativeMeasuredPath | null;
  animationProgress: number;
  colorFills: ColorFill[];
  userStrokes: UserStroke[];
  inProgressStroke: UserStroke | null;
  isDrawing: boolean;
  traceCelebration: boolean;
  onDrawStart: (pt: Point) => void;
  onDrawMove: (pt: Point) => void;
  onDrawEnd: () => void;
};

function drawSmoothStroke(ctx: CanvasRenderingContext2D, stroke: UserStroke) {
  const pts = stroke.points;
  if (pts.length === 0) return;

  ctx.beginPath();
  ctx.strokeStyle = stroke.color;
  ctx.lineWidth = stroke.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 1) {
    ctx.lineTo(pts[0].x + 0.15, pts[0].y + 0.15);
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      const midY = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
}

export function DrawingCanvasPresentational({
  viewBox,
  mode,
  showGhostGuide,
  ghostStrokes,
  completedStrokes,
  activeStroke,
  activeStrokeNumber,
  activeMeasured,
  animationProgress,
  colorFills,
  userStrokes,
  inProgressStroke,
  isDrawing,
  traceCelebration,
  onDrawStart,
  onDrawMove,
  onDrawEnd,
}: DrawingCanvasPresentationalProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [boardSize, setBoardSize] = useState({ width: 300, height: 300 });

  const vb = useMemo(() => parseViewBox(viewBox), [viewBox]);

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBoardSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Re-render HiDPI HTML5 Canvas whenever strokes or board size change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.max(1, Math.round(boardSize.width * dpr));
    const targetH = Math.max(1, Math.round(boardSize.height * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (mode !== 'canvas') return;

    const scale = Math.min(boardSize.width / vb.width, boardSize.height / vb.height);
    const offsetX = (boardSize.width - vb.width * scale) / 2 - vb.minX * scale;
    const offsetY = (boardSize.height - vb.height * scale) / 2 - vb.minY * scale;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    for (const s of userStrokes) {
      drawSmoothStroke(ctx, s);
    }
    if (inProgressStroke) {
      drawSmoothStroke(ctx, inProgressStroke);
    }
    ctx.restore();
  }, [boardSize, mode, userStrokes, inProgressStroke, vb]);

  const toSvgPoint = (clientX: number, clientY: number): Point => {
    const el = boardRef.current;
    if (!el) return { x: 150, y: 150 };
    const rect = el.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (w <= 0 || h <= 0) return { x: 150, y: 150 };

    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const scale = Math.min(w / vb.width, h / vb.height);
    const offsetX = (w - vb.width * scale) / 2;
    const offsetY = (h - vb.height * scale) / 2;

    const rawX = vb.minX + (localX - offsetX) / scale;
    const rawY = vb.minY + (localY - offsetY) / scale;
    return {
      x: Math.max(vb.minX, Math.min(vb.minX + vb.width, rawX)),
      y: Math.max(vb.minY, Math.min(vb.minY + vb.height, rawY)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'canvas') return;
    if (activePointerIdRef.current !== null) return;
    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    onDrawStart(toSvgPoint(e.clientX, e.clientY));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'canvas' || activePointerIdRef.current !== e.pointerId) return;
    // Use coalesced events when supported for ultra-smooth curves on Android touchscreens
    const native = e.nativeEvent;
    const coalesced =
      typeof native.getCoalescedEvents === 'function'
        ? native.getCoalescedEvents()
        : [];
    if (coalesced.length > 0) {
      for (const ce of coalesced) {
        onDrawMove(toSvgPoint(ce.clientX, ce.clientY));
      }
    } else {
      onDrawMove(toSvgPoint(e.clientX, e.clientY));
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    activePointerIdRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    onDrawEnd();
  };

  const startSample = useMemo(() => {
    if (!activeMeasured || activeMeasured.totalLength <= 0) return null;
    return activeMeasured.getSampleAtProgress(0);
  }, [activeMeasured]);

  const directionArrowSample = useMemo(() => {
    if (!activeMeasured || activeMeasured.totalLength < 26) return null;
    const arrowP = Math.min(0.15, 22 / activeMeasured.totalLength);
    return activeMeasured.getSampleAtProgress(arrowP);
  }, [activeMeasured]);

  const pencilSample = useMemo(() => {
    if (!activeMeasured || activeMeasured.totalLength <= 0) return null;
    return activeMeasured.getSampleAtProgress(animationProgress);
  }, [activeMeasured, animationProgress]);

  const totalLength = activeMeasured?.totalLength ?? 0;
  const dashOffset = activeMeasured?.reverse
    ? -totalLength * (1 - animationProgress)
    : totalLength * (1 - animationProgress);

  return (
    <div ref={boardRef} className="drawing-board">
      <svg
        className="guide-svg"
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        {/* Subtle crosshair guides */}
        <path
          d="M 150 20 L 150 280 M 20 150 L 280 150"
          stroke="#E2E8F0"
          strokeWidth={1.2}
          strokeDasharray="6 6"
          fill="none"
        />

        {/* Layer 1: Optional Ghost Full Sketch */}
        {showGhostGuide
          ? ghostStrokes.map((s) => (
              <path
                key={`ghost-${s.id}`}
                d={s.d}
                fill="none"
                stroke="#94A3B8"
                strokeWidth={s.strokeWidth ?? 4}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.18}
              />
            ))
          : null}

        {/* Layer 2: Colored finish fills on final step */}
        {colorFills.map((cf) => (
          <path
            key={cf.id}
            d={cf.d}
            fill={cf.fill}
            opacity={cf.opacity ?? 1}
            stroke="none"
          />
        ))}

        {/* Layer 3: Completed strokes */}
        {completedStrokes.map((s) => (
          <path
            key={`done-${s.id}`}
            d={s.d}
            fill={s.fillColor ?? 'none'}
            stroke={s.strokeColor ?? '#1E293B'}
            strokeWidth={s.strokeWidth ?? 4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {/* Layer 4: Active guided stroke track + animated highlight + start dot + direction arrow */}
        {activeStroke ? (
          <g>
            <path
              d={activeStroke.d}
              fill="none"
              stroke="#7DD3FC"
              strokeWidth={(activeStroke.strokeWidth ?? 4.5) + 2}
              strokeDasharray="8 8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {totalLength > 0 && animationProgress > 0.005 ? (
              <path
                d={activeStroke.d}
                fill={
                  animationProgress > 0.9 && activeStroke.fillColor
                    ? activeStroke.fillColor
                    : 'none'
                }
                stroke={activeStroke.strokeColor ?? '#0284C7'}
                strokeWidth={(activeStroke.strokeWidth ?? 4.5) + 1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={totalLength}
                strokeDashoffset={dashOffset}
              />
            ) : null}

            {directionArrowSample ? (
              <g
                transform={`translate(${directionArrowSample.x.toFixed(1)}, ${directionArrowSample.y.toFixed(1)}) rotate(${directionArrowSample.angleDeg.toFixed(1)})`}
              >
                <path
                  d="M -7 -6 L 7 0 L -7 6 Z"
                  fill="#F97316"
                  stroke="#FFFFFF"
                  strokeWidth={1.6}
                  strokeLinejoin="round"
                />
              </g>
            ) : null}

            {startSample ? (
              <g>
                <circle
                  cx={startSample.x}
                  cy={startSample.y}
                  r={14}
                  fill="#22C55E"
                  opacity={0.25}
                />
                <circle
                  cx={startSample.x}
                  cy={startSample.y}
                  r={9.5}
                  fill="#16A34A"
                  stroke="#FFFFFF"
                  strokeWidth={2.5}
                />
                <text
                  x={startSample.x}
                  y={startSample.y + 4}
                  fontSize={11}
                  fontWeight="bold"
                  fill="#FFFFFF"
                  textAnchor="middle"
                >
                  {String(activeStrokeNumber)}
                </text>
              </g>
            ) : null}
          </g>
        ) : null}

        {/* Layer 5: Animated Moving Pencil (hidden while actively drawing on canvas) */}
        {activeStroke && pencilSample && !isDrawing && animationProgress > 0.01 ? (
          <g
            transform={`translate(${pencilSample.x.toFixed(1)}, ${pencilSample.y.toFixed(1)})`}
          >
            <circle cx={0} cy={0} r={4.5} fill="#0284C7" opacity={0.35} />
            <path d="M 0 0 L 6 -2 L 2 -6 Z" fill="#1E293B" />
            <path
              d="M 2 -6 L 6 -2 L 12 -8 L 8 -12 Z"
              fill="#FDE68A"
              stroke="#1E293B"
              strokeWidth={1.2}
              strokeLinejoin="round"
            />
            <path
              d="M 8 -12 L 12 -8 L 30 -26 L 26 -30 Z"
              fill="#FACC15"
              stroke="#1E293B"
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
            <path
              d="M 26 -30 L 30 -26 L 35 -31 L 31 -35 Z"
              fill="#FB7185"
              stroke="#1E293B"
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
          </g>
        ) : null}
      </svg>

      {/* Native HTML5 Finger-Drawing Canvas Overlay */}
      <canvas
        ref={canvasRef}
        className={mode === 'canvas' ? 'finger-canvas finger-canvas--active' : 'finger-canvas'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
      />

      {traceCelebration ? (
        <div className="trace-badge" role="status" aria-live="polite">
          <span aria-hidden="true">⭐</span> Bagus!
        </div>
      ) : null}
    </div>
  );
}
