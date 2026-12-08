import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { fmtDate } from '../utils.js';

export default function ChatBox({ projectId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const boxRef = useRef(null);
  const timerRef = useRef(null);

  const load = async () => {
    try {
      const list = await api.getMessages(projectId, { limit: 200, offset: 0 });
      setMessages(list);
    } catch (e) { setError(e.message); }
  };

  useEffect(() => {
    load();
    timerRef.current = setInterval(load, 3000);
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line
  }, [projectId]);

  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true); setError('');
    try {
      const msg = await api.sendMessage(projectId, { text: text.trim() });
      setMessages((prev) => [...prev, msg]);
      setText('');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div>
      {error && <div className="alert error">{error}</div>}
      <div className="chat-box">
        <div className="chat-messages" ref={boxRef}>
          {messages.length === 0 && <div className="muted">Сообщений пока нет.</div>}
          {messages.map((m) => (
            <div key={m.id} className="chat-msg">
              <span className="author">{m.author_name}</span>
              <span className="time">{fmtDate(m.created_at)}</span>
              <div className="body">{m.text}</div>
            </div>
          ))}
        </div>
        <form className="chat-input" onSubmit={send}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Написать сообщение…" />
          <button type="submit" disabled={busy || !text.trim()}>Отправить</button>
        </form>
      </div>
    </div>
  );
}
