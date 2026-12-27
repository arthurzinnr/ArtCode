import { useEffect, useRef, useState } from 'react';
import MenuBar from '../components/MenuBar.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import FileIcon from '../components/FileIcon.jsx';
import Icon from '../components/Icon.jsx';
import Logo from '../components/Logo.jsx';
import QuickOpen from '../components/QuickOpen.jsx';
import Resizer from '../components/Resizer.jsx';
import CodeEditor from '../editor/CodeEditor.jsx';
import { canFormat, enabledExtensions, formatCode } from '../editor/extensions.js';
import FileTree from '../editor/FileTree.jsx';
import Output from '../editor/Output.jsx';
import SearchPanel from '../editor/SearchPanel.jsx';
import { packFor } from '../editor/packs.js';
import { installPack } from '../editor/runner.js';
import { canOpenFolders, getLink, openFolder, saveFolder, setLink } from '../services/folder.js';
import { exportZip } from '../services/zip.js';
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

const tabsKey = (id) => `artcode.tabs.${id}`;

function savedTabs(project) {
  try {
    const list = JSON.parse(localStorage.getItem(tabsKey(project.id)));
    return list.tabs.filter((t) => Object.hasOwn(project.files, t)).length ? list : null;
  } catch {
    return null;
  }
}

export default function Editor({ project, actions, settings, setSettings }) {
  const [deleting, setDeleting] = useState(null);
  const [saved] = useState(() => (project ? savedTabs(project) : null));
  const [tabs, setTabs] = useState(() => {
    if (saved) return saved.tabs;
    const names = project ? Object.keys(project.files).sort() : [];
    const main = names.find((n) => /(^|\/)(index\.html|main\.\w+)$/i.test(n));
    return main ? [main] : names.slice(0, 1);
  });
  const [active, setActive] = useState(saved?.active ?? tabs[0]);
  const [side, setSide] = useState(null); // arquivo aberto ao lado
  const [sidebar, setSidebar] = useState('files'); // files | search
  const [bottom, setBottom] = useState('console'); // console | problems | input
  const [problems, setProblems] = useState([]);
  const [stdin, setStdin] = useState('');
  const [reveal, setReveal] = useState(null);
  const [palette, setPalette] = useState(false);
  const [missing, setMissing] = useState(null); // linguagem a instalar
  const [installing, setInstalling] = useState(false);
  const [notice, setNotice] = useState('');
  const [linked, setLinked] = useState(false);
  const saveRef = useRef(null);
  const [cursor, setCursor] = useState(null);
  const [layout, setLayout] = useState(loadLayout);
  const [view, setView] = useState('split'); // code | split | preview
  const [live, setLive] = useState(false);
  const [chosen, setChosen] = useState({}); // linguagem escolhida manualmente, por arquivo
  const runner = useRunner();
  const [quick, setQuick] = useState(false);
  const [formatting, setFormatting] = useState(false);
  const [formatError, setFormatError] = useState(null); // { path, text }
  const editorApi = useRef(null);
  const formatRef = useRef(null);
  const latest = useRef(project);
  latest.current = project;
  const size = (key) => (value) => setLayout((l) => ({ ...l, [key]: value }));

  useEffect(() => save(LAYOUT_KEY, layout), [layout]);

  useEffect(() => { if (project) save(tabsKey(project.id), { tabs, active }); }, [tabs, active]);
  useEffect(() => { if (project) getLink(project.id).then((link) => setLinked(Boolean(link)), () => {}); }, [project?.id]);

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

  // Ctrl+P abre a busca de arquivos (e não a impressão); Shift+Alt+F formata
  useEffect(() => {
    const onKey = (e) => {
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && !e.shiftKey && !e.altKey && e.code === 'KeyP') setQuick(true);
      else if (ctrl && e.shiftKey && e.code === 'KeyP') setPalette(true);
      else if (ctrl && e.shiftKey && e.code === 'KeyF') setSidebar('search');
      else if (ctrl && !e.shiftKey && e.code === 'KeyS') saveRef.current?.();
      else if (e.shiftKey && e.altKey && !ctrl && e.code === 'KeyF' && formatRef.current) formatRef.current();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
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
        <div><a className="button primary" href="#/projects">Criar um projeto</a></div>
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
    const target = page || current;
    const pack = packFor(runKind(target));
    setBottom('console');
    if (pack && !settings.packs?.[pack.id]) return setMissing(pack);
    setMissing(null);
    runner.run(target, project.files, stdin);
    if (runKind(target) !== 'preview') setView('split');
  }

  async function install() {
    const pack = missing;
    setInstalling(true);
    setNotice('');
    try {
      await installPack(pack.id);
      setSettings((s) => ({ ...s, packs: { ...s.packs, [pack.id]: true } }));
      setMissing(null);
      setNotice(`${pack.name} instalado. Clique em Executar.`);
    } catch (error) {
      setNotice(`Não foi possível instalar: ${error.message}`);
    }
    setInstalling(false);
  }

  async function open_folder() {
    try {
      const folder = await openFolder();
      if (!folder) return;
      const created = actions.add(folder.name, folder.files, folder.folders);
      await setLink(created.id, { handle: folder.handle, synced: folder.files });
      window.location.hash = `/editor/${created.id}`;
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function saveToDisk() {
    try {
      const result = await saveFolder(project.id, latest.current.files);
      if (!result) return;
      setNotice(result.conflicts.length
        ? `Não gravei (mudaram fora do ArtCode): ${result.conflicts.join(', ')}. Salvos: ${result.written.length}.`
        : `Salvo na pasta: ${result.written.length} arquivo(s). Exclusões não são aplicadas no disco.`);
    } catch (error) {
      setNotice(error.message);
    }
  }
  saveRef.current = linked ? saveToDisk : null;

  function goTo(path, line, column) {
    open(path);
    setReveal({ path: `${project.id}/${path}`, line, column, at: Date.now() });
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

  const inside = (path, base) => path === base || path.startsWith(base + '/');

  // as funções abaixo devolvem uma mensagem de erro, ou '' quando dá certo
  function create(input, isFolder) {
    const path = cleanPath(input);
    if (!path) return 'Nome inválido.';
    if (pathTaken(project, path)) return 'Já existe um item com esse nome.';
    if (isFolder) actions.update(project.id, (p) => ({ folders: [...p.folders, path] }));
    else {
      actions.update(project.id, (p) => ({ files: { ...p.files, [path]: '' } }));
      open(path);
    }
    return '';
  }

  // mantém a pasta de cima mesmo que fique vazia
  const keepParent = (folders, path) => {
    const parent = parentsOf(path).at(-1);
    return parent && !folders.includes(parent) ? [...folders, parent] : folders;
  };

  function move(node, input) {
    const target = cleanPath(input);
    if (!target) return 'Nome inválido.';
    if (target === node.path) return '';
    if (node.isFolder && target.startsWith(node.path + '/')) return 'Uma pasta não pode ir para dentro dela mesma.';
    const caseOnly = target.toLowerCase() === node.path.toLowerCase();
    if (!caseOnly && pathTaken(project, target)) return 'Já existe um item com esse nome.';
    const rename = (p) => (inside(p, node.path) ? target + p.slice(node.path.length) : p);
    actions.update(project.id, (p) => ({
      files: Object.fromEntries(Object.entries(p.files).map(([k, v]) => [rename(k), v])),
      folders: keepParent(p.folders.map(rename), node.path),
    }));
    setTabs((t) => t.map(rename));
    if (current) setActive(rename(current));
    return '';
  }

  function remove(node) {
    actions.update(project.id, (p) => ({
      files: Object.fromEntries(Object.entries(p.files).filter(([k]) => !inside(k, node.path))),
      folders: keepParent(p.folders.filter((f) => !inside(f, node.path)), node.path),
    }));
  }

  const language = chosen[current] ?? languageFor(current).id;
  const formattable = enabledExtensions(settings).format && current && canFormat(language);

  async function format() {
    const path = current;
    const before = project.files[path];
    setFormatting(true);
    setFormatError(null);
    try {
      const after = await formatCode(language, before);
      // não sobrescreve o que foi digitado enquanto o Prettier trabalhava
      if (after !== before && latest.current.files[path] === before) {
        const position = editorApi.current?.getPosition?.();
        actions.update(project.id, (p) => ({ files: { ...p.files, [path]: after } }));
        if (position) setTimeout(() => editorApi.current?.setPosition(position), 0);
      }
    } catch (error) {
      setFormatError({ path, text: error.message });
    }
    setFormatting(false);
  }
  formatRef.current = formattable && !formatting ? format : null;

  const preview = runner.preview;
  const found = problems.map((p) => ({ ...p, file: p.path.slice(project.id.length + 1) }))
    .filter((p) => p.path.startsWith(project.id + '/') && Object.hasOwn(project.files, p.file));
  const sidePath = side && side !== current && Object.hasOwn(project.files, side) ? side : null;
  const editorCommand = (id) => () => { editorApi.current?.focus(); editorApi.current?.trigger?.('menu', id, null); };
  const menus = [
    ['Arquivo', [
      { label: 'Abrir arquivo…', keys: 'Ctrl+P', run: () => setQuick(true) },
      { label: 'Abrir pasta do computador…', disabled: !canOpenFolders(), run: open_folder },
      { label: 'Salvar na pasta', keys: 'Ctrl+S', disabled: !linked, run: saveToDisk },
      { label: 'Exportar ZIP', run: () => exportZip(project) },
      { label: 'Fechar aba', disabled: !current, run: () => close(current) },
    ]],
    ['Editar', [
      { label: 'Desfazer', keys: 'Ctrl+Z', disabled: !current, run: editorCommand('undo') },
      { label: 'Refazer', keys: 'Ctrl+Y', disabled: !current, run: editorCommand('redo') },
      { label: 'Localizar', keys: 'Ctrl+F', disabled: !current, run: editorCommand('actions.find') },
      { label: 'Comentar linha', keys: 'Ctrl+;', disabled: !current, run: editorCommand('editor.action.commentLine') },
      { label: 'Buscar em tudo', keys: 'Ctrl+Shift+F', run: () => setSidebar('search') },
      { label: 'Formatar código', keys: 'Shift+Alt+F', disabled: !formattable, run: () => formatRef.current?.() },
    ]],
    ['Executar', [
      { label: 'Executar arquivo', keys: 'Ctrl+Enter', disabled: !current, run },
      { label: 'Parar', disabled: !runner.running && !runner.preview, run: runner.stop },
      { label: 'Limpar console', run: runner.clear },
    ]],
    ['Exibir', [
      { label: 'Todos os comandos…', keys: 'Ctrl+Shift+P', run: () => setPalette(true) },
      { label: 'Explorador', run: () => setSidebar('files') },
      { label: 'Problemas', run: () => setBottom('problems') },
      { label: sidePath ? 'Fechar editor ao lado' : 'Dividir editor', disabled: !sidePath && openTabs.length < 2, run: () => setSide(sidePath ? null : openTabs.find((t) => t !== current)) },
    ]],
  ];
  const commands = menus.flatMap(([menu, items]) => items.filter((c) => !c.disabled && !c.label.startsWith('Todos')).map((c) => ({ ...c, label: `${menu}: ${c.label}` })));
  const shown = preview ? view : 'code';

  return (
    <div className="ide">
    <div className="topbar">
      <MenuBar menus={menus} />
      <span className="muted project-name">{project.name}{linked ? ' (pasta do computador)' : ''}</span>
    </div>
    <div className="editor">
      {sidebar === 'search' ? (
        <SearchPanel files={project.files} width={layout.tree} onOpen={goTo}
          onReplace={(changed) => actions.update(project.id, (p) => ({ files: { ...p.files, ...changed } }))} />
      ) : (
      <FileTree
        project={project}
        active={current}
        width={layout.tree}
        onOpen={open}
        onCreate={create}
        onMove={move}
        onDelete={setDeleting}
      />
      )}
      <Resizer axis="x" value={layout.tree} onChange={size('tree')} min={150} max={420} label="Largura do explorador" />
      <div className="workspace">
        <div className="tabs">
          {openTabs.map((path) => (
            <span key={path} className={path === current ? 'tab active' : 'tab'}>
              <button onClick={() => setActive(path)} title={path}><FileIcon name={path.split('/').pop()} />{path.split('/').pop()}</button>
              <button className="icon" aria-label={`Fechar ${path}`} onClick={() => close(path)}><Icon name="close" size={13} /></button>
            </span>
          ))}
          <span className="actions">
            {preview && ['code', 'split', 'preview'].map((v) => (
              <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>
                {{ code: 'Código', split: 'Dividir', preview: 'Resultado' }[v]}
              </button>
            ))}
            {formattable && <button onClick={format} disabled={formatting} title="Shift + Alt + F"><Icon name="format" /> {formatting ? 'Formatando…' : 'Formatar'}</button>}
            {(runner.running || preview) && <button onClick={runner.stop}><Icon name="stop" /> {preview ? 'Fechar' : 'Parar'}</button>}
            <button id="run" className="primary" disabled={!current} onClick={run} title="Ctrl + Enter"><Icon name="play" /> Executar</button>
          </span>
        </div>

        {current && <div className="breadcrumb muted">{[project.name, ...current.split('/')].join('  ›  ')}</div>}

        {formatError?.path === current && formatError && <div className="format-error" role="alert">{formatError.text}</div>}

        {missing && (
          <div className="install-bar" role="alert">
            <span>Para executar este arquivo, instale o suporte a <strong>{missing.name}</strong>.</span>
            <button className="primary" disabled={installing} onClick={install}>{installing ? 'Instalando…' : 'Instalar'}</button>
            <button onClick={() => setMissing(null)}>Agora não</button>
          </div>
        )}
        {notice && (
          <div className="install-bar" role="status"><span>{notice}</span><button onClick={() => setNotice('')}>OK</button></div>
        )}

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
                editorApi={editorApi}
                onProblems={setProblems}
                reveal={reveal}
              />
            ) : (
              <div className="welcome">
                <Logo />
                <p className="muted">Abra um arquivo ou crie um novo no explorador.</p>
              </div>
            )}
          </div>
          {sidePath && shown !== 'preview' && (
            <div className="code side">
              <div className="side-bar">
                <select aria-label="Arquivo ao lado" value={sidePath} onChange={(e) => setSide(e.target.value)}>
                  {Object.keys(project.files).sort().filter((f) => f !== current).map((f) => <option key={f}>{f}</option>)}
                </select>
                <button className="icon" aria-label="Fechar editor ao lado" onClick={() => setSide(null)}><Icon name="close" size={13} /></button>
              </div>
              <CodeEditor path={`${project.id}/${sidePath}`} language={languageFor(sidePath).id} value={project.files[sidePath]}
                onChange={(text) => actions.update(project.id, (p) => ({ files: { ...p.files, [sidePath]: text } }))}
                settings={settings} onCursor={() => {}} onRun={run} />
            </div>
          )}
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
            {[['console', 'Console'], ['problems', `Problemas (${found.length})`], ['input', 'Entrada']].map(([id, label]) => (
              <button key={id} className="panel-tab" aria-pressed={bottom === id} onClick={() => setBottom(id)}>{label}</button>
            ))}
            {runner.running && <span role="status" className="muted">executando…</span>}
            {bottom === 'console' && <button className="end" onClick={runner.clear}>Limpar</button>}
          </div>
          {bottom === 'console' && <Output lines={runner.lines} asking={runner.asking} onAnswer={runner.answer} />}
          {bottom === 'problems' && (
            <div className="output">
              {!found.length && <div className="muted">Nenhum problema nos arquivos abertos.</div>}
              {found.map((p, i) => (
                <button key={i} className={p.error ? 'problem error' : 'problem'} onClick={() => goTo(p.file, p.line, p.column)}>
                  {p.error ? 'Erro' : 'Aviso'} · {p.file}:{p.line} · {p.message}
                </button>
              ))}
            </div>
          )}
          {bottom === 'input' && (
            <textarea className="stdin" aria-label="Entrada do programa" spellCheck="false" value={stdin} onChange={(e) => setStdin(e.target.value)}
              placeholder="Opcional: respostas para o programa, uma por linha. Em C, C++ e PHP, preencha antes de executar." />
          )}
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
      {palette && (
        <QuickOpen commands={commands} onClose={() => setPalette(false)} onPick={(label) => { setPalette(false); commands.find((c) => c.label === label).run(); }} />
      )}
      {quick && (
        <QuickOpen files={Object.keys(project.files)} onClose={() => setQuick(false)}
          onPick={(path) => { open(path); setQuick(false); }} />
      )}
      {deleting && (
        <ConfirmDialog title={`Excluir "${deleting.name}"?`}
          message={(deleting.isFolder ? 'A pasta e tudo que está dentro dela serão apagados.' : 'O arquivo será apagado.') + ' Isso não pode ser desfeito.'}
          onCancel={() => setDeleting(null)}
          onConfirm={() => { remove(deleting); setDeleting(null); }} />
      )}
    </div>
    </div>
  );
}
