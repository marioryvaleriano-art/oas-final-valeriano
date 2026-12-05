# Dadajuza Pro Fis — Repostería por Encargo

**Curso**: OAS (Orquestadores y Automatización de Software)  
**Actividad**: AP10 - Práctica Calificada Final  
**Alumno**: [TU NOMBRE COMPLETO]  
**Código**: [TU CÓDIGO ESTUDIANTE]

Aplicación de microservicios para gestionar catálogo de productos, pedidos y pagos. Arquitectura completa desplegada en AWS con Kubernetes, Terraform e CI/CD.

---

## 📹 Video de Presentación

**Ver video demostrativo**: [YouTube (no listado)](https://youtu.be/tu-enlace-aqui) o [Google Drive](https://drive.google.com/tu-enlace-aqui)

*Duración: 6-8 minutos. Muestra arquitectura, casos de uso, CI/CD, HPA y monitoreo.*

## Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│                     CloudFront (CDN)                        │
├─────────────────────────────────────────────────────────────┤
│  S3 Frontend          │          AWS Load Balancer         │
│  (HTML/CSS/JS)        │          (Ingress Controller)      │
└─────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┼─────────┐
                    │         │         │
              ┌──────────┬──────────┬──────────┐
              │          │          │          │
           CATALOGO   PEDIDOS    PAGOS     (HPA)
              │          │          │          │
              └──────────┴──────────┴──────────┘
                         │
                 ┌───────┴───────┐
                 │      RDS      │
                 │   PostgreSQL  │
                 │  (3 esquemas) │
                 └───────────────┘
```

**Microservicios:**
- **Catalogo (8001)**: GET /productos, GET /productos/{id}, GET /health
- **Pedidos (8002)**: POST /pedidos, GET /pedidos/{id}, GET /health (llama a Catalogo)
- **Pagos (8003)**: POST /pagos, GET /pagos/{pedido_id}, GET /health

**Base de datos:** PostgreSQL con 3 esquemas aislados (catalogo, pedidos, pagos)

**Orquestación:** Kubernetes (EKS) con:
- Deployments (2 réplicas cada uno)
- Services (ClusterIP)
- ConfigMap + Secrets
- HPA en Pedidos
- Ingress con AWS Load Balancer Controller

**Infraestructura:** Terraform con backend en S3

## Requisitos

- Docker Desktop / Docker Engine
- Node.js 18+
- PostgreSQL 15 (o usar docker-compose)
- kubectl 1.27+
- Terraform 1.0+
- AWS CLI v2

## Desarrollo Local

### Con Docker Compose

```bash
# Levantar todos los servicios
docker-compose up --build

# Verificar servicios
curl http://localhost:8001/health  # Catálogo
curl http://localhost:8002/health  # Pedidos
curl http://localhost:8003/health  # Pagos

# Frontend disponible en http://localhost
```

### Sin Docker

```bash
# 1. Instalar dependencias de cada servicio
cd services/catalogo && npm install && cd ../..
cd services/pedidos && npm install && cd ../..
cd services/pagos && npm install && cd ../..

# 2. Configurar variables de entorno
cp services/catalogo/.env.example services/catalogo/.env
cp services/pedidos/.env.example services/pedidos/.env
cp services/pagos/.env.example services/pagos/.env

# 3. Levantar PostgreSQL (necesitas una instancia corriendo)
# 4. Ejecutar init.sql para crear esquemas

# 5. Iniciar servicios en terminales separadas
cd services/catalogo && npm start
cd services/pedidos && npm start
cd services/pagos && npm start
```

## Despliegue en AWS EKS

### 1. Preparar Terraform

```bash
cd infra/terraform

# Crear terraform.tfvars (NO subir al repo)
cat > terraform.tfvars <<EOF
aws_region = "us-east-1"
alumno = "apellido-nombre"
ambiente = "produccion"
EOF

# Inicializar Terraform
terraform init

# Revisar plan
terraform plan -out=tfplan

# Aplicar
terraform apply tfplan
```

### 2. Crear bucket de estado (una sola vez)

```bash
aws s3api create-bucket \
  --bucket dadajuza-terraform-state \
  --region us-east-1

aws s3api put-bucket-versioning \
  --bucket dadajuza-terraform-state \
  --versioning-configuration Status=Enabled

aws dynamodb create-table \
  --table-name terraform-locks \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5
```

### 3. Compilar y subir imágenes Docker

```bash
# Configurar ECR
aws ecr create-repository --repository-name dadajuza/catalogo
aws ecr create-repository --repository-name dadajuza/pedidos
aws ecr create-repository --repository-name dadajuza/pagos

# Build & Push
docker build -t dadajuza/catalogo:latest services/catalogo
docker tag dadajuza/catalogo:latest {ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com/dadajuza/catalogo:latest
docker push {ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com/dadajuza/catalogo:latest

# Repetir para pedidos y pagos
```

### 4. Configurar kubectl

```bash
# Obtener credenciales del cluster
aws eks update-kubeconfig \
  --name dadajuza-cluster \
  --region us-east-1

# Verificar conexión
kubectl get nodes
```

### 5. Desplegar en EKS

```bash
# Crear namespace y recursos base
kubectl apply -f k8s/base/namespace.yaml
kubectl apply -f k8s/base/secrets.yaml
kubectl apply -f k8s/base/configmap.yaml

# Desplegar servicios
kubectl apply -f k8s/base/catalogo-deployment.yaml
kubectl apply -f k8s/base/pedidos-deployment.yaml
kubectl apply -f k8s/base/pagos-deployment.yaml

# Desplegar Ingress
kubectl apply -f k8s/base/ingress.yaml

# Monitorear
kubectl get pods -n dadajuza
kubectl logs -f deployment/pedidos -n dadajuza
```

### 6. Desplegar frontend

```bash
# Subir archivos al S3
aws s3 sync frontend/ \
  s3://dadajuza-frontend-{ACCOUNT_ID}/ \
  --include "*.html" --include "*.css" --include "*.js" \
  --cache-control "public, max-age=3600"

# Invalidar CloudFront
aws cloudfront create-invalidation \
  --distribution-id DISTRIBUTION_ID \
  --paths "/*"
```

## CI/CD

Ver `.github/workflows/` para pipelines de CI/CD.

## Documentación

- `docs/caso.md` - Descripción del caso de uso
- `docs/costos.md` - Análisis de costos
- `docs/arquitectura.drawio` - Diagrama de arquitectura
- `docs/adr/` - Decisiones arquitectónicas

## Variables de entorno

Cada servicio lee de `.env`:
- `PORT` - Puerto del servicio
- `DB_HOST` - Host de PostgreSQL
- `DB_NAME` - Nombre de la BD
- `DB_SCHEMA` - Esquema específico
- `DB_USER` - Usuario DB
- `DB_PASSWORD` - Contraseña DB
- `NODE_ENV` - development/production
- `CATALOGO_URL` - URL del servicio de Catálogo (solo Pedidos)

## Seguridad

- ✅ Usuarios no-root en Dockerfiles
- ✅ Secrets en Kubernetes (no hardcodeados)
- ✅ RDS privada (sin acceso público)
- ✅ CloudFront + OAC (S3 privado)
- ✅ Security Groups restrictivos
- ✅ Terraform backend encriptado
- ⚠️ No subir: `.tfstate`, `terraform.tfvars`, `.env`, llaves `.pem`

## Troubleshooting

### Los pods no inician
```bash
kubectl describe pod <pod-name> -n dadajuza
kubectl logs <pod-name> -n dadajuza
```

### RDS no responde desde EKS
- Verificar security groups (EKS → RDS en 5432)
- Verificar subnet routing (NAT Gateway activo)

### CloudFront muestra 503
- Verificar ALB health (AWS Console → Load Balancers)
- Verificar Ingress status: `kubectl describe ingress -n dadajuza`

## Notas

- Tags Terraform: `Proyecto=AP10` y `Alumno=apellido-nombre`
- RDS: `db.t4g.micro`, 20 GB gp3, Single-AZ
- EKS: 2 nodos t3.medium (escalable a 4)
- Backend Terraform: S3 con DynamoDB lock

## Autor

Alumno del Curso OAS AP10

## Licencia

Privado - Uso académico


---

## ✅ Entregables Requeridos

### Código y Configuración
- ✅ `services/` - 3 microservicios (catalogo, pedidos, pagos) con Dockerfile
- ✅ `frontend/` - HTML/CSS/JS estático
- ✅ `docker-compose.yml` - Desarrollo local
- ✅ `infra/` - Terraform 100% (VPC, EKS, RDS, ALB, S3, CloudFront)
- ✅ `k8s/` - Manifiestos de Kubernetes (Deployments, Services, Ingress, HPA)
- ✅ `.github/workflows/` - CI/CD pipeline (Build, Push ECR, Deploy)

### Documentación
- ✅ `docs/caso.md` - Problema, usuarios, casos de uso
- ✅ `docs/costos.md` - Registro de créditos AWS por sesión
- ✅ `docs/arquitectura.drawio` - Archivo editable (draw.io)
- ✅ `docs/arquitectura.png` - Imagen exportada del diagrama
- ✅ `docs/adr/` - 3 Registros de Decisión Arquitectónica
- ✅ `docs/informe.pdf` - Informe completo (máx 15 páginas)
- ✅ `README.md` - Este archivo con link al video

### Video
- ✅ Grabado y enlazado en README (YouTube no listado o Google Drive)
- ✅ Duración: 6-8 minutos
- ✅ Muestra: arquitectura, AWS Console, casos de uso, CI/CD, HPA, alarmas, terraform destroy

---

## 🚀 Cómo Crear la Infraestructura en AWS

### Requisitos Previos
```bash
# Verificar instalación
terraform version    # >= 1.0
aws --version        # v2
docker --version     # 24+
kubectl version      # 1.27+
```

### Paso 1: Desarrollo Local
```bash
# Verificar que todo funciona localmente
docker-compose up --build
# Acceder a http://localhost
# Validar casos de uso
docker-compose down
```

### Paso 2: Configurar AWS
```bash
# Autenticarse en AWS
aws configure

# Crear bucket S3 para estado de Terraform (una sola vez)
aws s3api create-bucket --bucket dadajuza-terraform-state --region us-east-1
aws s3api put-bucket-versioning --bucket dadajuza-terraform-state --versioning-configuration Status=Enabled

# Crear tabla DynamoDB para locks
aws dynamodb create-table \
  --table-name terraform-locks \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5 \
  --region us-east-1
```

### Paso 3: Desplegar Infraestructura
```bash
cd infra/terraform

# Crear terraform.tfvars (NO subir al repo)
cat > terraform.tfvars <<EOF
aws_region = "us-east-1"
alumno = "apellido-nombre"
ambiente = "produccion"
EOF

# Inicializar con backend remoto
terraform init

# Revisar cambios
terraform plan -out=tfplan

# Crear infraestructura
terraform apply tfplan
```

### Paso 4: Desplegar Microservicios en EKS
```bash
# Obtener credenciales del cluster
aws eks update-kubeconfig --name dadajuza-cluster --region us-east-1

# Verificar conexión
kubectl get nodes

# Compilar imágenes y subirlas a ECR
./build-and-push.sh  # (ver script abajo)

# Aplicar manifiestos
kubectl apply -f k8s/base/

# Verificar que están corriendo
kubectl get pods -n dadajuza
kubectl get ingress -n dadajuza
```

### Paso 5: Validar Casos de Uso
```bash
# Obtener URL de CloudFront
CLOUDFRONT=$(aws cloudfront list-distributions --query 'DistributionList.Items[0].DomainName' --output text)

# Acceder al frontend
open "https://$CLOUDFRONT"

# Listar productos
curl "https://$CLOUDFRONT/api/catalogo/productos"

# Crear pedido
curl -X POST "https://$CLOUDFRONT/api/pedidos/pedidos" \
  -H "Content-Type: application/json" \
  -d '{"cliente":"Test","items":[{"producto_id":1,"cantidad":2}]}'

# Registrar pago
curl -X POST "https://$CLOUDFRONT/api/pagos/pagos" \
  -H "Content-Type: application/json" \
  -d '{"pedido_id":1,"monto":90,"tipo":"adelanto"}'
```

### Paso 6: Limpiar Todo
```bash
cd infra/terraform

# Destruir infraestructura
terraform destroy -auto-approve

# Esperar ~10 minutos

# Verificar que quedó vacío
aws ec2 describe-load-balancers --region us-east-1
aws rds describe-db-instances --region us-east-1
aws s3 ls
```

---

## 🔧 Build & Push a ECR

```bash
#!/bin/bash
# build-and-push.sh

AWS_REGION="us-east-1"
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
VERSION="v1.0.0"

for SERVICE in catalogo pedidos pagos; do
  echo "Building $SERVICE..."
  docker build -t dadajuza/$SERVICE:$VERSION services/$SERVICE/
  
  echo "Tagging for ECR..."
  docker tag dadajuza/$SERVICE:$VERSION \
    $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/dadajuza/$SERVICE:$VERSION
  
  echo "Pushing to ECR..."
  aws ecr get-login-password --region $AWS_REGION | \
    docker login --username AWS --password-stdin \
    $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com
  
  docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/dadajuza/$SERVICE:$VERSION
done

echo "✅ All images pushed to ECR"
```

---

## 📊 Estructura del Repositorio

```
oas-final-<apellido>/
├── services/
│   ├── catalogo/           # Microservicio 1
│   │   ├── Dockerfile      # Multi-stage, sin root
│   │   ├── index.js        # Express + PostgreSQL
│   │   ├── package.json
│   │   ├── package-lock.json
│   │   └── .env.example
│   ├── pedidos/            # Microservicio 2
│   │   ├── Dockerfile
│   │   ├── index.js        # Llama a Catalogo
│   │   ├── package.json
│   │   └── .env.example
│   └── pagos/              # Microservicio 3
│       ├── Dockerfile
│       ├── index.js
│       └── package.json
│
├── frontend/               # HTML/CSS/JS
│   ├── index.html
│   ├── style.css
│   └── app.js
│
├── docker-compose.yml      # Desarrollo local
│
├── infra/
│   └── terraform/          # 100% IaC
│       ├── main.tf         # provider, backend S3
│       ├── variables.tf    # inputs
│       ├── outputs.tf      # outputs
│       ├── vpc.tf          # VPC, subnets, NAT
│       ├── rds.tf          # PostgreSQL privada
│       ├── eks.tf          # EKS cluster + nodes
│       ├── s3-cloudfront.tf # S3 + CDN
│       └── terraform.tfvars.example
│
├── k8s/
│   └── base/               # Manifiestos Kubernetes
│       ├── namespace.yaml
│       ├── configmap.yaml
│       ├── secrets.yaml
│       ├── catalogo-deployment.yaml
│       ├── pedidos-deployment.yaml
│       ├── pagos-deployment.yaml
│       └── ingress.yaml
│
├── .github/
│   └── workflows/          # CI/CD
│       ├── build.yml       # Build & Push ECR
│       ├── deploy.yml      # Apply K8s
│       └── infra.yml       # Terraform
│
├── docs/
│   ├── caso.md             # Descripción del negocio
│   ├── costos.md           # Registro de créditos
│   ├── arquitectura.drawio # Archivo editable
│   ├── arquitectura.png    # Diagrama exportado
│   ├── adr/                # 3 ADRs
│   │   ├── 001-microservicios.md
│   │   ├── 002-base-datos.md
│   │   └── 003-comunicacion-servicios.md
│   └── informe.pdf         # Informe final (15 págs max)
│
├── .gitignore              # Excluye .tfstate, .env, llaves
├── README.md               # Este archivo
└── ENTREGA_CHECKLIST.md    # Verificación antes de enviar
```

---

## 🔐 Seguridad

✅ **NO Subir**:
- `.tfstate` (estado de Terraform)
- `terraform.tfvars` (credenciales)
- `.env` (secrets)
- Archivos `.pem` o llaves privadas
- Credenciales de AWS en el código

✅ **Usar**:
- Secrets Manager para credenciales
- OIDC en GitHub Actions (sin llaves de acceso)
- `.env.example` como template
- `.gitignore` para excluir archivos sensibles

---

## 📝 Decisiones Arquitectónicas

Ver en `docs/adr/`:

1. **ADR 001**: Por qué 3 microservicios independientes
2. **ADR 002**: Por qué 1 RDS con 3 esquemas
3. **ADR 003**: Por qué comunicación HTTP/REST síncrona

---

## 💰 Costos y Créditos

Registro detallado en `docs/costos.md`:

| Componente | Costo/hora |
|---|---|
| EKS (2x t3.medium) | $0.25 |
| RDS (db.t4g.micro) | $0.025 |
| NAT Gateway | $0.045 |
| ALB | $0.025 |
| **Total** | **~$0.345/h** |

**Para una sesión de 4 horas**: ~$1.38  
**Sesión completa (6h)**: ~$2.07

---

## ✅ Checklist de Entrega

Antes de enviar correo a `jean.simon@vallegrande.edu.pe`:

- [ ] Repositorio en GitHub (público o privado con docente como colaborador)
- [ ] README linkea al video (YouTube no listado o Google Drive)
- [ ] `docs/informe.pdf` completo (máx 15 páginas)
- [ ] `docs/arquitectura.drawio` + `docs/arquitectura.png`
- [ ] `docs/adr/` con 3 archivos
- [ ] `docs/costos.md` con registro de sesiones
- [ ] Terraform validado con `terraform plan`
- [ ] Manifiestos K8s sintácticamente correctos
- [ ] CI/CD pipeline configurado
- [ ] `.gitignore` excluye .tfstate, .env, llaves
- [ ] No hay credenciales en texto plano en el repo
- [ ] Video de 6-8 minutos enlazado en README
- [ ] Todos los servicios destructibles con `terraform destroy`

---

## 📧 Cómo Entregar

Envía correo a: **jean.simon@vallegrande.edu.pe**

**Asunto**: `S13 AP10 – <APELLIDOS> <NOMBRES>`

**Cuerpo**:
```
Alumno: [Tu nombre completo]
Código: [Tu código]
Caso: Dadajuza Pro Fis

Repositorio: https://github.com/tu-usuario/oas-final-apellido
Video: https://youtu.be/tu-video (no listado) o Google Drive
```

**Fecha límite**: Viernes 4 de diciembre de 2026

La hora del correo cuenta como hora de entrega.

---

## 🎓 Criterios de Evaluación (Rúbrica 20 puntos)

| Criterio | Excelente | Ptos |
|---|---|---|
| Caso + Casos de Uso | 4+ casos demostrables, 2+ microservicios interactuando | 2 |
| Diagrama | Completo, iconos AWS, flujos etiquetados, coincide con deploy | 3 |
| Microservicios & Docker | 3+, Dockerfile multi-stage sin root, Compose funcional | 3 |
| Terraform | 100% IaC, estado remoto, se recrea sin pasos manuales | 3 |
| Despliegue EKS | Casos funcionan en CloudFront, RDS privado, HPA | 4 |
| CI/CD | Pipeline con OIDC que despliega solo | 2 |
| Monitoreo | 2+ alarmas, HPA funcionando, costo registrado | 1 |
| ADR + Informe + Video | 3 ADR, informe claro, video 6-8 min | 2 |

---

## 📞 Soporte

Si algo falla:
1. Revisa `docs/caso.md` y `docs/adr/`
2. Consulta los logs: `kubectl logs -f <pod> -n dadajuza`
3. Verifica security groups en AWS Console
4. Destruye con `terraform destroy` y vuelve a levantar

---

**Última actualización**: 4 de diciembre de 2026

¡Buena suerte! 🚀
