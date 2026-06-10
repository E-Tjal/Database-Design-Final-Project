import React, { useState, useEffect } from 'react';
import { ANOMALY_THRESHOLD } from '../data/mockData';
import MachineCard from '../components/MachineCard';

export default function OverviewView() {
  const [machines, setMachines] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [machinesRes, alertsRes] = await Promise.all([
          fetch('http://127.0.0.1:5000/api/equipment/summary'),
          fetch('http://127.0.0.1:5000/api/alerts')
        ]);
        
        if (machinesRes.ok) setMachines(await machinesRes.json());
        if (alertsRes.ok) setAlerts(await alertsRes.json());
      } catch (err) {
        console.error("Failed to fetch dashboard data", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000); // Live poll sync loop
    return () => clearInterval(interval);
  }, []);

  if (loading && machines.length === 0) {
    return <div style={{ padding: 40, color: 'var(--text-muted)' }}>Connecting to database...</div>;
  }

  // ── 1. LIVE ALERT & SEVERITY COUNTERS ──
  // Based on your DDL: resolved values use TINYINT (0 or 1). severity string stores 'high', 'medium', or 'low'
  const activeAlerts = alerts.filter(a => !a.resolved);
  const totalAlerts = activeAlerts.length;
  
  const highAlerts = activeAlerts.filter(a => a.severity?.toLowerCase() === 'high').length;
  const medAlerts = activeAlerts.filter(a => a.severity?.toLowerCase() === 'medium').length;

  // ── 2. LIVE MACHINE ACTIVE COUNTER ──
  // Matches the lowercase 'active' string seeded from your SQL DDL file safely
  const activeCount = machines.filter(m => m.status?.toLowerCase() === 'active').length;

  // ── 3. HEALTH INDEX SCALING MATRIX ──
  // Checks both potential naming schemes (`lastScore` or `anomaly_score`) coming from your Flask aggregate JSON
  const avgScore = machines.length 
    ? machines.reduce((acc, m) => {
        const score = parseFloat(m.lastScore) ?? parseFloat(m.anomaly_score) ?? 0;
        return acc + (isNaN(score) ? 0 : score);
      }, 0) / machines.length 
    : 0;

  // Dynamically maps out the percentage bar accurately
  const healthPct = machines.length 
    ? Math.min(100, Math.max(0, Math.round(avgScore <= 1 ? avgScore * 100 : avgScore)))
    : 100;

  return (
    <div className="view" id="view-overview">
      {/* ── Summary KPI strip ── */}
      <div className="summary-grid">
        <div className="summary-widget">
          <div className="summary-widget-icon info">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-info)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8m-4-4v4" />
            </svg>
          </div>
          <div className="summary-widget-body">
            <div className="summary-widget-value">{machines.length}</div>
            <div className="summary-widget-label">Machines Monitored</div>
          </div>
        </div>
        
        <div className="summary-widget">
          <div className="summary-widget-icon success">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-active)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <div className="summary-widget-body">
            <div className="summary-widget-value" style={{ color: 'var(--color-active)' }}>
              {activeCount}
            </div>
            <div className="summary-widget-label">Active &amp; Normal</div>
          </div>
        </div>

        <div className="summary-widget">
          <div className="summary-widget-icon warn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-warn)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <div className="summary-widget-body">
            <div className="summary-widget-value" style={{ color: 'var(--color-warn)' }}>
              {totalAlerts}
            </div>
            <div className="summary-widget-label">Total Anomalies</div>
          </div>
        </div>

        <div className="summary-widget">
          <div className="summary-widget-icon danger">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <div className="summary-widget-body">
            <div className="summary-widget-value" style={{ color: 'var(--color-danger)' }}>
              {highAlerts}
            </div>
            <div className="summary-widget-label">High Severity</div>
          </div>
        </div>
      </div>

      {/* ── System Health Bar ── */}
      <div className="health-card">
        <div className="health-card-header">
          <span className="health-card-title">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }}>
              <polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            System Health Index
          </span>
          <span className="health-score">{healthPct}%</span>
        </div>
        <div className="health-bar-track">
          <div
            className="health-bar-fill"
            style={{
              width: `${healthPct}%`,
              background: healthPct > 70
                ? 'var(--color-active)'
                : healthPct > 45
                  ? 'var(--color-warn)'
                  : 'var(--color-danger)',
            }}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 13, color: 'var(--text-muted)' }}>
          <span>Critical (0%)</span>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Avg Score: {avgScore.toFixed(3)}
            &nbsp;·&nbsp;Threshold: {ANOMALY_THRESHOLD || 0.35}
            &nbsp;·&nbsp;{medAlerts} Medium Alerts
          </span>
          <span>Optimal (100%)</span>
        </div>
      </div>

      {/* ── Machine Cards Grid ── */}
      <div className="section-header">
        <div>
          <div className="section-title">Machine Status</div>
          <div className="section-subtitle">Real-time sensor readings and anomaly scores for all monitored CNC units</div>
        </div>
      </div>

      <div className="grid-3">
        {machines.map(m => (
          <MachineCard key={m.equipment_id || m.id} machine={m} />
        ))}
      </div>
    </div>
  );
}
