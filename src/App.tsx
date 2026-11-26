import { useEffect, useState } from 'react';
import { LandingPage } from './pages/LandingPage';
import { WorkspacePage } from './pages/WorkspacePage';

type ViewMode = 'landing' | 'workspace';

export function App() {
  const [view, setView] = useState<ViewMode>(() =>
    window.location.hash === '#workspace' ? 'workspace' : 'landing'
  );

  useEffect(() => {
    const onHashChange = () => {
      setView(window.location.hash === '#workspace' ? 'workspace' : 'landing');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openWorkspace = () => {
    window.location.hash = 'workspace';
    setView('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const backToLanding = () => {
    window.location.hash = '';
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'workspace') {
    return <WorkspacePage onBackToLanding={backToLanding} />;
  }

  return <LandingPage onOpenWorkspace={openWorkspace} />;
}

export default App;
