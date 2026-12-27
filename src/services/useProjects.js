import { useEffect, useRef, useState } from 'react';
import { createProject, loadProjects, writeProjects } from './storage.js';

export function useProjects() {
  const [projects, setProjects] = useState(null); // null = carregando
  const [error, setError] = useState('');
  const saved = useRef(new Map());
  const channel = useRef(null);

  useEffect(() => {
    const load = () =>
      loadProjects().then((list) => {
        saved.current = new Map(list.map((p) => [p.id, p]));
        setProjects(list);
      });
    load().catch(() => {
      setError('Não foi possível abrir o armazenamento do navegador. Nada será salvo nesta visita.');
      setProjects([createProject('meu-portfolio')]);
    });
    // mantém outras abas atualizadas
    channel.current = new BroadcastChannel('artcode');
    channel.current.onmessage = () => load().catch(() => {});
    return () => channel.current.close();
  }, []);

  useEffect(() => {
    if (!projects) return;
    const changed = projects.filter((p) => saved.current.get(p.id) !== p);
    const ids = new Set(projects.map((p) => p.id));
    const removed = [...saved.current.keys()].filter((id) => !ids.has(id));
    if (!changed.length && !removed.length) return;
    saved.current = new Map(projects.map((p) => [p.id, p]));
    writeProjects(changed, removed).then(
      () => channel.current.postMessage('changed'),
      () => setError('Não foi possível salvar (sem espaço ou armazenamento bloqueado). Exporte seus projetos em ZIP.'),
    );
  }, [projects]);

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

  return { projects, actions, error };
}
