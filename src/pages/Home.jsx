import { useRef, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import FileIcon from '../components/FileIcon.jsx';
import Logo from '../components/Logo.jsx';
import { TEMPLATES, templateFiles } from '../services/storage.js';
import { exportZip, importZip } from '../services/zip.js';
import { describe } from '../utils/files.js';

const mainFile = (p) => {
  const names = Object.keys(p.files).sort();
  return names.find((n) => /(^|\/)(index\.html|main\.\w+)$/i.test(n)) ?? names[0] ?? '';
};

export default function Home({ projects, actions }) {
  const input = useRef(null);
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [template, setTemplate] = useState('web');
  const [deleting, setDeleting] = useState(null);
  const [renaming, setRenaming] = useState(null); // { id, name }

  function create(event) {
    event.preventDefault();
    if (!name.trim()) return setMessage('Digite um nome para o projeto.');
    const project = actions.add(name.trim(), templateFiles(template));
    window.location.hash = `/editor/${project.id}`;
  }

  async function onImport(event) {
    const file = event.target.files[0];
    event.target.value = ''; // permite importar o mesmo arquivo de novo
    if (!file) return;
    setMessage('Importando…');
    try {
      const { files, folders, skipped } = await importZip(file);
      const title = file.name.replace(/\.zip$/i, '');
      actions.add(title, files, folders);
      setMessage(`"${title}" importado.` + (skipped ? ` ${skipped} arquivo(s) não são de texto e ficaram de fora.` : ''));
    } catch (error) {
      setMessage(error.message);
    }
  }

  function finishRename(event) {
    event.preventDefault();
    const next = renaming.name.trim();
    if (next) actions.update(renaming.id, () => ({ name: next }));
    setRenaming(null);
  }

  return (
    <div className="page">
      <header className="hero">
        <Logo full />
        <p className="muted">Aprenda programação. Construa suas ideias.</p>
      </header>

      <form className="new-project" onSubmit={create}>
        <h2>Novo projeto</h2>
        <div className="templates" role="radiogroup" aria-label="Modelo">
          {TEMPLATES.map((t) => (
            <label key={t.id} className={template === t.id ? 'template active' : 'template'}>
              <input type="radio" name="template" value={t.id} checked={template === t.id} onChange={() => setTemplate(t.id)} />
              {t.file ? <FileIcon name={t.file} /> : <span className="file-icon" />}
              <span><strong>{t.label}</strong><small className="muted">{t.detail}</small></span>
            </label>
          ))}
        </div>
        <div className="row">
          <input className="grow" aria-label="Nome do projeto" placeholder="Nome do projeto" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
          <button className="primary" type="submit">Criar projeto</button>
        </div>
      </form>

      <div className="page-head">
        <h2>Seus projetos</h2>
        <button onClick={() => input.current.click()}>Importar ZIP</button>
        <input ref={input} type="file" accept=".zip" hidden onChange={onImport} />
      </div>
      <p role="status" className="muted">{message}</p>
      {projects.length === 0 && <p className="muted">Nenhum projeto ainda. Crie um ou importe um ZIP.</p>}
      <ul className="list">
        {projects.map((p) => (
          <li key={p.id} className="project">
            <FileIcon name={mainFile(p)} />
            <div className="grow">
              {renaming?.id === p.id ? (
                <form onSubmit={finishRename}>
                  <input autoFocus aria-label="Novo nome do projeto" value={renaming.name} maxLength={60}
                    onChange={(e) => setRenaming({ id: p.id, name: e.target.value })}
                    onKeyDown={(e) => e.key === 'Escape' && setRenaming(null)}
                    onBlur={finishRename} />
                </form>
              ) : (
                <a href={`#/editor/${p.id}`}><strong>{p.name}</strong></a>
              )}
              <div className="muted">{describe(p)}</div>
            </div>
            <a className="button" href={`#/editor/${p.id}`}>Abrir</a>
            <button onClick={() => setRenaming({ id: p.id, name: p.name })}>Renomear</button>
            <button onClick={() => exportZip(p)}>Exportar ZIP</button>
            <button onClick={() => setDeleting(p)}>Excluir</button>
          </li>
        ))}
      </ul>
      {deleting && (
        <ConfirmDialog title={`Excluir "${deleting.name}"?`} message="O projeto e todos os arquivos dele serão apagados. Isso não pode ser desfeito."
          onCancel={() => setDeleting(null)}
          onConfirm={() => { actions.remove(deleting.id); setDeleting(null); }} />
      )}
    </div>
  );
}
