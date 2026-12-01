import { useEffect, useState } from 'react';
import { HomePage } from './presentation/pages/HomePage';
import { JournalPage } from './presentation/pages/JournalPage';
import { DrawingViewerContainer } from './presentation/components/drawingViewer/DrawingViewer.container';

type Route =
  | { name: 'home' }
  | { name: 'journal' }
  | { name: 'drawing'; id: string };

function parseHashRoute(): Route {
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (raw === 'journal') return { name: 'journal' };
  if (raw.startsWith('drawing/')) {
    const id = decodeURIComponent(raw.slice('drawing/'.length));
    if (id) return { name: 'drawing', id };
  }
  return { name: 'home' };
}

export function App() {
  const [route, setRoute] = useState<Route>(() => parseHashRoute());

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (hash: string) => {
    window.location.hash = hash;
    setRoute(parseHashRoute());
  };

  if (route.name === 'drawing') {
    return (
      <DrawingViewerContainer
        id={route.id}
        onBackHome={() => navigate('#/')}
        onOpenJournal={() => navigate('#/journal')}
      />
    );
  }

  if (route.name === 'journal') {
    return <JournalPage onBackHome={() => navigate('#/')} />;
  }

  return (
    <HomePage
      onSelectDrawing={(id) => navigate(`#/drawing/${encodeURIComponent(id)}`)}
      onOpenJournal={() => navigate('#/journal')}
    />
  );
}
