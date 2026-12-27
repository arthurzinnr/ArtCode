import { useEffect, useState } from 'react';
import ActivityBar from './components/ActivityBar.jsx';
import Home from './pages/Home.jsx';
import Editor from './pages/Editor.jsx';
import Extensions from './pages/Extensions.jsx';
import About from './pages/About.jsx';
import Settings from './pages/Settings.jsx';
import { useProjects } from './services/useProjects.js';
import { SETTINGS_KEY, loadSettings, save } from './services/storage.js';

// rotas por "#": o GitHub Pages não precisa de configuração extra
const readRoute = () => {
  const [page = '', id] = window.location.hash.replace(/^#\/?/, '').split('/');
  return { page: ['editor', 'extensions', 'settings', 'about'].includes(page) ? page : 'projects', id };
};

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [settings, setSettings] = useState(loadSettings);
  const { projects, actions, error } = useProjects();

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    save(SETTINGS_KEY, settings);
    document.documentElement.dataset.theme = settings.theme;
  }, [settings]);

  let page = <p className="muted pad">Carregando…</p>;
  if (projects) {
    const recent = [...projects].sort((a, b) => b.updatedAt - a.updatedAt);
    if (route.page === 'editor') {
      const project = route.id ? projects.find((p) => p.id === route.id) : recent[0];
      page = <Editor key={project?.id} project={project} actions={actions} settings={settings} setSettings={setSettings} />;
    } else if (route.page === 'about') {
      page = <About />;
    } else if (route.page === 'extensions') {
      page = <Extensions settings={settings} setSettings={setSettings} />;
    } else if (route.page === 'settings') {
      page = <Settings settings={settings} setSettings={setSettings} />;
    } else {
      page = <Home projects={recent} actions={actions} />;
    }
  }

  return (
    <div className="app">
      <ActivityBar current={route.page} />
      <main className="content">
        {error && <p className="alert" role="alert">{error}</p>}
        {page}
      </main>
    </div>
  );
}
