# Publicar ISAMAR en Render

El archivo `render.yaml` crea un servicio Django y un sitio estático para React.
Ambos usan el plan gratuito; el backend puede dormir cuando no recibe visitas y
la primera carga puede tardar. El disco del backend es efímero, por eso las
imágenes deben seguir guardándose en Supabase Storage.

## Antes de crear el despliegue

1. Sube este repositorio a GitHub y confirma que `backend/.env` y
   `backend/db.sqlite3` no estén en Git.
2. En Render elige **New + → Blueprint**, conecta el repositorio y usa
   `render.yaml`.
3. Render te pedirá valores marcados `sync: false`. Escríbelos en Render, nunca
   en Git ni en el chat:
   - `DATABASE_URL`: URL PostgreSQL del pooler de Supabase, con la contraseña
     actual y caracteres especiales codificados como URL si hace falta.
   - `SUPABASE_STORAGE_BUCKET`, `SUPABASE_S3_ENDPOINT_URL`,
     `SUPABASE_S3_REGION`, `SUPABASE_S3_ACCESS_KEY_ID`,
     `SUPABASE_S3_SECRET_ACCESS_KEY` y `SUPABASE_STORAGE_PUBLIC_URL_BASE`:
     los valores del bucket `isamar-media` y de Storage → S3 Configuration.
4. `SECRET_KEY` se genera automáticamente. No copies la clave de desarrollo.
   `DEBUG=False` y HTTPS quedan configurados en el Blueprint.
5. Los dominios previstos son `isamar-backend.onrender.com` y
   `isamar-frontend.onrender.com`. Si Render dice que alguno ya está ocupado,
   cambia el nombre del servicio en `render.yaml` y actualiza las referencias
   `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` y
   `VITE_API_URL` para que coincidan.

## Después del primer despliegue

Comprueba que el backend responda en
`https://isamar-backend.onrender.com/api/productos/`, que el sitio cargue en
`https://isamar-frontend.onrender.com` y que `/admin/` permita iniciar sesión y
guardar una variante con imágenes. Crea el superusuario en el Shell del
servicio backend de Render con `python manage.py createsuperuser`.

Las migraciones y `collectstatic` se ejecutan durante el build del backend. Si
el build falla, revisa primero que las variables de Supabase y PostgreSQL estén
guardadas en Render. No vuelvas a ejecutar `loaddata`: el catálogo ya está en
PostgreSQL.
