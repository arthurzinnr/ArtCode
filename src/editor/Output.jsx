import { useState } from 'react';

function Ask({ question, onAnswer }) {
  const [value, setValue] = useState('');
  return (
    <form className="ask" onSubmit={(e) => { e.preventDefault(); onAnswer(value); }}>
      <span>{question}</span>
      <input autoFocus aria-label="Resposta para o programa" placeholder="digite e aperte Enter" value={value} onChange={(e) => setValue(e.target.value)} />
    </form>
  );
}

export default function Output({ lines, asking, onAnswer }) {
  return (
    <div className="output" role="log">
      {lines.length === 0 && <div className="muted">Clique em Executar (Ctrl + Enter) para ver o resultado.</div>}
      {lines.map((line, i) =>
        line.type === 'table' ? (
          <table key={i} className="table">
            <thead><tr>{line.columns.map((c, j) => <th key={j}>{c}</th>)}</tr></thead>
            <tbody>
              {line.rows.map((row, r) => <tr key={r}>{row.map((v, j) => <td key={j}>{v === null ? 'NULL' : String(v)}</td>)}</tr>)}
            </tbody>
          </table>
        ) : (
          <div key={i} className={line.type}>{line.text}</div>
        ),
      )}
      {asking !== null && <Ask question={asking} onAnswer={onAnswer} />}
    </div>
  );
}
