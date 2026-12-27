import { useState } from 'react';
import { PACKS } from '../editor/packs.js';
import { installPack } from '../editor/runner.js';
import { EXTENSIONS, enabledExtensions } from '../editor/extensions.js';
import { SNIPPETS } from '../editor/snippets.js';
import { LANGUAGES } from '../utils/languages.js';

export default function Extensions({ settings, setSettings }) {
  const enabled = enabledExtensions(settings);
  const toggle = (id, on) => setSettings((s) => ({ ...s, extensions: { ...enabledExtensions(s), [id]: on } }));
  const [busy, setBusy] = useState({});
  const [errors, setErrors] = useState({});
  const mark = (id, on) => setSettings((s) => ({ ...s, packs: { ...s.packs, [id]: on } }));

  async function install(id) {
    setBusy((b) => ({ ...b, [id]: true }));
    setErrors((x) => ({ ...x, [id]: '' }));
    try {
      await installPack(id);
      mark(id, true);
    } catch (error) {
      setErrors((x) => ({ ...x, [id]: error.message }));
    }
    setBusy((b) => ({ ...b, [id]: false }));
  }

  return (
    <div className="page">
      <h1>Extensões</h1>
      <h2>Linguagens</h2>
      <p className="muted">HTML, CSS, JavaScript, JSON e XML já vêm prontos. Instale as outras quando precisar.</p>
      <ul className="list">
        {PACKS.map((p) => (
          <li key={p.id} className="extension">
            <div className="grow">
              <strong>{p.name}</strong>
              <div className="muted">{p.text}</div>
              {errors[p.id] && <div role="alert" className="input-error">{errors[p.id]}</div>}
            </div>
            {settings.packs?.[p.id]
              ? <button onClick={() => mark(p.id, false)} aria-label={`Remover ${p.name}`}>Remover</button>
              : <button className="primary" disabled={busy[p.id]} onClick={() => install(p.id)} aria-label={`Instalar ${p.name}`}>{busy[p.id] ? 'Instalando…' : 'Instalar'}</button>}
          </li>
        ))}
      </ul>
      <h2>Editor</h2>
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
