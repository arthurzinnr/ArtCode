import JSZip from 'jszip';
import { cleanPath, parentsOf } from '../utils/files.js';

const MAX_ZIP = 10 * 1024 * 1024;
const MAX_TEXT = 2 * 1024 * 1024; // o localStorage comporta poucos MB
const IGNORE = /(^|\/)(__MACOSX|\.git|node_modules)(\/|$)|(^|\/)\.DS_Store$/;

export async function exportZip(project) {
  const zip = new JSZip();
  project.folders.forEach((f) => zip.folder(f));
  Object.entries(project.files).forEach(([path, content]) => zip.file(path, content));
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${project.name.replace(/[^\p{L}\p{N} ._-]/gu, '-')}.zip`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Lê um ZIP e devolve { files, folders, skipped }. Arquivos binários são ignorados. */
export async function importZip(file) {
  if (file.size > MAX_ZIP) throw new Error('O ZIP passa de 10 MB.');
  let zip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new Error('Não foi possível ler o arquivo. Ele é um ZIP válido?');
  }
  const entries = Object.values(zip.files).filter((e) => !IGNORE.test(e.name));

  // remove a pasta raiz comum (ex.: "projeto-main/" dos downloads do GitHub)
  const first = entries[0]?.name.split('/')[0];
  const root = first && entries.every((e) => e.name.startsWith(first + '/')) ? first + '/' : '';

  const files = {};
  const folders = [];
  let total = 0;
  let skipped = 0;
  for (const entry of entries) {
    const path = cleanPath(entry.name.slice(root.length));
    if (!path) continue;
    if (entry.dir) {
      folders.push(path);
      continue;
    }
    const bytes = await entry.async('uint8array');
    let text;
    try {
      if (bytes.includes(0)) throw new Error('binário');
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      skipped += 1;
      continue;
    }
    total += text.length;
    if (total > MAX_TEXT) throw new Error('O projeto é grande demais para salvar no navegador (limite de 2 MB de texto).');
    files[path] = text;
  }
  if (!Object.keys(files).length) throw new Error('Nenhum arquivo de texto encontrado no ZIP.');
  // pastas que já têm arquivos não precisam ser listadas
  const implied = new Set(Object.keys(files).flatMap(parentsOf));
  return { files, folders: folders.filter((f) => !implied.has(f)), skipped };
}
