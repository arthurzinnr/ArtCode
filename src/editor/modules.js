// Liga os "import" entre arquivos JavaScript/TypeScript do projeto.
const SPEC = /(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"\n]*|\/[^'"\n]*)\2/g;
const CANDIDATES = ['', '.js', '.ts', '.mjs', '.json', '/index.js', '/index.ts'];

export const isModule = (code) => /^\s*(import\b|export\b)|\bawait\b/m.test(code);

function resolvePath(from, spec, files) {
  const parts = spec.startsWith('/') ? [] : from.split('/').slice(0, -1);
  for (const part of spec.split('/')) {
    if (part === '..') parts.pop();
    else if (part && part !== '.') parts.push(part);
  }
  const base = parts.join('/');
  return CANDIDATES.map((c) => base + c).find((p) => Object.hasOwn(files, p));
}

/** Retorna os arquivos usados por `entry`, com as dependências primeiro. */
export function moduleGraph(entry, files) {
  const list = [];
  const state = {}; // 1 = visitando, 2 = pronto
  function visit(path) {
    if (state[path] === 2) return;
    if (state[path] === 1) throw new Error(`Importação em círculo envolvendo "${path}".`);
    state[path] = 1;
    const deps = {};
    const code = path.endsWith('.json') ? `export default ${files[path]};` : files[path];
    for (const [, , , spec] of code.matchAll(SPEC)) {
      const target = resolvePath(path, spec, files);
      if (!target) throw new Error(`"${path}" importa "${spec}", que não existe no projeto.`);
      deps[spec] = target;
      visit(target);
    }
    state[path] = 2;
    list.push({ path, code, deps });
  }
  visit(entry);
  return list;
}
