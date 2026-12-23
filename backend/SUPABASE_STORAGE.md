# Supabase Storage

El almacenamiento sigue siendo local mientras `SUPABASE_STORAGE_ENABLED=False`.
Para activar Supabase, instala las dependencias del backend y configura el `.env`
con los datos de **Storage > S3 Configuration** del proyecto:

```dotenv
SUPABASE_STORAGE_ENABLED=True
SUPABASE_STORAGE_BUCKET=isamar-media
SUPABASE_S3_ENDPOINT_URL=https://<project-ref>.storage.supabase.co/storage/v1/s3
SUPABASE_S3_REGION=<region-del-proyecto>
SUPABASE_S3_ACCESS_KEY_ID=<access-key-s3>
SUPABASE_S3_SECRET_ACCESS_KEY=<secret-access-key-s3>
SUPABASE_STORAGE_PUBLIC_URL_BASE=https://<project-ref>.supabase.co/storage/v1/object/public/isamar-media
```

Usa el endpoint y la región que muestra **Storage > S3 Configuration** para el
proyecto. El endpoint debe apuntar al protocolo S3 (`/storage/v1/s3`), no al API
REST de Storage. Se conserva `SUPABASE_STORAGE_PUBLIC_URL_BASE` para servir las
URLs públicas actuales del bucket `isamar-media`.

Cada subida recibe un sufijo aleatorio en el nombre del objeto. Así se evitan
colisiones entre variantes y `django-storages` no necesita una consulta previa
`HeadObject` para comprobar si el nombre está ocupado. Las imágenes anteriores
no se borran automáticamente al reemplazar una foto.

Crea el bucket `isamar-media` en Supabase y márcalo como público para que el
catálogo pueda mostrar las imágenes. Las credenciales S3 dan acceso de servidor
a Storage: guárdalas solo en el `.env` o en los secretos del despliegue, nunca
en el frontend ni en Git.

```powershell
pip install -r requirements.txt
python manage.py migrar_fotos_supabase
```

El comando primero hace una simulación y no modifica archivos ni registros.
Cuando la lista sea correcta, `python manage.py migrar_fotos_supabase --apply`
copia las imágenes locales que estén registradas en productos, variantes,
colecciones y configuración. No borra las copias locales.

Referencias: [S3 Authentication](https://supabase.com/docs/guides/storage/s3/authentication),
[Serving assets](https://supabase.com/docs/guides/storage/serving/downloads) y
[django-storages S3](https://django-storages.readthedocs.io/en/latest/backends/amazon-S3.html).
