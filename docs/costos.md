# Análisis de Costos - Dadajuza Pro Fis

## Estimación Mensual (Producción)

### Compute (EKS)

| Componente | Instancia | Cant | Precio/hr | Horas/mes | Costo |
|-----------|-----------|------|-----------|-----------|-------|
| EKS Cluster | t3.medium | 2 | $0.0416 | 730 | $60.74 |
| **Subtotal Compute** | | | | | **$60.74** |

**Notas**:
- 2 nodos base (escalable a 4 con HPA en Pedidos)
- Reserved Instances podrían ahorrar ~30%

### Database (RDS)

| Componente | Especificación | Precio/mes |
|-----------|----------------|-----------|
| RDS db.t4g.micro | 20 GB gp3 | $15.00 |
| Backup automático (7 días) | Incluido | $0.00 |
| Data transfer out (100 GB) | $0.09/GB | $9.00 |
| **Subtotal Database** | | **$24.00** |

**Notas**:
- Single-AZ (producción recomendaría Multi-AZ + $15/mes)

### Storage (S3 + CloudFront)

| Componente | Uso/mes | Precio |
|-----------|---------|--------|
| S3 Frontend | ~100 MB | $0.50 |
| CloudFront requests | ~1M req/mes | $12.00 |
| **Subtotal Storage** | | **$12.50** |

### Networking

| Componente | Especificación | Precio |
|-----------|----------------|--------|
| Elastic IP (NAT) | 2x | $14.60 |
| Load Balancer (ALB) | 1x | $16.00 |
| Data Transfer OUT (100 GB) | | $9.00 |
| **Subtotal Networking** | | **$39.60** |

### Otros Servicios

| Componente | Especificación | Precio |
|-----------|----------------|--------|
| Secrets Manager | 1 secret | $0.40 |
| CloudWatch Logs | ~50 GB/mes | $25.00 |
| VPC Endpoints (opcional) | 0 | $0.00 |
| **Subtotal Otros** | | **$25.40** |

---

## **COSTO TOTAL MENSUAL: ~$162.24**

## **COSTO ANUAL: ~$1,946.88**

---

## Optimizaciones para Reducir Costos

### 1. Reserved Instances (30% ahorro)
```
t3.medium x2 años: ~$42.52/mes
Ahorro: ~$18/mes
```

### 2. S3 Intelligent-Tiering
```
Mover archivos antiguos a Glacier
Ahorro: ~5-10%
```

### 3. Consolidar logs en S3
```
Usar S3 en lugar de CloudWatch
Ahorro: ~$20/mes
```

### 4. Multi-AZ deshabilitado (dev)
```
Para desarrollo, usar Single-AZ
Ahorro: ~$15/mes
```

### 5. Auto-scaling conservador
```
Min: 2, Max: 3 (en lugar de 4)
Ahorro: ~$20/mes
```

---

## Escenario Optimizado (Dev/Staging)

| Componente | Costo |
|-----------|-------|
| EKS (1 nodo t3.small) | $20 |
| RDS db.t4g.micro | $15 |
| S3 + CloudFront | $5 |
| Networking (EIP + ALB) | $30 |
| Logs y otros | $10 |
| **TOTAL** | **~$80/mes** |

---

## Proyección con Crecimiento

### Mes 1-3: MVP
- 2 nodos, Single-AZ RDS
- Costo: ~$162/mes

### Mes 4-6: Escalado
- 3 nodos (HPA activo)
- RDS Multi-AZ
- Costo: ~$220/mes

### Mes 7+: Producción
- 4 nodos, RDS t4g.small
- CDN optimizado
- Costo: ~$280/mes

---

## Recomendaciones

1. **Monitorar uso real** de CPU/RAM para ajustar reserved instances
2. **Usar AWS Compute Optimizer** para identificar instances sobredimensionadas
3. **Implementar lifecycle policies** en S3 para archivos old
4. **Considerar Spot Instances** para nodos no críticos (ahorro 70%)
5. **Usar AWS Budget Alerts** para evitar sorpresas

---

## Referencias

- EKS Pricing: https://aws.amazon.com/eks/pricing/
- RDS Pricing: https://aws.amazon.com/rds/pricing/
- CloudFront Pricing: https://aws.amazon.com/cloudfront/pricing/
- S3 Pricing: https://aws.amazon.com/s3/pricing/
