const express = require('express');
const { Pool } = require('pg');
const axios = require('axios');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 8002;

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
  res.status(200).json({ status: 'healthy', service: 'pedidos' });
});

// POST /pedidos - Crear un nuevo pedido
app.post('/pedidos', async (req, res) => {
  try {
    const { cliente, items } = req.body;
    
    if (!cliente || !items || items.length === 0) {
      return res.status(400).json({ error: 'cliente e items son requeridos' });
    }

    let total = 0;
    const catalogoUrl = process.env.CATALOGO_URL || 'http://catalogo:8001';

    // Validar productos y calcular total
    for (const item of items) {
      const { producto_id, cantidad } = item;
      try {
        const productoRes = await axios.get(`${catalogoUrl}/productos/${producto_id}`, { timeout: 5000 });
        const precio = productoRes.data.precio;
        total += precio * cantidad;
      } catch (err) {
        return res.status(400).json({ error: `Producto ${producto_id} no encontrado` });
      }
    }

    // Insertar pedido
    const query = `
      INSERT INTO ${process.env.DB_SCHEMA}.pedidos (cliente, total, estado, fecha_creacion)
      VALUES ($1, $2, $3, NOW())
      RETURNING id, cliente, total, estado, fecha_creacion
    `;
    const result = await pool.query(query, [cliente, total, 'pendiente']);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error creating pedido' });
  }
});

// GET /pedidos/:id - Obtener un pedido
app.get('/pedidos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const query = `SELECT id, cliente, total, estado, fecha_creacion FROM ${process.env.DB_SCHEMA}.pedidos WHERE id = $1`;
    const result = await pool.query(query, [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching pedido' });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Pedidos service running on port ${port}`);
});
