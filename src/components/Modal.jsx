import React, { useState, useEffect } from 'react';

export function Modal({ isOpen, title, children, onClose, variant }) {
  const [render, setRender] = useState(isOpen);
  const [visible, setVisible] = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setRender(true);
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setVisible(false);
      const timer = setTimeout(() => setRender(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!render) return null;

  const isDanger = variant === 'danger';

  return (
    <div className={`modal-overlay ${visible ? 'visible' : ''}`}>
      <div className={`modal-content ${visible ? 'visible' : ''}`}>
        <div className={`modal-header ${isDanger ? 'modal-header-danger' : ''}`}>
          <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {isDanger && (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
            )}
            {title}
          </h3>
          <button className="modal-close" onClick={onClose} style={isDanger ? { color: 'rgba(255,255,255,0.8)' } : {}}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div className="modal-body">
          {children}
        </div>
      </div>
    </div>
  );
}

export function AlertModal({ isOpen, message, onClose }) {
  return (
    <Modal isOpen={isOpen} title="Alert" onClose={onClose} variant="danger">
      <p style={{ color: 'var(--text-primary)', marginBottom: 24, fontSize: 16 }}>{message}</p>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button 
          className="btn-primary btn-lg" 
          onClick={onClose}
          style={{ padding: '10px 32px', fontSize: 16, fontWeight: 700 }}
        >
          OK
        </button>
      </div>
    </Modal>
  );
}

export function PromptModal({ isOpen, title, description, fields, onSubmit, onClose }) {
  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {};
    fields.forEach(f => data[f.name] = formData.get(f.name));
    onSubmit(data);
  };

  return (
    <Modal isOpen={isOpen} title={title} onClose={onClose}>
      {description && (
        <div style={{ marginBottom: 20, padding: '12px 16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--color-warn)' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.6 }}>{description}</p>
        </div>
      )}
      <form onSubmit={handleSubmit}>
        {fields.map(f => (
          <div key={f.name} style={{ marginBottom: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>
              {f.icon}
              {f.label}
            </label>
            {f.type === 'textarea' ? (
              <textarea 
                name={f.name} 
                required={f.required}
                className="modal-input"
                style={{ resize: 'vertical', minHeight: 120, width: '100%', fontFamily: 'inherit', padding: '10px 12px', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)' }}
              />
            ) : (
              <input 
                name={f.name} 
                type={f.type || 'text'} 
                required={f.required}
                className="modal-input"
                autoComplete="off"
                style={{ width: '100%', padding: '10px 12px', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)' }}
              />
            )}
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary">Submit</button>
        </div>
      </form>
    </Modal>
  );
}
