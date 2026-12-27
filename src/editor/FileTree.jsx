import { useEffect, useRef, useState } from 'react';
import FileIcon from '../components/FileIcon.jsx';
import Icon from '../components/Icon.jsx';
import { buildTree, cleanPath, parentsOf } from '../utils/files.js';

const parentOf = (path) => path.split('/').slice(0, -1).join('/');

/** Campo de nome dentro da própria lista, como no VS Code. */
function NameInput({ initial, depth, isFolder, onSubmit, onCancel }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState('');
  const done = useRef(false);
  const input = useRef(null);

  useEffect(() => {
    input.current.focus();
    const dot = initial.lastIndexOf('.');
    input.current.setSelectionRange(0, dot > 0 ? dot : initial.length);
  }, []);

  function finish(fromBlur) {
    if (done.current) return;
    const name = value.trim();
    const problem = !name || name === initial ? '' : onSubmit(name);
    if (!name || name === initial || !problem) {
      done.current = true;
      onCancel();
    } else if (fromBlur) {
      done.current = true;
      onCancel();
    } else setError(problem);
  }

  return (
    <li className="editing" style={{ paddingLeft: 8 + depth * 14 }}>
      <span className="chevron" />
      {isFolder ? <Icon name="folder" /> : <FileIcon name={value} />}
      <input ref={input} aria-label="Nome" aria-invalid={Boolean(error)} value={value} spellCheck="false"
        onChange={(e) => { setValue(e.target.value); setError(''); }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') finish(false);
          if (e.key === 'Escape') { done.current = true; onCancel(); }
        }}
        onBlur={() => finish(true)} />
      {error && <span className="input-error" role="alert">{error}</span>}
    </li>
  );
}

export default function FileTree({ project, active, width, onOpen, onCreate, onMove, onDelete }) {
  const [selected, setSelected] = useState(active ? { path: active, isFolder: false } : null);
  const [closed, setClosed] = useState(() => new Set());
  const [draft, setDraft] = useState(null); // { parent, isFolder } ou { rename: nó }
  const [menu, setMenu] = useState(null); // { x, y, node }
  const [drop, setDrop] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => { if (active) setSelected({ path: active, isFolder: false }); }, [active]);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('click', close); window.removeEventListener('keydown', onKey); };
  }, [menu]);

  const nodes = buildTree(project).filter((n) => !parentsOf(n.path).some((p) => closed.has(p)));
  const toggle = (path) => setClosed((c) => { const next = new Set(c); next.has(path) ? next.delete(path) : next.add(path); return next; });

  function startNew(isFolder, node = selected) {
    const parent = !node ? '' : node.isFolder ? node.path : parentOf(node.path);
    setClosed((c) => new Set([...c].filter((p) => p !== parent && !parentsOf(parent).includes(p))));
    setDraft({ parent, isFolder });
  }

  function activate(node) {
    setSelected(node);
    setNotice('');
    if (node.isFolder) toggle(node.path);
    else onOpen(node.path);
  }

  function onKeyDown(event, node) {
    if (event.key === 'F2') setDraft({ rename: node });
    if (event.key === 'Delete') onDelete(node);
  }

  function dropInto(event, folder) {
    event.preventDefault();
    event.stopPropagation();
    setDrop(null);
    const from = event.dataTransfer.getData('text/artcode-path');
    const node = buildTree(project).find((n) => n.path === from);
    if (!node || parentOf(from) === folder) return;
    const problem = onMove(node, folder ? `${folder}/${node.name}` : node.name);
    setNotice(problem);
  }

  const dragOver = (event, folder) => {
    if (!event.dataTransfer.types.includes('text/artcode-path')) return;
    event.preventDefault();
    event.stopPropagation();
    setDrop(folder);
  };

  const newInput = (depth) => (
    <NameInput key="new" initial="" depth={depth} isFolder={draft.isFolder} onCancel={() => setDraft(null)}
      onSubmit={(name) => {
        const path = draft.parent ? `${draft.parent}/${name}` : name;
        const problem = onCreate(path, draft.isFolder);
        // pasta nova fica selecionada: o próximo item é criado dentro dela
        if (!problem && draft.isFolder) setSelected({ path: cleanPath(path), isFolder: true });
        return problem;
      }} />
  );

  const rows = [];
  if (draft && draft.parent === '') rows.push(newInput(0));
  for (const node of nodes) {
    if (draft?.rename?.path === node.path) {
      const parent = parentOf(node.path);
      rows.push(
        <NameInput key={`rename:${node.path}`} initial={node.name} depth={node.depth} isFolder={node.isFolder} onCancel={() => setDraft(null)}
          onSubmit={(name) => onMove(node, parent ? `${parent}/${name}` : name)} />,
      );
    } else {
      const open = node.isFolder && !closed.has(node.path);
      const folder = node.isFolder ? node.path : parentOf(node.path);
      rows.push(
        <li key={node.path} className={[selected?.path === node.path && 'active', node.isFolder && drop === node.path && 'drop'].filter(Boolean).join(' ')}>
          <button className="node" style={{ paddingLeft: 8 + node.depth * 14 }} draggable title={node.path}
            aria-expanded={node.isFolder ? open : undefined}
            onClick={() => activate(node)}
            onKeyDown={(e) => onKeyDown(e, node)}
            onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); setSelected(node); setMenu({ x: e.clientX, y: e.clientY, node }); }}
            onDragStart={(e) => e.dataTransfer.setData('text/artcode-path', node.path)}
            onDragEnd={() => setDrop(null)}
            onDragOver={(e) => dragOver(e, folder)}
            onDrop={(e) => dropInto(e, folder)}>
            <span className={open ? 'chevron open' : 'chevron'}>{node.isFolder && <Icon name="chevron" size={14} />}</span>
            {node.isFolder ? <Icon name="folder" /> : <FileIcon name={node.name} />}
            <span className="name">{node.name}</span>
          </button>
          <button className="icon more" aria-label={`Opções de ${node.path}`}
            onClick={(e) => { e.stopPropagation(); setSelected(node); const r = e.currentTarget.getBoundingClientRect(); setMenu({ x: r.left, y: r.bottom, node }); }}>⋯</button>
        </li>,
      );
    }
    if (draft && !draft.rename && draft.parent === node.path) rows.push(newInput(node.depth + 1));
  }

  return (
    <section className="tree" aria-label="Explorador de arquivos" style={{ '--tree': `${width}px` }}>
      <header>
        <h1 title={project.name}>{project.name}</h1>
        <button className="icon" title="Novo arquivo" aria-label="Novo arquivo" onClick={() => startNew(false)}><Icon name="newFile" /></button>
        <button className="icon" title="Nova pasta" aria-label="Nova pasta" onClick={() => startNew(true)}><Icon name="newFolder" /></button>
        <button className="icon" title="Recolher pastas" aria-label="Recolher pastas" onClick={() => setClosed(new Set(buildTree(project).filter((n) => n.isFolder).map((n) => n.path)))}><Icon name="collapse" /></button>
      </header>
      {notice && <p className="input-error" role="alert">{notice}</p>}
      <ul className={drop === '' ? 'files drop' : 'files'}
        onClick={(e) => e.target === e.currentTarget && setSelected(null)}
        onContextMenu={(e) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY, node: null }); }}
        onDragOver={(e) => dragOver(e, '')}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDrop(null)}
        onDrop={(e) => dropInto(e, '')}>
        {rows}
        {rows.length === 0 && <li className="hint muted">Clique em Novo arquivo para começar.</li>}
      </ul>
      {menu && (
        <div className="menu" role="menu" style={{ left: Math.min(menu.x, window.innerWidth - 180), top: Math.min(menu.y, window.innerHeight - 170) }}>
          <button role="menuitem" onClick={() => startNew(false, menu.node)}>Novo arquivo</button>
          <button role="menuitem" onClick={() => startNew(true, menu.node)}>Nova pasta</button>
          {menu.node && <button role="menuitem" onClick={() => setDraft({ rename: menu.node })}>Renomear <kbd>F2</kbd></button>}
          {menu.node && <button role="menuitem" onClick={() => onDelete(menu.node)}>Excluir <kbd>Del</kbd></button>}
        </div>
      )}
    </section>
  );
}
