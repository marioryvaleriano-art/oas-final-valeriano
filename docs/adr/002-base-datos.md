# ADR 002: Estrategia de Base de Datos

## Estado
Aceptado

## Contexto
Necesitamos almacenar datos de 3 dominios independientes: Catálogo, Pedidos y Pagos. Queremos balancear simplicidad operacional con aislamiento de datos.

## Decisión
Usar **una sola instancia RDS PostgreSQL** con **3 esquemas separados** (no una BD por servicio).

## Justificación

### Ventajas
1. **Operacionalidad simple**: 1 instancia = 1 backup, 1 user admin
2. **Costos reducidos**: vs 3 instancias RDS separadas
3. **Consistencia de datos**: Si algún día necesitamos transacciones cross-service, es más fácil
4. **Disaster recovery**: 1 flujo de recuperación

### Desventajas
1. **Acoplamiento de BD**: Si RDS falla, fallan los 3 servicios
2. **Scaling limitado**: No puedo escalar almacenamiento de forma independiente

## Alternativas Consideradas

### 3 instancias RDS separadas
- **Pros**: Máximo aislamiento, escalabilidad independiente
- **Contras**: 3x costo, 3x operaciones, complejidad de backups

### Tabla única con discriminador
- **Pros**: Máxima simpledad
- **Contras**: Fácil violar integridad, sin aislamiento real

## Consecuencias

### Positivas
- Backup centralizado de todos los datos
- Mismo nivel de seguridad y encriptación
- Fácil migración futura si necesita cambiar

### Negativas
- Punto único de fallo a nivel de datos
- No puede escalar RDS independientemente por servicio

## Implementación
```sql
CREATE SCHEMA catalogo;
CREATE SCHEMA pedidos;
CREATE SCHEMA pagos;

-- Usuarios con permisos aislados
CREATE USER catalogo_user WITH PASSWORD '...';
GRANT USAGE ON SCHEMA catalogo TO catalogo_user;
GRANT SELECT ON catalogo.productos TO catalogo_user;
-- etc...
```

## Notas de Seguimiento
- Implementar read replicas para reportes
- Monitorear crecimiento de cada esquema
- Si una tabla crece > 50GB, considerar particionamiento
