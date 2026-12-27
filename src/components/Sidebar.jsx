const LINKS = [
  ['dashboard', 'Dashboard'],
  ['projects', 'My Projects'],
  ['editor', 'Editor'],
  ['assistant', 'AI Assistant'],
  ['settings', 'Settings'],
];

export default function Sidebar({ current }) {
  return (
    <nav className="sidebar" aria-label="Principal">
      <strong className="brand">DevIA</strong>
      {LINKS.map(([id, label]) => (
        <a key={id} href={`#/${id}`} aria-current={current === id ? 'page' : undefined}>
          {label}
        </a>
      ))}
    </nav>
  );
}
