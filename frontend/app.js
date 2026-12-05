// En desarrollo local: llamar directamente a los puertos
// En producción: usar /api/
const isProduction = window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';
const API_CATALOGO = isProduction ? '/api/catalogo' : 'http://localhost:8001';
const API_PEDIDOS = isProduction ? '/api/pedidos' : 'http://localhost:8002';

// Cargar productos
async function cargarProductos() {
  try {
    const response = await fetch(`${API_CATALOGO}/productos`);
    if (!response.ok) throw new Error('Error cargando productos');
    const productos = await response.json();
    
    renderProductos(productos);
    llenarSelectProductos(productos);
  } catch (err) {
    console.error('Error:', err);
    document.getElementById('respuesta').className = 'error';
    document.getElementById('respuesta').textContent = 'Error cargando catálogo';
    document.getElementById('respuesta').style.display = 'block';
  }
}

function renderProductos(productos) {
  const grid = document.getElementById('productos');
  grid.innerHTML = productos.map(p => `
    <div class="producto-card">
      <h3>${p.nombre}</h3>
      <p>${p.descripcion || 'Sin descripción'}</p>
      <div class="precio">$${parseFloat(p.precio).toFixed(2)}</div>
      <small>Stock diario: ${p.stock_diario}</small>
    </div>
  `).join('');
}

function llenarSelectProductos(productos) {
  const select = document.getElementById('producto');
  select.innerHTML = '<option value="">-- Seleccionar producto --</option>' + 
    productos.map(p => `<option value="${p.id}">${p.nombre}</option>`).join('');
}

// Crear pedido
document.getElementById('pedidoForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const cliente = document.getElementById('cliente').value;
  const productoId = document.getElementById('producto').value;
  const cantidad = parseInt(document.getElementById('cantidad').value);
  
  if (!productoId) {
    mostrarRespuesta('Selecciona un producto', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_PEDIDOS}/pedidos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cliente,
        items: [{ producto_id: parseInt(productoId), cantidad }]
      })
    });

    if (!response.ok) throw new Error('Error creando pedido');
    
    const pedido = await response.json();
    mostrarRespuesta(
      `✅ Pedido creado exitosamente!\nID: ${pedido.id}\nTotal: $${parseFloat(pedido.total).toFixed(2)}`,
      'success'
    );
    document.getElementById('pedidoForm').reset();
  } catch (err) {
    console.error('Error:', err);
    mostrarRespuesta('Error creando pedido', 'error');
  }
});

function mostrarRespuesta(mensaje, tipo) {
  const div = document.getElementById('respuesta');
  div.innerHTML = mensaje.replace(/\n/g, '<br>');
  div.className = tipo;
  div.style.display = 'block';
  
  // Auto-ocultar después de 5 segundos si es success
  if(tipo === 'success') {
    setTimeout(() => {
      div.style.display = 'none';
    }, 5000);
  }
}

// Inicializar
cargarProductos();
