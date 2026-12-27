// Executa o código do usuário isolado da página principal.
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
const TYPESCRIPT = 'https://cdn.jsdelivr.net/npm/typescript@5.6.3/lib/typescript.js';
const SQLJS = 'https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/';

const FORMAT = `const fmt = (v) => { if (typeof v === 'string') return v; if (v instanceof Error) return String(v);
  try { return JSON.stringify(v) ?? String(v); } catch { return String(v); } };`;

const JS_WORKER = `${FORMAT}
for (const level of ['log','info','warn','error','debug']) console[level] = (...a) => postMessage({ type: level === 'error' ? 'error' : 'log', text: a.map(fmt).join(' ') });
addEventListener('unhandledrejection', (e) => postMessage({ type: 'error', text: String(e.reason) }));
onmessage = async (e) => {
  try {
    (0, eval)(e.data.code);
    setTimeout(() => postMessage({ type: 'done' }), 300);
  } catch (err) {
    postMessage({ type: 'error', text: String(err) });
    postMessage({ type: 'done' });
  }
};`;

const PY_WORKER = `onmessage = async (e) => {
  try {
    importScripts('${PYODIDE}pyodide.js');
    const py = await loadPyodide({ indexURL: '${PYODIDE}' });
    py.setStdout({ batched: (text) => postMessage({ type: 'log', text }) });
    py.setStderr({ batched: (text) => postMessage({ type: 'error', text }) });
    for (const [path, content] of Object.entries(e.data.files)) {
      if (!path.endsWith('.py')) continue;
      const dir = path.split('/').slice(0, -1).join('/');
      if (dir) py.FS.mkdirTree(dir);
      py.FS.writeFile(path, content);
    }
    postMessage({ type: 'ready' });
    await py.runPythonAsync(e.data.code);
  } catch (err) {
    postMessage({ type: 'error', text: String(err.message || err) });
  }
  postMessage({ type: 'done' });
};`;

// TypeScript é convertido para JavaScript antes de rodar (tipos são checados só no editor)
const TS_WORKER = JS_WORKER.replace('onmessage = async (e) => {\n  try {', `onmessage = async (e) => {
  try {
    importScripts('${TYPESCRIPT}');
    const out = ts.transpileModule(e.data.code, { reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
    if (out.diagnostics.length) throw new SyntaxError(out.diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' ')).join(' | '));
    e = { data: { code: out.outputText } };`);

const SQL_WORKER = `onmessage = async (e) => {
  try {
    importScripts('${SQLJS}sql-wasm.js');
    const SQL = await initSqlJs({ locateFile: (file) => '${SQLJS}' + file });
    const db = new SQL.Database();
    const results = db.exec(e.data.code);
    for (const { columns, values } of results) {
      postMessage({ type: 'table', columns, rows: values.slice(0, 200) });
      if (values.length > 200) postMessage({ type: 'info', text: 'Mostrando 200 de ' + values.length + ' linhas.' });
    }
    if (!results.length) postMessage({ type: 'log', text: 'Comandos executados. Nenhuma linha retornada.' });
    db.close();
  } catch (err) {
    postMessage({ type: 'error', text: String(err.message || err) });
  }
  postMessage({ type: 'done' });
};`;

const WORKERS = { js: JS_WORKER, ts: TS_WORKER, python: PY_WORKER, sql: SQL_WORKER };

/** Confere a sintaxe de JSON ou XML. */
export function validate(path, content) {
  if (/\.json$/i.test(path)) {
    try {
      JSON.parse(content);
      return { type: 'info', text: 'JSON válido.' };
    } catch (err) {
      return { type: 'error', text: err.message };
    }
  }
  const problem = new DOMParser().parseFromString(content, 'application/xml').querySelector('parsererror');
  return problem ? { type: 'error', text: problem.textContent } : { type: 'info', text: 'XML válido.' };
}

/** Roda um arquivo em um Web Worker. Retorna a função que interrompe. */
export function runInWorker(kind, path, files, onMessage) {
  const source = WORKERS[kind];
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  const worker = new Worker(url);
  const stop = () => { worker.terminate(); URL.revokeObjectURL(url); };
  worker.onmessage = (e) => {
    onMessage(e.data);
    if (e.data.type === 'done') stop();
  };
  worker.onerror = (e) => { onMessage({ type: 'error', text: e.message }); onMessage({ type: 'done' }); stop(); };
  worker.postMessage({ code: files[path], files });
  return stop;
}

// resolve "style.css" ou "../js/app.js" a partir da pasta do HTML
function resolve(from, ref) {
  if (/^([a-z]+:|\/\/)/i.test(ref)) return null;
  const parts = ref.startsWith('/') ? [] : from.split('/').slice(0, -1);
  for (const part of ref.split(/[?#]/)[0].split('/')) {
    if (part === '..') parts.pop();
    else if (part && part !== '.') parts.push(part);
  }
  return parts.join('/');
}

/** Monta a página de pré-visualização juntando o CSS e o JS do projeto. */
export function buildPreview(path, files) {
  const doc = new DOMParser().parseFromString(files[path], 'text/html');
  const local = (ref) => {
    const target = ref && resolve(path, ref);
    return target && Object.hasOwn(files, target) ? files[target] : null;
  };
  doc.querySelectorAll('link[rel="stylesheet"][href]').forEach((link) => {
    const css = local(link.getAttribute('href'));
    if (css === null) return;
    const style = doc.createElement('style');
    style.textContent = css;
    link.replaceWith(style);
  });
  const deferred = [];
  doc.querySelectorAll('script[src]').forEach((script) => {
    const js = local(script.getAttribute('src'));
    if (js === null) return;
    script.removeAttribute('src');
    script.textContent = js.replace(/<\/script/gi, '<\\/script');
    // "defer" e módulos precisam rodar depois que a página existir
    if (script.hasAttribute('defer') || script.type === 'module') deferred.push(script);
  });
  deferred.forEach((s) => doc.body.append(s));
  const hook = doc.createElement('script');
  hook.textContent = `${FORMAT}
const send = (type, text) => parent.postMessage({ devia: true, type, text }, '*');
for (const level of ['log','info','warn','error','debug']) console[level] = (...a) => send(level === 'error' ? 'error' : 'log', a.map(fmt).join(' '));
addEventListener('error', (e) => send('error', e.message));
addEventListener('unhandledrejection', (e) => send('error', String(e.reason)));`;
  doc.head.prepend(hook);
  return '<!doctype html>\n' + doc.documentElement.outerHTML;
}
