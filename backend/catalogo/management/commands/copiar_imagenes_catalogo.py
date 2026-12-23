import hashlib
from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.files.storage import FileSystemStorage
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from catalogo.models import Producto, VarianteColor


GALERIAS = {
    "bolso-minimal": {
        "producto": "Bolso Minimal",
        "carpeta": "bolso_minimal",
        "frente": "portada.jpeg",
        "hover": "hover.jpeg",
        "colores": {"burdeos": "burdeos.jpeg", "marfil": "marfil.jpeg"},
    },
    "bolso-nudo-esencial": {
        "producto": "Bolso Nudo Esencial",
        "carpeta": "bolso_nudo_esencial",
        "frente": "portada.jpeg",
        "hover": "hover.jpeg",
        "colores": {"rosa": "rosa.jpeg", "verde": "verde.jpeg"},
    },
    "bolso-tejido-elegancia": {
        "producto": "Bolso Tejido Elegancia",
        "carpeta": "bolso_tejido_elegancia",
        "frente": "bolso_tejido_elegancia_portada.jpeg",
        "hover": "bolso_tejido_elegancia_hover.jpeg",
        "colores": {
            "borgona": "bolso_tejido_elegancia_borgona.jpeg",
            "fucsia": "bolso_tejido_elegancia_fuccia.jpeg",
            "morado": "bolso_tejido_elegancia_morado.jpeg",
        },
    },
    "cosmetiquera-dream": {
        "producto": "Cosmetiquera Dream",
        "carpeta": "cosmetiquera_dream",
        "frente": "portada.jpeg",
        "hover": "hover.jpeg",
        "colores": {"rojo": "color-2.jpeg", "cafe": "color-3.jpeg"},
    },
    "bolso-cadena-chic": {
        "producto": "Bolso Cadena Chic",
        "carpeta": "bolso_cadena_chic",
        "frente": "portada.jpeg",
        "hover": "hover.jpeg",
        "colores": {"marfil": "marfil.jpeg", "negro": "negro.jpeg"},
    },
}


def _hash_archivo(ruta):
    digest = hashlib.sha256()
    with ruta.open("rb") as archivo:
        for bloque in iter(lambda: archivo.read(1024 * 1024), b""):
            digest.update(bloque)
    return digest.hexdigest()


class Command(BaseCommand):
    help = "Copia imágenes de frontend/public a MEDIA_ROOT y las asocia a variantes existentes."

    def add_arguments(self, parser):
        parser.add_argument(
            "--apply",
            action="store_true",
            help="Copia archivos y actualiza las variantes; sin esta opción solo muestra el plan.",
        )
        parser.add_argument(
            "--replace",
            action="store_true",
            help="Reasocia campos de imagen que ya tienen un archivo; los archivos anteriores se conservan.",
        )

    def handle(self, *args, **options):
        raiz_proyecto = Path(settings.BASE_DIR).parent
        raiz_galeria = raiz_proyecto / "frontend" / "public" / "assets" / "galeria"
        almacenamiento_local = FileSystemStorage(location=settings.MEDIA_ROOT)
        contadores = {"copias": 0, "asociaciones": 0, "omitidas": 0}

        for slug_producto, datos in GALERIAS.items():
            producto = Producto.objects.filter(slug=slug_producto).first()
            if producto is None:
                producto = Producto.objects.filter(nombre__iexact=datos["producto"]).first()
            if producto is None:
                contadores["omitidas"] += 1
                self.stdout.write(
                    self.style.WARNING(
                        f"No existe {datos['producto']} en Django. "
                        "Crea el producto en el admin antes de asociar sus fotos."
                    )
                )
                continue

            principal = producto.variantes.filter(es_principal=True).first()
            if principal is None:
                contadores["omitidas"] += 1
                self.stdout.write(
                    self.style.WARNING(f"{datos['producto']} no tiene variante inicial; se omite su portada y hover.")
                )
                continue

            trabajos = [
                (principal, "imagen", datos["frente"]),
                (principal, "imagen_hover", datos["hover"]),
            ]
            variantes_mapeadas = {principal.pk}
            for color_slug, archivo in datos["colores"].items():
                variantes = [
                    variante
                    for variante in producto.variantes.all()
                    if slugify(variante.nombre_color) == color_slug
                ]
                if len(variantes) != 1:
                    contadores["omitidas"] += 1
                    motivo = "no existe" if not variantes else "está duplicada"
                    self.stdout.write(
                        self.style.WARNING(
                            f"{datos['producto']}: la variante '{color_slug}' {motivo}; "
                            f"no se crea ni se duplica ningún registro."
                        )
                    )
                    continue
                trabajos.append((variantes[0], "imagen", archivo))
                variantes_mapeadas.add(variantes[0].pk)

            for variante in producto.variantes.all():
                if not variante.imagen and variante.pk not in variantes_mapeadas:
                    contadores["omitidas"] += 1
                    self.stdout.write(
                        self.style.WARNING(
                            f"{datos['producto']}: no hay imagen fuente mapeada para "
                            f"la variante {variante.nombre_color}; se conserva sin cambios."
                        )
                    )

            for variante, campo, nombre_archivo in trabajos:
                origen = raiz_galeria / datos["carpeta"] / nombre_archivo
                if not origen.is_file():
                    contadores["omitidas"] += 1
                    self.stdout.write(self.style.WARNING(f"No existe archivo fuente: {origen}"))
                    continue

                actual = getattr(variante, campo).name
                if actual and not options["replace"]:
                    contadores["omitidas"] += 1
                    self.stdout.write(
                        f"Se conserva {datos['producto']} / {variante.nombre_color} / {campo}: {actual}"
                    )
                    continue

                tipo = "02-detalle" if campo == "imagen_hover" else "01-frente"
                color = slugify(variante.nombre_color) or "color"
                extension = origen.suffix.lower()
                destino = f"variantes/{slug_producto}__{color}__{tipo}{extension}"

                if almacenamiento_local.exists(destino):
                    ruta_destino = Path(almacenamiento_local.path(destino))
                    if _hash_archivo(ruta_destino) != _hash_archivo(origen):
                        contadores["omitidas"] += 1
                        self.stdout.write(
                            self.style.ERROR(
                                f"Conflicto en {destino}: ya existe otro contenido; no se sobrescribe."
                            )
                        )
                        continue
                    copiar = False
                else:
                    copiar = True

                descripcion = (
                    f"{datos['producto']} / {variante.nombre_color} / {campo}: "
                    f"{origen.relative_to(raiz_proyecto)} -> MEDIA_ROOT/{destino}"
                )
                if not options["apply"]:
                    self.stdout.write(f"Se copiaría y asociaría: {descripcion}")
                    continue

                if copiar:
                    with origen.open("rb") as archivo_origen:
                        almacenamiento_local.save(destino, File(archivo_origen))
                    contadores["copias"] += 1

                VarianteColor.objects.filter(pk=variante.pk).update(**{campo: destino})
                contadores["asociaciones"] += 1
                self.stdout.write(self.style.SUCCESS(f"Asociada: {descripcion}"))

        accion = "Aplicadas" if options["apply"] else "Planificadas"
        self.stdout.write(
            f"{accion}: {contadores['asociaciones']} asociaciones | "
            f"Copias nuevas: {contadores['copias']} | Omitidas: {contadores['omitidas']}"
        )
