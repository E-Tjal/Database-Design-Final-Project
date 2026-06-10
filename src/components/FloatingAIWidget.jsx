import React, { useState, useRef, useEffect } from 'react';

export default function FloatingAIWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'ai', text: "Hey Engineer! I'm CNC-AIAssist. I have parsed your live MySQL configurations. Let me know if you need any machine troubleshooting tips or trend diagnostics." }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Draggable State Management Variables
  const [position, setPosition] = useState({ x: window.innerWidth - 420, y: window.innerHeight - 550 });
  const widgetRef = useRef(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // --- Core Dragging Logic Engine ---
  const handleMouseDown = (e) => {
    // Only drag if clicking the header bar element
    if (e.target.closest('.chat-header-drag-handle')) {
      e.preventDefault();
      const startX = e.clientX - position.x;
      const startY = e.clientY - position.y;

      const handleMouseMove = (moveEvent) => {
        const nextX = Math.max(10, Math.min(window.innerWidth - 390, moveEvent.clientX - startX));
        const nextY = Math.max(10, Math.min(window.innerHeight - 500, moveEvent.clientY - startY));
        setPosition({ x: nextX, y: nextY });
      };

      const handleMouseUp = () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const queryText = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: queryText }]);
    setLoading(true);

    try {
      const res = await fetch('http://127.0.0.1:5000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: queryText })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'ai', text: data.reply }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', text: 'Connection to local AI thread container dropped.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* ── 1. FLOATING ACTION ACTION BUTTON (Shown when closed) ── */}
      {!isOpen && (
        <button 
          onClick={() => setIsOpen(true)}
          style={{
            position: 'fixed', bottom: 24, right: 24, width: 56, height: 56,
            borderRadius: '50%', background: '#6366f1', border: 'none',
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
            transition: 'transform 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.08)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        </button>
      )}

      {/* ── 2. DRAGGABLE CHAT CONTAINER PANEL ── */}
      {isOpen && (
        <div 
          ref={widgetRef}
          style={{
            position: 'fixed', left: position.x, top: position.y,
            width: 380, height: 480, background: 'var(--bg-secondary)',
            border: '1px solid var(--border-subtle)', borderRadius: 12,
            boxShadow: '0 12px 36px rgba(0,0,0,0.3)', display: 'flex',
            flexDirection: 'column', overflow: 'hidden', zIndex: 9999
          }}
        >
          {/* Header Bar - Handles Drag Actions */}
          <div 
            className="chat-header-drag-handle"
            onMouseDown={handleMouseDown}
            style={{
              padding: '12px 16px', background: 'var(--bg-tertiary)',
              borderBottom: '1px solid var(--border-subtle)', cursor: 'move',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              userSelect: 'none'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 8, height: 8, background: '#10b981', borderRadius: '50%' }} />
              <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>🤖 CNC-AIAssist (Live Local)</strong>
            </div>
            
            {/* Window Management Controls */}
            <button 
              onClick={() => setIsOpen(false)}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>

          {/* Interactive Message Window Track */}
          <div style={{ flex: 1, padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--bg-primary)' }}>
            {messages.map((m, idx) => (
              <div key={idx} style={{
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                background: m.role === 'user' ? '#6366f1' : 'var(--bg-secondary)',
                color: m.role === 'user' ? '#fff' : 'var(--text-primary)',
                padding: '8px 12px',
                borderRadius: m.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                fontSize: 13.5,
                lineHeight: 1.4,
                border: m.role === 'user' ? 'none' : '1px solid var(--border-subtle)',
                whiteSpace: 'pre-wrap'
              }}>
                {m.text}
              </div>
            ))}
            {loading && (
              <div style={{ alignSelf: 'flex-start', color: 'var(--text-muted)', fontSize: 12, fontStyle: 'italic' }}>
                AI is querying data matrices...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Text Input Terminal Box */}
          <form onSubmit={handleSendMessage} style={{ padding: 12, background: 'var(--bg-tertiary)', borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: 8 }}>
            <input 
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask me something about system health..."
              style={{ flex: 1, padding: '8px 12px', borderRadius: 6, background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)', fontSize: 13 }}
              disabled={loading}
            />
            <button 
              type="submit"
              style={{ padding: '0 14px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
              disabled={loading}
            >
              Send
            </button>
          </form>
        </div>
      )}
    </>
  );
}
