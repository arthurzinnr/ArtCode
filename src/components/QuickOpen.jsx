import { useEffect, useRef, useState } from 'react';
import FileIcon from './FileIcon.jsx';

// aceita letras fora de sequência: "stcs" encontra "style.css"
function matches(path, query) {
  let from = 0;
  return [...query.toLowerCase().replaceAll(' ', '')].every((c) => (from = path.toLowerCase().indexOf(c, from) + 1) > 0);
}

/** Ctrl+P: abrir um arquivo pelo nome. */
export default function QuickOpen({ files: names, commands, onPick, onClose }) {
  const files = commands ? commands.map((c) => c.label) : names;
  const ref = useRef(null);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const q = query.trim().toLowerCase();
  const score = (path) => ((commands ? path : path.split('/').pop()).toLowerCase().includes(q) ? 0 : 1);
  const found = files.filter((f) => matches(f, q)).sort((a, b) => score(a) - score(b) || a.localeCompare(b)).slice(0, 50);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => { ref.current.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [index]);

  function onKeyDown(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      if (found.length) setIndex((i) => (i + step + found.length) % found.length);
    }
    if (e.key === 'Enter' && found[index]) { e.preventDefault(); onPick(found[index]); }
  }

  return (
    <dialog ref={ref} className="quick" aria-label={commands ? 'Comandos' : 'Abrir arquivo'}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => e.target === ref.current && onClose()}>
      <input autoFocus aria-label={commands ? 'Comando' : 'Nome do arquivo'} placeholder={commands ? 'Digite um comando…' : 'Abrir arquivo pelo nome…'} value={query} spellCheck="false"
        onChange={(e) => { setQuery(e.target.value); setIndex(0); }} onKeyDown={onKeyDown} />
      <ul role="listbox">
        {found.map((path, i) => (
          <li key={path} role="option" aria-selected={i === index} onClick={() => onPick(path)} onMouseMove={() => setIndex(i)}>
            {commands ? <span>{path}</span> : (
              <>
                <FileIcon name={path.split('/').pop()} />
                <span>{path.split('/').pop()}</span>
                <small className="muted">{path.split('/').slice(0, -1).join('/')}</small>
              </>
            )}
          </li>
        ))}
        {!found.length && <li className="muted">{commands ? 'Nenhum comando encontrado.' : 'Nenhum arquivo encontrado.'}</li>}
      </ul>
    </dialog>
  );
}
