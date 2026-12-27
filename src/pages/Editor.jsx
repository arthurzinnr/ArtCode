import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Resizer from '../components/Resizer.jsx';
import CodeEditor from '../editor/CodeEditor.jsx';
import FileTree from '../editor/FileTree.jsx';
import Output from '../editor/Output.jsx';
import { useRunner } from '../editor/useRunner.js';
import { save } from '../services/storage.js';
import { cleanPath, parentsOf, pathTaken } from '../utils/files.js';
import { LANGUAGES, capability, languageFor, runKind } from '../utils/languages.js';

const LAYOUT_KEY = 'artcode.layout';
const DEFAULT_LAYOUT = { tree: 220, panel: 200, preview: 440 };

function loadLayout() {
  try {
    return { ...DEFAULT_LAYOUT, ...JSON.parse(localStorage.getItem(LAYOUT_KEY)) };
  } catch {
    return DEFAULT_LAYOUT;
  }
}

export default function Editor({ project, actions, settings }) {
  const [tabs, setTabs] = useState(() => {
    const names = project ? Object.keys(project.files).sort() : [];
    return names.includes('index.html') ? ['index.html'] : names.slice(0, 1);
  });
  const [active, setActive] = useState(tabs[0]);
  const [cursor, setCursor] = useState(null);
  const [layout, setLayout] = useState(loadLayout);
  const [view, setView] = useState('split'); // code | split | preview
  const [live, setLive] = useState(false);
  const [chosen, setChosen] = useState({}); // linguagem escolhida manualmente, por arquivo
  const runner = useRunner();
  const size = (key) => (value) => setLayout((l) => ({ ...l, [key]: value }));

  useEffect(() => save(LAYOUT_KEY, layout), [layout]);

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

  // atualização automática da pré-visualização, depois de uma pausa na digitação
  useEffect(() => {
    const page = runner.preview?.path;
    if (!live || !page || !Object.hasOwn(project.files, page)) return;
    const timer = setTimeout(() => runner.show(page, project.files), 700);
    return () => clearTimeout(timer);
  }, [project?.files, live]);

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

  function run() {
    if (!current) return;
    // CSS não roda sozinho: executa a página HTML do projeto
    const page = /\.css$/i.test(current) && Object.keys(project.files).find((f) => /(^|\/)index\.html?$/i.test(f));
    runner.run(page || current, project.files);
    if (runKind(page || current) !== 'preview') setView('split');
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

  const language = chosen[current] ?? languageFor(current).id;
  const preview = runner.preview;
  const shown = preview ? view : 'code';

  return (
    <div className="editor">
      <FileTree
        project={project}
        active={current}
        width={layout.tree}
        onOpen={open}
        onNewFile={() => newItem(false)}
        onNewFolder={() => newItem(true)}
        onRename={rename}
        onDelete={remove}
      />
      <Resizer axis="x" value={layout.tree} onChange={size('tree')} min={150} max={420} label="Largura do explorador" />
      <div className="workspace">
        <div className="tabs">
          {openTabs.map((path) => (
            <span key={path} className={path === current ? 'tab active' : 'tab'}>
              <button onClick={() => setActive(path)} title={path}>{path.split('/').pop()}</button>
              <button className="icon" aria-label={`Fechar ${path}`} onClick={() => close(path)}><Icon name="close" size={13} /></button>
            </span>
          ))}
          <span className="actions">
            {preview && ['code', 'split', 'preview'].map((v) => (
              <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>
                {{ code: 'Código', split: 'Dividir', preview: 'Resultado' }[v]}
              </button>
            ))}
            {(runner.running || preview) && <button onClick={runner.stop}><Icon name="stop" /> {preview ? 'Fechar' : 'Parar'}</button>}
            <button id="run" className="primary" disabled={!current} onClick={run} title="Ctrl + Enter"><Icon name="play" /> Executar</button>
          </span>
        </div>

        <div className="split">
          <div className="code" hidden={shown === 'preview'}>
            {current ? (
              <CodeEditor
                path={`${project.id}/${current}`}
                language={language}
                value={project.files[current]}
                onChange={(text) => actions.update(project.id, (p) => ({ files: { ...p.files, [current]: text } }))}
                settings={settings}
                onCursor={setCursor}
                onRun={run}
              />
            ) : (
              <p className="muted pad">Abra ou crie um arquivo.</p>
            )}
          </div>
          {shown === 'split' && <Resizer axis="x" invert value={layout.preview} onChange={size('preview')} min={220} max={900} label="Largura do resultado" />}
          {preview && (
            <div className="preview" hidden={shown === 'code'} style={shown === 'preview' ? { flex: 1 } : { '--preview': `${layout.preview}px` }}>
              <div className="preview-bar">
                <span className="muted">{preview.path}</span>
                <label><input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} /> Atualizar sozinho</label>
              </div>
              <iframe key={preview.version} ref={runner.frame} title="Pré-visualização" sandbox="allow-scripts allow-modals allow-forms" srcDoc={preview.html} />
            </div>
          )}
        </div>

        <Resizer axis="y" invert value={layout.panel} onChange={size('panel')} min={80} max={500} label="Altura do console" />
        <div className="panel" style={{ height: layout.panel }}>
          <div className="panel-bar">
            <strong>Console</strong>
            {runner.running && <span role="status" className="muted">executando…</span>}
            <button onClick={runner.clear}>Limpar</button>
          </div>
          <Output lines={runner.lines} />
        </div>

        <div className="statusbar">
          {current && (
            <>
              <select aria-label="Linguagem do arquivo" value={language} onChange={(e) => setChosen((c) => ({ ...c, [current]: e.target.value }))}>
                {LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
              </select>
              <span>{capability(runKind(current))}</span>
              {!current.includes('.') && <span>Sem extensão: renomeie (ex.: .py, .js) para executar</span>}
            </>
          )}
          <span className="end">{cursor && `Ln ${cursor.lineNumber}, Col ${cursor.column} · `}salvo automaticamente</span>
        </div>
      </div>
    </div>
  );
}
