import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  LineChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Brush,
} from 'recharts';
import { TIME_SERIES, ANOMALY_THRESHOLD, MACHINES } from '../data/mockData';

/* ─────────────────── constants ─────────────────── */
const MACHINE_COLORS = {
  'CNC-01': '#6366f1',
  'CNC-02': '#f59e0b',
  'CNC-03': '#10b981',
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
function MachineSearchPanel({ selectedMachines, onToggle, onClear }) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MACHINES;
    return MACHINES.filter(m =>
      m.id.toLowerCase().includes(q) ||
      m.model.toLowerCase().includes(q) ||
      m.location.toLowerCase().includes(q)
    );
  }, [query]);

  const noResults = filtered.length === 0;

  return (
    <div className="machine-search-panel">
      {/* ── Header ── */}
      <div className="msp-header">
        <div className="msp-title">
          <ChipIcon />
          Machine Selection
        </div>
        <div className="msp-subtitle">Search and select machines to display on the chart</div>
      </div>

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
      <div className="msp-results">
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
            const color = MACHINE_COLORS[m.id];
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
                  <span className="msp-result-id">{m.id}</span>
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

      {/* ── Footer: selected tags + clear all ── */}
      <div className="msp-footer">
        <div className="msp-selected-tags">
          {selectedMachines.length === 0 ? (
            <span className="msp-no-sel">No machines selected</span>
          ) : (
            selectedMachines.map(id => (
              <span key={id} className="msp-tag" style={{ '--tag-color': MACHINE_COLORS[id] }}>
                <span className="msp-tag-dot" style={{ background: MACHINE_COLORS[id] }} />
                {id}
                <button className="msp-tag-remove" onClick={() => onToggle(id)} aria-label={`Remove ${id}`}>
                  <XIcon />
                </button>
              </span>
            ))
          )}
        </div>
        {selectedMachines.length > 0 && (
          <button className="msp-clear-all" onClick={onClear}>Clear all</button>
        )}
      </div>
    </div>
  );
}

/* DataFieldPanel removed */

/* ─────────────────── Shared chart utils ─────────────────── */
function buildChartData(selectedMachines, fields) {
  const len = TIME_SERIES['CNC-01'].length;
  return Array.from({ length: len }, (_, i) => {
    const base = TIME_SERIES['CNC-01'][i];
    const row = { time: base.time, date: base.date };
    selectedMachines.forEach(mid => {
      fields.forEach(fk => {
        row[`${mid}__${fk}`] = TIME_SERIES[mid][i][fk];
      });
      row[`${mid}__rawScore`] = TIME_SERIES[mid][i].score;
    });
    return row;
  });
}

function SharedXAxis() {
  return (
    <XAxis
      dataKey="time"
      tick={{ fill: 'var(--text-muted)', fontSize: 13 }}
      tickFormatter={(v, i) => i % 8 === 0 ? v : ''}
      axisLine={{ stroke: 'var(--border-subtle)' }}
      tickLine={false}
    />
  );
}

function SharedYAxis({ formatter }) {
  return (
    <YAxis
      tick={{ fill: 'var(--text-muted)', fontSize: 13 }}
      axisLine={false}
      tickLine={false}
      tickFormatter={formatter}
      width={48}
    />
  );
}

/* ─────────────────── Anomaly Score Chart ─────────────────── */
function AnomalyChart({ selectedMachines }) {
  const chartData = useMemo(
    () => buildChartData(selectedMachines, ['score']),
    [selectedMachines]
  );

  const allScores = selectedMachines.flatMap(mid =>
    TIME_SERIES[mid].map(p => p.score)
  );
  const anomalyCount = selectedMachines.reduce((acc, mid) =>
    acc + TIME_SERIES[mid].filter(p => p.score < ANOMALY_THRESHOLD).length, 0
  );
  const avg = (allScores.reduce((a, v) => a + v, 0) / allScores.length).toFixed(3);
  const minS = Math.min(...allScores).toFixed(3);
  const maxS = Math.max(...allScores).toFixed(3);

  const field = DATA_FIELDS.find(f => f.key === 'score');

  return (
    <div className="chart-container" style={{ marginBottom: 20 }}>
      {/* Header */}
      <div className="chart-header" style={{ marginBottom: 16 }}>
        <div>
          <div className="chart-title">
            Anomaly Score
            {selectedMachines.length === 1 ? ` — ${selectedMachines[0]}` : ` — ${selectedMachines.join(', ')}`}
          </div>
          <div className="chart-subtitle">
            Isolation Forest output · red dots = below threshold ({ANOMALY_THRESHOLD}) · last 24 h
          </div>
        </div>
        <div className="chart-legend" style={{ flexWrap: 'wrap', gap: '8px 16px' }}>
          {selectedMachines.map(mid => {
            const color = selectedMachines.length === 1 ? field.color : MACHINE_COLORS[mid];
            return (
              <div key={mid} className="legend-item">
                <svg width="28" height="10" style={{ flexShrink: 0 }}>
                  <line x1="0" y1="5" x2="28" y2="5" stroke={color} strokeWidth={field.strokeW} strokeLinecap="round" />
                </svg>
                <span style={{ fontSize: 13 }}>{selectedMachines.length > 1 ? mid : 'Score'}</span>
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
        <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <defs>
            {selectedMachines.map(mid => {
              const color = selectedMachines.length === 1 ? field.color : MACHINE_COLORS[mid];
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
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
          <SharedXAxis />
          <SharedYAxis formatter={v => v.toFixed(1)} />
          <Tooltip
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
                        {selectedMachines.length > 1 && <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{mid}:</span>}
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
            const color = selectedMachines.length === 1 ? field.color : MACHINE_COLORS[mid];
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
          <Brush dataKey="time" height={25} stroke="#64748b" fill="var(--bg-tertiary)" tickFormatter={() => ''} />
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
/* ─────────────────── Combined Sensor Chart ─────────────────── */
function CombinedSensorChart({ selectedMachines, activeFields, toggleField }) {
  const allSensorFields = useMemo(() => DATA_FIELDS.filter(f => f.key !== 'score'), []);
  const sensorFields = useMemo(() => {
    return allSensorFields.filter(f => activeFields.includes(f.key));
  }, [activeFields, allSensorFields]);

  const chartData = useMemo(
    () => buildChartData(selectedMachines, sensorFields.map(f => f.key)),
    [selectedMachines, sensorFields]
  );

  // Compute statistics for each selected sensor field
  const stats = sensorFields.map(field => {
    const allValues = selectedMachines.flatMap(mid =>
      TIME_SERIES[mid].map(p => p[field.key])
    );
    const avg = field.key === 'spindleSpeed'
      ? Math.round(allValues.reduce((a, v) => a + v, 0) / allValues.length).toLocaleString()
      : (allValues.reduce((a, v) => a + v, 0) / allValues.length).toFixed(2);
    const minV = field.key === 'spindleSpeed'
      ? Math.min(...allValues).toLocaleString()
      : Math.min(...allValues).toFixed(2);
    const maxV = field.key === 'spindleSpeed'
      ? Math.max(...allValues).toLocaleString()
      : Math.max(...allValues).toFixed(2);
    return { field, avg, min: minV, max: maxV };
  });

  const hasVibration = activeFields.includes('vibration');
  const hasTemperature = activeFields.includes('temperature');
  const hasSpindleSpeed = activeFields.includes('spindleSpeed');

  return (
    <div className="chart-container" style={{ marginBottom: 20 }}>
      {/* Header */}
      <div className="chart-header" style={{ marginBottom: 16 }}>
        <div>
          <div className="chart-title">
            Sensor Readings
            {selectedMachines.length === 1 ? ` — ${selectedMachines[0]}` : ` — ${selectedMachines.join(', ')}`}
          </div>
          <div className="chart-subtitle">
            {sensorFields.map(f => `${f.label} (${f.unit || 'n/a'})`).join(' · ')} · last 24 h
          </div>
        </div>

        {/* Legend */}
        <div className="chart-legend" style={{ flexWrap: 'wrap', gap: '8px 16px' }}>
          {/* Machines list */}
          {selectedMachines.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, borderRight: '1px solid var(--border-subtle)', paddingRight: 16, marginRight: 8 }}>
              <span style={{ fontSize: 13, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Machines:</span>
              {selectedMachines.map(mid => (
                <div key={mid} className="legend-item">
                  <span className="legend-dot" style={{ background: MACHINE_COLORS[mid], width: 8, height: 8 }} />
                  <span style={{ fontSize: 13 }}>{mid}</span>
                </div>
              ))}
            </div>
          )}

          {/* Sensor field toggles */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {allSensorFields.map(field => {
              const on = activeFields.includes(field.key);
              return (
                <button
                  key={field.key}
                  onClick={() => toggleField(field.key)}
                  className={`dfp-item ${on ? 'active' : ''}`}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '4px 10px', minHeight: 32,
                    background: on ? 'var(--bg-secondary)' : 'transparent',
                    border: `1px solid ${on ? 'var(--border-bright)' : 'var(--border-subtle)'}`,
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer', transition: 'all 0.2s',
                    opacity: on ? 1 : 0.5
                  }}
                >
                  <svg width="24" height="10" style={{ flexShrink: 0 }}>
                    <line
                      x1="0" y1="5" x2="24" y2="5"
                      stroke={on ? field.color : 'var(--text-muted)'}
                      strokeWidth={field.strokeW}
                      strokeDasharray={field.dash === '0' ? undefined : field.dash}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span style={{ fontSize: 14, fontWeight: 500, color: on ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                    {field.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            {sensorFields.flatMap(field => {
              return selectedMachines.map(mid => {
                const color = selectedMachines.length === 1 ? field.color : MACHINE_COLORS[mid];
                const gradId = `sg-${field.key}-${mid}`;
                return (
                  <linearGradient key={gradId} id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={color} stopOpacity={0.10} />
                    <stop offset="95%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                );
              });
            })}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
          <SharedXAxis />

          {/* YAxis for Vibration */}
          <YAxis
            yAxisId="vibration"
            orientation="left"
            domain={[0, 'auto']}
            tick={{ fill: '#f59e0b', fontSize: 13 }}
            axisLine={false}
            tickLine={false}
            width={40}
            tickFormatter={v => typeof v === 'number' ? v.toFixed(1) : v}
            hide={!hasVibration}
          />

          {/* YAxis for Temperature */}
          <YAxis
            yAxisId="temperature"
            orientation="left"
            domain={[0, 'auto']}
            tick={{ fill: '#ef4444', fontSize: 13 }}
            axisLine={false}
            tickLine={false}
            width={40}
            tickFormatter={v => typeof v === 'number' ? `${v.toFixed(0)}°` : v}
            hide={!hasTemperature}
          />

          {/* YAxis for Spindle Speed */}
          <YAxis
            yAxisId="spindleSpeed"
            orientation="right"
            domain={[0, 'auto']}
            tick={{ fill: '#10b981', fontSize: 13 }}
            axisLine={false}
            tickLine={false}
            width={48}
            tickFormatter={v => typeof v === 'number' ? `${(v / 1000).toFixed(1)}k` : v}
            hide={!hasSpindleSpeed}
          />

          <Tooltip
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
                    const field = DATA_FIELDS.find(f => f.key === fieldKey);
                    if (!field) return null;
                    const displayVal = fieldKey === 'spindleSpeed'
                      ? Number(entry.value).toLocaleString()
                      : Number(entry.value).toFixed(2);
                    return (
                      <div key={i} className="tooltip-row">
                        <span className="tooltip-dot" style={{ background: entry.color }} />
                        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                          {selectedMachines.length > 1 ? `${mid} ` : ''}{field.label}:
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

          {/* Render lines / areas for all active sensors across all active machines */}
          {sensorFields.flatMap(field => {
            return selectedMachines.map(mid => {
              const color = selectedMachines.length === 1 ? field.color : MACHINE_COLORS[mid];
              const dataKey = `${mid}__${field.key}`;
              return (
                <Area
                  key={dataKey}
                  yAxisId={field.key}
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
            });
          })}
          <Brush dataKey="time" height={25} stroke="#64748b" fill="var(--bg-tertiary)" tickFormatter={() => ''} />
        </ComposedChart>
      </ResponsiveContainer>

      {/* Stats strip for each active sensor */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
        {stats.map(({ field, avg, min, max }) => (
          <div key={field.key} style={{ display: 'grid', gridTemplateColumns: '1fr repeat(3, 120px)', alignItems: 'center', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', padding: '10px 16px', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: field.color }} />
              <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{field.label}</span>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>({field.unit})</span>
            </div>
            {[
              { label: 'Avg', value: avg },
              { label: 'Min', value: min },
              { label: 'Max', value: max },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
                <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-secondary)', marginTop: 2 }}>{value}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────── Chart Orchestrator ─────────────────── */
function MultiMachineChart({ selectedMachines, activeFields, toggleField }) {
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
    <div>
      {/* 1. Dedicated anomaly score chart — full width */}
      <AnomalyChart selectedMachines={selectedMachines} />

      {/* 2. Combined sensor readings chart — full width */}
      <CombinedSensorChart
        selectedMachines={selectedMachines}
        activeFields={activeFields}
        toggleField={toggleField}
      />
    </div>
  );
}

/* ─────────────────── Main View ─────────────────── */
export default function AnalyticsView() {
  const [selectedMachines, setSelectedMachines] = useState(['CNC-01']);
  const [activeFields, setActiveFields] = useState(['vibration', 'temperature', 'spindleSpeed']);

  const toggleMachine = (id) =>
    setSelectedMachines(prev =>
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );

  const toggleField = (key) =>
    setActiveFields(prev =>
      prev.includes(key) ? prev.filter(f => f !== key) : [...prev, key]
    );

  return (
    <div className="view" id="view-analytics">


      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px', alignItems: 'start' }}>
        {/* ── Side Panel (Left) ── */}
        <div>
          <MachineSearchPanel
            selectedMachines={selectedMachines}
            onToggle={toggleMachine}
            onClear={() => setSelectedMachines([])}
          />
        </div>

        {/* ── Charts Area (Right) ── */}
        <div style={{ minWidth: 0 }}>
          <MultiMachineChart
            selectedMachines={selectedMachines}
            activeFields={activeFields}
            toggleField={toggleField}
          />
        </div>
      </div>
    </div>
  );
}
