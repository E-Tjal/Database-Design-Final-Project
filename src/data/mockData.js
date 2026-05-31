// ─────────────────────────────────────────────────────────────
//  Mock Data  –  CNC Predictive Maintenance Dashboard
// ─────────────────────────────────────────────────────────────

export const MACHINES = [
  { id: 'CNC-01', name: 'CNC-01', model: 'Haas VF-2', location: 'Bay A-1' },
  { id: 'CNC-02', name: 'CNC-02', model: 'Mazak QTN-200', location: 'Bay B-3' },
  { id: 'CNC-03', name: 'CNC-03', model: 'DMG MORI NLX', location: 'Bay C-2' },
];

export const ANOMALY_THRESHOLD = 0.35;

/** Generate deterministic time-series data for a machine */
function generateTimeSeries(machineId, seed = 1) {
  const now = Date.now();
  const points = [];
  // 48 points → every 30 min for 24 h
  for (let i = 47; i >= 0; i--) {
    const ts = now - i * 30 * 60 * 1000;
    const base = 0.55 + Math.sin((i + seed) * 0.6) * 0.15;
    const noise = (Math.sin((i * seed * 7 + seed * 13) % 100) * 0.5 + 0.5) * 0.12;
    let score = Math.max(0.05, Math.min(0.99, base + noise - (seed === 2 ? 0.05 : 0)));
    // Inject a few anomalies
    if (machineId === 'CNC-01' && (i === 5 || i === 22)) score = 0.18 + Math.random() * 0.08;
    if (machineId === 'CNC-02' && (i === 11 || i === 30 || i === 40)) score = 0.12 + Math.random() * 0.1;
    if (machineId === 'CNC-03' && i === 38) score = 0.08;
    points.push({
      ts,
      time: new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      date: new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      score: parseFloat(score.toFixed(3)),
      vibration: parseFloat((2.1 + Math.sin(i * 0.4 + seed) * 0.8 + noise * 3).toFixed(2)),
      temperature: parseFloat((68 + Math.sin(i * 0.3 + seed) * 12 + noise * 8).toFixed(1)),
      spindleSpeed: Math.round(3200 + Math.sin(i * 0.5 + seed) * 400 + noise * 200),
      machineId,
    });
  }
  return points;
}

export const TIME_SERIES = {
  'CNC-01': generateTimeSeries('CNC-01', 1),
  'CNC-02': generateTimeSeries('CNC-02', 2),
  'CNC-03': generateTimeSeries('CNC-03', 3),
};

function severity(score) {
  if (score < 0.15) return 'High';
  if (score < ANOMALY_THRESHOLD) return 'Medium';
  return 'Low';
}

/** Extract alert records from time-series (all points below threshold) */
function buildAlerts() {
  const alerts = [];
  let idCounter = 1;
  Object.values(TIME_SERIES).forEach(series => {
    series.forEach(pt => {
      if (pt.score < ANOMALY_THRESHOLD) {
        alerts.push({
          id: `ALT-${String(idCounter++).padStart(4, '0')}`,
          ts: pt.ts,
          datetime: new Date(pt.ts).toLocaleString('en-US', {
            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
          }),
          machineId: pt.machineId,
          severity: severity(pt.score),
          anomalyScore: pt.score,
          vibration: pt.vibration,
          temperature: pt.temperature,
          spindleSpeed: pt.spindleSpeed,
        });
      }
    });
  });
  return alerts.sort((a, b) => b.ts - a.ts);
}

export const ALERTS = buildAlerts();

/** Per-machine summary */
export function getMachineSummary() {
  return MACHINES.map(m => {
    const series = TIME_SERIES[m.id];
    const lastScore = series[series.length - 1].score;
    const machineAlerts = ALERTS.filter(a => a.machineId === m.id);
    const highAlerts = machineAlerts.filter(a => a.severity === 'High').length;
    return {
      ...m,
      status: lastScore < ANOMALY_THRESHOLD ? 'Warning' : 'Active',
      lastScore,
      alertCount: machineAlerts.length,
      highAlerts,
      medAlerts: machineAlerts.filter(a => a.severity === 'Medium').length,
      lowAlerts: machineAlerts.filter(a => a.severity === 'Low').length,
      lastReading: series[series.length - 1],
    };
  });
}
