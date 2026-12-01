import rawMockData from '../../../constants/mockData.json';
import type { DrawingObject, MockData } from '../models/drawing';

const data = rawMockData as MockData;

export function getDrawings(): DrawingObject[] {
  return data.drawings;
}

export function getDrawingById(id: string): DrawingObject | undefined {
  return data.drawings.find((d) => d.id === id);
}
