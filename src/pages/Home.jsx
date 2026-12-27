import { useRef, useState } from 'react';
import { exportZip, importZip } from '../services/zip.js';
import { describe } from '../utils/files.js';

export default function Home({ projects, actions }) {
  const input = useRef(null);
  const [message, setMessage] = useState('');

  async function onImport(event) {
    const file = event.target.files[0];
    event.target.value = ''; // permite importar o mesmo arquivo de novo
    if (!file) return;
    setMessage('Importando…');
    try {
      const { files, folders, skipped } = await importZip(file);
      const name = file.name.replace(/\.zip$/i, '');
      actions.add(name, files, folders);
      setMessage(`"${name}" importado.` + (skipped ? ` ${skipped} arquivo(s) não são de texto e ficaram de fora.` : ''));
    } catch (error) {
      setMessage(error.message);
    }
  }

  function rename(project) {
    const name = window.prompt('Novo nome:', project.name)?.trim();
    if (name) actions.update(project.id, () => ({ name }));
  }

  function remove(project) {
    if (window.confirm(`Excluir "${project.name}"? Isso não pode ser desfeito.`)) actions.remove(project.id);
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Projetos</h1>
          <p className="muted">Aprenda programação. Construa suas ideias.</p>
        </div>
        <div className="row">
          <button onClick={() => input.current.click()}>Importar ZIP</button>
          <button className="primary" onClick={actions.create}>Novo projeto</button>
          <input ref={input} type="file" accept=".zip" hidden onChange={onImport} />
        </div>
      </header>
      <p role="status" className="muted">{message}</p>
      {projects.length === 0 && <p className="muted">Nenhum projeto ainda. Crie um ou importe um ZIP.</p>}
      <ul className="list">
        {projects.map((p) => (
          <li key={p.id} className="project">
            <div className="grow">
              <strong>{p.name}</strong>
              <div className="muted">{describe(p)}</div>
            </div>
            <a className="button" href={`#/editor/${p.id}`}>Abrir</a>
            <button onClick={() => rename(p)}>Renomear</button>
            <button onClick={() => exportZip(p)}>Exportar ZIP</button>
            <button onClick={() => remove(p)}>Excluir</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
