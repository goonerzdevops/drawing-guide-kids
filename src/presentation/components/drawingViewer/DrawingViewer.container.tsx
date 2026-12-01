import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  getStepStrokes,
  type DrawingMode,
  type Point,
  type StrokeGuide,
  type UserStroke,
} from '../../../domain/models/drawing';
import { getDrawingById } from '../../../domain/repositories/drawingRepository';
import {
  readFileAsDataUrl,
  saveJournalEntry,
} from '../../../domain/repositories/journalRepository';
import {
  computeTracingCoverage,
  measureNativeSvgPath,
} from '../../../domain/utils/svgPathMeasure';
import { exportArtworkToPng } from '../../../domain/utils/exportArtwork';
import {
  CRAYON_COLORS,
  DrawingViewerPresentational,
} from './DrawingViewer.presentational';

export type DrawingViewerContainerProps = {
  id: string;
  onBackHome: () => void;
  onOpenJournal: () => void;
};

const PAUSE_BETWEEN_STROKES_MS = 550;
const PAUSE_END_OF_LOOP_MS = 900;

export function DrawingViewerContainer({
  id,
  onBackHome,
  onOpenJournal,
}: DrawingViewerContainerProps) {
  const drawingObject = useMemo(() => getDrawingById(id), [id]);

  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [activeStrokeIndex, setActiveStrokeIndex] = useState(0);
  const [animationProgress, setAnimationProgress] = useState(0);
  const [replayToken, setReplayToken] = useState(0);

  const [mode, setMode] = useState<DrawingMode>('canvas');
  const [showGhostGuide, setShowGhostGuide] = useState(false);
  const [isSlowSpeed, setIsSlowSpeed] = useState(false);

  const [userStrokes, setUserStrokes] = useState<UserStroke[]>([]);
  const [inProgressStroke, setInProgressStroke] = useState<UserStroke | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>(CRAYON_COLORS[0].hex);
  const [isDrawing, setIsDrawing] = useState(false);
  const [traceCelebration, setTraceCelebration] = useState(false);

  const [isFinishDialogOpen, setIsFinishDialogOpen] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const inProgressRef = useRef<UserStroke | null>(null);

  useEffect(() => {
    setActiveStepIndex(0);
    setActiveStrokeIndex(0);
    setAnimationProgress(0);
    setUserStrokes([]);
    setInProgressStroke(null);
    inProgressRef.current = null;
    setTraceCelebration(false);
    setIsFinishDialogOpen(false);
  }, [id]);

  useEffect(() => {
    setActiveStrokeIndex(0);
    setAnimationProgress(0);
    setTraceCelebration(false);
  }, [activeStepIndex]);

  const currentStep = drawingObject?.steps[activeStepIndex];
  const currentStepStrokes = useMemo(
    () => (currentStep ? getStepStrokes(currentStep) : []),
    [currentStep]
  );

  const activeStroke: StrokeGuide | null =
    currentStepStrokes[activeStrokeIndex] ?? null;

  const activeMeasured = useMemo(() => {
    if (!activeStroke) return null;
    return measureNativeSvgPath(activeStroke.d, Boolean(activeStroke.reverse));
  }, [activeStroke]);

  const ghostStrokes = useMemo(() => {
    if (!drawingObject) return [];
    const all: StrokeGuide[] = [];
    for (const step of drawingObject.steps) {
      all.push(...getStepStrokes(step));
    }
    return all;
  }, [drawingObject]);

  const completedStrokes = useMemo(() => {
    if (!drawingObject) return [];
    const done: StrokeGuide[] = [];
    for (let i = 0; i < activeStepIndex; i++) {
      done.push(...getStepStrokes(drawingObject.steps[i]));
    }
    for (let j = 0; j < activeStrokeIndex; j++) {
      const s = currentStepStrokes[j];
      if (s) done.push(s);
    }
    return done;
  }, [drawingObject, activeStepIndex, activeStrokeIndex, currentStepStrokes]);

  // Non-blocking 60fps directional stroke animation loop
  useEffect(() => {
    if (!activeStroke || isDrawing) return;

    const baseDuration = activeStroke.durationMs ?? 2000;
    const duration = isSlowSpeed ? Math.round(baseDuration * 1.8) : baseDuration;
    const isLastStrokeInStep = activeStrokeIndex >= currentStepStrokes.length - 1;
    const pauseMs = isLastStrokeInStep
      ? PAUSE_END_OF_LOOP_MS
      : PAUSE_BETWEEN_STROKES_MS;

    let rafId = 0;
    let startTime: number | null = null;
    let cancelled = false;

    const tick = (now: number) => {
      if (cancelled) return;
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;

      if (elapsed < duration) {
        setAnimationProgress(Math.min(1, elapsed / duration));
        rafId = requestAnimationFrame(tick);
      } else if (elapsed < duration + pauseMs) {
        setAnimationProgress(1);
        rafId = requestAnimationFrame(tick);
      } else {
        if (currentStepStrokes.length > 1) {
          setActiveStrokeIndex((prev) => (prev + 1) % currentStepStrokes.length);
          setAnimationProgress(0);
        } else {
          startTime = now;
          setAnimationProgress(0);
          rafId = requestAnimationFrame(tick);
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [
    activeStroke,
    activeStrokeIndex,
    currentStepStrokes.length,
    isSlowSpeed,
    isDrawing,
    replayToken,
  ]);

  const showToast = useCallback((msg: string) => {
    setSavedToast(msg);
    window.setTimeout(() => {
      setSavedToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const handleDrawStart = useCallback(
    (pt: Point) => {
      const stroke: UserStroke = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        points: [pt],
        color: selectedColor,
        width: 7,
      };
      inProgressRef.current = stroke;
      setInProgressStroke(stroke);
      setIsDrawing(true);
    },
    [selectedColor]
  );

  const handleDrawMove = useCallback((pt: Point) => {
    const current = inProgressRef.current;
    if (!current) return;
    const last = current.points[current.points.length - 1];
    if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 1.5) return;

    const updated: UserStroke = {
      ...current,
      points: [...current.points, pt],
    };
    inProgressRef.current = updated;
    setInProgressStroke(updated);
  }, []);

  const handleDrawEnd = useCallback(() => {
    const finished = inProgressRef.current;
    inProgressRef.current = null;
    setInProgressStroke(null);
    setIsDrawing(false);

    if (finished && finished.points.length > 0) {
      setUserStrokes((prev) => {
        const nextStrokes = [...prev, finished];
        if (activeMeasured && activeMeasured.checkpoints.length > 0) {
          const allPts = nextStrokes.flatMap((s) => s.points);
          const coverage = computeTracingCoverage(
            activeMeasured.checkpoints,
            allPts,
            24
          );
          if (coverage >= 0.72) {
            setTraceCelebration(true);
          }
        }
        return nextStrokes;
      });
    }
  }, [activeMeasured]);

  const handleUndo = useCallback(() => {
    setUserStrokes((prev) => prev.slice(0, -1));
  }, []);

  const handleClearCanvas = useCallback(() => {
    setUserStrokes([]);
    setTraceCelebration(false);
  }, []);

  const handleReplay = useCallback(() => {
    setActiveStrokeIndex(0);
    setAnimationProgress(0);
    setReplayToken((t) => t + 1);
  }, []);

  const handlePrevStep = useCallback(() => {
    setActiveStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNextStep = useCallback(() => {
    if (!drawingObject) return;
    setActiveStepIndex((prev) =>
      Math.min(drawingObject.steps.length - 1, prev + 1)
    );
  }, [drawingObject]);

  const handleSaveCanvasArtwork = useCallback(async () => {
    if (!drawingObject || !currentStep) return;
    const dataUrl = exportArtworkToPng({
      viewBox: drawingObject.viewBox ?? '0 0 300 300',
      colorFills: currentStep.colorFills ?? [],
      guideStrokes: ghostStrokes,
      userStrokes,
      includeGuide: true,
    });

    if (!dataUrl) return;
    await saveJournalEntry({
      id: `art-${Date.now()}`,
      drawingId: drawingObject.id,
      drawingName: drawingObject.name,
      source: 'canvas',
      dataUrl,
      createdAt: Date.now(),
    });
    setIsFinishDialogOpen(false);
    showToast('🌟 Karya disimpan ke Jurnal!');
  }, [drawingObject, currentStep, ghostStrokes, userStrokes, showToast]);

  const handleUploadPaperPhoto = useCallback(
    async (file: File) => {
      if (!drawingObject) return;
      const dataUrl = await readFileAsDataUrl(file);
      await saveJournalEntry({
        id: `photo-${Date.now()}`,
        drawingId: drawingObject.id,
        drawingName: drawingObject.name,
        source: 'photo',
        dataUrl,
        createdAt: Date.now(),
      });
      setIsFinishDialogOpen(false);
      showToast('📷 Foto kertas disimpan ke Jurnal!');
    },
    [drawingObject, showToast]
  );

  if (!drawingObject || !currentStep) {
    return (
      <div className="not-found-page">
        <div className="not-found-emoji" aria-hidden="true">
          🔍
        </div>
        <h1>Gambar tidak ditemukan</h1>
        <button type="button" className="primary-next-btn" onClick={onBackHome}>
          ◀ Kembali ke Beranda
        </button>
      </div>
    );
  }

  return (
    <DrawingViewerPresentational
      object={drawingObject}
      activeStepIndex={activeStepIndex}
      stepTitle={currentStep.part_name}
      totalSteps={drawingObject.steps.length}
      mode={mode}
      showGhostGuide={showGhostGuide}
      isSlowSpeed={isSlowSpeed}
      ghostStrokes={ghostStrokes}
      completedStrokes={completedStrokes}
      activeStroke={activeStroke}
      activeStrokeNumber={activeStrokeIndex + 1}
      activeStepStrokeCount={currentStepStrokes.length}
      activeMeasured={activeMeasured}
      animationProgress={animationProgress}
      colorFills={currentStep.colorFills ?? []}
      userStrokes={userStrokes}
      inProgressStroke={inProgressStroke}
      selectedColor={selectedColor}
      isDrawing={isDrawing}
      traceCelebration={traceCelebration}
      isFirstStep={activeStepIndex === 0}
      isLastStep={activeStepIndex === drawingObject.steps.length - 1}
      isFinishDialogOpen={isFinishDialogOpen}
      savedToast={savedToast}
      onModeChange={setMode}
      onToggleGhostGuide={() => setShowGhostGuide((v) => !v)}
      onToggleSpeed={() => setIsSlowSpeed((v) => !v)}
      onReplay={handleReplay}
      onPrevStep={handlePrevStep}
      onNextStep={handleNextStep}
      onOpenFinishDialog={() => setIsFinishDialogOpen(true)}
      onCloseFinishDialog={() => setIsFinishDialogOpen(false)}
      onSaveCanvasArtwork={() => {
        void handleSaveCanvasArtwork();
      }}
      onUploadPaperPhoto={(file) => {
        void handleUploadPaperPhoto(file);
      }}
      onBackHome={onBackHome}
      onOpenJournal={onOpenJournal}
      onSelectColor={setSelectedColor}
      onUndo={handleUndo}
      onClearCanvas={handleClearCanvas}
      onDrawStart={handleDrawStart}
      onDrawMove={handleDrawMove}
      onDrawEnd={handleDrawEnd}
    />
  );
}
