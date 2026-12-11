# PC Builder — Armador de PC Inteligente + Ángel de la Guarda IA

Plataforma web full-stack para armar, validar y cotizar computadoras pieza por pieza sin callejones sin salida. Combina un **motor determinista de compatibilidad física/eléctrica (CSP + lookahead)** en tiempo real con **Ángel de la Guarda** (auditoría de cuellos de botella y recomendaciones sobre stock real con Google Gemini), persistencia en **Supabase** y un backend serverless en **Hono + Cloudflare Workers**.

> **Modo resiliente:** El frontend puede arrancar incluso sin backend ni base de datos usando su catálogo local embebido, y escala a catálogo real, enlaces compartidos (`/list/:code`), importador de Excel mayorista y auditoría IA al conectar el backend.

---

## Inicio rápido (correr todo en local en 5 minutos)

### Requisitos previos
- **Node.js 20+** y **npm 10+** (Windows, macOS o Linux)
- Una cuenta gratuita en **[Supabase](https://supabase.com/)** (PostgreSQL + Auth + Storage)
- Una API Key de **[Google AI Studio (Gemini)](https://aistudio.google.com/app/apikey)**

### 1. Clonar e instalar dependencias

```bash
git clone https://github.com/AdrianLS4/pc-builder.git
cd pc-builder

# Instalar dependencias del frontend
npm install

# Instalar dependencias del backend (Cloudflare Worker / Hono)
cd backend
npm install
cd ..
```

### 2. Configurar variables de entorno

Copiá las plantillas incluidas en la raíz y en `backend/`:

```bash
# Linux / macOS
cp .env.example .env
cp backend/.dev.vars.example backend/.dev.vars
```

```powershell
# Windows (PowerShell)
Copy-Item .env.example .env
Copy-Item backend/.dev.vars.example backend/.dev.vars
```

### 3. Levantar Backend y Frontend

Abrí dos terminales en la raíz del proyecto:

```bash
# Terminal 1 — Backend Hono / Cloudflare Worker (http://127.0.0.1:8787)
npm run dev:backend

# Terminal 2 — Frontend Vite + React (http://localhost:3000)
npm run dev
```

Verificá que el backend responda abriendo `http://127.0.0.1:8787/health` → debe devolver `{"status":"ok","runtime":"cloudflare-workers","environment":"development"}`.

---

## Configuración completa del Backend en cualquier entorno

El backend sigue **Arquitectura Hexagonal** (`domain` → `application` → `infrastructure` → `interfaces/api`) sobre **Hono** y **Cloudflare Workers**, sin dependencias atadas a un servidor físico. Para que funcione desde cero en cualquier máquina o cuenta nueva, seguí estos 3 pasos:

### Paso 1: Preparar la base de datos en Supabase

1. Creá un proyecto nuevo en [Supabase](https://supabase.com/dashboard).
2. Entrá a **SQL Editor** y ejecutá en orden los scripts de `backend/supabase/migrations/`:
   1. `backend/supabase/migrations/0001_initial_hardware_schema.sql` — Crea el enum `hardware_category`, las tablas `hardware_components` y `shared_builds`, índices GIN sobre `specs` (JSONB) y políticas RLS.
   2. `backend/supabase/migrations/0002_add_price_build_ensamble.sql` — Agrega el soporte de tarifa de servicio de armado (`price_build_ensamble`).
   3. `backend/supabase/migrations/0003_storage_hardware_images_bucket.sql` — Crea el bucket público `hardware-images` en Supabase Storage y sus políticas para fotos del catálogo.
3. *(Opcional)* Ejecutá `backend/supabase/seed.sql` en el SQL Editor para cargar componentes iniciales de prueba.

### Paso 2: Habilitar un usuario Administrador (para importar Excel y editar fotos)

Las rutas `/api/v1/admin/*` verifican que el JWT de Supabase tenga `app_metadata.role = "admin"`.

1. En Supabase, andá a **Authentication → Users** y creá tu usuario con email y contraseña.
2. En **SQL Editor**, otorgale rol `admin` reemplazando el correo:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
where email = 'tu-correo@ejemplo.com';
```

3. Cerrá sesión y volvé a ingresar en `/login` dentro de la web para refrescar el token JWT.

### Paso 3: Completar las variables de entorno

#### Backend (`backend/.dev.vars` en local / Secrets en Cloudflare)

| Variable | Dónde obtenerla | Para qué sirve |
|----------|-----------------|----------------|
| `SUPABASE_URL` | Supabase → *Project Settings → API → Project URL* | Conexión HTTP a PostgreSQL y Storage |
| `SUPABASE_ANON_KEY` | Supabase → *Project Settings → API → `anon` `public`* | Consultas públicas sujetas a RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → *Project Settings → API → `service_role` `secret`* | Escritura segura desde el Worker (importación Excel, actualización de ensambles) |
| `SUPABASE_JWT_SECRET` | Supabase → *Project Settings → API → JWT Secret* | Verificación criptográfica local de tokens de Admin (`jose`) |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/app/apikey) | Motor de IA para **Ángel de la Guarda**, títulos del Wizard y extracción asistida de Excel |

#### Frontend (`.env` en la raíz)

| Variable | Valor local recomendado | Para qué sirve |
|----------|-------------------------|----------------|
| `VITE_BACKEND_API_URL` | `http://127.0.0.1:8787/api/v1` | Endpoint base del backend Hono |
| `VITE_SUPABASE_URL` | `https://tu-proyecto.supabase.co` | Auth de administrador, Storage de imágenes y lectura directa de respaldo |
| `VITE_SUPABASE_ANON_KEY` | `tu-anon-public-key` | Clave pública cliente de Supabase |

> **Nota sobre Wrangler v4:** La raíz del repositorio contiene `wrangler.jsonc` (deploy estático del frontend) y `backend/` contiene `wrangler.toml` (Worker de la API). Los scripts de `backend/package.json` pasan explícitamente `-c wrangler.toml` para que Wrangler nunca mezcle ambas configuraciones.

---

## Despliegue en Producción (Cloudflare Workers / Pages / Vercel)

### Desplegar el Backend en Cloudflare Workers

```bash
cd backend
npx wrangler login

# Cargar secretos en producción (uno por uno)
npx wrangler secret put SUPABASE_URL -c wrangler.toml
npx wrangler secret put SUPABASE_ANON_KEY -c wrangler.toml
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY -c wrangler.toml
npx wrangler secret put SUPABASE_JWT_SECRET -c wrangler.toml
npx wrangler secret put GEMINI_API_KEY -c wrangler.toml

# Publicar el Worker
npm run deploy
```

Wrangler te devolverá una URL pública como `https://pcbuilder-backend.<tu-subdominio>.workers.dev`.

### Desplegar el Frontend

1. Definí las variables de entorno de producción en tu plataforma (Cloudflare Workers/Pages, Vercel o Netlify) o en `.env.production`:
   - `VITE_BACKEND_API_URL="https://pcbuilder-backend.<tu-subdominio>.workers.dev/api/v1"`
   - `VITE_SUPABASE_URL="https://tu-proyecto.supabase.co"`
   - `VITE_SUPABASE_ANON_KEY="tu-anon-public-key"`
2. Ejecutá el build estático (`npm run build` genera `dist/`).
3. Si usás Cloudflare Workers Static Assets (configurado en `wrangler.jsonc` con fallback SPA):
   ```bash
   npx wrangler deploy
   ```

---

## Estructura del Proyecto y Endpoints Principales

```text
pc-builder/
├── src/                        # Frontend React 19 + TypeScript + Tailwind CSS v4
│   ├── components/
│   │   ├── builder/            # Selects flotantes con pre-filtro CSP y lookahead
│   │   ├── pages/              # Home, Builder, Summary (Ángel de la Guarda), Admin, Guide
│   │   └── wizard/             # Asistente guiado de 6 pasos por presupuesto y uso
│   ├── services/               # Cliente HTTP con capa anticorrupción (ACL) + Supabase
│   └── utils/                  # Motor de compatibilidad determinista y solucionador CSP
├── backend/                    # Backend Serverless (Hono + Cloudflare Workers)
│   ├── src/
│   │   ├── core/               # Configuración, cliente Supabase y verificación JWT
│   │   ├── hardware/
│   │   │   ├── domain/         # Entidades, puertos y reglas físicas (Socket, RAM, Watts, Dimensiones)
│   │   │   ├── application/    # Casos de uso (Commands & Queries)
│   │   │   └── infrastructure/ # Repositorio Supabase, parser ExcelJS y adaptador Gemini
│   │   └── interfaces/api/     # Rutas HTTP Hono v1 + middlewares Auth/CORS
│   └── supabase/migrations/    # Esquema SQL completo + RLS + Storage bucket
└── public/                     # Activos estáticos e identidad visual
```

| Método y Ruta | Acceso | Descripción |
|---------------|--------|-------------|
| `GET /health` | Público | Estado del Worker y entorno activo |
| `GET /api/v1/hardware/catalog` | Público | Catálogo completo de componentes tipados |
| `POST /api/v1/hardware/builds/validate` | Público | Validación determinista física y consumo en Watts |
| `POST /api/v1/hardware/builds/evaluate-ai` | Público | Auditoría técnica en tiempo real con **Ángel de la Guarda** |
| `POST /api/v1/hardware/builds/share` | Público | Guarda snapshot + evaluación IA y genera código `/list/:code` |
| `GET /api/v1/hardware/builds/:code` | Público | Recupera un ensamble compartido por su código corto |
| `PATCH /api/v1/hardware/builds/:code` | Público | Actualiza piezas y reevalúa IA sobre el mismo enlace |
| `POST /api/v1/hardware/wizard/titles` | Público | Copywriting dinámico por lotes para las propuestas del Wizard |
| `POST /api/v1/admin/catalog/analyze-excel` | Admin JWT | Previsualiza diferencias (nuevos/actualizados) de un Excel mayorista |
| `POST /api/v1/admin/catalog/commit-import` | Admin JWT | Impacta en Supabase el lote de componentes validados |
| `PATCH /api/v1/admin/catalog/components/:id/image` | Admin JWT | Vincula nueva URL de imagen subida a Supabase Storage |

---

## Tests y Verificación

```bash
# Ejecutar tests unitarios del frontend (motor CSP, ACL y formato WhatsApp)
npm test

# Ejecutar tests unitarios del backend (reglas de dominio, extractor Excel e IA)
npm run test:backend

# Verificar tipos TypeScript del frontend
npm run lint
```

### Checklist de puesta en marcha
- [ ] `http://127.0.0.1:8787/health` responde `status: "ok"`.
- [ ] Las 3 migraciones SQL corrieron sin errores en Supabase.
- [ ] `GEMINI_API_KEY` está configurada en `backend/.dev.vars` para activar **Ángel de la Guarda**.
- [ ] `npm test` y `npm run test:backend` pasan en verde.

---

## Licencia

Distribuido bajo la licencia **MIT**.  
Copyright © 2026 **Adrian Sandoval**. Consultá el archivo [LICENSE](./LICENSE) para más detalles.
