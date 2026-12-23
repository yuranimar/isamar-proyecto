"""Migra galerías de frontend/public a los ImageField de variantes existentes.

La ejecución es de solo lectura por defecto. Use --apply para escribir. Respeta
los upload_to de VarianteColor (variantes/ y variantes/hover/). Si
SUPABASE_STORAGE_ENABLED está activo, default_storage apunta al storage S3 de
Supabase; en caso contrario escribe en MEDIA_ROOT local.
"""
import hashlib
from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from catalogo.models import Producto, VarianteColor


GALERIAS = {
    "bolso-minimal": {
        "nombre": "Bolso Minimal", "carpeta": "bolso_minimal",
        "principal": ("portada.jpeg", "hover.jpeg"),
        "colores": {"burdeos": "burdeos.jpeg", "marfil": "marfil.jpeg"},
    },
    "bolso-nudo-esencial": {
        "nombre": "Bolso Nudo Esencial", "carpeta": "bolso_nudo_esencial",
        "principal": ("portada.jpeg", "hover.jpeg"),
        "colores": {"rosa": "rosa.jpeg", "verde": "verde.jpeg"},
    },
    "bolso-tejido-elegancia": {
        "nombre": "Bolso Tejido Elegancia", "carpeta": "bolso_tejido_elegancia",
        "principal": ("bolso_tejido_elegancia_portada.jpeg", "bolso_tejido_elegancia_hover.jpeg"),
        "colores": {
            "borgona": "bolso_tejido_elegancia_borgona.jpeg",
            "fucsia": "bolso_tejido_elegancia_fuccia.jpeg",
            "morado": "bolso_tejido_elegancia_morado.jpeg",
        },
    },
    "cosmetiquera-dream": {
        "nombre": "Cosmetiquera Dream", "carpeta": "cosmetiquera_dream",
        "principal": ("portada.jpeg", "hover.jpeg"),
        "colores": {"rojo": "color-2.jpeg", "cafe": "color-3.jpeg"},
    },
    "bolso-cadena-chic": {
        "nombre": "Bolso Cadena Chic", "carpeta": "bolso_cadena_chic",
        "principal": ("portada.jpeg", "hover.jpeg"),
        "colores": {"marfil": "marfil.jpeg", "negro": "negro.jpeg"},
    },
}


def _hash(ruta):
    digest = hashlib.sha256()
    with ruta.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


class Command(BaseCommand):
    help = "Migra las fotos de frontend/public a variantes existentes (dry-run por defecto)."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Muestra el plan sin cambios (predeterminado).")
        parser.add_argument("--apply", action="store_true", help="Copia archivos y actualiza los ImageField.")
        parser.add_argument("--replace-fields", action="store_true", help="Reasigna campos ocupados; conserva archivos anteriores.")

    def handle(self, *args, **options):
        if options["dry_run"] and options["apply"]:
            self.stderr.write(self.style.ERROR("Usa --dry-run o --apply, no ambos."))
            return
        aplicar = options["apply"]
        raiz = Path(settings.BASE_DIR).parent
        galeria = raiz / "frontend" / "public" / "assets" / "galeria"
        esperados = set()
        contadores = {"asociaciones": 0, "copias": 0, "omitidas": 0}

        for slug_producto, datos in GALERIAS.items():
            producto = Producto.objects.filter(slug=slug_producto).first()
            if producto is None:
                producto = Producto.objects.filter(nombre__iexact=datos["nombre"]).first()
            if producto is None:
                self.stdout.write(self.style.WARNING(f"Producto sin coincidencia en BD: {datos['nombre']}"))
                contadores["omitidas"] += 1
                continue

            principal = list(producto.variantes.filter(es_principal=True))
            if len(principal) != 1:
                self.stdout.write(self.style.WARNING(
                    f"{datos['nombre']}: se esperaba una variante principal y hay {len(principal)}; portada/hover omitidos."
                ))
                contadores["omitidas"] += 1
                principal_variante = None
            else:
                principal_variante = principal[0]

            trabajos = []
            if principal_variante:
                frente, hover = datos["principal"]
                trabajos.extend(((principal_variante, "imagen", frente), (principal_variante, "imagen_hover", hover)))
            variantes = list(producto.variantes.all())
            for color_slug, archivo in datos["colores"].items():
                coincidencias = [v for v in variantes if slugify(v.nombre_color) == color_slug]
                if len(coincidencias) != 1:
                    causa = "no existe" if not coincidencias else "es ambiguo (duplicado)"
                    self.stdout.write(self.style.WARNING(
                        f"{datos['nombre']}: color '{color_slug}' {causa}; no se crea ninguna variante."
                    ))
                    contadores["omitidas"] += 1
                    continue
                trabajos.append((coincidencias[0], "imagen", archivo))

            mapeadas = {v.pk for v, _, _ in trabajos}
            for variante in variantes:
                if variante.pk not in mapeadas and not variante.imagen:
                    self.stdout.write(self.style.WARNING(
                        f"Variante sin foto asignada: {producto.slug} / {variante.nombre_color} (HEX {variante.hex_color})"
                    ))

            for variante, campo, nombre_archivo in trabajos:
                origen = galeria / datos["carpeta"] / nombre_archivo
                esperados.add(origen.resolve())
                if not origen.is_file():
                    self.stdout.write(self.style.WARNING(f"Falta archivo fuente: {origen.relative_to(raiz)}"))
                    contadores["omitidas"] += 1
                    continue
                actual = getattr(variante, campo)
                if actual and not options["replace_fields"]:
                    self.stdout.write(f"Se conserva campo existente: {producto.slug}/{variante.nombre_color}/{campo}={actual.name}")
                    contadores["omitidas"] += 1
                    continue

                subdir = "variantes/hover" if campo == "imagen_hover" else "variantes"
                tipo = "02-detalle" if campo == "imagen_hover" else "01-frente"
                destino = f"{subdir}/{producto.slug}__{slugify(variante.nombre_color) or 'color'}__{tipo}{origen.suffix.lower()}"
                mismo = False
                if default_storage.exists(destino):
                    with default_storage.open(destino, "rb") as existente:
                        digest = hashlib.sha256()
                        for chunk in iter(lambda: existente.read(1024 * 1024), b""):
                            digest.update(chunk)
                    mismo = digest.hexdigest() == _hash(origen)
                    if not mismo:
                        self.stdout.write(self.style.ERROR(f"Conflicto: {destino} ya existe con otro contenido; omitido."))
                        contadores["omitidas"] += 1
                        continue

                accion = "Ya existe idéntico" if mismo else "Copiaría"
                self.stdout.write(
                    f"{accion}: {origen.relative_to(raiz)} -> {destino} | "
                    f"VarianteColor #{variante.pk} ({producto.slug} / {variante.nombre_color}, {campo}, HEX {variante.hex_color})"
                )
                if aplicar:
                    if not mismo:
                        with origen.open("rb") as stream:
                            guardado = default_storage.save(destino, File(stream))
                        if guardado != destino:
                            self.stdout.write(self.style.ERROR(f"Storage cambió el destino a {guardado}; no se actualizó el campo."))
                            contadores["omitidas"] += 1
                            continue
                        contadores["copias"] += 1
                    VarianteColor.objects.filter(pk=variante.pk).update(**{campo: destino})
                    contadores["asociaciones"] += 1

        self.stdout.write("Archivos de imagen sin mapeo en galeria:")
        carpetas_catalogo = {datos["carpeta"] for datos in GALERIAS.values()}
        for ruta in sorted(galeria.rglob("*")):
            es_carpeta_catalogo = ruta.relative_to(galeria).parts[0] in carpetas_catalogo
            if (
                es_carpeta_catalogo
                and ruta.is_file()
                and ruta.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".gif"}
                and ruta.resolve() not in esperados
            ):
                self.stdout.write(f"  {ruta.relative_to(raiz)}")
        self.stdout.write("Logos, fotos hero y otros recursos de marca no se consideran imágenes de catálogo.")
        prefijo = "Aplicado" if aplicar else "Dry-run"
        self.stdout.write(self.style.SUCCESS(
            f"{prefijo}: copias={contadores['copias']} | asociaciones={contadores['asociaciones']} | omitidas={contadores['omitidas']}"
        ))
