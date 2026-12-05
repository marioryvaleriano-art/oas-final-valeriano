const express = require('express');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 8003;

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

pool.on('error', (err) => {
  console.error('Error en pool de DB:', err);
});

console.log(`Conectando a BD: ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`);

app.use(express.json());

// CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', service: 'pagos' });
});

// POST /pagos - Registrar un pago (adelanto o saldo)
app.post('/pagos', async (req, res) => {
  try {
    const { pedido_id, monto, tipo } = req.body;

    if (!pedido_id || !monto || !tipo) {
      return res.status(400).json({ error: 'pedido_id, monto y tipo son requeridos' });
    }

    if (!['adelanto', 'saldo'].includes(tipo)) {
      return res.status(400).json({ error: 'tipo debe ser adelanto o saldo' });
    }

    const query = `
      INSERT INTO ${process.env.DB_SCHEMA}.pagos (pedido_id, monto, tipo, fecha_pago)
      VALUES ($1, $2, $3, NOW())
      RETURNING id, pedido_id, monto, tipo, fecha_pago
    `;
    const result = await pool.query(query, [pedido_id, monto, tipo]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error creating pago' });
  }
});

// GET /pagos/:pedido_id - Obtener pagos de un pedido
app.get('/pagos/:pedido_id', async (req, res) => {
  try {
    const { pedido_id } = req.params;
    const query = `SELECT id, pedido_id, monto, tipo, fecha_pago FROM ${process.env.DB_SCHEMA}.pagos WHERE pedido_id = $1 ORDER BY fecha_pago DESC`;
    const result = await pool.query(query, [pedido_id]);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching pagos' });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Pagos service running on port ${port}`);
});
