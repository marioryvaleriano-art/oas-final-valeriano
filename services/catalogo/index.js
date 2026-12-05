const express = require('express');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 8001;

// Pool de conexión a PostgreSQL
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
  res.status(200).json({ status: 'healthy', service: 'catalogo' });
});

// GET /productos - Listar todos los productos
app.get('/productos', async (req, res) => {
  try {
    const query = `SELECT id, nombre, descripcion, precio, stock_diario FROM ${process.env.DB_SCHEMA}.productos`;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching productos' });
  }
});

// GET /productos/:id - Obtener un producto específico
app.get('/productos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const query = `SELECT id, nombre, descripcion, precio, stock_diario FROM ${process.env.DB_SCHEMA}.productos WHERE id = $1`;
    const result = await pool.query(query, [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching producto' });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Catalogo service running on port ${port}`);
});
