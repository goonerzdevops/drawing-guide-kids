export type Point = {
  x: number;
  y: number;
};

export type DrawingMode = 'paper' | 'canvas';

export type StrokeGuide = {
  id: string;
  d: string;
  strokeColor?: string;
  fillColor?: string;
  reverse?: boolean;
  durationMs?: number;
  strokeWidth?: number;
};

export type ColorFill = {
  id: string;
  d: string;
  fill: string;
  opacity?: number;
};

export type DrawingStep = {
  step: number;
  part_name: string;
  svg_path?: string;
  strokes?: StrokeGuide[];
  colorFills?: ColorFill[];
};

export type DrawingObject = {
  id: string;
  name: string;
  icon: string;
  category?: string;
  viewBox?: string;
  steps: DrawingStep[];
};

export type MockData = {
  drawings: DrawingObject[];
};

export type UserStroke = {
  id: string;
  points: Point[];
  color: string;
  width: number;
};

export type JournalEntry = {
  id: string;
  drawingId: string;
  drawingName: string;
  source: 'canvas' | 'photo';
  dataUrl: string;
  createdAt: number;
};

export function getStepStrokes(step: DrawingStep): StrokeGuide[] {
  if (step.strokes && step.strokes.length > 0) {
    return step.strokes;
  }
  if (step.svg_path && step.svg_path.trim().length > 0) {
    return [
      {
        id: `legacy-step-${step.step}`,
        d: step.svg_path,
      },
    ];
  }
  return [];
}
