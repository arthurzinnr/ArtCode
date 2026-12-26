const LANGUAGES = {
  js: 'javascript', jsx: 'javascript', mjs: 'javascript', ts: 'typescript', tsx: 'typescript',
  html: 'html', css: 'css', json: 'json', md: 'markdown', py: 'python', java: 'java',
  c: 'c', cpp: 'cpp', cs: 'csharp', go: 'go', rs: 'rust', php: 'php', sql: 'sql',
  yml: 'yaml', yaml: 'yaml', sh: 'shell', xml: 'xml', svg: 'xml',
};

export function languageOf(path) {
  const ext = path.split('.').pop().toLowerCase();
  return Object.hasOwn(LANGUAGES, ext) ? LANGUAGES[ext] : 'plaintext';
}

/** Normaliza um caminho; retorna null se for inválido. */
export function cleanPath(input) {
  const parts = String(input ?? '').replace(/\\/g, '/').split('/').map((p) => p.trim()).filter(Boolean);
  const bad = (p) => p === '.' || p === '..' || p === '__proto__' || /[<>:"|?*\u0000-\u001f]/.test(p);
  return parts.length && !parts.some(bad) ? parts.join('/') : null;
}

export function parentsOf(path) {
  const parts = path.split('/');
  return parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join('/'));
}

/** Diz se o caminho já existe (ou conflita com um arquivo no meio do caminho). */
export function pathTaken(project, path) {
  const lower = path.toLowerCase();
  const names = [...Object.keys(project.files), ...allFolders(project)].map((n) => n.toLowerCase());
  return names.includes(lower) || parentsOf(path).some((p) => Object.hasOwn(project.files, p));
}

export function allFolders(project) {
  const set = new Set(project.folders);
  [...Object.keys(project.files), ...project.folders].forEach((p) => parentsOf(p).forEach((f) => set.add(f)));
  return [...set];
}

/** Lista em ordem de árvore: pastas antes de arquivos, em ordem alfabética. */
export function buildTree(project) {
  const folders = new Set(allFolders(project));
  const items = [...folders, ...Object.keys(project.files)];
  const walk = (parent, depth) =>
    items
      .filter((p) => p.split('/').slice(0, -1).join('/') === parent)
      .sort((a, b) => folders.has(b) - folders.has(a) || a.localeCompare(b))
      .flatMap((path) => {
        const isFolder = folders.has(path);
        const node = { path, name: path.split('/').pop(), depth, isFolder };
        return isFolder ? [node, ...walk(path, depth + 1)] : [node];
      });
  return walk('', 0);
}

export function describe(project) {
  const n = Object.keys(project.files).length;
  return `${n} ${n === 1 ? 'arquivo' : 'arquivos'} · ${new Date(project.updatedAt).toLocaleDateString('pt-BR')}`;
}
