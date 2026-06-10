import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Brush,
} from 'recharts';
import { ANOMALY_THRESHOLD } from '../data/mockData';
import { AlertModal } from '../components/Modal';
import MachineCard from '../components/MachineCard';

/* ─────────────────── constants ─────────────────── */
const COLORS = [
  '#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316',
  '#3b82f6', '#84cc16', '#a855f7', '#f43f5e', '#0ea5e9', '#eab308', '#d946ef', '#06b6d4',
  '#22c55e', '#f0abfc'
];

const getMachineColor = (mid) => {
  const index = parseInt(mid, 10);
  if (isNaN(index)) return COLORS[0];
  return COLORS[(index - 1) % COLORS.length];
};

const DATA_FIELDS = [
  { key: 'score',        label: 'Anomaly Score', unit: '',    color: '#6366f1', dash: '0',        strokeW: 2.5, dashLabel: 'Solid' },
  { key: 'vibration',    label: 'Vibration',     unit: 'mm/s', color: '#f59e0b', dash: '6 3',      strokeW: 2,   dashLabel: 'Dashed' },
  { key: 'temperature',  label: 'Temperature',   unit: '°C',   color: '#ef4444', dash: '2 4',      strokeW: 2,   dashLabel: 'Dotted' },
  { key: 'spindleSpeed', label: 'Spindle Speed', unit: 'rpm',  color: '#10b981', dash: '10 3 2 3', strokeW: 2,   dashLabel: 'Dash-dot' },
];

/* ─────────────────── SVG icons ─────────────────── */
const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
);
const XIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const ChipIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/>
    <line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/>
    <line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/>
    <line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/>
    <line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>
  </svg>
);

/* ─────────────────── Shared data adapter ─────────────────── */
function buildChartData(selectedMachines, fields, timeSeries) {
  if (!selectedMachines || selectedMachines.length === 0) return [];
  
  const targetKey = String(selectedMachines[0]);
  if (!timeSeries || !timeSeries[targetKey]) return [];
  
  const len = timeSeries[targetKey].length;
  return Array.from({ length: len }, (_, i) => {
    const base = timeSeries[targetKey][i];
    if (!base) return null;
    const row = { time: base.time, date: base.date };
    
    selectedMachines.forEach(mid => {
      const ts = timeSeries[String(mid)];
      if (ts && ts[i]) {
        fields.forEach(fk => {
          row[`${mid}__${fk}`] = ts[i][fk];
        });
        row[`${mid}__rawScore`] = ts[i].score;
      }
    });
    return row;
  }).filter(Boolean);
}

/* ─────────────────── Machine Search Panel ─────────────────── */
function MachineSearchPanel({ machines, selectedMachines, onToggle, onClear }) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [listHeight, setListHeight] = useState(240);

  const handleDragStart = (e) => {
    e.preventDefault();
    const startY = e.clientY;
    const startHeight = listHeight;

    const handleMouseMove = (moveEvent) => {
      const newHeight = startHeight + (moveEvent.clientY - startY);
      setListHeight(Math.max(120, Math.min(800, newHeight)));
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return machines;
    return machines.filter(m =>
      m.id.toString().toLowerCase().includes(q) ||
      (m.model && m.model.toLowerCase().includes(q)) ||
      (m.location && m.location.toLowerCase().includes(q))
    );
  }, [query, machines]);

  return (
    <div className="machine-search-panel">
      <div className="msp-header">
        <div>
          <div className="msp-title"><ChipIcon /> Machine Selection</div>
          <div className="msp-subtitle">Search and select machines to display on the chart</div>
        </div>
      </div>

      <div className={`msp-search-wrap ${focused ? 'focused' : ''}`}>
        <span className="msp-search-icon"><SearchIcon /></span>
        <input
          className="msp-search-input"
          type="text"
          placeholder="Search by Machine ID, model, or location…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoComplete="off"
        />
        {query && (
          <button className="msp-clear-btn" onClick={() => setQuery('')}><XIcon /></button>
        )}
      </div>

      <div className="msp-results" style={{ height: listHeight }}>
        {filtered.length === 0 ? (
          <div className="msp-no-results"><span>No machines match "<strong>{query}</strong>"</span></div>
        ) : (
          filtered.map(m => {
            const isSelected = selectedMachines.includes(m.id);
            const color = getMachineColor(m.id);
            return (
              <button
                key={m.id}
                className={`msp-result-item ${isSelected ? 'selected' : ''}`}
                onClick={() => onToggle(m.id)}
                style={{ '--machine-color': color }}
              >
                <span className="msp-result-check">
                  {isSelected ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  ) : <span className="msp-empty-check" />}
                </span>
                <span className="msp-result-dot" style={{ background: color }} />
                <div className="msp-result-info">
                  <span className="msp-result-id">{m.name || `Machine ${m.id}`}</span>
                  <span className="msp-result-meta">{m.model} · {m.location}</span>
                </div>
                <span className={`msp-result-badge ${isSelected ? 'on' : 'off'}`}>{isSelected ? 'On' : 'Off'}</span>
              </button>
            );
          })
        )}
      </div>

      <div onMouseDown={handleDragStart} style={{ height: 12, background: 'var(--bg-tertiary)', cursor: 'ns-resize', display: 'flex', justifyContent: 'center', alignItems: 'center', borderTop: '1px solid var(--border-subtle)' }}>
        <div style={{ width: 30, height: 3, borderTop: '1px solid var(--text-muted)', borderBottom: '1px solid var(--text-muted)', opacity: 0.4 }} />
      </div>

      <div className="msp-footer">
        <div className="msp-selected-tags">
          {selectedMachines.length === 0 ? <span className="msp-no-sel">No machines selected</span> : (
            selectedMachines.map(id => {
              const m = machines.find(mac => mac.id === id);
              return (
                <span key={id} className="msp-tag" style={{ '--tag-color': getMachineColor(id) }}>
                  <span className="msp-tag-dot" style={{ background: getMachineColor(id) }} />
                  {m ? m.name : id}
                  <button className="msp-tag-remove" onClick={() => onToggle(id)}><XIcon /></button>
                </span>
              );
            })
          )}
        </div>
        {selectedMachines.length > 0 && <button className="msp-clear-all" onClick={onClear}>Clear all</button>}
      </div>
    </div>
  );
}

/* ─────────────────── Anomaly Score Chart ─────────────────── */
function AnomalyChart({ selectedMachines, chartData, timeSeries, machines }) {
  const getMachineName = (mid) => {
    const m = machines?.find(mac => mac.id == mid);
    return m ? m.name : mid;
  };

  const allScores = selectedMachines.flatMap(mid => (timeSeries[String(mid)] || []).map(p => p.score));
  const anomalyCount = selectedMachines.reduce((acc, mid) => acc + (timeSeries[String(mid)] || []).filter(p => p.score < ANOMALY_THRESHOLD).length, 0);
  const avg = allScores.length ? (allScores.reduce((a, v) => a + v, 0) / allScores.length).toFixed(3) : 0;
  const minS = allScores.length ? Math.min(...allScores).toFixed(3) : 0;
  const maxS = allScores.length ? Math.max(...allScores).toFixed(3) : 0;

  const field = DATA_FIELDS.find(f => f.key === 'score');

  return (
    <div className="chart-container">
      <div className="chart-header" style={{ marginBottom: 16 }}>
        <div>
          <div className="chart-title" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            Anomaly Score
            {selectedMachines.map(mid => (
              <div key={mid} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', border: '1px solid currentColor', borderRadius: 4, color: getMachineColor(mid), fontSize: 13, fontWeight: 500 }}>
                {getMachineName(mid)}
              </div>
            ))}
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart syncId="cncTimeline" data={chartData}>
          <defs>
            {selectedMachines.map(mid => (
              <linearGradient key={`ag-${mid}`} id={`ag-${mid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={getMachineColor(mid)} stopOpacity={0.22} />
                <stop offset="95%" stopColor={getMachineColor(mid)} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="4 4" stroke="var(--border-subtle)" />
          <XAxis dataKey="time" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
          <YAxis domain={[0, 1]} tick={{ fill: 'var(--text-muted)', fontSize: 13 }} />
          <Tooltip contentStyle={{ background: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }} />
          <ReferenceLine y={ANOMALY_THRESHOLD} stroke="var(--color-danger)" strokeDasharray="6 3" />
          
          <Brush 
            dataKey="time" 
            height={25} 
            stroke="#6366f1" 
            fill="var(--bg-secondary)"
            tickFormatter={(t) => t}
            startIndex={0}
          />

          {selectedMachines.map(mid => (
            <Area
              key={`score-${mid}`}
              type="monotone"
              dataKey={`${mid}__rawScore`}
              stroke={getMachineColor(mid)}
              strokeWidth={field.strokeW}
              fill={`url(#ag-${mid})`}
              dot={false}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>

      <div className="stats-row" style={{ marginTop: 16 }}>
        {[
          { label: 'Anomalies Detected', value: anomalyCount, color: 'var(--color-danger)' },
          { label: 'Average Score', value: avg, color: 'var(--text-primary)' },
          { label: 'Min Score', value: minS, color: 'var(--color-danger)' },
          { label: 'Max Score', value: maxS, color: 'var(--color-active)' },
        ].map(({ label, value, color }) => (
          <div key={label} className="stat-item">
            <div className="stat-item-value" style={{ color }}>{value}</div>
            <div className="stat-item-label">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────── Separated Sensor Charts ─────────────────── */
function SeparatedSensorCharts({ selectedMachines, activeFields, toggleField, chartData, timeSeries, machines }) {
  const allSensorFields = useMemo(() => DATA_FIELDS.filter(f => f.key !== 'score'), []);
  const sensorFields = useMemo(() => allSensorFields.filter(f => activeFields.includes(f.key)), [activeFields, allSensorFields]);

  return (
    <>
      <div className="chart-container" style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'center' }}>
          {allSensorFields.map(field => {
            const on = activeFields.includes(field.key);
            return (
              <button
                key={field.key}
                onClick={() => toggleField(field.key)}
                style={{ flex: 1, padding: '10px', border: `1px solid ${field.color}`, background: on ? 'var(--bg-secondary)' : 'transparent', borderRadius: 4, cursor: 'pointer', color: on ? 'var(--text-primary)' : 'var(--text-muted)' }}
              >
                {field.label}
              </button>
            );
          })}
        </div>
      </div>

      {sensorFields.map(field => {
        const allValues = selectedMachines.flatMap(mid => (timeSeries[String(mid)] || []).map(p => p[field.key]));
        const avg = allValues.length ? (allValues.reduce((a, v) => a + v, 0) / allValues.length).toFixed(2) : 'N/A';
        const minV = allValues.length ? Math.min(...allValues).toFixed(2) : 'N/A';
        const maxV = allValues.length ? Math.max(...allValues).toFixed(2) : 'N/A';

        return (
          <div key={field.key} className="chart-container">
            <div className="chart-header" style={{ marginBottom: 16 }}>
              <div className="chart-title">{field.label} Matrix</div>
            </div>

            <ResponsiveContainer width="100%" height={250}>
              <ComposedChart syncId="cncTimeline" data={chartData}>
                <CartesianGrid strokeDasharray="4 4" stroke="var(--border-subtle)" />
                <XAxis dataKey="time" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                <YAxis domain={['auto', 'auto']} tick={{ fill: field.color, fontSize: 13 }} />
                <Tooltip contentStyle={{ background: 'var(--bg-primary)' }} />
                
                {selectedMachines.map(mid => (
                  <Line
                    key={`${mid}__${field.key}`}
                    type="monotone"
                    dataKey={`${String(mid)}__${field.key}`}
                    stroke={getMachineColor(mid)}
                    strokeWidth={field.strokeW}
                    strokeDasharray={field.dash === '0' ? undefined : field.dash}
                    fill="transparent"
                    dot={false}
                    activeDot={{ r: 3.5, fill: getMachineColor(mid), strokeWidth: 2, stroke: 'var(--bg-primary)' }}
                    isAnimationActive={true}
                    animationDuration={700}
                  />
                ))}
              </ComposedChart>
            </ResponsiveContainer>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr repeat(3, 120px)', alignItems: 'center', background: 'var(--bg-tertiary)', padding: '10px 16px', marginTop: 16, borderRadius: 4 }}>
              <div style={{ fontWeight: 600 }}>{field.label} Statistics</div>
              {[{ label: 'Avg', value: avg }, { label: 'Min', value: minV }, { label: 'Max', value: maxV }].map(({ label, value }) => (
                <div key={label}>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block' }}>{label}</span>
                  <span style={{ fontSize: 14, fontWeight: 700 }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

/* ─────────────────── Chart Orchestrator ─────────────────── */
function MultiMachineChart({ selectedMachines, activeFields, toggleField, timeSeries, machines }) {
  const sharedChartData = useMemo(() => {
    return buildChartData(selectedMachines, ['score', 'vibration', 'temperature', 'spindleSpeed'], timeSeries);
  }, [selectedMachines, timeSeries]);

  if (selectedMachines.length === 0) {
    return (
      <div className="chart-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 280 }}>
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: 16, fontWeight: 600 }}>No machines selected</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
      <AnomalyChart selectedMachines={selectedMachines} chartData={sharedChartData} timeSeries={timeSeries} machines={machines} />
      <SeparatedSensorCharts selectedMachines={selectedMachines} activeFields={activeFields} toggleField={toggleField} chartData={sharedChartData} timeSeries={timeSeries} machines={machines} />
    </div>
  );
}

/* ─────────────────── Main View ─────────────────── */
export default function AnalyticsView() {
  const [selectedMachines, setSelectedMachines] = useState([1]);
  const [activeFields, setActiveFields] = useState(['vibration', 'temperature', 'spindleSpeed']);
  const [machines, setMachines] = useState([]);
  const [timeSeries, setTimeSeries] = useState({});
  const [alertMessage, setAlertMessage] = useState(null);

  useEffect(() => {
    fetch('http://127.0.0.1:5000/api/equipment/summary')
      .then(res => res.json())
      .then(data => setMachines(data))
      .catch(console.error);
  }, []);

  useEffect(() => {
    selectedMachines.forEach(mid => {
      const stringKey = String(mid);
      if (!timeSeries[stringKey]) {
        fetch(`http://127.0.0.1:5000/api/dashboard/${mid}`)
          .then(res => res.json())
          .then(data => {
            const records = data.timelineRecords.map(r => ({
              time: new Date(r.recorded_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
              date: new Date(r.recorded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
              score: parseFloat(r.anomaly_score),
              vibration: parseFloat(r.vibration),
              temperature: parseFloat(r.temperature),
              spindleSpeed: parseFloat(r.spindle_speed)
            }));
            setTimeSeries(prev => ({ ...prev, [stringKey]: records }));
          })
          .catch(console.error);
      }
    });
  }, [selectedMachines, timeSeries]);

  const toggleMachine = (id) => {
    setSelectedMachines(prev => {
      if (prev.includes(id)) return prev.filter(m => m !== id);
      if (prev.length >= 3) {
        setAlertMessage("You can only select up to 3 machines at a time.");
        return prev;
      }
      return [...prev, id];
    });
  };

  const toggleField = (key) =>
    setActiveFields(prev => prev.includes(key) ? prev.filter(f => f !== key) : [...prev, key]);

  return (
    <div className="view" id="view-analytics">
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '15px', padding: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <MachineSearchPanel
            machines={machines}
            selectedMachines={selectedMachines}
            onToggle={toggleMachine}
            onClear={() => setSelectedMachines([])}
          />
          {selectedMachines.map(mid => {
             const machine = machines.find(m => m.id === mid);
             if (!machine) return null;
             return <MachineCard key={machine.id} machine={machine} />;
          })}
        </div>

        <div style={{ minWidth: 0 }}>
          <MultiMachineChart
            selectedMachines={selectedMachines}
            activeFields={activeFields}
            toggleField={toggleField}
            timeSeries={timeSeries}
            machines={machines}
          />
        </div>
      </div>

      <AlertModal 
        isOpen={!!alertMessage} 
        message={alertMessage} 
        onClose={() => setAlertMessage(null)} 
      />
    </div>
  );
}