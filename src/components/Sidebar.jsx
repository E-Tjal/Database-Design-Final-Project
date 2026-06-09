import React, { useState } from 'react';
import { ANOMALY_THRESHOLD } from '../data/mockData';

export default function Sidebar({ activeView, setActiveView, machinesSummary, alertCount, isSidebarCollapsed, setIsSidebarCollapsed }) {
  const [isLiveStatusExpanded, setIsLiveStatusExpanded] = useState(false);
  const navItems = [
    {
      id: 'overview', icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
          <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
        </svg>
      ), label: 'Equipment Overview'
    },
    {
      id: 'alerts', icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ), label: 'Alerts Management', badge: alertCount
    },
    {
      id: 'analytics', icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      ), label: 'Anomaly Analytics'
    },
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

  const COLORS = [
    '#6366f1', // indigo
    '#ec4899', // pink
    '#14b8a6', // teal
    '#f59e0b', // amber
    '#8b5cf6', // purple
    '#10b981', // emerald
    '#f43f5e', // rose
    '#0ea5e9'  // sky
  ];
  const getMachineColor = (id) => COLORS[(id - 1) % COLORS.length];

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <button 
          className="sidebar-logo-icon"
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          style={{ cursor: 'pointer', color: 'var(--text-primary)', padding: 0 }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="9" y1="3" x2="9" y2="21"></line>
          </svg>
        </button>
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
            <span className="nav-item-text">{item.label}</span>
            {item.badge > 0 && (
              <span className="nav-badge">{item.badge}</span>
            )}
          </button>
        ))}

        <div className="nav-section-label" style={{ marginTop: 24 }}>Resources</div>
        {[
          {
            label: 'Model Config',
            icon: (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line>
                <line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line>
                <line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line>
                <line x1="17" y1="16" x2="23" y2="16"></line>
              </svg>
            )
          },
          {
            label: 'Data Export',
            icon: (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
            )
          },
          {
            label: 'Settings',
            icon: (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
            )
          }
        ].map(item => (
          <button
            key={item.label}
            className="nav-item"
            style={{ opacity: 0.6, cursor: 'not-allowed' }}
            disabled
          >
            <span className="nav-item-icon">
              {item.icon}
            </span>
            <span className="nav-item-text">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Machine quick-status footer */}
      <div className="sidebar-footer" style={{ flex: isLiveStatusExpanded ? 1 : 'none', marginTop: 'auto' }}>
        {machinesSummary && machinesSummary.length > 5 && (
          <button
            onClick={() => setIsLiveStatusExpanded(!isLiveStatusExpanded)}
            style={{
              width: '100%',
              padding: '6px',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              background: 'transparent',
              border: 'none',
              borderBottom: '1px solid var(--border-subtle)',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              transition: 'background 0.2s ease, color 0.2s ease',
              marginBottom: '12px',
              borderRadius: 'var(--radius-sm)'
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-tertiary)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }}
          >
            <svg
              width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              style={{ transform: isLiveStatusExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}
            >
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>
        )}

        <div className="nav-section-label" style={{ marginBottom: 8 }}>Live Status</div>

        <div className="sidebar-machine-status" style={{ flex: isLiveStatusExpanded ? 1 : 'none', overflowY: isLiveStatusExpanded ? 'auto' : 'hidden' }}>
          {(isLiveStatusExpanded ? machinesSummary : machinesSummary?.slice(0, 5))?.map(m => (
            <div key={m.id} className="machine-pill">
              <span
                className={`machine-pill-dot ${getStatusClass(m.status)}`}
                style={{ background: getMachineColor(m.id) }}
              />
              <span className="machine-pill-name" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.name || m.id}</span>
              <span
                className="machine-pill-score"
                style={{ color: getScoreColor(m.lastScore), marginLeft: 'auto' }}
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
