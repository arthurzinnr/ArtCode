export const PROJECTS_KEY = 'devia.projects';
export const SETTINGS_KEY = 'devia.settings';

export const DEFAULT_SETTINGS = { theme: 'light', fontSize: 14, showTerminal: true };

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function createProject(name, files, folders = []) {
  return {
    id: newId(),
    name,
    folders,
    files: files ?? {
      'index.html': '<!doctype html>\n<html lang="pt-BR">\n  <head>\n    <meta charset="utf-8">\n    <title>' +
        name.replace(/&/g, '&amp;').replace(/</g, '&lt;') +
        '</title>\n    <link rel="stylesheet" href="style.css">\n  </head>\n  <body>\n    <h1>Olá, mundo!</h1>\n    <script src="script.js"></script>\n  </body>\n</html>\n',
      'style.css': 'body {\n  font-family: system-ui, sans-serif;\n}\n',
      'script.js': "console.log('Olá, DevIA!');\n",
    },
    updatedAt: Date.now(),
  };
}

const isProject = (p) =>
  p && typeof p.id === 'string' && typeof p.name === 'string' && p.files && typeof p.files === 'object' && Array.isArray(p.folders);

export function loadProjects() {
  let raw = null;
  try {
    raw = localStorage.getItem(PROJECTS_KEY);
    if (raw === null) return [createProject('meu-portfolio')];
    const data = JSON.parse(raw);
    if (Array.isArray(data) && data.every(isProject)) return data;
    throw new Error('formato inválido');
  } catch {
    // guarda uma cópia dos dados ilegíveis antes de serem substituídos
    try {
      if (raw) localStorage.setItem(PROJECTS_KEY + '.backup', raw);
    } catch { /* sem espaço ou armazenamento bloqueado */ }
    return [];
  }
}

export function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Retorna false se o navegador recusar (sem espaço ou bloqueado). */
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
