# Caso de Uso: Dadajuza Pro Fis

## Descripción General

**Dadajuza Pro Fis** es una plataforma de repostería por encargo que permite a clientes consultar el catálogo de productos disponibles, realizar pedidos personalizados y gestionar los pagos (adelanto y saldo).

## Actores

- **Cliente**: Usuario final que consulta el catálogo y realiza pedidos
- **Sistema**: Gestiona inventario diario, pedidos y pagos
- **Panadero/Administrador**: Quien configura los productos y el stock diario

## Casos de Uso Principales

### 1. Consultar Catálogo

**Actor Principal**: Cliente

**Precondiciones**: Sistema disponible

**Flujo Principal**:
1. El cliente accede a la web de Dadajuza
2. El sistema carga el catálogo desde el microservicio Catalogo
3. Se muestran productos con nombre, descripción, precio y stock diario
4. El cliente puede ver detalles de cada producto

**Postcondiciones**: Cliente tiene visibilidad del catálogo actualizado

### 2. Crear un Pedido

**Actor Principal**: Cliente

**Precondiciones**: 
- Catálogo disponible
- Producto existe
- Stock diario disponible

**Flujo Principal**:
1. Cliente completa formulario con nombre y selecciona producto + cantidad
2. Frontend envía POST a `/api/pedidos/pedidos`
3. Microservicio Pedidos:
   - Valida que el producto existe (llamando a Catalogo)
   - Calcula el total
   - Crea el pedido en estado "pendiente"
   - Retorna ID y total
4. Cliente recibe confirmación

**Flujo Alternativo (Producto no existe)**:
- Paso 3 falla con error 404
- Se muestra mensaje "Producto no disponible"

**Postcondiciones**: Pedido creado en BD, cliente recibe ID

### 3. Registrar Pago

**Actor Principal**: Cliente / Sistema

**Precondiciones**: Pedido existe

**Flujo Principal**:
1. Cliente efectúa pago parcial (adelanto) o total (saldo)
2. Sistema registra en `/api/pagos/pagos` con tipo: "adelanto" | "saldo"
3. Microservicio Pagos:
   - Registra monto, tipo, timestamp
   - Almacena en BD
4. Se retorna confirmación con ID del pago

**Postcondiciones**: Pago registrado, registro auditado

## Reglas de Negocio

- **Stock Diario**: Cada producto tiene cupo máximo por día
- **Validación de Productos**: Solo se aceptan productos en catálogo activo
- **Dos Pagos**: Adelanto (parcial) + Saldo (resta) o Pago Total
- **Aislamiento de Datos**: Cada microservicio gestiona su propia BD

## Restricciones Técnicas

- Respuesta ≤ 500ms en endpoints críticos
- Disponibilidad: 99.5% (SLA)
- Escalabilidad automática en Pedidos (HPA)
- Zero downtime updates con blue-green deployments

## Métricas de Éxito

- Tiempo de carga del catálogo < 100ms
- Tasa de creación de pedidos > 100/min
- Uptime del servicio > 99.5%
