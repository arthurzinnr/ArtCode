import { useEffect, useRef, useState } from 'react';
import { demoReply } from '../assistant/demoReply.js';

const SHORTCUTS = ['Explicar código', 'Sugerir melhorias', 'Procurar erros'];

export default function Assistant() {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const end = useRef(null);

  useEffect(() => { if (messages.length) end.current.scrollIntoView({ block: 'nearest' }); }, [messages]);

  function send(text) {
    const question = text.trim();
    if (!question) return;
    setMessages((m) => [...m, { from: 'user', text: question }, { from: 'bot', text: demoReply(question) }]);
    setDraft('');
  }

  return (
    <div className="page chat">
      <header>
        <h1>AI Assistant</h1>
        <p className="muted">Modo demonstração: as respostas ainda não vêm de uma IA real.</p>
      </header>
      <div className="messages" aria-live="polite">
        {messages.map((m, i) => <div key={i} className={`message ${m.from}`}>{m.text}</div>)}
        <div ref={end} />
      </div>
      <div className="row">
        {SHORTCUTS.map((s) => <button key={s} onClick={() => send(s)}>{s}</button>)}
      </div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
        <input className="grow" aria-label="Sua pergunta" placeholder="Pergunte sobre programação" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className="primary" type="submit">Enviar</button>
      </form>
    </div>
  );
}
