import { EXTENSIONS, enabledExtensions } from '../editor/extensions.js';
import { SNIPPETS } from '../editor/snippets.js';
import { LANGUAGES } from '../utils/languages.js';

export default function Extensions({ settings, setSettings }) {
  const enabled = enabledExtensions(settings);
  const toggle = (id, on) => setSettings((s) => ({ ...s, extensions: { ...enabledExtensions(s), [id]: on } }));
  return (
    <div className="page">
      <h1>Extensões</h1>
      <p className="muted">Ligue só o que quiser usar no editor. Formatar e Emmet precisam de internet.</p>
      <ul className="list">
        {EXTENSIONS.map((x) => (
          <li key={x.id} className="extension">
            <div className="grow">
              <strong>{x.name}</strong> <span className="muted">{x.by}</span>
              <div className="muted">{x.text}</div>
            </div>
            <label className="switch">
              <input type="checkbox" role="switch" aria-label={x.name} checked={enabled[x.id]} onChange={(e) => toggle(x.id, e.target.checked)} />
              {enabled[x.id] ? 'Ligada' : 'Desligada'}
            </label>
          </li>
        ))}
      </ul>
      <h2>Atalhos de código disponíveis</h2>
      <table className="table">
        <thead><tr><th>Linguagem</th><th>Digite</th></tr></thead>
        <tbody>
          {Object.entries(SNIPPETS).map(([id, list]) => (
            <tr key={id}>
              <td>{LANGUAGES.find((l) => l.id === id).label}</td>
              <td>{list.map(([label]) => label).join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
