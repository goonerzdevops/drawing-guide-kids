import type { ColorFill, StrokeGuide, UserStroke } from '../models/drawing';
import { parseViewBox } from './svgPathMeasure';

/**
 * Renders the finished drawing (color fills + guide outline + child's finger strokes)
 * onto an offscreen 900x900 canvas and exports a crisp PNG data URL.
 */
export function exportArtworkToPng(params: {
  viewBox: string;
  colorFills: ColorFill[];
  guideStrokes: StrokeGuide[];
  userStrokes: UserStroke[];
  includeGuide: boolean;
}): string {
  const { viewBox, colorFills, guideStrokes, userStrokes, includeGuide } = params;
  const vb = parseViewBox(viewBox);
  const size = 900;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Warm paper background
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(0, 0, size, size);

  const scale = Math.min(size / vb.width, size / vb.height);
  const offsetX = (size - vb.width * scale) / 2 - vb.minX * scale;
  const offsetY = (size - vb.height * scale) / 2 - vb.minY * scale;

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  if (includeGuide) {
    for (const fill of colorFills) {
      ctx.save();
      ctx.globalAlpha = fill.opacity ?? 1;
      ctx.fillStyle = fill.fill;
      ctx.fill(new Path2D(fill.d));
      ctx.restore();
    }

    for (const stroke of guideStrokes) {
      const p2d = new Path2D(stroke.d);
      if (stroke.fillColor) {
        ctx.fillStyle = stroke.fillColor;
        ctx.fill(p2d);
      }
      ctx.strokeStyle = stroke.strokeColor ?? '#1E293B';
      ctx.lineWidth = stroke.strokeWidth ?? 4.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke(p2d);
    }
  }

  for (const us of userStrokes) {
    if (us.points.length === 0) continue;
    ctx.beginPath();
    ctx.strokeStyle = us.color;
    ctx.lineWidth = us.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const pts = us.points;
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 1) {
      ctx.lineTo(pts[0].x + 0.2, pts[0].y + 0.2);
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

  ctx.restore();
  return canvas.toDataURL('image/png');
}
