# Control de Horas - Aplicación de Control de Actividades y Horas

## Stack Tecnológico

**Backend:** Node.js ≥24 + Express 5 + PostgreSQL  
**Frontend:** Angular 19 + Tailwind CSS  
**Auth:** JWT (access + refresh tokens) + OAuth2 Google  

---

## Prerrequisitos

- Node.js ≥ 24
- PostgreSQL ≥ 14
- Cuenta de Google Cloud (para OAuth2)

---

## Backend

### 1. Configurar variables de entorno

```bash
cd backend
cp .env.example .env
```

Edita `.env` con tus valores:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=control_horas
DB_USER=postgres
DB_PASSWORD=tu_password

JWT_SECRET=clave_secreta_min_32_caracteres
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=clave_refresh_min_32_caracteres
JWT_REFRESH_EXPIRES_IN=7d

GOOGLE_CLIENT_ID=tu_google_client_id
GOOGLE_CLIENT_SECRET=tu_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3000/api/auth/google/callback

FRONTEND_URL=http://localhost:4200
```

### 2. Crear la base de datos PostgreSQL

```sql
CREATE DATABASE control_horas;
```

### 3. Instalar dependencias y ejecutar migraciones

```bash
cd backend
npm install
npm run migrate
```

### 4. Iniciar el servidor

```bash
npm run dev    # Desarrollo (nodemon)
npm start      # Producción
```

El servidor inicia en `http://localhost:3000`

---

## Frontend

### 1. Instalar dependencias

```bash
cd frontend
npm install
```

### 2. Iniciar la aplicación

```bash
npm start
```

La aplicación queda disponible en `http://localhost:4200`

---

## Google OAuth2 - Configuración

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Crea un proyecto o selecciona uno existente
3. Ve a **APIs y Servicios** > **Credenciales**
4. Crea credenciales **ID de cliente OAuth**
5. Agrega como URI de redirección autorizado: `http://localhost:3000/api/auth/google/callback`
6. Copia el Client ID y Client Secret al `.env`

---

## API REST

### Autenticación

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/register` | Registro (crea administrador) |
| POST | `/api/auth/login` | Login con email/contraseña |
| POST | `/api/auth/refresh` | Renovar access token |
| POST | `/api/auth/logout` | Cerrar sesión |
| GET | `/api/auth/me` | Usuario actual |
| GET | `/api/auth/google` | Iniciar OAuth Google |
| GET | `/api/auth/google/callback` | Callback OAuth Google |

### Usuarios (solo administradores)

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/users` | Listar usuarios del administrador |
| POST | `/api/users` | Crear usuario (rol: user) |
| PUT | `/api/users/:id` | Actualizar usuario |
| DELETE | `/api/users/:id` | Eliminar usuario |

### Proyectos

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/projects` | Listar proyectos |
| POST | `/api/projects` | Crear proyecto |
| GET | `/api/projects/:id` | Obtener proyecto |
| PUT | `/api/projects/:id` | Actualizar proyecto |
| DELETE | `/api/projects/:id` | Eliminar proyecto |

### Requerimientos

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/projects/:id/requirements` | Listar requerimientos |
| POST | `/api/projects/:id/requirements` | Crear requerimiento (descuenta horas) |
| PUT | `/api/projects/:id/requirements/:id` | Actualizar requerimiento |
| DELETE | `/api/projects/:id/requirements/:id` | Eliminar requerimiento (devuelve horas) |

### Bolsas de Horas

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/projects/:id/hour-bags` | Listar bolsas |
| POST | `/api/projects/:id/hour-bags` | Crear bolsa |
| PUT | `/api/projects/:id/hour-bags/:id` | Actualizar bolsa |
| DELETE | `/api/projects/:id/hour-bags/:id` | Eliminar bolsa |

### Reportes

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/reports/projects/:id` | Reporte completo de un proyecto |

---

## Modelo de Datos

```
users
  - id, name, email, password (hash), role (administrator|user)
  - google_id, admin_id (FK → users), refresh_token, is_active

projects
  - id, name, description, user_id (FK → users), is_active

requirements
  - id, project_id, code (único por proyecto), description, hours

hour_bags
  - id, project_id, total_hours, remaining_hours, hourly_rate, description
  - Las horas se descuentan de la más antigua a la más reciente

hour_bag_deductions
  - id, requirement_id, hour_bag_id, hours_deducted
  - Trazabilidad de qué bolsa absorbió qué horas
```

---

## Roles y Permisos

| Acción | Administrador | Usuario |
|--------|:---:|:---:|
| Registrarse | ✅ (auto-admin) | — |
| Crear usuarios tipo "user" | ✅ | ❌ |
| Ver sus proyectos | ✅ | ✅ |
| Crear proyectos | ✅ | ✅ |
| Gestionar requerimientos | ✅ | ✅ |
| Gestionar bolsas de horas | ✅ | ✅ |
| Ver reportes | ✅ | ✅ |

---

## Lógica de Descuento de Horas

Cuando se crea o actualiza un requerimiento con N horas:

1. Se obtienen las bolsas del proyecto ordenadas por fecha (más antigua primero)
2. Se descuentan las horas de la primera bolsa disponible
3. Si la bolsa no tiene suficientes horas, continúa con la siguiente
4. Se registra cada descuento en `hour_bag_deductions`

Al eliminar un requerimiento, las horas se **devuelven** a las bolsas correspondientes.
