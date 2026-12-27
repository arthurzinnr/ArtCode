// Projetos ficam no IndexedDB; preferências, no localStorage.
const DB_NAME = 'artcode';
const OLD_KEY = 'devia.projects'; // versão anterior (mantida como cópia de segurança)
export const SETTINGS_KEY = 'artcode.settings';
export const DEFAULT_SETTINGS = { theme: 'dark', fontSize: 14, wordWrap: true, minimap: true };

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const TEMPLATES = [
  { id: 'web', label: 'Web', detail: 'HTML, CSS e JavaScript', file: 'index.html' },
  { id: 'python', label: 'Python', detail: 'main.py', file: 'main.py' },
  { id: 'empty', label: 'Vazio', detail: 'Sem arquivos' },
];

export const templateFiles = (id) =>
  id === 'python' ? { 'main.py': 'print("Olá, ArtCode!")\n' } : id === 'empty' ? {} : undefined;

export function createProject(name, files, folders = []) {
  const title = name.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return {
    id: newId(),
    name,
    folders,
    files: files ?? {
      'index.html': `<!doctype html>\n<html lang="pt-BR">\n  <head>\n    <meta charset="utf-8">\n    <title>${title}</title>\n    <link rel="stylesheet" href="style.css">\n  </head>\n  <body>\n    <h1>Olá, mundo!</h1>\n    <script src="script.js"></script>\n  </body>\n</html>\n`,
      'style.css': 'body {\n  font-family: system-ui, sans-serif;\n}\n',
      'script.js': "console.log('Olá, ArtCode!');\n",
    },
    updatedAt: Date.now(),
  };
}

const isProject = (p) =>
  p && typeof p.id === 'string' && typeof p.name === 'string' && p.files && typeof p.files === 'object' && Array.isArray(p.folders);

let connection;
function open() {
  connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('projects', { keyPath: 'id' });
      request.result.createObjectStore('meta');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return connection;
}

const finished = (tx) =>
  new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = tx.onabort = () => reject(tx.error);
  });

function firstProjects() {
  try {
    const old = JSON.parse(localStorage.getItem(OLD_KEY));
    if (Array.isArray(old)) return old.filter(isProject);
  } catch { /* dados antigos ilegíveis: continuam guardados no localStorage */ }
  return [createProject('meu-portfolio')];
}

export async function loadProjects() {
  const db = await open();
  const tx = db.transaction(['projects', 'meta'], 'readwrite');
  const store = tx.objectStore('projects');
  const meta = tx.objectStore('meta');
  let result;
  // tudo na mesma transação: a migração acontece uma única vez
  meta.get('initialized').onsuccess = (event) => {
    if (event.target.result) {
      store.getAll().onsuccess = (e) => { result = e.target.result.filter(isProject); };
    } else {
      result = firstProjects();
      result.forEach((p) => store.put(p));
      meta.put(true, 'initialized');
    }
  };
  await finished(tx);
  return result;
}

export async function writeProjects(changed, removedIds) {
  const db = await open();
  const tx = db.transaction('projects', 'readwrite');
  changed.forEach((p) => tx.objectStore('projects').put(p));
  removedIds.forEach((id) => tx.objectStore('projects').delete(id));
  await finished(tx);
}

export function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* armazenamento bloqueado: a preferência vale só nesta visita */ }
}
