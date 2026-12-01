import React, { useEffect, useId, useRef } from 'react';
import type {
  ColorFill,
  DrawingMode,
  DrawingObject,
  Point,
  StrokeGuide,
  UserStroke,
} from '../../../domain/models/drawing';
import type { NativeMeasuredPath } from '../../../domain/utils/svgPathMeasure';
import { DrawingCanvasPresentational } from './DrawingCanvas.presentational';

export const CRAYON_COLORS = [
  { hex: '#1E293B', label: 'Hitam' },
  { hex: '#EF4444', label: 'Merah' },
  { hex: '#F97316', label: 'Oranye' },
  { hex: '#22C55E', label: 'Hijau' },
  { hex: '#0284C7', label: 'Biru' },
  { hex: '#A0522D', label: 'Cokelat' },
] as const;

export type DrawingViewerPresentationalProps = {
  object: DrawingObject;
  activeStepIndex: number;
  stepTitle: string;
  totalSteps: number;
  mode: DrawingMode;
  showGhostGuide: boolean;
  isSlowSpeed: boolean;
  ghostStrokes: StrokeGuide[];
  completedStrokes: StrokeGuide[];
  activeStroke: StrokeGuide | null;
  activeStrokeNumber: number;
  activeStepStrokeCount: number;
  activeMeasured: NativeMeasuredPath | null;
  animationProgress: number;
  colorFills: ColorFill[];
  userStrokes: UserStroke[];
  inProgressStroke: UserStroke | null;
  selectedColor: string;
  isDrawing: boolean;
  traceCelebration: boolean;
  isFirstStep: boolean;
  isLastStep: boolean;
  isFinishDialogOpen: boolean;
  savedToast: string | null;
  onModeChange: (nextMode: DrawingMode) => void;
  onToggleGhostGuide: () => void;
  onToggleSpeed: () => void;
  onReplay: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onOpenFinishDialog: () => void;
  onCloseFinishDialog: () => void;
  onSaveCanvasArtwork: () => void;
  onUploadPaperPhoto: (file: File) => void;
  onBackHome: () => void;
  onOpenJournal: () => void;
  onSelectColor: (color: string) => void;
  onUndo: () => void;
  onClearCanvas: () => void;
  onDrawStart: (pt: Point) => void;
  onDrawMove: (pt: Point) => void;
  onDrawEnd: () => void;
};

export function DrawingViewerPresentational({
  object,
  activeStepIndex,
  stepTitle,
  totalSteps,
  mode,
  showGhostGuide,
  isSlowSpeed,
  ghostStrokes,
  completedStrokes,
  activeStroke,
  activeStrokeNumber,
  activeStepStrokeCount,
  activeMeasured,
  animationProgress,
  colorFills,
  userStrokes,
  inProgressStroke,
  selectedColor,
  isDrawing,
  traceCelebration,
  isFirstStep,
  isLastStep,
  isFinishDialogOpen,
  savedToast,
  onModeChange,
  onToggleGhostGuide,
  onToggleSpeed,
  onReplay,
  onPrevStep,
  onNextStep,
  onOpenFinishDialog,
  onCloseFinishDialog,
  onSaveCanvasArtwork,
  onUploadPaperPhoto,
  onBackHome,
  onOpenJournal,
  onSelectColor,
  onUndo,
  onClearCanvas,
  onDrawStart,
  onDrawMove,
  onDrawEnd,
}: DrawingViewerPresentationalProps) {
  const finishDialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const finishTitleId = useId();
  const viewBox = object.viewBox ?? '0 0 300 300';

  // Open/close native <dialog> via showModal() per Modern Web Guidance
  useEffect(() => {
    const dialog = finishDialogRef.current;
    if (!dialog) return;

    if (isFinishDialogOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isFinishDialogOpen && dialog.open) {
      dialog.close();
    }
  }, [isFinishDialogOpen]);

  // Progressive light-dismiss fallback when closedby is unsupported
  useEffect(() => {
    const dialog = finishDialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleDialogClose = () => {
    const dialog = finishDialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onCloseFinishDialog();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      onUploadPaperPhoto(file);
    }
  };

  return (
    <div className="viewer-shell">
      <header className="app-header">
        <button
          type="button"
          className="header-back-btn"
          onClick={onBackHome}
          aria-label="Kembali ke beranda"
        >
          <span aria-hidden="true">←</span>
        </button>
        <h1 className="app-header-title">
          <span aria-hidden="true">{object.icon}</span> {object.name}
        </h1>
        <button
          type="button"
          className="header-journal-btn"
          onClick={onOpenJournal}
        >
          <span aria-hidden="true">🎨</span> Jurnal
        </button>
      </header>

      <main className="viewer-workspace">
        {/* Main Drawing Canvas Stage */}
        <section className="canvas-stage" aria-label="Area panduan menggambar">
          <DrawingCanvasPresentational
            viewBox={viewBox}
            mode={mode}
            showGhostGuide={showGhostGuide}
            ghostStrokes={ghostStrokes}
            completedStrokes={completedStrokes}
            activeStroke={activeStroke}
            activeStrokeNumber={activeStrokeNumber}
            activeMeasured={activeMeasured}
            animationProgress={animationProgress}
            colorFills={colorFills}
            userStrokes={userStrokes}
            inProgressStroke={inProgressStroke}
            isDrawing={isDrawing}
            traceCelebration={traceCelebration}
            onDrawStart={onDrawStart}
            onDrawMove={onDrawMove}
            onDrawEnd={onDrawEnd}
          />

          {activeStepStrokeCount > 1 ? (
            <div className="stroke-pill" aria-live="polite">
              Garis {activeStrokeNumber}/{activeStepStrokeCount}
            </div>
          ) : null}

          {savedToast ? (
            <div className="saved-toast" role="status" aria-live="polite">
              {savedToast}
            </div>
          ) : null}
        </section>

        {/* Controls Panel (below canvas in Portrait, right side in Landscape) */}
        <aside className="controls-panel" aria-label="Kontrol menggambar">
          <div className="step-row">
            <div className="step-badge">
              <span aria-hidden="true">{object.icon}</span>{' '}
              <strong>
                {activeStepIndex + 1}/{totalSteps}
              </strong>{' '}
              • {stepTitle}
            </div>

            <button
              type="button"
              className={
                showGhostGuide
                  ? 'icon-toggle-btn icon-toggle-btn--active'
                  : 'icon-toggle-btn'
              }
              onClick={onToggleGhostGuide}
              aria-label={
                showGhostGuide
                  ? 'Sembunyikan sketsa tipis'
                  : 'Tampilkan sketsa tipis'
              }
              aria-pressed={showGhostGuide}
            >
              <span aria-hidden="true">{showGhostGuide ? '👁️' : '🙈'}</span>
            </button>
          </div>

          <div className="mode-row" role="group" aria-label="Mode menggambar">
            <button
              type="button"
              className={
                mode === 'paper' ? 'mode-btn mode-btn--active' : 'mode-btn'
              }
              onClick={() => onModeChange('paper')}
              aria-pressed={mode === 'paper'}
            >
              <span aria-hidden="true">📄</span> Kertas
            </button>

            <button
              type="button"
              className={
                mode === 'canvas' ? 'mode-btn mode-btn--active' : 'mode-btn'
              }
              onClick={() => onModeChange('canvas')}
              aria-pressed={mode === 'canvas'}
            >
              <span aria-hidden="true">✏️</span> Layar
            </button>
          </div>

          {mode === 'canvas' ? (
            <div className="crayon-toolbar" aria-label="Alat gambar">
              <div className="color-swatches">
                {CRAYON_COLORS.map((c) => {
                  const active = selectedColor === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      className={
                        active
                          ? 'color-swatch color-swatch--selected'
                          : 'color-swatch'
                      }
                      style={{ backgroundColor: c.hex }}
                      onClick={() => onSelectColor(c.hex)}
                      aria-label={`Warna ${c.label}`}
                      aria-pressed={active}
                    />
                  );
                })}
              </div>

              <div className="canvas-tool-actions">
                <button
                  type="button"
                  className="tool-icon-btn"
                  onClick={onUndo}
                  disabled={userStrokes.length === 0}
                  aria-label="Undo coretan terakhir"
                >
                  <span aria-hidden="true">↩️</span>
                </button>
                <button
                  type="button"
                  className="tool-icon-btn"
                  onClick={onClearCanvas}
                  disabled={userStrokes.length === 0}
                  aria-label="Hapus semua coretan"
                >
                  <span aria-hidden="true">🗑️</span>
                </button>
              </div>
            </div>
          ) : null}

          <div className="nav-bar">
            <button
              type="button"
              className="nav-icon-btn"
              onClick={onPrevStep}
              disabled={isFirstStep}
              aria-label="Langkah sebelumnya"
            >
              <span aria-hidden="true">◀</span>
            </button>

            <button
              type="button"
              className="nav-icon-btn nav-icon-btn--replay"
              onClick={onReplay}
              aria-label="Putar ulang animasi"
            >
              <span aria-hidden="true">↺</span>
            </button>

            <button
              type="button"
              className={
                isSlowSpeed
                  ? 'nav-icon-btn nav-icon-btn--slow'
                  : 'nav-icon-btn nav-icon-btn--speed'
              }
              onClick={onToggleSpeed}
              aria-label={
                isSlowSpeed ? 'Kecepatan lambat aktif' : 'Kecepatan normal aktif'
              }
              aria-pressed={isSlowSpeed}
            >
              <span aria-hidden="true">{isSlowSpeed ? '🐢' : '🐇'}</span>
            </button>

            <button
              type="button"
              className={
                isLastStep
                  ? 'primary-next-btn primary-next-btn--finish'
                  : 'primary-next-btn'
              }
              onClick={isLastStep ? onOpenFinishDialog : onNextStep}
            >
              {isLastStep ? '🎉 Selesai' : 'Lanjut ▶'}
            </button>
          </div>
        </aside>
      </main>

      {/* Hidden camera/gallery file input for paper drawing photos */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={handleFileChange}
        aria-label="Upload foto hasil gambar di kertas"
      />

      {/* Native <dialog> Celebration Modal */}
      <dialog
        ref={finishDialogRef}
        className="celebration-dialog"
        aria-labelledby={finishTitleId}
        onClose={handleDialogClose}
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div className="dialog-body">
          <div className="dialog-emoji" aria-hidden="true">
            🎉
          </div>
          <h1 id={finishTitleId} className="dialog-title">
            Hebat! Gambar {object.name} Selesai!
          </h1>
          <p className="dialog-desc">
            Simpan karyamu ke Jurnal supaya bisa dilihat lagi kapan saja.
          </p>

          <div className="dialog-actions">
            <button
              type="button"
              className="dialog-btn dialog-btn--primary"
              autoFocus
              onClick={onSaveCanvasArtwork}
            >
              <span aria-hidden="true">💾</span> Simpan Hasil Kanvas
            </button>

            <button
              type="button"
              className="dialog-btn dialog-btn--secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <span aria-hidden="true">📷</span> Foto Kertas Fisik
            </button>

            <button
              type="button"
              className="dialog-btn dialog-btn--ghost"
              onClick={onBackHome}
            >
              <span aria-hidden="true">🏠</span> Pilih Gambar Lain
            </button>

            <form method="dialog" className="dialog-close-form">
              <button type="submit" value="close" className="dialog-btn dialog-btn--subtle">
                Lanjut Mewarnai
              </button>
            </form>
          </div>
        </div>
      </dialog>
    </div>
  );
}
