import os
from pathlib import PurePosixPath

from django.conf import settings
from django.core.files import File
from django.core.files.storage import FileSystemStorage, default_storage
from django.core.management.base import BaseCommand, CommandError
from django.utils.text import slugify

from catalogo.models import Coleccion, ConfiguracionTienda, VarianteColor


def _nombre_destino_variante(variante, nombre_campo, nombre_origen):
    """Agrupa portada y hover bajo el producto y color de la misma variante."""
    extension = PurePosixPath(nombre_origen).suffix.lower()
    producto = slugify(variante.producto.slug or variante.producto.nombre) or "producto"
    color = slugify(variante.nombre_color) or "color"
    tipo = "01-frente" if nombre_campo == "imagen" else "02-detalle"
    return f"{producto}__{color}__{tipo}{extension}"


class Command(BaseCommand):
    help = "Copia las imagenes locales de MEDIA_ROOT a Supabase Storage."

    def add_arguments(self, parser):
        parser.add_argument(
            "--apply",
            action="store_true",
            help="Sube los archivos y actualiza sus rutas; sin esta opcion solo informa.",
        )

    def handle(self, *args, **options):
        if not getattr(settings, "SUPABASE_STORAGE_ENABLED", False):
            raise CommandError("Activa SUPABASE_STORAGE_ENABLED y configura las credenciales.")

        almacenamiento_local = FileSystemStorage(location=settings.MEDIA_ROOT)
        tareas = []
        destinos = (
            (VarianteColor, ("imagen", "imagen_hover")),
            (Coleccion, ("imagen",)),
            (ConfiguracionTienda, ("imagen_portada", "imagen_detalle", "imagen_footer")),
        )

        for modelo, nombres_campos in destinos:
            for objeto in modelo.objects.all().iterator():
                for nombre_campo in nombres_campos:
                    archivo = getattr(objeto, nombre_campo)
                    origen = archivo.name
                    if not origen:
                        continue
                    destino = (
                        _nombre_destino_variante(objeto, nombre_campo, origen)
                        if isinstance(objeto, VarianteColor)
                        else origen
                    )
                    etiqueta = (
                        f"VarianteColor #{objeto.pk} ({objeto.producto.slug} / "
                        f"{objeto.nombre_color}, {nombre_campo})"
                        if isinstance(objeto, VarianteColor)
                        else f"{modelo.__name__} #{objeto.pk} ({nombre_campo})"
                    )
                    tareas.append((modelo, objeto, nombre_campo, origen, destino, etiqueta))

        # Evita que dos registros escriban silenciosamente sobre el mismo objeto remoto.
        por_destino = {}
        for tarea in tareas:
            por_destino.setdefault(tarea[4], []).append(tarea)
        colisiones = {nombre: filas for nombre, filas in por_destino.items() if len(filas) > 1}
        if colisiones:
            detalles = "; ".join(
                f"{nombre}: {', '.join(fila[5] for fila in filas)}"
                for nombre, filas in colisiones.items()
            )
            raise CommandError(f"Nombres de destino duplicados; resuelve las variantes: {detalles}")

        contadores = {"listos": 0, "subidos": 0, "ya_en_nube": 0, "sin_local": 0}
        referenciados = {origen.replace("\\", "/") for _, _, _, origen, _, _ in tareas}

        for modelo, objeto, nombre_campo, origen, destino, etiqueta in tareas:
            if default_storage.exists(destino):
                contadores["ya_en_nube"] += 1
                self.stdout.write(f"Ya en nube: {origen} -> {destino} | {etiqueta}")
                if options["apply"] and origen != destino:
                    modelo.objects.filter(pk=objeto.pk).update(**{nombre_campo: destino})
                continue

            if not almacenamiento_local.exists(origen):
                contadores["sin_local"] += 1
                self.stdout.write(self.style.WARNING(f"No existe local: {origen} | {etiqueta}"))
                continue

            contadores["listos"] += 1
            if not options["apply"]:
                self.stdout.write(f"Se copiaria: {origen} -> {destino} | {etiqueta}")
                continue

            with almacenamiento_local.open(origen, "rb") as archivo_local:
                nuevo_nombre = default_storage.save(destino, File(archivo_local))
            modelo.objects.filter(pk=objeto.pk).update(**{nombre_campo: nuevo_nombre})
            contadores["subidos"] += 1
            self.stdout.write(self.style.SUCCESS(f"Subido: {origen} -> {nuevo_nombre} | {etiqueta}"))

        # Enumera archivos locales de variantes no vinculados a ningún campo; no los asigna ni sube.
        carpeta_variantes = almacenamiento_local.path("variantes")
        if os.path.isdir(carpeta_variantes):
            for raiz, _, archivos in os.walk(carpeta_variantes):
                for archivo in archivos:
                    ruta_local = os.path.join(raiz, archivo)
                    nombre = os.path.relpath(ruta_local, settings.MEDIA_ROOT).replace("\\", "/")
                    if nombre not in referenciados:
                        self.stdout.write(self.style.WARNING(f"Sin registro VarianteColor; no se sube: {nombre}"))

        accion = "Subidos" if options["apply"] else "Pendientes"
        self.stdout.write(
            f"{accion}: {contadores['listos']} | "
            f"Ya en nube: {contadores['ya_en_nube']} | "
            f"Sin copia local: {contadores['sin_local']}"
        )
