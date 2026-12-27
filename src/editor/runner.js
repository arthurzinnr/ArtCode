// Executa o código do usuário isolado da página principal.
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';

export const canRun = (path) => /\.(html?|js|mjs|py)$/i.test(path ?? '');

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

/** Roda um arquivo .js ou .py em um Web Worker. Retorna a função que interrompe. */
export function runInWorker(path, files, onMessage) {
  const source = path.endsWith('.py') ? PY_WORKER : JS_WORKER;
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
