import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Projects from './pages/Projects.jsx';
import Editor from './pages/Editor.jsx';
import Assistant from './pages/Assistant.jsx';
import Settings from './pages/Settings.jsx';
import { PROJECTS_KEY, SETTINGS_KEY, createProject, loadProjects, loadSettings, save } from './services/storage.js';

// rotas por "#": o GitHub Pages não precisa de configuração extra
const readRoute = () => {
  const [page = '', id] = window.location.hash.replace(/^#\/?/, '').split('/');
  return { page: page || 'dashboard', id };
};

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [projects, setProjects] = useState(loadProjects);
  const [settings, setSettings] = useState(loadSettings);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    // mantém duas abas do navegador em sincronia
    const onStorage = (e) => {
      if (e.key === PROJECTS_KEY) setProjects(loadProjects());
      if (e.key === SETTINGS_KEY) setSettings(loadSettings());
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => setSaveError(!save(PROJECTS_KEY, projects)), [projects]);
  useEffect(() => {
    save(SETTINGS_KEY, settings);
    document.documentElement.dataset.theme = settings.theme;
  }, [settings]);

  const actions = {
    add(name, files, folders) {
      const project = createProject(name, files, folders);
      setProjects((list) => [project, ...list]);
      return project;
    },
    update(id, change) {
      setProjects((list) => list.map((p) => (p.id === id ? { ...p, ...change(p), updatedAt: Date.now() } : p)));
    },
    remove(id) {
      setProjects((list) => list.filter((p) => p.id !== id));
    },
    create() {
      const name = window.prompt('Nome do novo projeto:')?.trim();
      if (name) window.location.hash = `/editor/${actions.add(name).id}`;
    },
  };

  const recent = [...projects].sort((a, b) => b.updatedAt - a.updatedAt);
  const props = { projects: recent, actions, settings, setSettings };

  let page;
  if (route.page === 'projects') page = <Projects {...props} />;
  else if (route.page === 'editor') {
    const project = route.id ? projects.find((p) => p.id === route.id) : recent[0];
    page = <Editor key={project?.id} project={project} {...props} />;
  } else if (route.page === 'assistant') page = <Assistant {...props} />;
  else if (route.page === 'settings') page = <Settings {...props} />;
  else page = <Dashboard {...props} />;

  return (
    <div className="app">
      <Sidebar current={route.page} />
      <main className="content">
        {saveError && (
          <p className="alert" role="alert">
            Não foi possível salvar no navegador (sem espaço ou armazenamento bloqueado). Exporte seus projetos em ZIP.
          </p>
        )}
        {page}
      </main>
    </div>
  );
}
