import React from 'react';
import { ANOMALY_THRESHOLD } from '../data/mockData';

export default function Sidebar({ activeView, setActiveView, machinesSummary, alertCount }) {
  const navItems = [
    { id: 'overview',  icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
        <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
      </svg>
    ), label: 'Equipment Overview' },
    { id: 'alerts', icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
        <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
      </svg>
    ), label: 'Alerts Management', badge: alertCount },
    { id: 'analytics', icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
    ), label: 'Anomaly Analytics' },
  ];

  const getStatusClass = (status) => {
    if (status === 'Warning') return 'warning';
    return 'active';
  };

  const getScoreColor = (score) => {
    if (score < 0.15) return 'var(--color-danger)';
    if (score < ANOMALY_THRESHOLD) return 'var(--color-warn)';
    return 'var(--color-active)';
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3"></circle>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
          </svg>
        </div>
        <div className="sidebar-logo-text">
          <span className="app-name">CNC Monitor</span>
          <span className="app-subtitle">Predictive Maintenance</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>
        {navItems.map(item => (
          <button
            key={item.id}
            id={`nav-${item.id}`}
            className={`nav-item ${activeView === item.id ? 'active' : ''}`}
            onClick={() => setActiveView(item.id)}
          >
            <span className="nav-item-icon">{item.icon}</span>
            {item.label}
            {item.badge > 0 && (
              <span className="nav-badge">{item.badge}</span>
            )}
          </button>
        ))}

        <div className="nav-section-label" style={{ marginTop: 24 }}>Resources</div>
        {['Model Config', 'Data Export', 'Settings'].map(label => (
          <button
            key={label}
            className="nav-item"
            style={{ opacity: 0.6, cursor: 'not-allowed' }}
            disabled
          >
            <span className="nav-item-icon">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4"/>
              </svg>
            </span>
            {label}
          </button>
        ))}
      </nav>

      {/* Machine quick-status footer */}
      <div className="sidebar-footer">
        <div className="nav-section-label" style={{ marginBottom: 8 }}>Live Status</div>
        <div className="sidebar-machine-status">
          {machinesSummary?.map(m => (
            <div key={m.id} className="machine-pill">
              <span
                className={`machine-pill-dot ${getStatusClass(m.status)}`}
              />
              <span className="machine-pill-name">{m.id}</span>
              <span
                className="machine-pill-score"
                style={{ color: getScoreColor(m.lastScore) }}
              >
                {m.lastScore.toFixed(3)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
