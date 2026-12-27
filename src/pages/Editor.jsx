import { useEffect, useState } from 'react';
import CodeEditor from '../editor/CodeEditor.jsx';
import FileTree from '../editor/FileTree.jsx';
import Terminal from '../editor/Terminal.jsx';
import { useRunner } from '../editor/useRunner.js';
import { canRun } from '../editor/runner.js';
import { cleanPath, languageOf, parentsOf, pathTaken } from '../utils/files.js';

export default function Editor({ project, actions, settings }) {
  const [tabs, setTabs] = useState(() => (project ? Object.keys(project.files).sort().slice(0, 1) : []));
  const [active, setActive] = useState(tabs[0]);
  const [panel, setPanel] = useState('output');
  const [cursor, setCursor] = useState(null);
  const runner = useRunner();

  // Ctrl+Enter executa; Ctrl+S não abre o "salvar página" do navegador
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key.toLowerCase() === 's') e.preventDefault();
      if (e.key === 'Enter' && !e.defaultPrevented) document.getElementById('run')?.click();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!project) {
    return (
      <div className="page">
        <h1>Editor</h1>
        <p className="muted">Nenhum projeto para abrir.</p>
        <div><button className="primary" onClick={actions.create}>Novo projeto</button></div>
      </div>
    );
  }

  // ignora abas de arquivos que deixaram de existir (ex.: excluídos em outra aba)
  const openTabs = tabs.filter((t) => Object.hasOwn(project.files, t));
  const current = openTabs.includes(active) ? active : openTabs[0];

  function run(path = current) {
    if (!path) return;
    setPanel('output');
    runner.run(path, project.files);
  }

  function open(path) {
    setTabs((t) => (t.includes(path) ? t : [...t, path]));
    setActive(path);
  }

  function close(path) {
    const rest = openTabs.filter((t) => t !== path);
    setTabs(rest);
    if (path === current) setActive(rest.at(-1));
  }

  function askPath(message, initial = '') {
    const input = window.prompt(message, initial);
    if (input === null) return null;
    const path = cleanPath(input);
    if (!path) window.alert('Nome inválido.');
    return path;
  }

  function newItem(isFolder) {
    const path = askPath(isFolder ? 'Nome da pasta (ex.: src/assets):' : 'Nome do arquivo (ex.: src/app.js):');
    if (!path) return;
    if (pathTaken(project, path)) return window.alert('Já existe um item com esse nome.');
    if (isFolder) actions.update(project.id, (p) => ({ folders: [...p.folders, path] }));
    else {
      actions.update(project.id, (p) => ({ files: { ...p.files, [path]: '' } }));
      open(path);
    }
  }

  const inside = (path, base) => path === base || path.startsWith(base + '/');

  function rename(node) {
    const target = askPath('Novo caminho:', node.path);
    if (!target || target === node.path) return;
    const caseOnly = target.toLowerCase() === node.path.toLowerCase();
    if (!caseOnly && pathTaken(project, target)) return window.alert('Já existe um item com esse nome.');
    if (node.isFolder && inside(target, node.path)) return window.alert('Uma pasta não pode ir para dentro dela mesma.');
    const move = (p) => (inside(p, node.path) ? target + p.slice(node.path.length) : p);
    actions.update(project.id, (p) => ({
      files: Object.fromEntries(Object.entries(p.files).map(([k, v]) => [move(k), v])),
      folders: p.folders.map(move),
    }));
    setTabs((t) => t.map(move));
    if (current) setActive(move(current));
  }

  function remove(node) {
    if (!window.confirm(`Excluir "${node.path}"${node.isFolder ? ' e tudo que está dentro' : ''}?`)) return;
    actions.update(project.id, (p) => {
      const files = Object.fromEntries(Object.entries(p.files).filter(([k]) => !inside(k, node.path)));
      const folders = p.folders.filter((f) => !inside(f, node.path));
      // mantém a pasta de cima mesmo que fique vazia
      const parent = parentsOf(node.path).at(-1);
      if (parent && !folders.includes(parent)) folders.push(parent);
      return { files, folders };
    });
  }

  return (
    <div className="editor">
      <FileTree
        project={project}
        active={current}
        onOpen={open}
        onNewFile={() => newItem(false)}
        onNewFolder={() => newItem(true)}
        onRename={rename}
        onDelete={remove}
      />
      <div className="workspace">
        <div className="tabs">
          {openTabs.map((path) => (
            <span key={path} className={path === current ? 'tab active' : 'tab'}>
              <button onClick={() => setActive(path)} title={path}>{path.split('/').pop()}</button>
              <button className="icon" aria-label={`Fechar ${path}`} onClick={() => close(path)}>×</button>
            </span>
          ))}
          <span className="actions">
            {(runner.running || runner.preview) && <button onClick={runner.stop}>■ Parar</button>}
            <button id="run" className="primary" disabled={!current} onClick={() => run()} title="Ctrl + Enter">▶ Executar</button>
          </span>
        </div>
        <div className="split">
          <div className="code">
            {current ? (
              <CodeEditor
                path={`${project.id}/${current}`}
                value={project.files[current]}
                onChange={(text) => actions.update(project.id, (p) => ({ files: { ...p.files, [current]: text } }))}
                theme={settings.theme}
                fontSize={settings.fontSize}
                onCursor={setCursor}
                onRun={() => run()}
              />
            ) : (
              <p className="muted pad">Abra ou crie um arquivo.</p>
            )}
          </div>
          {runner.preview && (
            <iframe
              key={runner.preview.id}
              ref={runner.frame}
              className="preview"
              title="Pré-visualização"
              sandbox="allow-scripts allow-modals allow-forms"
              srcDoc={runner.preview.html}
            />
          )}
        </div>
        <div className="panel">
          <div className="panel-tabs">
            <button aria-pressed={panel === 'output' || !settings.showTerminal} onClick={() => setPanel('output')}>Saída</button>
            {settings.showTerminal && <button aria-pressed={panel === 'terminal'} onClick={() => setPanel('terminal')}>Terminal (simulado)</button>}
          </div>
          {(panel === 'output' || !settings.showTerminal) && (
            <div className="output" role="log">
              {runner.lines.length === 0 && <div className="muted">Clique em Executar (Ctrl + Enter) para ver o resultado.</div>}
              {runner.lines.map((line, i) => <div key={i} className={line.type}>{line.text}</div>)}
            </div>
          )}
          {settings.showTerminal && <Terminal project={project} onRun={run} hidden={panel !== 'terminal'} />}
        </div>
        <div className="statusbar">
          <span>
            {current && languageOf(current) === 'plaintext'
              ? 'Texto puro: renomeie com extensão (.js, .py, .html) para ter cores'
              : current && languageOf(current)}
          </span>
          {current && !canRun(current) && <span>não executável</span>}
          <span className="end">{cursor && `Ln ${cursor.lineNumber}, Col ${cursor.column}`} · salvo automaticamente</span>
        </div>
      </div>
    </div>
  );
}
