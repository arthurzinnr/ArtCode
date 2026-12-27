import { useEffect, useRef, useState } from 'react';
import { buildPreview, canRun, runInWorker } from './runner.js';

const MAX_LINES = 500;

export function useRunner() {
  const [lines, setLines] = useState([]);
  const [preview, setPreview] = useState(null);
  const [running, setRunning] = useState(false);
  const stopRef = useRef(null);
  const frame = useRef(null);

  const push = (type, text) => setLines((l) => [...l.slice(-MAX_LINES + 1), { type, text }]);

  function stop() {
    stopRef.current?.();
    stopRef.current = null;
    setRunning(false);
    setPreview(null);
  }

  function run(path, files) {
    stop();
    setLines([]);
    if (!canRun(path)) {
      push('error', 'Para executar, o arquivo precisa terminar em .html, .js ou .py. Use o botão ✎ para renomear.');
    } else if (/\.html?$/i.test(path)) {
      setPreview({ html: buildPreview(path, files), id: Date.now() });
    } else {
      setRunning(true);
      if (path.endsWith('.py')) push('info', 'Carregando Python… a primeira vez pode demorar.');
      stopRef.current = runInWorker(path, files, ({ type, text }) => {
        if (type === 'done') {
          setRunning(false);
          push('info', 'Execução concluída.');
        } else if (type !== 'ready') push(type, text);
      });
    }
  }

  useEffect(() => {
    // aceita mensagens somente do quadro de pré-visualização
    const onMessage = (e) => {
      if (e.data?.devia && e.source === frame.current?.contentWindow) push(e.data.type, String(e.data.text));
    };
    window.addEventListener('message', onMessage);
    return () => { window.removeEventListener('message', onMessage); stopRef.current?.(); };
  }, []);

  return { lines, preview, running, run, stop, frame };
}
