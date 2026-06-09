import React from 'react';
import { ANOMALY_THRESHOLD } from '../data/mockData';

export function StatusBadge({ status }) {
  const cls = status === 'Warning' ? 'warning' : 'active';
  return (
    <span className={`status-badge ${cls}`}>
      <span style={{ fontSize: 10 }}>●</span>
      {status}
    </span>
  );
}

export default function MachineCard({ machine }) {
  const r = machine.lastReading;
  const statusClass = machine.status === 'Warning' ? 'status-warning' : 'status-active';

  const scoreColor = machine.lastScore < 0.15
    ? 'var(--color-danger)'
    : machine.lastScore < ANOMALY_THRESHOLD
      ? 'var(--color-warn)'
      : 'var(--color-active)';

  return (
    <div className={`machine-card ${statusClass}`} id={`machine-card-${machine.id}`}>
      <div className="machine-card-header">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div className="machine-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-muted)' }}>
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <path d="M8 21h8m-4-4v4" />
            </svg>
          </div>
          <div>
            <div className="machine-name">{machine.name}</div>
            <div className="machine-model">{machine.model}</div>
            <div className="machine-location" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-muted)' }}>
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
              </svg> {machine.location}
            </div>
          </div>
        </div>
        <StatusBadge status={machine.status} />
      </div>

      {/* Anomaly Score */}
      <div style={{
        background: 'var(--bg-tertiary)',
        borderRadius: 'var(--radius-sm)',
        padding: '12px',
        marginBottom: 12,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
            Anomaly Score
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: scoreColor, lineHeight: 1, letterSpacing: '-0.03em' }}>
            {machine.lastScore.toFixed(3)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Threshold: {ANOMALY_THRESHOLD}
          </div>
        </div>
        {/* Radial-style progress bar */}
        <div style={{ position: 'relative', width: 144, height: 144 }}>
          <svg width="144" height="144" viewBox="0 0 144 144">
            <circle cx="72" cy="72" r="60" fill="none" stroke="var(--bg-base)" strokeWidth="12" />
            <circle
              cx="72" cy="72" r="60"
              fill="none"
              stroke={scoreColor}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 60}`}
              strokeDashoffset={`${2 * Math.PI * 60 * (1 - machine.lastScore)}`}
              transform="rotate(-90 72 72)"
              style={{ transition: 'stroke-dashoffset 1s ease, stroke 0.5s ease' }}
            />
          </svg>
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 32, fontWeight: 800, color: scoreColor,
          }}>
            {Math.round(machine.lastScore * 100)}%
          </div>
        </div>
      </div>

      {/* Sensor readings */}
      <div className="machine-metrics-grid">
        <div className="metric-mini">
          <div className="metric-mini-label">Vibration</div>
          <div className="metric-mini-value">
            {r.vibration} <span className="metric-mini-unit">mm/s</span>
          </div>
        </div>
        <div className="metric-mini">
          <div className="metric-mini-label">Temp</div>
          <div className="metric-mini-value">
            {r.temperature} <span className="metric-mini-unit">°C</span>
          </div>
        </div>
        <div className="metric-mini">
          <div className="metric-mini-label">Spindle</div>
          <div className="metric-mini-value">
            {r.spindleSpeed.toLocaleString()} <span className="metric-mini-unit">rpm</span>
          </div>
        </div>
      </div>

      {/* Alert chips */}
      <div className="alert-counts">
        <div className="alert-count-chip high">
          ▲ {machine.highAlerts} High
        </div>
        <div className="alert-count-chip medium">
          ● {machine.medAlerts} Med
        </div>
        <div className="alert-count-chip low">
          ▼ {machine.lowAlerts} Low
        </div>
        <div style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--text-muted)', alignSelf: 'center' }}>
          {machine.alertCount} total
        </div>
      </div>
    </div>
  );
}
