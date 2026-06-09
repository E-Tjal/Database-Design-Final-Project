import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  LineChart,
  Line,
  Area,
  AreaChart,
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
  // dash: strokeDasharray value — each field gets a unique line style
  { key: 'score',        label: 'Anomaly Score', unit: '',     color: '#6366f1', dash: '0',        strokeW: 2.5, dashLabel: 'Solid' },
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

/* ─────────────────── AnomalyDot ─────────────────── */
function AnomalyDot(props) {
  const { cx, cy, payload } = props;
  if (!payload || payload.score >= ANOMALY_THRESHOLD) return null;
  return (
    <circle cx={cx} cy={cy} r={5} fill="var(--color-danger)"
      stroke="var(--bg-primary)" strokeWidth={2}
      style={{ filter: 'drop-shadow(0 0 4px var(--color-danger))' }}
    />
  );
}

/* ─────────────────── Tooltip (single machine) ─────────────────── */
function SingleTooltip({ active, payload, activeFields }) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;
  const isAnomaly = d.score < ANOMALY_THRESHOLD;
  return (
    <div className="custom-tooltip">
      <div className="tooltip-label">{d.date} · {d.time}</div>
      {activeFields.map(fk => {
        const field = DATA_FIELDS.find(f => f.key === fk);
        if (!field) return null;
        return (
          <div key={fk} className="tooltip-row">
            <span className="tooltip-dot" style={{ background: field.color }} />
            <span style={{ color: 'var(--text-muted)' }}>{field.label}:</span>
            <span className="tooltip-value" style={{ color: fk === 'score' && isAnomaly ? 'var(--color-danger)' : field.color }}>
              {fk === 'spindleSpeed' ? Number(d[fk]).toLocaleString() : Number(d[fk]).toFixed(fk === 'spindleSpeed' ? 0 : 3)}{' '}{field.unit}
            </span>
            {fk === 'score' && isAnomaly && (
              <span style={{ fontSize: 12, color: 'var(--color-danger)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                  <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
                ANOMALY
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ─────────────────── Machine Search Panel ─────────────────── */
function MachineSearchPanel({ machines, selectedMachines, onToggle, onClear }) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);
  const [listHeight, setListHeight] = useState(240);
  const inputRef = useRef(null);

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
      m.model.toLowerCase().includes(q) ||
      m.location.toLowerCase().includes(q)
    );
  }, [query, machines]);

  const noResults = filtered.length === 0;

  return (
    <div className="machine-search-panel">
      {/* ── Header ── */}
      <div className="msp-header">
        <div>
          <div className="msp-title">
            <ChipIcon />
            Machine Selection
          </div>
          <div className="msp-subtitle">Search and select machines to display on the chart</div>
        </div>
      </div>

      {isExpanded && (
        <>
          {/* ── Search input ── */}
      <div className={`msp-search-wrap ${focused ? 'focused' : ''}`}>
        <span className="msp-search-icon"><SearchIcon /></span>
        <input
          ref={inputRef}
          id="machine-search-input"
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
          <button className="msp-clear-btn" onClick={() => { setQuery(''); inputRef.current?.focus(); }}>
            <XIcon />
          </button>
        )}
      </div>

      {/* ── Results list ── */}
      <div className="msp-results" style={{ height: listHeight }}>
        {noResults ? (
          <div className="msp-no-results">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <span>No machines match "<strong>{query}</strong>"</span>
          </div>
        ) : (
          filtered.map(m => {
            const isSelected = selectedMachines.includes(m.id);
            const color = getMachineColor(m.id);
            return (
              <button
                key={m.id}
                id={`machine-search-result-${m.id}`}
                className={`msp-result-item ${isSelected ? 'selected' : ''}`}
                onClick={() => onToggle(m.id)}
                style={{ '--machine-color': color }}
              >
                <span className="msp-result-check">
                  {isSelected ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  ) : (
                    <span className="msp-empty-check" />
                  )}
                </span>
                <span className="msp-result-dot" style={{ background: color }} />
                <div className="msp-result-info">
                  <span className="msp-result-id">{m.name}</span>
                  <span className="msp-result-meta">{m.model} · {m.location}</span>
                </div>
                <span className={`msp-result-badge ${isSelected ? 'on' : 'off'}`}>
                  {isSelected ? 'On' : 'Off'}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* ── Custom Drag Handle ── */}
      <div 
        onMouseDown={handleDragStart}
        style={{
          height: 16,
          background: 'var(--bg-tertiary)',
          cursor: 'ns-resize',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          borderTop: '1px solid var(--border-subtle)',
          borderBottom: '1px solid var(--border-subtle)'
        }}
      >
        <div style={{ width: 40, height: 4, borderTop: '1px solid var(--text-muted)', borderBottom: '1px solid var(--text-muted)', opacity: 0.5 }} />
      </div>

      {/* ── Footer: selected tags + clear all ── */}
      <div className="msp-footer">
        <div className="msp-selected-tags">
          {selectedMachines.length === 0 ? (
            <span className="msp-no-sel">No machines selected</span>
          ) : (
            selectedMachines.map(id => {
              const m = machines.find(mac => mac.id === id);
              const mName = m ? m.name : id;
              return (
                <span key={id} className="msp-tag" style={{ '--tag-color': getMachineColor(id) }}>
                  <span className="msp-tag-dot" style={{ background: getMachineColor(id) }} />
                  {mName}
                  <button className="msp-tag-remove" onClick={() => onToggle(id)} aria-label={`Remove ${id}`}>
                    <XIcon />
                  </button>
                </span>
              );
            })
          )}
        </div>
        {selectedMachines.length > 0 && (
          <button className="msp-clear-all" onClick={onClear}>Clear all</button>
        )}
      </div>
        </>
      )}

      {/* ── Extender Toggle Button ── */}
      <button 
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          width: '100%',
          padding: '6px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          background: 'transparent',
          border: 'none',
          borderTop: '1px solid var(--border-subtle)',
          cursor: 'pointer',
          color: 'var(--text-muted)',
          transition: 'background 0.2s ease, color 0.2s ease',
          borderBottomLeftRadius: 'var(--radius-sm)',
          borderBottomRightRadius: 'var(--radius-sm)',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-tertiary)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }}
      >
        <svg 
          width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>
    </div>
  );
}

/* DataFieldPanel removed */

/* ─────────────────── Shared chart utils ─────────────────── */
function buildChartData(selectedMachines, fields, timeSeries) {
  if (selectedMachines.length === 0 || !timeSeries[selectedMachines[0]]) return [];
  const len = timeSeries[selectedMachines[0]].length;
  return Array.from({ length: len }, (_, i) => {
    const base = timeSeries[selectedMachines[0]][i];
    if (!base) return null;
    const row = { time: base.time, date: base.date };
    selectedMachines.forEach(mid => {
      const ts = timeSeries[mid];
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


/* ─────────────────── Anomaly Score Chart ─────────────────── */
function AnomalyChart({ selectedMachines, chartData, timeSeries, machines }) {
  const isZoomed = chartData?.length < 100;

  const getMachineName = (mid) => {
    const m = machines?.find(mac => mac.id == mid);
    return m ? m.name : mid;
  };

  const allScores = selectedMachines.flatMap(mid =>
    (timeSeries[mid] || []).map(p => p.score)
  );
  const anomalyCount = selectedMachines.reduce((acc, mid) =>
    acc + (timeSeries[mid] || []).filter(p => p.score < ANOMALY_THRESHOLD).length, 0
  );
  const avg = allScores.length ? (allScores.reduce((a, v) => a + v, 0) / allScores.length).toFixed(3) : 0;
  const minS = allScores.length ? Math.min(...allScores).toFixed(3) : 0;
  const maxS = allScores.length ? Math.max(...allScores).toFixed(3) : 0;

  const field = DATA_FIELDS.find(f => f.key === 'score');

  return (
    <div className="chart-container">
      {/* Header */}
      <div className="chart-header" style={{ marginBottom: 16 }}>
        <div>
          <div className="chart-title" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            Anomaly Score
            {selectedMachines.map(mid => {
              const color = getMachineColor(mid);
              const name = getMachineName(mid);
              return (
                <div key={mid} style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '4px 10px', border: '1px solid currentColor', borderRadius: 4,
                  color: color, fontSize: 13, fontWeight: 500, letterSpacing: '0.02em',
                  textTransform: 'none'
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="3"></circle><line x1="12" y1="5" x2="12" y2="2"></line><line x1="12" y1="22" x2="12" y2="19"></line><line x1="5" y1="12" x2="2" y2="12"></line><line x1="22" y1="12" x2="19" y2="12"></line><line x1="7.05" y1="16.95" x2="4.93" y2="19.07"></line><line x1="19.07" y1="4.93" x2="16.95" y2="7.05"></line><line x1="7.05" y1="7.05" x2="4.93" y2="4.93"></line><line x1="19.07" y1="19.07" x2="16.95" y2="16.95"></line>
                  </svg>
                  {name}
                </div>
              );
            })}
          </div>
          <div className="chart-subtitle" style={{ marginTop: 6 }}>
            Isolation Forest output · red dots = below threshold ({ANOMALY_THRESHOLD}) · last 24 h
          </div>
        </div>

        {/* Legend */}
        <div className="chart-legend" style={{ flexWrap: 'wrap', gap: '8px 16px' }}>
          {selectedMachines.map(mid => {
            const color = selectedMachines.length === 1 ? field.color : getMachineColor(mid);
            return (
              <div key={mid} className="legend-item">
                <svg width="28" height="10" style={{ flexShrink: 0 }}>
                  <line x1="0" y1="5" x2="28" y2="5" stroke={color} strokeWidth={field.strokeW} strokeLinecap="round" />
                </svg>
                <span style={{ fontSize: 13 }}>{selectedMachines.length > 1 ? getMachineName(mid) : 'Score'}</span>
              </div>
            );
          })}
          <div className="legend-item">
            <svg width="28" height="10" style={{ flexShrink: 0 }}>
              <line x1="0" y1="5" x2="28" y2="5" stroke="var(--color-danger)" strokeWidth="1.5" strokeDasharray="6 3" strokeLinecap="round" />
            </svg>
            <span style={{ fontSize: 13 }}>Threshold</span>
          </div>
          <div className="legend-item">
            <svg width="10" height="10" style={{ flexShrink: 0 }}>
              <circle cx="5" cy="5" r="4" fill="var(--color-danger)" />
            </svg>
            <span style={{ fontSize: 13 }}>Anomaly</span>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart syncId="machine-analytics-sync" data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <defs>
            {selectedMachines.map(mid => {
              const color = selectedMachines.length === 1 ? field.color : getMachineColor(mid);
              return (
                <linearGradient key={`ag-${mid}`} id={`ag-${mid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={color} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              );
            })}
            <linearGradient id="danger-zone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"  stopColor="var(--color-danger)" stopOpacity={0.12} />
              <stop offset="100%" stopColor="var(--color-danger)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray={isZoomed ? "2 2" : "4 4"} stroke="var(--border-subtle)" />
          <XAxis dataKey="time" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={isZoomed ? 15 : 40} />
          <YAxis tickCount={isZoomed ? 8 : 5} tick={{ fill: 'var(--text-muted)', fontSize: 13 }} axisLine={false} tickLine={false} tickFormatter={v => v.toFixed(1)} width={48} />
          <Tooltip
            isAnimationActive={false}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0]?.payload;
              return (
                <div className="custom-tooltip">
                  <div className="tooltip-label">{d.date} · {d.time}</div>
                  {payload.map((entry, i) => {
                    if (typeof entry.dataKey !== 'string') return null;
                    const [mid] = entry.dataKey.split('__');
                    const isAnomaly = entry.value < ANOMALY_THRESHOLD;
                    return (
                      <div key={i} className="tooltip-row">
                        <span className="tooltip-dot" style={{ background: entry.color }} />
                        {selectedMachines.length > 1 && <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{getMachineName(mid)}:</span>}
                        <span className="tooltip-value" style={{ color: isAnomaly ? 'var(--color-danger)' : entry.color }}>
                          {Number(entry.value).toFixed(3)}
                        </span>
                        {isAnomaly && <span style={{ fontSize: 12, color: 'var(--color-danger)', fontWeight: 700 }}>ANOMALY</span>}
                      </div>
                    );
                  })}
                </div>
              );
            }}
          />
          <ReferenceLine
            y={ANOMALY_THRESHOLD}
            stroke="var(--color-danger)"
            strokeDasharray="6 3"
            strokeWidth={1.5}
            label={{ value: `Threshold ${ANOMALY_THRESHOLD}`, position: 'insideTopRight', fill: 'var(--color-danger)', fontSize: 13, fontWeight: 600 }}
          />
          {/* Danger zone fill */}
          <Area
            type="monotone"
            dataKey={d => Math.min(d[`${selectedMachines[0]}__score`] ?? 1, ANOMALY_THRESHOLD)}
            fill="url(#danger-zone)"
            stroke="none"
            isAnimationActive={false}
          />
          {selectedMachines.map(mid => {
            const color = selectedMachines.length === 1 ? field.color : getMachineColor(mid);
            const dataKey = `${mid}__score`;
            return (
              <Area
                key={dataKey}
                type="monotone"
                dataKey={dataKey}
                stroke={color}
                strokeWidth={field.strokeW}
                fill={`url(#ag-${mid})`}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (!payload || payload[`${mid}__rawScore`] >= ANOMALY_THRESHOLD) return null;
                  return <circle key={`d-${cx}-${cy}`} cx={cx} cy={cy} r={4} fill="var(--color-danger)" stroke="var(--bg-primary)" strokeWidth={2} style={{ filter: 'drop-shadow(0 0 4px var(--color-danger))' }} />;
                }}
                activeDot={{ r: 4, fill: color, strokeWidth: 2, stroke: 'var(--bg-primary)' }}
                isAnimationActive={true}
                animationDuration={700}
              />
            );
          })}
        </ComposedChart>
      </ResponsiveContainer>

      {/* Stats strip */}
      <div className="stats-row" style={{ marginTop: 16 }}>
        {[
          { label: 'Anomalies Detected', value: anomalyCount, color: anomalyCount > 0 ? 'var(--color-warn)' : 'var(--color-active)' },
          { label: 'Average Score',      value: avg,          color: 'var(--text-primary)' },
          { label: 'Min Score (Worst)',   value: minS,         color: 'var(--color-danger)' },
          { label: 'Max Score (Best)',    value: maxS,         color: 'var(--color-active)' },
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

/* ─────────────────── Single Sensor Chart ─────────────────── */
/* ─────────────────── Separated Sensor Charts ─────────────────── */
function SeparatedSensorCharts({ selectedMachines, activeFields, toggleField, chartData, timeSeries, machines }) {
  const getMachineName = (mid) => {
    const m = machines?.find(mac => mac.id == mid);
    return m ? m.name : mid;
  };

  const allSensorFields = useMemo(() => DATA_FIELDS.filter(f => f.key !== 'score'), []);
  const sensorFields = useMemo(() => {
    return allSensorFields.filter(f => activeFields.includes(f.key));
  }, [activeFields, allSensorFields]);

  const chartDataLen = chartData?.length || 0;
  const isZoomed = chartDataLen > 0 && chartDataLen < 100;

  return (
    <>
      <div className="chart-container" style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
           <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Active Sensors</span>
           <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, width: '100%' }}>
            {allSensorFields.map(field => {
              const on = activeFields.includes(field.key);
              return (
                <button
                  key={field.key}
                  onClick={() => toggleField(field.key)}
                  className={`dfp-item ${on ? 'active' : ''}`}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
                    flex: 1, padding: '12px 16px', minHeight: 48,
                    background: on ? 'var(--bg-secondary)' : 'transparent',
                    border: `1px solid ${field.color}`,
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer', transition: 'all 0.2s',
                    opacity: on ? 1 : 0.5
                  }}
                >
                  <svg width="32" height="10" style={{ flexShrink: 0 }}>
                    <line
                      x1="0" y1="5" x2="32" y2="5"
                      stroke={on ? field.color : 'var(--text-muted)'}
                      strokeWidth={field.strokeW}
                      strokeDasharray={field.dash === '0' ? undefined : field.dash}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span style={{ fontSize: 15, fontWeight: 600, color: on ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                    {field.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {sensorFields.map((field, index) => {
        const allValues = selectedMachines.flatMap(mid =>
          (timeSeries[mid] || []).map(p => p[field.key])
        );
        const avg = allValues.length ? (field.key === 'spindleSpeed'
          ? Math.round(allValues.reduce((a, v) => a + v, 0) / allValues.length).toLocaleString()
          : (allValues.reduce((a, v) => a + v, 0) / allValues.length).toFixed(2)) : 'N/A';
        const minV = allValues.length ? (field.key === 'spindleSpeed'
          ? Math.min(...allValues).toLocaleString()
          : Math.min(...allValues).toFixed(2)) : 'N/A';
        const maxV = allValues.length ? (field.key === 'spindleSpeed'
          ? Math.max(...allValues).toLocaleString()
          : Math.max(...allValues).toFixed(2)) : 'N/A';

        return (
          <div key={field.key} className="chart-container">
            <div className="chart-header" style={{ marginBottom: 16, alignItems: 'flex-start' }}>
              <div>
                <div className="chart-title" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  {field.label}
                  {selectedMachines.map(mid => {
                    const color = getMachineColor(mid);
                    const name = getMachineName(mid);
                    return (
                      <div key={mid} style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        padding: '4px 10px', border: '1px solid currentColor', borderRadius: 4,
                        color: color, fontSize: 13, fontWeight: 500, letterSpacing: '0.02em',
                        textTransform: 'none'
                      }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="3"></circle><line x1="12" y1="5" x2="12" y2="2"></line><line x1="12" y1="22" x2="12" y2="19"></line><line x1="5" y1="12" x2="2" y2="12"></line><line x1="22" y1="12" x2="19" y2="12"></line><line x1="7.05" y1="16.95" x2="4.93" y2="19.07"></line><line x1="19.07" y1="4.93" x2="16.95" y2="7.05"></line><line x1="7.05" y1="7.05" x2="4.93" y2="4.93"></line><line x1="19.07" y1="19.07" x2="16.95" y2="16.95"></line>
                        </svg>
                        {name}
                      </div>
                    );
                  })}
                </div>
                <div className="chart-subtitle" style={{ marginTop: 6 }}>
                  Unit: {field.unit} · last 24 h
                </div>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={250}>
              <ComposedChart syncId="machine-analytics-sync" data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  {selectedMachines.map(mid => {
                    const color = selectedMachines.length === 1 ? field.color : getMachineColor(mid);
                    const gradId = `sg-${field.key}-${mid}`;
                    return (
                      <linearGradient key={gradId} id={gradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={color} stopOpacity={0.10} />
                        <stop offset="95%" stopColor={color} stopOpacity={0} />
                      </linearGradient>
                    );
                  })}
                </defs>
                <CartesianGrid strokeDasharray={isZoomed ? "2 2" : "4 4"} stroke="var(--border-subtle)" />
                <XAxis dataKey="time" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={isZoomed ? 15 : 40} />

                <YAxis
                  orientation="left"
                  domain={['auto', 'auto']}
                  tickCount={isZoomed ? 8 : 5}
                  tick={{ fill: field.color, fontSize: 13 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                  tickFormatter={v => typeof v === 'number' && field.key === 'spindleSpeed' ? `${(v / 1000).toFixed(1)}k` : typeof v === 'number' && field.key === 'temperature' ? `${v.toFixed(0)}°` : typeof v === 'number' ? v.toFixed(1) : v}
                />

                <Tooltip
                  isAnimationActive={false}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0]?.payload;
                    return (
                      <div className="custom-tooltip">
                        <div className="tooltip-label">{d?.date} · {d?.time}</div>
                        {payload.map((entry, i) => {
                          if (typeof entry.dataKey !== 'string') return null;
                          const parts = entry.dataKey.split('__');
                          if (parts.length < 2) return null;
                          const [mid, fieldKey] = parts;
                          if (fieldKey !== field.key) return null;
                          const displayVal = fieldKey === 'spindleSpeed'
                            ? Number(entry.value).toLocaleString()
                            : Number(entry.value).toFixed(2);
                          return (
                            <div key={i} className="tooltip-row">
                              <span className="tooltip-dot" style={{ background: entry.color }} />
                              <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                                {selectedMachines.length > 1 ? `${getMachineName(mid)} ` : ''}{field.label}:
                              </span>
                              <span className="tooltip-value" style={{ color: entry.color }}>
                                {displayVal} {field.unit}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  }}
                />

                {selectedMachines.map(mid => {
                  const color = selectedMachines.length === 1 ? field.color : getMachineColor(mid);
                  const dataKey = `${mid}__${field.key}`;
                  return (
                    <Area
                      key={dataKey}
                      type="monotone"
                      dataKey={dataKey}
                      stroke={color}
                      strokeWidth={field.strokeW}
                      strokeDasharray={field.dash === '0' ? undefined : field.dash}
                      fill={`url(#sg-${field.key}-${mid})`}
                      dot={false}
                      activeDot={{ r: 3.5, fill: color, strokeWidth: 2, stroke: 'var(--bg-primary)' }}
                      isAnimationActive={true}
                      animationDuration={700}
                    />
                  );
                })}
              </ComposedChart>
            </ResponsiveContainer>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr repeat(3, 120px)', alignItems: 'center', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', padding: '10px 16px', gap: 12, marginTop: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: field.color }} />
                <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{field.label} Statistics</span>
              </div>
              {[
                { label: 'Avg', value: avg },
                { label: 'Min', value: minV },
                { label: 'Max', value: maxV },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
                  <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-secondary)', marginTop: 2 }}>{value}</span>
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
  const [brushRange, setBrushRange] = useState(null);

  const sharedChartData = useMemo(() => {
    return buildChartData(selectedMachines, ['score', 'vibration', 'temperature', 'spindleSpeed'], timeSeries);
  }, [selectedMachines, timeSeries]);

  const zoomedData = useMemo(() => {
    if (!brushRange) return sharedChartData;
    const { startIndex, endIndex } = brushRange;
    if (startIndex === undefined || endIndex === undefined) return sharedChartData;
    return sharedChartData.slice(startIndex, endIndex + 1);
  }, [sharedChartData, brushRange]);

  /* ── empty states ── */
  if (selectedMachines.length === 0) {
    return (
      <div className="chart-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 280 }}>
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 12, opacity: 0.4 }}>
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>No machines selected</div>
          <div style={{ fontSize: 14 }}>Use the search panel above to add machines to the chart.</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
      {/* 1. Dedicated anomaly score chart — full width */}
      <AnomalyChart selectedMachines={selectedMachines} chartData={zoomedData} timeSeries={timeSeries} machines={machines} />

      {/* 2. Separated sensor readings charts */}
      <SeparatedSensorCharts
        selectedMachines={selectedMachines}
        activeFields={activeFields}
        toggleField={toggleField}
        chartData={zoomedData}
        timeSeries={timeSeries}
        machines={machines}
      />

      {/* 3. Global Timeline Selector (Brush) */}
      <div className="chart-container" style={{ 
        padding: '16px 20px', 
        position: 'fixed', 
        bottom: 24, 
        left: 'calc(var(--sidebar-width) + 56px)',
        right: 24,
        zIndex: 100,
        boxShadow: '0 12px 40px rgba(0,0,0,0.8)',
        border: '1px solid var(--border-bright)'
      }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Global Time Zoom
        </div>
        <ResponsiveContainer width="100%" height={70}>
          <ComposedChart data={sharedChartData} margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
            {/* XAxis gives the grid measure-tool look */}
            <XAxis dataKey="time" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickLine={{ stroke: 'var(--border-subtle)' }} axisLine={{ stroke: 'var(--border-subtle)' }} />
            <Brush 
              dataKey="time" 
              height={40} 
              stroke="var(--color-info)" 
              fill="rgba(30, 41, 59, 0.4)" 
              travellerWidth={10}
              onChange={(e) => {
                if (e && e.startIndex !== undefined) {
                  setBrushRange({ startIndex: e.startIndex, endIndex: e.endIndex });
                }
              }}
            >
              <AreaChart data={sharedChartData}>
                <Area type="monotone" dataKey={`${selectedMachines[0]}__rawScore`} stroke="var(--border-subtle)" fill="var(--bg-secondary)" />
              </AreaChart>
            </Brush>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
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
    // Fetch all machines
    fetch('http://localhost:5000/api/equipment/summary')
      .then(res => res.json())
      .then(data => {
        setMachines(data);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    // Fetch time series data for selected machines if we don't have it yet
    selectedMachines.forEach(mid => {
      if (!timeSeries[mid]) {
        fetch(`http://localhost:5000/api/dashboard/${mid}`)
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
            setTimeSeries(prev => ({ ...prev, [mid]: records }));
          })
          .catch(console.error);
      }
    });
  }, [selectedMachines, timeSeries]);

  const toggleMachine = (id) =>
    setSelectedMachines(prev => {
      if (prev.includes(id)) {
        return prev.filter(m => m !== id);
      } else {
        if (prev.length >= 3) {
          setAlertMessage("You can only select up to 3 machines at a time.");
          return prev;
        }
        return [...prev, id];
      }
    });

  const toggleField = (key) =>
    setActiveFields(prev =>
      prev.includes(key) ? prev.filter(f => f !== key) : [...prev, key]
    );

  return (
    <div className="view" id="view-analytics">
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '15px', alignItems: 'start', paddingBottom: 160 }}>
        {/* ── Side Panel (Left) ── */}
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

        {/* ── Charts Area (Right) ── */}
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
