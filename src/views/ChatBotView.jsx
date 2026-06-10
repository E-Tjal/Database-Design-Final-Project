import React, { useState, useRef, useEffect } from 'react';

export default function ChatBotView() {
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Welcome to CNC-AIAssist. I have run an active diagnostic map of your MySQL schema. Ask me anything regarding current operations or maintenance strategies.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const onSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const textPayload = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: textPayload }]);
    setLoading(true);

    try {
      const res = await fetch('http://127.0.0.1:5000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: textPayload })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'ai', text: data.reply }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', text: 'Error interacting with local model thread container.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="view" style={{ padding: 24, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 70px)' }}>
      <div className="section-header" style={{ marginBottom: 16 }}>
        <div>
          <div className="section-title">🤖 Local AI Diagnostic Assistant</div>
          <div className="section-subtitle">Query real-time database registers and receive engineering solutions instantly</div>
        </div>
      </div>

      {/* Message Output Window */}
      <div style={{ flex: 1, background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)', borderRadius: 6, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.map((m, idx) => (
          <div key={idx} style={{
            alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
            maxWidth: '80%',
            background: m.role === 'user' ? '#6366f1' : 'var(--bg-tertiary)',
            color: m.role === 'user' ? '#ffffff' : 'var(--text-primary)',
            padding: '12px 16px',
            borderRadius: m.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
            border: m.role === 'user' ? 'none' : '1px solid var(--border-subtle)',
            fontSize: 14,
            lineHeight: 1.5,
            whiteSpace: 'pre-wrap'
          }}>
            {m.text}
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: 'flex-start', background: 'var(--bg-tertiary)', padding: '12px 16px', borderRadius: 8, color: 'var(--text-muted)', fontSize: 13, fontStyle: 'italic' }}>
            CNC-AIAssist is analyzing your SQL schema records...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Chat Form Element */}
      <form onSubmit={onSend} style={{ display: 'flex', gap: 12, marginTop: 16 }}>
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask about system anomalies, machine updates, or troubleshooting tips (e.g., 'How can I fix CNC Mill Run 06?')..."
          style={{ flex: 1, padding: '14px 18px', borderRadius: 6, background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)', fontSize: 14 }}
          disabled={loading}
        />
        <button type="submit" style={{ padding: '0 28px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, cursor: 'pointer', opacity: loading ? 0.5 : 1 }} disabled={loading}>
          Send
        </button>
      </form>
    </div>
  );
}
