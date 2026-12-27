export default function Output({ lines }) {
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
    </div>
  );
}
