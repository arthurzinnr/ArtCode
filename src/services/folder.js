// Abrir uma pasta do computador e salvar nela (Chrome e Edge). Nada é apagado do disco.
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '__pycache__', '.venv', 'venv']);
const MAX_FILES = 500;
const MAX_SIZE = 1_000_000;

export const canOpenFolders = () => typeof window.showDirectoryPicker === 'function';

function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('artcode-folders', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('folders');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function store(mode, action) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('folders', mode);
    const request = action(tx.objectStore('folders'));
    tx.oncomplete = () => { db.close(); resolve(request.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

export const getLink = (id) => store('readonly', (s) => s.get(id));
export const setLink = (id, link) => store('readwrite', (s) => s.put(link, id));

const textOf = async (file) => {
  if (file.size > MAX_SIZE) return null;
  const text = await file.text();
  return text.includes('\0') || text.includes('\uFFFD') ? null : text;
};

/** Pede uma pasta e lê os arquivos de texto. Retorna null se a pessoa desistir. */
export async function openFolder() {
  let handle;
  try {
    handle = await window.showDirectoryPicker({ mode: 'readwrite' });
  } catch (error) {
    if (error.name === 'AbortError') return null;
    throw error;
  }
  const files = {};
  const folders = [];
  let skipped = 0;
  async function walk(directory, prefix) {
    for await (const [name, entry] of directory.entries()) {
      const path = prefix + name;
      if (entry.kind === 'directory') {
        if (SKIP.has(name)) continue;
        folders.push(path);
        await walk(entry, path + '/');
      } else {
        if (Object.keys(files).length >= MAX_FILES) throw new Error('A pasta tem arquivos demais (limite de 500).');
        const text = await textOf(await entry.getFile());
        if (text === null) skipped += 1;
        else files[path] = text;
      }
    }
  }
  await walk(handle, '');
  return { handle, name: handle.name, files, folders, skipped };
}

/** Grava o que mudou. Arquivos alterados por fora ficam como estão e são listados em `conflicts`. */
export async function saveFolder(id, files) {
  const link = await getLink(id);
  if (!link) return null;
  const { handle } = link;
  const options = { mode: 'readwrite' };
  if ((await handle.queryPermission(options)) !== 'granted' && (await handle.requestPermission(options)) !== 'granted') {
    throw new Error('Sem permissão para gravar na pasta.');
  }
  const synced = { ...link.synced };
  const written = [];
  const conflicts = [];
  for (const [path, content] of Object.entries(files)) {
    const parts = path.split('/');
    let directory = handle;
    for (const part of parts.slice(0, -1)) directory = await directory.getDirectoryHandle(part, { create: true });
    const existing = await directory.getFileHandle(parts.at(-1)).catch((e) => (e.name === 'NotFoundError' ? null : Promise.reject(e)));
    if (existing) {
      const onDisk = await textOf(await existing.getFile());
      if (onDisk === content) { synced[path] = content; continue; }
      if (onDisk === null || onDisk !== synced[path]) { conflicts.push(path); continue; }
    }
    const file = existing ?? (await directory.getFileHandle(parts.at(-1), { create: true }));
    const writer = await file.createWritable();
    await writer.write(content);
    await writer.close();
    synced[path] = content;
    written.push(path);
  }
  await setLink(id, { handle, synced });
  return { written, conflicts };
}
