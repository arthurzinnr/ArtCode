import Icon from './Icon.jsx';

const LINKS = [
  ['projects', 'Projetos'],
  ['editor', 'Editor'],
  ['settings', 'Configurações'],
];

export default function ActivityBar({ current }) {
  return (
    <nav className="activity" aria-label="Principal">
      <a className="logo" href="#/projects" title="ArtCode">AC</a>
      {LINKS.map(([id, label]) => (
        <a key={id} href={`#/${id}`} title={label} aria-label={label} aria-current={current === id ? 'page' : undefined}>
          <Icon name={id} size={22} />
        </a>
      ))}
    </nav>
  );
}
