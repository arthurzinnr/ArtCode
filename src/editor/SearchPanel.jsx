import { useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Buscar e substituir em todos os arquivos do projeto. */
export default function SearchPanel({ files, width, onOpen, onReplace }) {
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const pattern = query ? new RegExp(escape(query), matchCase ? 'g' : 'gi') : null;

  let total = 0;
  const results = !pattern ? [] : Object.keys(files).sort().map((path) => {
    const hits = [];
    files[path].split('\n').forEach((text, i) => {
      const found = [...text.matchAll(pattern)];
      total += found.length;
      if (found.length && total <= 500) hits.push({ line: i + 1, column: found[0].index + 1, text: text.trim().slice(0, 120) });
    });
    return { path, hits };
  }).filter((r) => r.hits.length);

  function replaceAll() {
    const changed = {};
    for (const [path, content] of Object.entries(files)) {
      const next = content.replace(pattern, () => replacement);
      if (next !== content) changed[path] = next;
    }
    onReplace(changed);
    setConfirm(false);
  }

  return (
    <section className="tree search" aria-label="Buscar no projeto" style={{ '--tree': `${width}px` }}>
      <header><h1>Buscar</h1></header>
      <div className="search-form">
        <input autoFocus aria-label="Buscar" placeholder="Buscar em tudo" value={query} onChange={(e) => setQuery(e.target.value)} spellCheck="false" />
        <input aria-label="Substituir por" placeholder="Substituir por" value={replacement} onChange={(e) => setReplacement(e.target.value)} spellCheck="false" />
        <label><input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} /> Diferenciar maiúsculas</label>
        <button disabled={!total} onClick={() => setConfirm(true)}>Substituir tudo</button>
        {query && <span className="muted" role="status">{total} resultado(s)</span>}
      </div>
      <ul className="hits">
        {results.map(({ path, hits }) => (
          <li key={path}>
            <strong>{path}</strong>
            {hits.map((h) => (
              <button key={h.line} onClick={() => onOpen(path, h.line, h.column)}><span className="muted">{h.line}</span> {h.text}</button>
            ))}
          </li>
        ))}
      </ul>
      {confirm && (
        <ConfirmDialog title="Substituir tudo?" message={`${total} resultado(s) em ${results.length} arquivo(s) serão trocados. Isso não tem desfazer geral.`}
          confirmLabel="Substituir" onCancel={() => setConfirm(false)} onConfirm={replaceAll} />
      )}
    </section>
  );
}
