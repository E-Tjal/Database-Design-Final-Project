import React, { useState, useEffect, useMemo } from 'react';
import { AlertModal, PromptModal } from '../components/Modal';

const ANOMALY_THRESHOLD = 0.35;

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
  const [alerts, setAlerts] = useState([]);
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);

  const [machineFilter, setMachineFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [sortKey, setSortKey] = useState('triggered_at');
  const [sortDir, setSortDir] = useState('desc');
  
  const [alertConfig, setAlertConfig] = useState(null);
  const [resolvePrompt, setResolvePrompt] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [alertsRes, machinesRes] = await Promise.all([
          fetch('http://127.0.0.1:5000/api/alerts'),
          fetch('http://127.0.0.1:5000/api/equipment')
        ]);
        if (alertsRes.ok) {
          const data = await alertsRes.json();
          // Normalize severity to uppercase first letter for UI consistency
          const normalized = data.map(a => ({
            ...a,
            severity: a.severity ? (a.severity.charAt(0).toUpperCase() + a.severity.slice(1).toLowerCase()) : 'Low',
            datetime: a.triggered_at ? new Date(a.triggered_at).toLocaleString() : ''
          }));
          setAlerts(normalized);
        }
        if (machinesRes.ok) {
          setMachines(await machinesRes.json());
        }
      } catch (err) {
        console.error("Error fetching live database telemetry:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleResolve = (alert) => {
    setResolvePrompt(alert);
  };

  const handleResolveSubmit = async (data) => {
    const { technician, action_taken } = data;
    const { alert_id, equipment_id } = resolvePrompt;
    setResolvePrompt(null);

    try {
      const res = await fetch('http://127.0.0.1:5000/api/alerts/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alert_id, equipment_id, technician, action_taken })
      });
      if (res.ok) {
        setAlerts(alerts.map(a => a.alert_id === alert_id ? { ...a, resolved: 1 } : a));
      } else {
        setAlertConfig({ message: "Failed to resolve alert." });
      }
    } catch (err) {
      console.error(err);
      setAlertConfig({ message: "Error resolving alert." });
    }
  };

  const filtered = useMemo(() => {
    let data = [...alerts];
    if (machineFilter !== 'ALL') data = data.filter(a => a.equipment_id.toString() === machineFilter);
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
  }, [alerts, machineFilter, severityFilter, sortKey, sortDir]);

  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const sortIcon = (key) => {
    if (sortKey !== key) return ' ⇅';
    return sortDir === 'asc' ? ' ↑' : ' ↓';
  };

  const activeAlerts = alerts.filter(a => !a.resolved);
  const highCount   = activeAlerts.filter(a => a.severity?.toLowerCase() === 'high').length;
  const medCount    = activeAlerts.filter(a => a.severity?.toLowerCase() === 'medium').length;
  const lowCount    = activeAlerts.filter(a => a.severity?.toLowerCase() === 'low').length;

  if (loading) {
    return <div className="text-white p-6">Loading Live Database Telemetry...</div>;
  }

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
          {machines.map(m => <option key={m.equipment_id} value={m.equipment_id}>{m.name}</option>)}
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
          Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {alerts.length} alerts
        </div>
      </div>

      {/* ── Table ── */}
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th id="th-id">Alert ID</th>
              <th id="th-datetime" onClick={() => handleSort('triggered_at')}>
                Date / Time{sortIcon('triggered_at')}
              </th>
              <th id="th-machine" onClick={() => handleSort('machine_name')}>
                Machine{sortIcon('machine_name')}
              </th>
              <th id="th-severity" onClick={() => handleSort('severity')}>
                Severity{sortIcon('severity')}
              </th>
              <th id="th-message">Message</th>
              <th id="th-status" onClick={() => handleSort('resolved')}>
                Status{sortIcon('resolved')}
              </th>
              <th id="th-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7}>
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
                <tr key={alert.alert_id} id={`row-${alert.alert_id}`}>
                  <td>
                    <span style={{ fontFamily: 'monospace', fontSize: 14, color: 'var(--text-muted)' }}>
                      ALT-{alert.alert_id}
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
                      {alert.machine_name}
                    </span>
                  </td>
                  <td><SeverityBadge severity={alert.severity} /></td>
                  <td style={{ maxWidth: 300, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {alert.message}
                  </td>
                  <td>
                    <span className={`status-badge ${alert.resolved ? 'active' : 'warning'}`}>
                      {alert.resolved ? 'Resolved' : 'Active'}
                    </span>
                  </td>
                  <td>
                    {!alert.resolved && (
                      <button 
                        onClick={() => handleResolve(alert)}
                        style={{ padding: '6px 12px', background: 'var(--color-active)', color: '#000', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600 }}
                      >
                        Resolve
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <AlertModal 
        isOpen={!!alertConfig} 
        message={alertConfig?.message} 
        onClose={() => setAlertConfig(null)} 
      />
      <PromptModal
        isOpen={!!resolvePrompt}
        title={
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-warn)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-warn)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
            </svg>
            Resolve Alert
          </span>
        }
        description={resolvePrompt?.message}
        fields={[
          { 
            name: 'technician', 
            label: 'Technician Name', 
            required: true,
            icon: (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            )
          },
          { 
            name: 'action_taken', 
            label: 'Action Taken', 
            type: 'textarea', 
            required: true,
            icon: (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
            )
          }
        ]}
        onSubmit={handleResolveSubmit}
        onClose={() => setResolvePrompt(null)}
      />
    </div>
  );
}
