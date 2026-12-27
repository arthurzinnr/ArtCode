// Executa o código do usuário em um Web Worker, fora da página principal.
import { CLANG, PHP, PYODIDE, SQLJS, TYPESCRIPT, WASI_SHIM } from './packs.js';
import { isModule, moduleGraph } from './modules.js';

const FORMAT = `const fmt = (v) => { if (typeof v === 'string') return v; if (v instanceof Error) return String(v);
  try { return JSON.stringify(v) ?? String(v); } catch { return String(v); } };`;

// parte comum: enviar mensagens e pedir dados à pessoa
const COMMON = `${FORMAT}
const waiting = [];
const out = (type, text) => postMessage({ type, text });
const ask = (prompt) => new Promise((resolve) => { waiting.push(resolve); postMessage({ type: 'input', text: String(prompt ?? '') }); });
const queue = (stdin) => (stdin ? stdin.replace(/\\r/g, '').split('\\n') : []);
onmessage = async (e) => {
  if (e.data.type === 'answer') return waiting.shift()?.(e.data.value);
  try { await main(e.data); } catch (err) { out('error', String(err?.message || err)); }
  postMessage({ type: 'done' });
};`;

const JS_MAIN = `
for (const level of ['log','info','warn','error','debug']) console[level] = (...a) => out(level === 'error' ? 'error' : 'log', a.map(fmt).join(' '));
addEventListener('unhandledrejection', (e) => out('error', String(e.reason)));
async function main({ code, modules, stdin, typescript }) {
  const lines = queue(stdin);
  globalThis.input = globalThis.prompt = async (text = '') => {
    if (!lines.length) return ask(text);
    const value = lines.shift();
    out('log', text + value);
    return value;
  };
  if (typescript) importScriptsSafe(typescript);
  const compile = (source) => {
    if (!typescript) return source;
    const result = ts.transpileModule(source, { reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
    if (result.diagnostics.length) throw new SyntaxError(result.diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' ')).join(' | '));
    return result.outputText;
  };
  if (!modules) (0, eval)(compile(code));
  else {
    const urls = {};
    let last;
    for (const m of modules) {
      let source = compile(m.code);
      for (const [spec, target] of Object.entries(m.deps)) {
        for (const quote of ['"', "'"]) source = source.split(quote + spec + quote).join(quote + urls[target] + quote);
      }
      last = urls[m.path] = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    }
    await import(last);
  }
  // espera respostas pendentes e temporizadores curtos
  do await new Promise((r) => setTimeout(r, 300)); while (waiting.length);
}`;

// workers do tipo módulo não têm importScripts
const LOAD_SCRIPT = `const importScriptsSafe = (url) => {
  const request = new XMLHttpRequest();
  request.open('GET', url, false);
  request.send();
  if (request.status >= 400) throw new Error('Não foi possível baixar ' + url);
  (0, eval)(request.responseText);
};`;

const PY_MAIN = `
async function main({ code, files, stdin, warmup }) {
  importScripts('${PYODIDE}pyodide.js');
  const py = await loadPyodide({ indexURL: '${PYODIDE}' });
  if (warmup) return;
  py.setStdout({ batched: (text) => out('log', text) });
  py.setStderr({ batched: (text) => out('error', text) });
  for (const [path, content] of Object.entries(files)) {
    const dir = path.split('/').slice(0, -1).join('/');
    if (dir) py.FS.mkdirTree(dir);
    py.FS.writeFile(path, content);
  }
  const all = Object.entries(files).filter(([p]) => p.endsWith('.py')).map(([, c]) => c).join('\\n');
  await py.loadPackagesFromImports(all).catch(() => {});
  const lines = queue(stdin);
  self.artcodeAsk = ask;
  self.artcodeLine = () => lines.shift();
  self.artcodeEcho = (text) => out('log', text);
  await py.runPythonAsync([
    'import builtins, sys',
    'from js import artcodeAsk, artcodeLine, artcodeEcho',
    'from pyodide.ffi import run_sync, can_run_sync',
    'def _input(prompt=""):',
    '    sys.stdout.flush()',
    '    line = artcodeLine()',
    '    if isinstance(line, str):',
    '        artcodeEcho(str(prompt) + line)',
    '        return line',
    '    if can_run_sync():',
    '        return run_sync(artcodeAsk(str(prompt)))',
    '    raise EOFError("Preencha a aba Entrada, uma resposta por linha, e execute de novo.")',
    'builtins.input = _input',
  ].join('\\n'));
  await py.runPythonAsync(code);
  py.runPython('import sys; sys.stdout.flush(); sys.stderr.flush()');
}`;

const SQL_MAIN = `
async function main({ code, warmup }) {
  importScripts('${SQLJS}sql-wasm.js');
  const SQL = await initSqlJs({ locateFile: (file) => '${SQLJS}' + file });
  if (warmup) return;
  const db = new SQL.Database();
  const results = db.exec(code);
  for (const { columns, values } of results) {
    postMessage({ type: 'table', columns, rows: values.slice(0, 200) });
    if (values.length > 200) out('info', 'Mostrando 200 de ' + values.length + ' linhas.');
  }
  if (!results.length) out('log', 'Comandos executados. Nenhuma linha retornada.');
  db.close();
}`;

// junta a saída em linhas, porque os compiladores escrevem em pedaços
const LINES = `const liner = (type) => {
  const decoder = new TextDecoder();
  let rest = '';
  return {
    write(bytes) {
      if (!bytes) return;
      const parts = (rest + decoder.decode(bytes, { stream: true })).split('\\n');
      rest = parts.pop();
      parts.forEach((p) => out(type, p));
    },
    end() { if (rest) out(type, rest); rest = ''; },
  };
};`;

const C_MAIN = `${LINES}
async function main({ path, files, stdin, warmup }) {
  const { runClang } = await import('${CLANG}');
  const cpp = warmup || /\\.(cpp|cc)$/i.test(path);
  const log = liner('info');
  if (warmup) {
    await runClang(['clang++', '--version'], {}, { stdout: () => {}, stderr: () => {} });
    return;
  }
  const tree = {};
  for (const [name, content] of Object.entries(files)) {
    const parts = name.split('/');
    let folder = tree;
    for (const part of parts.slice(0, -1)) folder = folder[part] ??= {};
    folder[parts.at(-1)] = content;
  }
  // o arquivo aberto e os outros do mesmo tipo que não têm main()
  const same = cpp ? /\\.(cpp|cc|c)$/i : /\\.c$/i;
  const sources = [path, ...Object.keys(files).filter((n) => n !== path && same.test(n) && !/\\bmain\\s*\\(/.test(files[n]))];
  out('info', 'Compilando…');
  let built;
  try {
    built = await runClang([cpp ? 'clang++' : 'clang', ...sources, '-o', 'programa.wasm', ...(cpp ? ['-fno-exceptions'] : [])], tree, { stdout: log.write, stderr: log.write });
  } catch (err) {
    log.end();
    throw new Error('Não compilou. Veja as mensagens acima.');
  }
  log.end();
  const { WASI, File, OpenFile, ConsoleStdout } = await import('${WASI_SHIM}');
  const stdout = liner('log');
  const stderr = liner('error');
  const wasi = new WASI(['programa'], [], [
    new OpenFile(new File(new TextEncoder().encode(stdin ? stdin + '\\n' : ''))),
    new ConsoleStdout((b) => stdout.write(b)),
    new ConsoleStdout((b) => stderr.write(b)),
  ]);
  const { instance } = await WebAssembly.instantiate(built['programa.wasm'], { wasi_snapshot_preview1: wasi.wasiImport });
  const status = wasi.start(instance);
  stdout.end();
  stderr.end();
  if (status) out('error', 'O programa terminou com código ' + status + '.');
}`;

const PHP_MAIN = `
async function main({ code, stdin, warmup }) {
  const module = await import('${PHP}');
  const php = new module.PhpWorker();
  const text = (e) => (Array.isArray(e.detail) ? e.detail.join('') : String(e.detail));
  if (warmup) return void (await php.run('<?php '));
  php.addEventListener('output', (e) => out('log', text(e)));
  php.addEventListener('error', (e) => out('error', text(e)));
  if (stdin && php.inputString) await php.inputString(stdin + '\\n');
  await php.run(code);
}`;

const WORKERS = {
  js: { source: COMMON + LOAD_SCRIPT + JS_MAIN },
  ts: { source: COMMON + LOAD_SCRIPT + JS_MAIN },
  python: { source: COMMON + PY_MAIN },
  sql: { source: COMMON + SQL_MAIN },
  c: { source: COMMON + C_MAIN, module: true },
  cpp: { source: COMMON + C_MAIN, module: true },
  php: { source: COMMON + PHP_MAIN, module: true },
};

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

/** Roda um arquivo em um Web Worker. */
export function runInWorker(kind, path, files, onMessage, { stdin = '', warmup = false } = {}) {
  const job = { path, files, stdin, warmup, code: files[path] ?? '' };
  if (kind === 'ts') job.typescript = TYPESCRIPT;
  if ((kind === 'js' || kind === 'ts') && isModule(job.code)) job.modules = moduleGraph(path, files);
  if (kind === 'ts' && warmup) job.code = '';

  const { source, module } = WORKERS[kind];
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  const worker = new Worker(url, { type: module ? 'module' : 'classic' });
  const stop = () => { worker.terminate(); URL.revokeObjectURL(url); };
  worker.onmessage = (e) => {
    onMessage(e.data);
    if (e.data.type === 'done') stop();
  };
  worker.onerror = (e) => { onMessage({ type: 'error', text: e.message || 'Não foi possível executar. Verifique a internet.' }); onMessage({ type: 'done' }); stop(); };
  worker.postMessage(job);
  return { stop, answer: (value) => worker.postMessage({ type: 'answer', value }) };
}

/** Baixa o motor de uma linguagem. */
export function installPack(id) {
  const kind = { typescript: 'ts', python: 'python', sql: 'sql', cpp: 'cpp', php: 'php' }[id];
  return new Promise((resolve, reject) => {
    let problem = '';
    runInWorker(kind, '', {}, (m) => {
      if (m.type === 'error') problem = m.text;
      if (m.type !== 'done') return;
      if (!problem) return resolve();
      const offline = /fetch|import|network|load/i.test(problem);
      reject(new Error(offline ? `O download falhou. Verifique a internet e tente de novo. (${problem})` : problem));
    }, { warmup: true });
  });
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
