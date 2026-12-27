import { useEffect, useRef, useState } from 'react';
import { allFolders } from '../utils/files.js';

function run(command, project) {
  const [name, ...args] = command.split(/\s+/);
  const arg = args.join(' ');
  switch (name) {
    case 'help':
      return 'Comandos simulados: help, ls, cat <arquivo>, pwd, echo <texto>, clear';
    case 'ls':
      return [...allFolders(project).map((f) => f + '/'), ...Object.keys(project.files)].sort().join('\n') || '(vazio)';
    case 'cat':
      return Object.hasOwn(project.files, arg) ? project.files[arg] : `cat: arquivo não encontrado: ${arg}`;
    case 'pwd':
      return `/${project.name}`;
    case 'echo':
      return arg;
    default:
      return `${name}: comando não disponível. Este terminal é demonstrativo; digite "help".`;
  }
}

export default function Terminal({ project }) {
  const [history, setHistory] = useState([]);
  const [input, setInput] = useState('');
  const output = useRef(null);

  useEffect(() => { output.current.scrollTop = output.current.scrollHeight; }, [history]);

  function submit(event) {
    event.preventDefault();
    const command = input.trim();
    setInput('');
    if (!command) return;
    if (command === 'clear') setHistory([]);
    else setHistory((h) => [...h, { command, result: run(command, project) }]);
  }

  return (
    <section className="terminal" aria-label="Terminal demonstrativo">
      <strong>Terminal (demonstrativo)</strong>
      <div className="terminal-output" ref={output}>
        {history.map((line, i) => (
          <div key={i}>
            <div>$ {line.command}</div>
            <pre className="muted">{line.result}</pre>
          </div>
        ))}
      </div>
      <form onSubmit={submit}>
        <span aria-hidden="true">$</span>
        <input aria-label="Comando do terminal" value={input} onChange={(e) => setInput(e.target.value)} placeholder="help" autoComplete="off" spellCheck="false" />
      </form>
    </section>
  );
}
