import { registerSnippets } from './snippets.js';

// baixadas da internet só quando a extensão está ligada
const EMMET_URL = 'https://cdn.jsdelivr.net/npm/emmet-monaco-es@5.7.0/+esm';
const PRETTIER = 'https://cdn.jsdelivr.net/npm/prettier@3.3.3/';

export const EXTENSIONS = [
  { id: 'format', name: 'Formatar código', by: 'Prettier', text: 'Arruma espaços e indentação de HTML, CSS, JavaScript, TypeScript, JSON e Markdown. Botão Formatar ou Shift + Alt + F.' },
  { id: 'emmet', name: 'Emmet', by: 'emmet-monaco-es', text: 'Em HTML e CSS, digite uma abreviação como ul>li*3 e aperte Tab.' },
  { id: 'snippets', name: 'Atalhos de código', by: 'ArtCode', text: 'Digite for, if, fn, def, main ou base e aperte Tab para montar o bloco.' },
];

export const DEFAULT_EXTENSIONS = { format: true, emmet: true, snippets: true };
export const enabledExtensions = (settings) => ({ ...DEFAULT_EXTENSIONS, ...settings.extensions });

const active = {}; // id -> função que desliga
let emmetWanted = false;

export function applyExtensions(monaco, enabled) {
  if (enabled.snippets && !active.snippets) active.snippets = registerSnippets(monaco);
  if (!enabled.snippets && active.snippets) { active.snippets(); delete active.snippets; }

  emmetWanted = enabled.emmet;
  if (!enabled.emmet && typeof active.emmet === 'function') { active.emmet(); delete active.emmet; }
  if (enabled.emmet && !active.emmet) {
    active.emmet = 'loading';
    import(/* @vite-ignore */ EMMET_URL).then(
      (emmet) => {
        if (!emmetWanted) return delete active.emmet;
        const off = [emmet.emmetHTML(monaco), emmet.emmetCSS(monaco)];
        active.emmet = () => off.forEach((dispose) => dispose());
      },
      () => delete active.emmet, // sem internet: tenta de novo na próxima abertura
    );
  }
}

const PARSERS = {
  html: ['html', ['html', 'postcss', 'babel', 'estree']],
  css: ['css', ['postcss']],
  javascript: ['babel', ['babel', 'estree']],
  typescript: ['typescript', ['typescript', 'estree']],
  json: ['json', ['babel', 'estree']],
  markdown: ['markdown', ['markdown']],
};

export const canFormat = (language) => Object.hasOwn(PARSERS, language);

const load = (file) => import(/* @vite-ignore */ PRETTIER + file);

export async function formatCode(language, text) {
  const [parser, names] = PARSERS[language];
  let modules;
  try {
    modules = await Promise.all([load('standalone.mjs'), ...names.map((n) => load(`plugins/${n}.mjs`))]);
  } catch {
    throw new Error('Não foi possível baixar o Prettier. Verifique a internet.');
  }
  const [prettier, ...plugins] = modules;
  return prettier.format(text, { parser, plugins: plugins.map((p) => p.default ?? p), printWidth: 100 });
}
