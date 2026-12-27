const PATHS = {
  projects: 'M3 6h6l2 2h10v11H3z',
  editor: 'M8 7l-5 5 5 5M16 7l5 5-5 5',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  folder: 'M3 6h6l2 2h10v11H3z',
  newFile: 'M13 3H6v18h12V8zM12 11v6M9 14h6',
  newFolder: 'M3 6h6l2 2h10v11H3zM12 11v5M9.5 13.5h5',
  rename: 'M4 20h4L19 9l-4-4L4 16z',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  close: 'M6 6l12 12M18 6L6 18',
  extensions: 'M4 4h7v7H4zM4 13h7v7H4zM13 13h7v7h-7zM15.5 3.5l5 5-3.5 3.5-5-5z',
  format: 'M4 6h16M8 11h12M8 16h12M4 21h10',
  about: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.5v.5',
  chevron: 'M9 6l6 6-6 6',
  collapse: 'M5 4h14v16H5zM8 12h8',
  play: 'M7 5l12 7-12 7z',
  stop: 'M7 7h10v10H7z',
};

export default function Icon({ name, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
