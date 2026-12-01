import { useEffect, useId, useRef, useState } from 'react';
import type { JournalEntry } from '../../domain/models/drawing';
import {
  deleteJournalEntry,
  listJournalEntries,
} from '../../domain/repositories/journalRepository';

export type JournalPageProps = {
  onBackHome: () => void;
};

export function JournalPage({ onBackHome }: JournalPageProps) {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<JournalEntry | null>(null);

  const previewDialogRef = useRef<HTMLDialogElement>(null);
  const previewTitleId = useId();

  useEffect(() => {
    let active = true;
    void listJournalEntries().then((items) => {
      if (active) {
        setEntries(items);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const dialog = previewDialogRef.current;
    if (!dialog) return;

    if (selected && !dialog.open) {
      dialog.showModal();
    } else if (!selected && dialog.open) {
      dialog.close();
    }
  }, [selected]);

  useEffect(() => {
    const dialog = previewDialogRef.current;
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
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleClosePreview = () => {
    const dialog = previewDialogRef.current;
    if (dialog) dialog.returnValue = '';
    setSelected(null);
  };

  const handleDelete = async (id: string) => {
    await deleteJournalEntry(id);
    setEntries((prev) => prev.filter((item) => item.id !== id));
    setSelected(null);
  };

  return (
    <div className="page-shell">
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
          <span aria-hidden="true">🎨</span> Jurnal Karya
        </h1>
        <div className="header-spacer" />
      </header>

      <main className="journal-main">
        {loading ? (
          <div className="journal-empty">Memuat karya...</div>
        ) : entries.length === 0 ? (
          <div className="journal-empty">
            <div className="journal-empty-emoji" aria-hidden="true">
              🎨
            </div>
            <h2>Belum ada karya</h2>
            <p>
              Selesaikan panduan menggambar lalu simpan hasil kanvas atau foto
              kertasmu!
            </p>
          </div>
        ) : (
          <section className="journal-container" aria-label="Galeri karya tersimpan">
            <div className="journal-grid">
              {entries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className="journal-thumb-btn"
                  onClick={() => setSelected(entry)}
                  aria-label={`Lihat karya ${entry.drawingName}`}
                >
                  <img
                    src={entry.dataUrl}
                    alt={`Karya ${entry.drawingName}`}
                    className="journal-thumb-img"
                  />
                  <span className="journal-thumb-caption">
                    {entry.source === 'canvas' ? '✏️' : '📷'} {entry.drawingName}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      <dialog
        ref={previewDialogRef}
        className="preview-dialog"
        aria-labelledby={previewTitleId}
        onClose={handleClosePreview}
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        {selected ? (
          <div className="preview-body">
            <h1 id={previewTitleId} className="preview-title">
              {selected.drawingName}
            </h1>
            <img
              src={selected.dataUrl}
              alt={`Karya ${selected.drawingName}`}
              className="preview-full-img"
            />
            <div className="preview-actions">
              <button
                type="button"
                className="dialog-btn dialog-btn--danger"
                onClick={() => {
                  void handleDelete(selected.id);
                }}
              >
                <span aria-hidden="true">🗑️</span> Hapus
              </button>
              <form method="dialog">
                <button
                  type="submit"
                  value="close"
                  className="dialog-btn dialog-btn--primary"
                  autoFocus
                >
                  ✕ Tutup
                </button>
              </form>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
