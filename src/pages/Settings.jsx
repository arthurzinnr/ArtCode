import { LANGUAGES, capability } from '../utils/languages.js';

export default function Settings({ settings, setSettings }) {
  const set = (change) => setSettings((s) => ({ ...s, ...change }));
  return (
    <div className="page">
      <h1>Configurações</h1>
      <div className="options">
        <label>
          <span>Tema</span>
          <select value={settings.theme} onChange={(e) => set({ theme: e.target.value })}>
            <option value="dark">Escuro</option>
            <option value="light">Claro</option>
          </select>
        </label>
        <label>
          <span>Tamanho da fonte do editor</span>
          <select value={settings.fontSize} onChange={(e) => set({ fontSize: Number(e.target.value) })}>
            {[12, 14, 16, 18, 20].map((n) => <option key={n} value={n}>{n} px</option>)}
          </select>
        </label>
        <label>
          <span>Quebrar linhas longas</span>
          <input type="checkbox" checked={settings.wordWrap} onChange={(e) => set({ wordWrap: e.target.checked })} />
        </label>
        <label>
          <span>Mostrar minimapa</span>
          <input type="checkbox" checked={settings.minimap} onChange={(e) => set({ minimap: e.target.checked })} />
        </label>
      </div>

      <h2>Atalhos</h2>
      <p className="muted">Ctrl + Enter: executar · Ctrl + F: buscar · Ctrl + H: substituir · Ctrl + P: abrir arquivo · Ctrl + Shift + P: comandos · Ctrl + Shift + F: buscar em tudo · Ctrl + S: salvar na pasta · Shift + Alt + F: formatar · F1: todos os comandos</p>

      <h2>Linguagens</h2>
      <table className="table">
        <thead><tr><th>Linguagem</th><th>Extensões</th><th>Suporte</th></tr></thead>
        <tbody>
          {LANGUAGES.map((l) => (
            <tr key={l.id}>
              <td>{l.label}</td>
              <td>{l.ext.map((e) => '.' + e).join(' ')}</td>
              <td>{l.id === 'css' ? 'Aplicado na pré-visualização do HTML' : capability(l.run)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">Algumas linguagens precisam ser instaladas na aba Extensões. Projetos ficam neste navegador.</p>
    </div>
  );
}
