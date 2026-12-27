import { useEffect, useState } from 'react';
import Monaco, { loader } from '@monaco-editor/react';
import { languageOf } from '../utils/files.js';

/** Monaco é baixado de um CDN; se falhar (ex.: sem internet), usa um editor simples. */
export default function CodeEditor({ path, value, onChange, theme, fontSize }) {
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let active = true;
    loader.init().then(
      () => active && setStatus('ready'),
      () => active && setStatus('failed'),
    );
    return () => { active = false; };
  }, []);

  if (status === 'loading') return <p className="muted pad">Carregando editor…</p>;

  if (status === 'failed') {
    return (
      <>
        <p className="muted pad">Não foi possível carregar o Monaco. Usando o editor simples.</p>
        <textarea
          className="plain-editor"
          aria-label={`Conteúdo de ${path}`}
          spellCheck="false"
          style={{ fontSize }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </>
    );
  }

  return (
    <div className="monaco">
      <Monaco
        key={path}
        path={path}
        language={languageOf(path)}
        value={value}
        onChange={(v) => onChange(v ?? '')}
        theme={theme === 'dark' ? 'vs-dark' : 'light'}
        options={{ fontSize, minimap: { enabled: false }, automaticLayout: true, scrollBeyondLastLine: false }}
      />
    </div>
  );
}
