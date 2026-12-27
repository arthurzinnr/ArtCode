// Linguagens que são instaladas como extensão. O download vem do CDN jsDelivr.
export const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.28.3/full/';
export const TYPESCRIPT = 'https://cdn.jsdelivr.net/npm/typescript@5.6.3/lib/typescript.js';
export const SQLJS = 'https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/';
export const CLANG = 'https://cdn.jsdelivr.net/npm/@yowasp/clang@22.0.0-git20542-10/gen/bundle.js';
export const WASI_SHIM = 'https://cdn.jsdelivr.net/npm/@bjorn3/browser_wasi_shim@0.4.1/+esm';
export const PHP = 'https://cdn.jsdelivr.net/npm/php-wasm@0.0.8/PhpWorker.mjs';

export const PACKS = [
  { id: 'typescript', name: 'TypeScript', kinds: ['ts'], text: 'Executa arquivos .ts.' },
  { id: 'python', name: 'Python', kinds: ['python'], text: 'Executa .py, com input() e as bibliotecas que o Pyodide oferece.' },
  { id: 'sql', name: 'SQL (SQLite)', kinds: ['sql'], text: 'Executa .sql em um banco temporário.' },
  { id: 'cpp', name: 'C e C++', kinds: ['c', 'cpp'], text: 'Compila e executa. Experimental. Download grande (cerca de 100 MB).' },
  { id: 'php', name: 'PHP', kinds: ['php'], text: 'Executa scripts .php. Experimental.' },
];

export const packFor = (kind) => PACKS.find((p) => p.kinds.includes(kind));
