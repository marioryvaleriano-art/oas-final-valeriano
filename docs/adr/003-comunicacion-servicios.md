# ADR 003: Comunicación entre Microservicios

## Estado
Aceptado

## Contexto
El servicio Pedidos necesita validar que un producto existe y obtener su precio antes de crear un pedido. Debe decidir cómo se comunicará con el servicio Catalogo.

## Decisión
Usar **comunicación síncrona HTTP/REST** con reintentos y timeouts. El servicio Pedidos llama directamente a Catalogo usando su URL en Kubernetes (http://catalogo:8001).

## Justificación

### Ventajas
1. **Simplicidad**: No requiere cola de mensajes ni configuración adicional
2. **Respuesta inmediata**: El cliente (pedido) obtiene respuesta al instante
3. **Fácil debug**: Errores visibles en logs directos
4. **Sin infraestructura adicional**: SQS/SNS requeriría más recursos AWS

### Desventajas
1. **Acoplamiento temporal**: Si Catalogo falla, Pedidos falla
2. **Latencia**: Cada llamada HTTP tiene overhead de red
3. **Escalabilidad**: Con muchas llamadas, puede saturarse

## Alternativas Consideradas

### Comunicación Asíncrona (SQS/SNS)
- **Pros**: Desacoplamiento, tolerancia a fallos
- **Contras**: Latencia mayor, complejidad, más costo AWS

### gRPC
- **Pros**: Más rápido que REST
- **Contras**: Complejidad en cliente (protocolo binario), menos estándar

## Consecuencias

### Positivas
- Validación real-time de productos
- Error inmediato si un producto no existe
- Simple de implementar y debuggear

### Negativas
- Punto único de fallo si Catalogo está down
- Requiere reintentos y circuit breaker (futuro)

## Implementación
```javascript
// En pedidos/index.js
try {
  const productoRes = await axios.get(
    `${process.env.CATALOGO_URL}/productos/${producto_id}`,
    { timeout: 5000 }
  );
  const precio = productoRes.data.precio;
} catch (err) {
  return res.status(400).json({ error: `Producto ${producto_id} no encontrado` });
}
```

## Mejoras Futuras
- Implementar circuit breaker (evitar llamadas a servicio down)
- Caché de productos (reduce llamadas a Catalogo)
- Usar SQS para notificación de pagos confirmados
