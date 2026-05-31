import React, { useState, useMemo } from 'react';
import { ALERTS, MACHINES, ANOMALY_THRESHOLD } from '../data/mockData';

const SEVERITY_ORDER = { High: 0, Medium: 1, Low: 2 };

function SeverityBadge({ severity }) {
  return (
    <span className={`severity-badge ${severity}`}>
      {severity === 'High' && '▲ '}
      {severity === 'Medium' && '● '}
      {severity === 'Low' && '▼ '}
      {severity}
    </span>
  );
}

function ScoreBar({ score }) {
  const color = score < 0.15
    ? 'var(--color-danger)'
    : score < ANOMALY_THRESHOLD
      ? 'var(--color-warn)'
      : 'var(--color-low)';

  return (
    <div className="score-bar-wrap">
      <span className="score-value" style={{ color }}>{score.toFixed(3)}</span>
      <div className="score-bar-track">
        <div
          className="score-bar-fill"
          style={{ width: `${score * 100}%`, background: color }}
        />
      </div>
    </div>
  );
}

export default function AlertsView() {
  const [machineFilter, setMachineFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [sortKey, setSortKey] = useState('ts');
  const [sortDir, setSortDir] = useState('desc');

  const filtered = useMemo(() => {
    let data = [...ALERTS];
    if (machineFilter !== 'ALL') data = data.filter(a => a.machineId === machineFilter);
    if (severityFilter !== 'ALL') data = data.filter(a => a.severity === severityFilter);

    data.sort((a, b) => {
      let av = a[sortKey], bv = b[sortKey];
      if (typeof av === 'string') av = av.toLowerCase(), bv = bv.toLowerCase();
      if (sortKey === 'severity') av = SEVERITY_ORDER[a.severity], bv = SEVERITY_ORDER[b.severity];
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return data;
  }, [machineFilter, severityFilter, sortKey, sortDir]);

  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const sortIcon = (key) => {
    if (sortKey !== key) return ' ⇅';
    return sortDir === 'asc' ? ' ↑' : ' ↓';
  };

  const highCount   = ALERTS.filter(a => a.severity === 'High').length;
  const medCount    = ALERTS.filter(a => a.severity === 'Medium').length;
  const lowCount    = ALERTS.filter(a => a.severity === 'Low').length;

  return (
    <div className="view" id="view-alerts">


      {/* ── Alert Summary KPIs ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'High Severity', count: highCount, cls: 'danger', icon: '▲' },
          { label: 'Medium Severity', count: medCount, cls: 'warn', icon: '●' },
          { label: 'Low Severity', count: lowCount, cls: 'low', icon: '▼' },
        ].map(({ label, count, cls, icon }) => (
          <div key={label} className="card card-sm" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 40, height: 40,
              background: `var(--color-${cls}-dim, var(--color-warn-dim))`,
              borderRadius: 'var(--radius-sm)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 20,
              color: cls === 'low' ? 'var(--color-low)' : cls === 'warn' ? 'var(--color-warn)' : 'var(--color-danger)',
            }}>
              {icon}
            </div>
            <div>
              <div style={{
                fontSize: 24, fontWeight: 800, lineHeight: 1,
                color: cls === 'low' ? 'var(--color-low)' : cls === 'warn' ? 'var(--color-warn)' : 'var(--color-danger)',
              }}>
                {count}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Toolbar ── */}
      <div className="table-toolbar">
        <label style={{ fontSize: 14, color: 'var(--text-muted)' }}>Machine:</label>
        <select
          id="filter-machine"
          className="filter-select"
          value={machineFilter}
          onChange={e => setMachineFilter(e.target.value)}
        >
          <option value="ALL">All Machines</option>
          {MACHINES.map(m => <option key={m.id} value={m.id}>{m.id}</option>)}
        </select>

        <label style={{ fontSize: 14, color: 'var(--text-muted)' }}>Severity:</label>
        <select
          id="filter-severity"
          className="filter-select"
          value={severityFilter}
          onChange={e => setSeverityFilter(e.target.value)}
        >
          <option value="ALL">All Severities</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <div className="table-count">
          Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {ALERTS.length} alerts
        </div>
      </div>

      {/* ── Table ── */}
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th id="th-id">Alert ID</th>
              <th id="th-datetime" onClick={() => handleSort('ts')}>
                Date / Time{sortIcon('ts')}
              </th>
              <th id="th-machine" onClick={() => handleSort('machineId')}>
                Machine{sortIcon('machineId')}
              </th>
              <th id="th-severity" onClick={() => handleSort('severity')}>
                Severity{sortIcon('severity')}
              </th>
              <th id="th-score" onClick={() => handleSort('anomalyScore')}>
                Anomaly Score{sortIcon('anomalyScore')}
              </th>
              <th id="th-vibration">Vibration (mm/s)</th>
              <th id="th-temp">Temp (°C)</th>
              <th id="th-spindle">Spindle (rpm)</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <div className="empty-state">
                    <div className="empty-state-icon">
                      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    </div>
                    <div className="empty-state-text">No alerts match the current filters.</div>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map(alert => (
                <tr key={alert.id} id={`row-${alert.id}`}>
                  <td>
                    <span style={{ fontFamily: 'monospace', fontSize: 14, color: 'var(--text-muted)' }}>
                      {alert.id}
                    </span>
                  </td>
                  <td>
                    <span style={{ color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                      {alert.datetime}
                    </span>
                  </td>
                  <td>
                    <span className="machine-tag">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/>
                      </svg>
                      {alert.machineId}
                    </span>
                  </td>
                  <td><SeverityBadge severity={alert.severity} /></td>
                  <td><ScoreBar score={alert.anomalyScore} /></td>
                  <td style={{ fontVariantNumeric: 'tabular-nums' }}>{alert.vibration}</td>
                  <td style={{ fontVariantNumeric: 'tabular-nums' }}>{alert.temperature}</td>
                  <td style={{ fontVariantNumeric: 'tabular-nums' }}>{alert.spindleSpeed.toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
