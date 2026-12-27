// Para suportar uma nova linguagem, acrescente uma linha aqui.
// run: como o botão Executar trata o arquivo (null = somente edição).
export const LANGUAGES = [
  { id: 'html', label: 'HTML', ext: ['html', 'htm'], run: 'preview' },
  { id: 'css', label: 'CSS', ext: ['css'], run: null },
  { id: 'javascript', label: 'JavaScript', ext: ['js', 'mjs', 'jsx'], run: 'js', runExt: ['js', 'mjs'] },
  { id: 'typescript', label: 'TypeScript', ext: ['ts', 'tsx'], run: 'ts', runExt: ['ts'] },
  { id: 'python', label: 'Python', ext: ['py'], run: 'python' },
  { id: 'sql', label: 'SQL (SQLite)', ext: ['sql'], run: 'sql' },
  { id: 'json', label: 'JSON', ext: ['json'], run: 'validate' },
  { id: 'xml', label: 'XML', ext: ['xml', 'svg'], run: 'validate' },
  { id: 'java', label: 'Java', ext: ['java'], run: null },
  { id: 'c', label: 'C', ext: ['c', 'h'], run: 'c', runExt: ['c'] },
  { id: 'cpp', label: 'C++', ext: ['cpp', 'hpp', 'cc'], run: 'cpp', runExt: ['cpp', 'cc'] },
  { id: 'csharp', label: 'C#', ext: ['cs'], run: null },
  { id: 'php', label: 'PHP', ext: ['php'], run: 'php' },
  { id: 'markdown', label: 'Markdown', ext: ['md'], run: null },
  { id: 'plaintext', label: 'Texto puro', ext: ['txt'], run: null },
];

const extension = (path) => (path?.includes('.') ? path.split('.').pop().toLowerCase() : '');

export const languageFor = (path) =>
  LANGUAGES.find((l) => l.ext.includes(extension(path))) ?? LANGUAGES.at(-1);

export function runKind(path) {
  const language = languageFor(path);
  return (language.runExt ?? language.ext).includes(extension(path)) ? language.run : null;
}

export const capability = (kind) =>
  kind === null ? 'Somente edição' : kind === 'validate' ? 'Edição e validação' : 'Executável';
