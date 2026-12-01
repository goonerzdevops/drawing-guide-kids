import { getDrawings } from '../../domain/repositories/drawingRepository';

export type HomePageProps = {
  onSelectDrawing: (id: string) => void;
  onOpenJournal: () => void;
};

export function HomePage({ onSelectDrawing, onOpenJournal }: HomePageProps) {
  const drawings = getDrawings();

  return (
    <div className="page-shell">
      <header className="app-header">
        <h1 className="app-header-title">
          <span aria-hidden="true">🖍️</span> Drawing Guide for Kids
        </h1>
        <button
          type="button"
          className="header-journal-btn"
          onClick={onOpenJournal}
        >
          <span aria-hidden="true">🎨</span> Jurnal
        </button>
      </header>

      <main className="home-main">
        <div className="home-intro">
          <h2 className="home-heading">Pilih Gambar</h2>
          <p className="home-subtitle">
            Tiru di kertas atau langsung coret di layar!
          </p>
        </div>

        <section className="cards-container" aria-label="Daftar gambar">
          <div className="cards-grid">
            {drawings.map((item) => (
              <button
                key={item.id}
                type="button"
                className="drawing-card"
                onClick={() => onSelectDrawing(item.id)}
              >
                <span className="drawing-card-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="drawing-card-name">{item.name}</span>
                <span className="drawing-card-pill">
                  {item.steps.length} Langkah
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
