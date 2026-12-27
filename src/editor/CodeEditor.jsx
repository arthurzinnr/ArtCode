import { useEffect, useRef, useState } from 'react';
import Monaco, { loader } from '@monaco-editor/react';
import { applyExtensions, enabledExtensions } from './extensions.js';

function defineTheme(monaco) {
  monaco.editor.defineTheme('artcode-dark', {
    base: 'vs-dark', inherit: true, rules: [],
    colors: { 'editor.background': '#08080a', 'editor.lineHighlightBackground': '#141318', 'minimap.background': '#08080a', 'editorCursor.foreground': '#a678ff', 'editor.selectionBackground': '#8b3ff655' },
  });
}

/** Monaco é baixado de um CDN; se falhar (ex.: sem internet), usa um editor simples. */
export default function CodeEditor({ path, language, value, onChange, settings, onCursor, onRun, editorApi }) {
  const [status, setStatus] = useState('loading');
  const run = useRef(onRun);
  const editorRef = useRef(null);
  run.current = onRun;
  const monacoRef = useRef(null);
  const enabled = enabledExtensions(settings);

  useEffect(() => {
    if (monacoRef.current) applyExtensions(monacoRef.current, enabled);
  }, [enabled.emmet, enabled.snippets]);

  useEffect(() => {
    let active = true;
    loader.init().then(
      () => active && setStatus('ready'),
      () => active && setStatus('failed'),
    );
    return () => { active = false; };
  }, []);

  // um arquivo recriado com o mesmo nome não deve mostrar o conteúdo antigo
  useEffect(() => {
    const editor = editorRef.current;
    if (editor && editor.getValue() !== value) editor.setValue(value);
  }, [path]);

  if (status === 'loading') return <p className="muted pad">Carregando editor…</p>;

  if (status === 'failed') {
    return (
      <>
        <p className="muted pad">Não foi possível carregar o Monaco. Usando o editor simples.</p>
        <textarea className="plain-editor" aria-label="Código" spellCheck="false" style={{ fontSize: settings.fontSize }} value={value} onChange={(e) => onChange(e.target.value)} />
      </>
    );
  }

  return (
    <div className="monaco">
      <Monaco
        path={path}
        language={language}
        value={value}
        onChange={(v) => onChange(v ?? '')}
        theme={settings.theme === 'dark' ? 'artcode-dark' : 'light'}
        beforeMount={defineTheme}
        options={{
          fontSize: settings.fontSize,
          minimap: { enabled: settings.minimap },
          wordWrap: settings.wordWrap ? 'on' : 'off',
          automaticLayout: true,
          scrollBeyondLastLine: false,
          formatOnPaste: true,
        }}
        onMount={(editor, monaco) => {
          editorRef.current = editor;
          if (editorApi) editorApi.current = editor;
          monacoRef.current = monaco;
          applyExtensions(monaco, enabled);
          editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => run.current());
          editor.onDidChangeCursorPosition((e) => onCursor(e.position));
          onCursor(editor.getPosition());
          editor.focus();
        }}
      />
    </div>
  );
}
