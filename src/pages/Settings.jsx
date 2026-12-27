export default function Settings({ settings, setSettings }) {
  const set = (change) => setSettings((s) => ({ ...s, ...change }));
  return (
    <div className="page">
      <h1>Settings</h1>
      <div className="options">
        <label>
          <span>Tema</span>
          <select value={settings.theme} onChange={(e) => set({ theme: e.target.value })}>
            <option value="light">Claro</option>
            <option value="dark">Escuro</option>
          </select>
        </label>
        <label>
          <span>Tamanho da fonte do editor</span>
          <select value={settings.fontSize} onChange={(e) => set({ fontSize: Number(e.target.value) })}>
            {[14, 16, 18].map((n) => <option key={n} value={n}>{n} px</option>)}
          </select>
        </label>
        <label>
          <span>Mostrar terminal no editor</span>
          <input type="checkbox" checked={settings.showTerminal} onChange={(e) => set({ showTerminal: e.target.checked })} />
        </label>
      </div>
      <p className="muted">Projetos e preferências ficam só neste navegador. Exporte em ZIP para ter uma cópia.</p>
    </div>
  );
}
