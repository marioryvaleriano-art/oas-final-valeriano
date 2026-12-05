# ADR 001: Arquitectura de Microservicios

## Estado
Aceptado

## Contexto
Se requiere una plataforma escalable para gestionar catálogo de productos, pedidos y pagos en una repostería por encargo.

## Decisión
Implementar una arquitectura de **microservicios con 3 servicios independientes** (Catálogo, Pedidos, Pagos), cada uno con su propia base de datos en un esquema PostgreSQL separado.

## Justificación

### Ventajas
1. **Escalabilidad independiente**: Pedidos puede escalar sin afectar Catálogo
2. **Resiliencia**: Falla en Pagos no tumba Catálogo
3. **Deployment independiente**: Desplegar solo Pedidos sin impactar otros servicios
4. **Equipos independientes**: Cada equipo gestiona su servicio
5. **Flexibilidad tecnológica**: Cada servicio puede usar tecnología diferente si es necesario

### Desventajas
1. **Complejidad operacional**: Más servicios = más monitoring
2. **Consistencia de datos**: Requiere manejo de transacciones distribuidas
3. **Latencia de red**: Llamadas entre servicios (ej: Pedidos → Catálogo)

## Alternativas Consideradas

### Monolito único
- **Pros**: Más simple de desarrollar, single deployment
- **Contras**: Difícil de escalar, single point of failure

### Monolito modular
- **Pros**: Mejor que monolito único
- **Contras**: Mismo problema de escalabilidad a largo plazo

## Consecuencias

### Positivas
- Cada servicio responsable de su dominio
- Escalabilidad horizontal para Pedidos con HPA
- Despliegues rápidos sin afectar otros servicios

### Negativas
- Requerimientos de observabilidad más complejos
- Necesidad de retries y circuit breakers
- Debugging más difícil (traces distribuidos)

## Implementación
- 3 Deployments en Kubernetes
- 1 RDS con 3 esquemas aislados
- Comunicación síncrona (HTTP/REST) entre servicios
- ConfigMap para URLs de servicios
- Health checks en cada servicio (/health)

## Notas de Seguimiento
- Implementar OpenTelemetry para observabilidad
- Considerar Event-driven para Pedidos → Pagos en futuro
