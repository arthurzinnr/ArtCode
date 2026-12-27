import { describe } from '../utils/files.js';

export default function Dashboard({ projects, actions }) {
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Continue de onde parou.</p>
        </div>
        <button className="primary" onClick={actions.create}>Novo projeto</button>
      </header>
      <div className="row">
        <a className="button" href="#/editor">Abrir editor</a>
        <a className="button" href="#/assistant">Perguntar ao assistente</a>
      </div>
      <section>
        <h2>Projetos recentes</h2>
        {projects.length === 0 && <p className="muted">Nenhum projeto ainda.</p>}
        <ul className="list">
          {projects.slice(0, 5).map((p) => (
            <li key={p.id}>
              <a className="list-link" href={`#/editor/${p.id}`}>
                <strong>{p.name}</strong>
                <span className="muted">{describe(p)}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <p className="muted">
        {projects.length} {projects.length === 1 ? 'projeto salvo' : 'projetos salvos'} neste navegador.
      </p>
    </div>
  );
}
