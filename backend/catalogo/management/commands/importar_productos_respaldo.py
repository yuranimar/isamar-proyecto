from django.core.management.base import BaseCommand
from django.db.models import Max

from catalogo.models import Coleccion, Producto, VarianteColor


class Command(BaseCommand):
    help = "Agrega el producto faltante y prepara las fotos hover de las variantes principales."

    def handle(self, *args, **options):
        coleccion = Coleccion.objects.filter(nombre__iexact="Cadena Chic").first()
        if coleccion is None:
            ultimo_orden = Coleccion.objects.aggregate(max_orden=Max("orden"))["max_orden"] or 0
            coleccion = Coleccion.objects.create(
                categoria="Bolsos",
                nombre="Cadena Chic",
                subtitulo="Estilo estructurado con detalle de cadena.",
                activa=True,
                orden=ultimo_orden + 1,
            )
            self.stdout.write(self.style.SUCCESS("Colección Cadena Chic creada."))
        else:
            self.stdout.write("Colección Cadena Chic ya existe.")

        producto = Producto.objects.filter(nombre__iexact="Bolso Cadena Chic").first()
        if producto is None:
            ultimo_orden = Producto.objects.aggregate(max_orden=Max("orden"))["max_orden"] or 0
            producto = Producto.objects.create(
                coleccion=coleccion,
                nombre="Bolso Cadena Chic",
                categoria="Bolsos",
                precio_cop=0,
                estado="pausado",
                descripcion="Completar la descripción y el precio en el admin antes de publicar.",
                orden=ultimo_orden + 1,
            )
            self.stdout.write(self.style.SUCCESS("Bolso Cadena Chic creado y pausado."))
        else:
            self.stdout.write("Bolso Cadena Chic ya existe; se conservan sus datos.")

        variantes = (
            ("Borgoña", "#800020", True),
            ("Marfil", "#F4EFE6", False),
            ("Negro", "#1A1A1A", False),
        )
        for nombre_color, hex_color, principal in variantes:
            _, creada = VarianteColor.objects.get_or_create(
                producto=producto,
                nombre_color=nombre_color,
                defaults={"hex_color": hex_color, "es_principal": principal},
            )
            mensaje = f"Variante {nombre_color} "
            if creada:
                self.stdout.write(self.style.SUCCESS(mensaje + "creada; carga sus fotos en el admin."))
            else:
                self.stdout.write(mensaje + "ya existe; se conservan sus datos.")

        variante_borgona = producto.variantes.filter(nombre_color__iexact="Borgoña").first()
        if variante_borgona and not variante_borgona.es_principal:
            producto.variantes.exclude(pk=variante_borgona.pk).update(es_principal=False)
            VarianteColor.objects.filter(pk=variante_borgona.pk).update(es_principal=True)
            variante_borgona.refresh_from_db(fields=["imagen_hover"])

        if variante_borgona and not variante_borgona.imagen_hover:
            hover_anterior = (
                producto.variantes.exclude(pk=variante_borgona.pk)
                .exclude(imagen_hover="")
                .first()
            )
            if hover_anterior:
                ruta_hover = hover_anterior.imagen_hover.name
                VarianteColor.objects.filter(pk=variante_borgona.pk).update(
                    imagen_hover=ruta_hover
                )
                VarianteColor.objects.filter(pk=hover_anterior.pk).update(imagen_hover="")
                self.stdout.write(
                    "La foto hover existente se reasignó a la variante Borgoña; "
                    "el archivo físico se conserva."
                )

        self.stdout.write(
            "Bolso Cadena Chic queda pausado. Completa el precio y la descripción en el admin antes de publicarlo."
        )
