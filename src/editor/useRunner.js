import { useEffect, useRef, useState } from 'react';
import { buildPreview, runInWorker, validate } from './runner.js';
import { runKind } from '../utils/languages.js';

const MAX_LINES = 500;

export function useRunner() {
  const [lines, setLines] = useState([]);
  const [preview, setPreview] = useState(null); // { path, html, version }
  const [running, setRunning] = useState(false);
  const [asking, setAsking] = useState(null); // pergunta feita pelo programa
  const job = useRef(null);
  const frame = useRef(null);
  const version = useRef(0);

  const push = (line) => setLines((l) => [...l.slice(-MAX_LINES + 1), line]);

  function stop() {
    job.current?.stop();
    job.current = null;
    setAsking(null);
    setRunning(false);
    setPreview(null);
  }

  function show(path, files) {
    version.current += 1;
    setLines([]);
    setPreview({ path, html: buildPreview(path, files), version: version.current });
  }

  function run(path, files, stdin) {
    stop();
    setLines([]);
    const kind = runKind(path);
    if (!kind) return push({ type: 'error', text: 'Este tipo de arquivo não é executável.' });
    if (kind === 'preview') return show(path, files);
    if (kind === 'validate') return push(validate(path, files[path]));
    setRunning(true);
    push({ type: 'info', text: 'Executando…' });
    try {
      job.current = runInWorker(kind, path, files, (message) => {
        if (message.type === 'done') {
          setRunning(false);
          setAsking(null);
          push({ type: 'info', text: 'Execução concluída.' });
        } else if (message.type === 'input') setAsking(message.text);
        else push(message);
      }, { stdin });
    } catch (error) {
      setRunning(false);
      push({ type: 'error', text: error.message });
    }
  }

  function answer(value) {
    push({ type: 'log', text: asking + value });
    setAsking(null);
    job.current?.answer(value);
  }

  useEffect(() => {
    // aceita mensagens somente do quadro de pré-visualização
    const onMessage = (e) => {
      if (e.data?.devia && e.source === frame.current?.contentWindow) push({ type: e.data.type, text: String(e.data.text) });
    };
    window.addEventListener('message', onMessage);
    return () => { window.removeEventListener('message', onMessage); job.current?.stop(); };
  }, []);

  return { lines, preview, running, asking, answer, run, stop, show, frame, clear: () => setLines([]) };
}
