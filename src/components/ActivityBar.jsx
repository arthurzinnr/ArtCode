import Icon from './Icon.jsx';
import Logo from './Logo.jsx';

const LINKS = [
  ['projects', 'Projetos'],
  ['editor', 'Editor'],
  ['extensions', 'Extensões'],
  ['settings', 'Configurações'],
  ['about', 'Sobre e privacidade'],
];

export default function ActivityBar({ current }) {
  return (
    <nav className="activity" aria-label="Principal">
      <a className="logo" href="#/projects" title="ArtCode"><Logo /></a>
      {LINKS.map(([id, label]) => (
        <a key={id} href={`#/${id}`} title={label} aria-label={label} aria-current={current === id ? 'page' : undefined}>
          <Icon name={id} size={22} />
        </a>
      ))}
    </nav>
  );
}
