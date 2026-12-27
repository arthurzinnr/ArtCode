import { useEffect, useRef, useState } from 'react';
import { buildPreview, runInWorker, validate } from './runner.js';
import { runKind } from '../utils/languages.js';

const MAX_LINES = 500;
const LOADING = { python: 'Python', ts: 'TypeScript', sql: 'SQLite' };

export function useRunner() {
  const [lines, setLines] = useState([]);
  const [preview, setPreview] = useState(null); // { path, html, version }
  const [running, setRunning] = useState(false);
  const stopRef = useRef(null);
  const frame = useRef(null);
  const version = useRef(0);

  const push = (line) => setLines((l) => [...l.slice(-MAX_LINES + 1), line]);

  function stop() {
    stopRef.current?.();
    stopRef.current = null;
    setRunning(false);
    setPreview(null);
  }

  function show(path, files) {
    version.current += 1;
    setLines([]);
    setPreview({ path, html: buildPreview(path, files), version: version.current });
  }

  function run(path, files) {
    stop();
    setLines([]);
    const kind = runKind(path);
    if (!kind) {
      push({ type: 'error', text: 'Este tipo de arquivo não é executável. Veja em Configurações quais linguagens rodam.' });
    } else if (kind === 'preview') {
      show(path, files);
    } else if (kind === 'validate') {
      push(validate(path, files[path]));
    } else {
      setRunning(true);
      if (LOADING[kind]) push({ type: 'info', text: `Carregando ${LOADING[kind]}…` });
      stopRef.current = runInWorker(kind, path, files, (message) => {
        if (message.type === 'done') {
          setRunning(false);
          push({ type: 'info', text: 'Execução concluída.' });
        } else if (message.type !== 'ready') push(message);
      });
    }
  }

  useEffect(() => {
    // aceita mensagens somente do quadro de pré-visualização
    const onMessage = (e) => {
      if (e.data?.devia && e.source === frame.current?.contentWindow) push({ type: e.data.type, text: String(e.data.text) });
    };
    window.addEventListener('message', onMessage);
    return () => { window.removeEventListener('message', onMessage); stopRef.current?.(); };
  }, []);

  return { lines, preview, running, run, stop, show, frame, clear: () => setLines([]) };
}
