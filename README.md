# ISAMAR

ISAMAR es una tienda en línea de bolsos y accesorios tejidos a mano en crochet.
La página presenta el catálogo y ayuda a las personas a elegir una pieza y
consultar o coordinar su pedido por WhatsApp.

## ¿Qué ofrece la página?

- **Inicio:** presenta la marca, las piezas destacadas y enlaces al catálogo.
- **Tienda:** permite explorar productos por categoría o colección, buscar,
  revisar detalles y cambiar entre variantes de color. Las tarjetas muestran
  la foto principal y, cuando se configuró, una segunda foto al pasar el cursor.
- **Carrito:** permite reunir productos y continuar la consulta del pedido por
  WhatsApp. No procesa pagos en línea.
- **Nosotros:** cuenta la historia y el trabajo artesanal de ISAMAR.
- **Preguntas frecuentes:** responde dudas habituales sobre pedidos, piezas,
  envíos y cuidado.
- **Contacto:** prepara una consulta y la abre en WhatsApp; no guarda ni envía
  formularios a una base de datos.
- **Administración:** el equipo puede gestionar productos, colecciones,
  variantes, colores, fotos, disponibilidad y algunos textos e imágenes del
  sitio desde el Admin protegido de Django.

## Tecnologías

El catálogo y la administración usan Django. La tienda pública está hecha en
React con Vite y obtiene los productos desde la API de Django.

## Requisitos

- Python 3.11 o compatible con Django 5.2.
- Node.js y npm.
- SQLite para desarrollo local. PostgreSQL y `DATABASE_URL` para producción.
- Supabase Storage opcional para guardar las imágenes fuera del disco local.

## Desarrollo local en Windows PowerShell

### Backend

```powershell
cd G:\isamar-proyecto\isamar-proyecto\backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
py -m pip install -r requirements.txt
py manage.py migrate
py manage.py check
py manage.py createsuperuser
py manage.py runserver
```

El backend queda en `http://127.0.0.1:8000/`; el Admin, en
`http://127.0.0.1:8000/admin/`. Con `DATABASE_URL` vacío se usa
`backend/db.sqlite3`. La API pública del catálogo es
`http://127.0.0.1:8000/api/productos/`.

### Frontend

En otra terminal:

```powershell
cd G:\isamar-proyecto\isamar-proyecto\frontend
npm install
npm run dev
```

Vite muestra la URL local, normalmente `http://localhost:5173/`. El frontend usa
`http://127.0.0.1:8000` como API local si no se define `VITE_API_URL`.

## Variables de entorno

La plantilla local es [`backend/.env.example`](backend/.env.example). Copia sus
valores a `backend/.env` y edítalos localmente. No subas `.env`, credenciales,
`db.sqlite3` ni secretos a Git.

En producción configura las variables en el panel de secretos del proveedor:

- `DEBUG=False`
- `SECRET_KEY`: clave aleatoria privada de al menos 50 caracteres.
- `ALLOWED_HOSTS`: dominios del backend, separados por comas.
- `CORS_ALLOWED_ORIGINS`: origen HTTPS del frontend.
- `CSRF_TRUSTED_ORIGINS`: orígenes HTTPS autorizados para el Admin.
- `DATABASE_URL`: URL PostgreSQL. Si se omite, Django usa SQLite local.
- `SUPABASE_STORAGE_ENABLED=True` y las variables `SUPABASE_STORAGE_*` / `SUPABASE_S3_*` si se usa Supabase.
- `VITE_API_URL`: URL pública del backend, configurada al compilar el frontend.

Las cookies seguras y la redirección HTTPS se activan por defecto cuando
`DEBUG=False`. Configura `SECURE_PROXY_SSL_HEADER=True` solo si el proxy del
proveedor envía `X-Forwarded-Proto: https`. Para los detalles de Supabase, lee
[`backend/SUPABASE_STORAGE.md`](backend/SUPABASE_STORAGE.md).

## Comprobaciones

```powershell
# Desde backend/
py manage.py check

# Desde frontend/
npm run lint
npm run build
```

Después de iniciar ambos servidores, confirma que `/api/productos/` devuelva
productos y que el Admin permita guardar una variante con foto principal y
hover. El endpoint de productos es público y solo lectura; las operaciones de
administración se realizan mediante el Admin autenticado de Django.

## Despliegue

Antes de publicar, prepara PostgreSQL y configura las variables anteriores en
el proveedor. Ejecuta las migraciones con `py manage.py migrate` durante la
liberación y valida `py manage.py check --deploy` con la configuración real de
producción. Despliega backend y frontend por separado si el proveedor lo
requiere; `VITE_API_URL` debe apuntar al backend HTTPS. Las fotos del catálogo
deben usar un storage persistente, como Supabase Storage, porque el disco local
de los servicios efímeros puede perder archivos.
