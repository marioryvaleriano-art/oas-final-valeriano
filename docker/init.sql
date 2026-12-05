-- Crear esquemas
CREATE SCHEMA IF NOT EXISTS catalogo;
CREATE SCHEMA IF NOT EXISTS pedidos;
CREATE SCHEMA IF NOT EXISTS pagos;

-- ==================== CATALOGO ====================
-- Crear usuarios y permisos
CREATE USER catalogo_user WITH PASSWORD 'catalogo_pass';
GRANT USAGE ON SCHEMA catalogo TO catalogo_user;
GRANT CREATE ON SCHEMA catalogo TO catalogo_user;

-- Tabla productos
CREATE TABLE catalogo.productos (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(255) NOT NULL,
  descripcion TEXT,
  precio DECIMAL(10, 2) NOT NULL,
  stock_diario INT DEFAULT 10,
  fecha_creacion TIMESTAMP DEFAULT NOW()
);

GRANT SELECT ON catalogo.productos TO catalogo_user;
GRANT USAGE, SELECT ON SEQUENCE catalogo.productos_id_seq TO catalogo_user;

-- Datos de ejemplo
INSERT INTO catalogo.productos (nombre, descripcion, precio, stock_diario)
VALUES 
  ('Torta de Chocolate', 'Torta clásica de chocolate puro', 45.00, 5),
  ('Cheesecake', 'Cheesecake de fresa', 50.00, 3),
  ('Tiramisu', 'Postre italiano clásico', 35.00, 8);

-- ==================== PEDIDOS ====================
CREATE USER pedidos_user WITH PASSWORD 'pedidos_pass';
GRANT USAGE ON SCHEMA pedidos TO pedidos_user;
GRANT CREATE ON SCHEMA pedidos TO pedidos_user;

-- Tabla pedidos
CREATE TABLE pedidos.pedidos (
  id SERIAL PRIMARY KEY,
  cliente VARCHAR(255) NOT NULL,
  total DECIMAL(10, 2) NOT NULL,
  estado VARCHAR(50) DEFAULT 'pendiente',
  fecha_creacion TIMESTAMP DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE ON pedidos.pedidos TO pedidos_user;
GRANT USAGE, SELECT ON SEQUENCE pedidos.pedidos_id_seq TO pedidos_user;

-- ==================== PAGOS ====================
CREATE USER pagos_user WITH PASSWORD 'pagos_pass';
GRANT USAGE ON SCHEMA pagos TO pagos_user;
GRANT CREATE ON SCHEMA pagos TO pagos_user;

-- Tabla pagos
CREATE TABLE pagos.pagos (
  id SERIAL PRIMARY KEY,
  pedido_id INT NOT NULL,
  monto DECIMAL(10, 2) NOT NULL,
  tipo VARCHAR(50) NOT NULL CHECK (tipo IN ('adelanto', 'saldo')),
  fecha_pago TIMESTAMP DEFAULT NOW()
);

GRANT SELECT, INSERT ON pagos.pagos TO pagos_user;
GRANT USAGE, SELECT ON SEQUENCE pagos.pagos_id_seq TO pagos_user;

-- Ajustar privilegios por defecto
ALTER DEFAULT PRIVILEGES IN SCHEMA catalogo GRANT SELECT ON TABLES TO catalogo_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA pedidos GRANT SELECT, INSERT, UPDATE ON TABLES TO pedidos_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA pagos GRANT SELECT, INSERT ON TABLES TO pagos_user;
