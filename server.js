import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Database connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || '210.117.165.104',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || '',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || '',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Middleware to check if database is configured
const checkDbConfig = (req, res, next) => {
  if (!process.env.DB_USER || !process.env.DB_NAME) {
    return res.status(500).json({ 
      error: 'Database not configured. Please provide DB_USER and DB_NAME in .env file.' 
    });
  }
  next();
};

// 1. Fetch machinery list
app.get('/api/equipment', checkDbConfig, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT equipment_id, name, status FROM equipment ORDER BY equipment_id;');
    res.json(rows);
  } catch (error) {
    console.error('Error fetching equipment list:', error);
    res.status(500).json({ error: 'Database query failed' });
  }
});

// 2. Fetch dashboard data for a specific equipment
app.get('/api/dashboard/:equipment_id', checkDbConfig, async (req, res) => {
  const equipmentId = req.params.equipment_id;
  try {
    // Query B: Active Machine
    const [activeMachineRows] = await pool.query('SELECT * FROM equipment WHERE equipment_id = ?;', [equipmentId]);
    if (activeMachineRows.length === 0) {
      return res.status(404).json({ error: 'Equipment not found' });
    }
    const activeMachine = activeMachineRows[0];

    // Query C: Open Alerts
    const [alertRows] = await pool.query('SELECT COUNT(*) as open_alerts FROM alert WHERE equipment_id = ? AND resolved = 0;', [equipmentId]);
    const openAlerts = alertRows[0].open_alerts;

    // Query D: Timeline Records
    const [timelineRecords] = await pool.query(
      'SELECT recorded_at, vibration, temperature, spindle_speed, anomaly_score FROM sensor_reading WHERE equipment_id = ? ORDER BY recorded_at ASC LIMIT 100;', 
      [equipmentId]
    );

    res.json({
      activeMachine,
      openAlerts,
      timelineRecords
    });
  } catch (error) {
    console.error(`Error fetching dashboard data for equipment ${equipmentId}:`, error);
    res.status(500).json({ error: 'Database query failed' });
  }
});

// 2.5 Fetch summary for all equipment (replaces getMachineSummary mock)
app.get('/api/equipment/summary', checkDbConfig, async (req, res) => {
  try {
    const [equipment] = await pool.query('SELECT equipment_id as id, name, status, material as model, status as location FROM equipment;');
    
    // We will loop through and fetch the latest reading and alert counts for each.
    // In a production app, this would be a single complex JOIN query, but this is fine for the scale.
    const summary = await Promise.all(equipment.map(async (eq) => {
      // Get alerts
      const [alerts] = await pool.query('SELECT severity FROM alert WHERE equipment_id = ? AND resolved = 0;', [eq.id]);
      const highAlerts = alerts.filter(a => a.severity === 'high').length;
      const medAlerts = alerts.filter(a => a.severity === 'medium').length;
      const lowAlerts = alerts.filter(a => a.severity === 'low').length;
      
      // Get latest reading
      const [readings] = await pool.query(
        'SELECT anomaly_score, vibration, temperature, spindle_speed FROM sensor_reading WHERE equipment_id = ? ORDER BY recorded_at DESC LIMIT 1;',
        [eq.id]
      );
      
      const lastReading = readings.length > 0 ? {
        vibration: parseFloat(readings[0].vibration),
        temperature: parseFloat(readings[0].temperature),
        spindleSpeed: parseFloat(readings[0].spindle_speed),
      } : { vibration: 0, temperature: 0, spindleSpeed: 0 };
      
      const lastScore = readings.length > 0 ? parseFloat(readings[0].anomaly_score) : 1.0;
      
      return {
        id: eq.id,
        name: eq.name,
        model: eq.model,
        location: 'Lab', // placeholder
        status: lastScore < 0.35 ? 'Warning' : 'Active',
        lastScore: lastScore,
        alertCount: alerts.length,
        highAlerts,
        medAlerts,
        lowAlerts,
        lastReading
      };
    }));
    
    res.json(summary);
  } catch (error) {
    console.error('Error fetching equipment summary:', error);
    res.status(500).json({ error: 'Database query failed' });
  }
});

// 3. Fetch all alerts
app.get('/api/alerts', checkDbConfig, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT a.alert_id, a.equipment_id, e.name as machine_name, a.triggered_at, a.severity, a.message, a.resolved 
      FROM alert a
      JOIN equipment e ON a.equipment_id = e.equipment_id
      ORDER BY a.resolved ASC, a.triggered_at DESC;
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ error: 'Database query failed' });
  }
});

// 4. Resolve an alert
app.post('/api/alerts/resolve', checkDbConfig, async (req, res) => {
  const { alert_id, equipment_id, technician, action_taken } = req.body;

  if (!alert_id || !equipment_id || !technician || !action_taken) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();

    // Action 1: Mutate target incident entry state mapping flags from Unresolved (0) to Resolved (1)
    await connection.query('UPDATE alert SET resolved = 1 WHERE alert_id = ?;', [alert_id]);
    
    // Action 2: Structurally insert audit entry logs into our maintenance history table ledger tracking human input
    await connection.query(`
      INSERT INTO maintenance_log (equipment_id, alert_id, action_taken, technician)
      VALUES (?, ?, ?, ?);
    `, [equipment_id, alert_id, action_taken, technician]);

    await connection.commit();
    res.json({ success: true, message: 'Alert resolved successfully' });
  } catch (error) {
    await connection.rollback();
    console.error(`Transaction roll back executed: ${error}`);
    res.status(500).json({ error: 'Failed to resolve alert' });
  } finally {
    connection.release();
  }
});

app.listen(port, () => {
  console.log(`Backend server running on port ${port}`);
});
