import re
import unicodedata

from django.db import models
from django.utils.text import slugify


def _generar_slug_unico(instance, base_text, field_name="slug"):
    base = slugify(base_text or "") or "item"
    slug = base
    model_cls = instance.__class__
    contador = 2
    while model_cls.objects.filter(**{field_name: slug}).exclude(pk=instance.pk).exists():
        slug = f"{base}-{contador}"
        contador += 1
    return slug


class Coleccion(models.Model):
    categoria = models.CharField("Categoría", max_length=80, blank=True, default="")
    nombre = models.CharField("Nombre de la colección", max_length=120)
    slug = models.SlugField("Slug", unique=True, blank=True)
    subtitulo = models.CharField("Subtítulo de la sección", max_length=240, blank=True)
    imagen = models.ImageField("Imagen de la colección", upload_to="colecciones/", blank=True, null=True)
    activa = models.BooleanField("Mostrar como sección", default=True)
    orden = models.PositiveIntegerField("Orden", default=0)

    class Meta:
        ordering = ["orden", "nombre"]
        verbose_name = "Colección (Sección)"
        verbose_name_plural = "Colecciones (Secciones)"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = _generar_slug_unico(self, self.nombre)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.nombre


class Producto(models.Model):
    CATEGORIAS = [
        ("Bolsos", "Bolsos"),
        ("Cosmetiqueras", "Cosmetiqueras"),
        ("Accesorios", "Accesorios"),
    ]

    ESTADOS = [
        ("disponible", "Disponible"),
        ("agotado", "Agotado"),
        ("pausado", "Pausado"),
    ]

    coleccion = models.ForeignKey(
        Coleccion,
        related_name="productos",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        verbose_name="Colección / Sección",
    )
    nombre = models.CharField("Nombre", max_length=120)
    slug = models.SlugField("Slug", unique=True, blank=True)
    categoria = models.CharField(
        "Categoría", max_length=80, default="Bolsos"
    )
    precio_cop = models.PositiveIntegerField("Precio (COP)")
    estado = models.CharField(
        "Estado", max_length=20, choices=ESTADOS, default="disponible"
    )
    descripcion = models.TextField("Descripción")
    dimensiones = models.CharField("Dimensiones", max_length=120, blank=True)
    materiales = models.CharField("Materiales", max_length=200, blank=True)
    cuidados = models.TextField("Cuidados", blank=True)
    es_ilustrativa = models.BooleanField("Imagen ilustrativa", default=False)
    orden = models.PositiveIntegerField("Orden", default=0)
    creado_en = models.DateTimeField("Creado en", auto_now_add=True)

    class Meta:
        ordering = ["orden", "nombre"]
        verbose_name = "Producto"
        verbose_name_plural = "Productos"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = _generar_slug_unico(self, self.nombre)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.nombre


class VarianteColor(models.Model):
    producto = models.ForeignKey(
        Producto,
        related_name="variantes",
        on_delete=models.CASCADE,
        verbose_name="Producto",
    )
    nombre_color = models.CharField("Nombre del color", max_length=60)
    hex_color = models.CharField("Código de color (HEX)", max_length=7, default="#460809")
    imagen = models.ImageField("Imagen principal (portada)", upload_to="variantes/", blank=True, null=True)
    imagen_hover = models.ImageField(
        "Imagen al pasar cursor (hover)",
        upload_to="variantes/hover/",
        blank=True,
        null=True,
    )
    imagen_url = models.URLField("URL de imagen (opcional)", blank=True)
    imagen_public_id = models.CharField("ID público en nube", max_length=255, blank=True)
    es_principal = models.BooleanField("Es variante principal", default=False)

    class Meta:
        ordering = ["id"]
        verbose_name = "Variante de color"
        verbose_name_plural = "Variantes de color"

    def _inferir_hex_si_defecto(self):
        hex_actual = (self.hex_color or "").strip()
        if (
            re.fullmatch(r"#[0-9a-fA-F]{6}", hex_actual)
            and hex_actual.lower() != "#460809"
        ):
            self.hex_color = hex_actual
            return

        def normalizar(texto):
            texto = unicodedata.normalize("NFKD", texto or "")
            sin_tildes = "".join(
                caracter for caracter in texto
                if not unicodedata.combining(caracter)
            )
            return sin_tildes.casefold().strip()

        nombre = normalizar(self.nombre_color)
        mapa = {
            "palo de rosa": "#c88a8b",
            "rosa palo": "#c88a8b",
            "azul marino": "#183153",
            "azul oscuro": "#24476e",
            "azul claro": "#7bb6d9",
            "verde oliva": "#708238",
            "verde oscuro": "#244b36",
            "verde claro": "#8aaa72",
            "blanco hueso": "#f5f2eb",
            "fucsia": "#d50078",
            "fuchsia": "#d50078",
            "borgona": "#800020",
            "burdeos": "#5e1620",
            "caramelo": "#9e5b28",
            "dorado": "#c59b27",
            "morado": "#5e3a78",
            "negro": "#1a1a1a",
            "black": "#1a1a1a",
            "marfil": "#f4efe6",
            "blanco": "#f5f2eb",
            "crema": "#efe6d5",
            "beige": "#d8c3a5",
            "arena": "#cbb594",
            "cafe": "#5c3a21",
            "miel": "#b57c3e",
            "vino": "#460809",
            "rojo": "#9e1b24",
            "rosa": "#d98a9c",
            "lila": "#9b7bb8",
            "azul": "#24476e",
            "verde": "#2f5d46",
            "gris": "#6e6e6e",
        }

        for clave, hex_val in sorted(
            mapa.items(), key=lambda item: len(normalizar(item[0])), reverse=True
        ):
            if normalizar(clave) in nombre:
                self.hex_color = hex_val
                return

        self.hex_color = "#460809"

    def save(self, *args, **kwargs):
        self._inferir_hex_si_defecto()
        super().save(*args, **kwargs)
        if self.producto_id:
            qs = VarianteColor.objects.filter(producto_id=self.producto_id)
            if self.es_principal:
                qs.exclude(pk=self.pk).filter(es_principal=True).update(es_principal=False)
            elif not qs.filter(es_principal=True).exists():
                primera = qs.order_by("id").first()
                if primera:
                    VarianteColor.objects.filter(pk=primera.pk).update(es_principal=True)
                    if primera.pk == self.pk:
                        self.es_principal = True

    def __str__(self):
        return f"{self.producto.nombre} - {self.nombre_color}"


class ConfiguracionTienda(models.Model):
    etiqueta_coleccion = models.CharField(
        "Etiqueta de colección", max_length=80, default="PRIMERA COLECCIÓN"
    )
    titulo_hero = models.CharField(
        "Título de portada", max_length=160, default="Lleva contigo lo hecho a mano"
    )
    subtitulo_hero = models.CharField(
        "Subtítulo de portada",
        max_length=240,
        default="Bolsos y cosmetiqueras que realzan tu esencia con estilo y autenticidad.",
    )
    imagen_portada = models.ImageField(
        "Imagen de portada (Hero)", upload_to="tienda/", blank=True, null=True
    )
    imagen_detalle = models.ImageField(
        "Imagen franja detalles", upload_to="tienda/", blank=True, null=True
    )
    imagen_footer = models.ImageField(
        "Imagen de footer", upload_to="tienda/", blank=True, null=True
    )
    actualizado_en = models.DateTimeField("Actualizado en", auto_now=True)

    class Meta:
        verbose_name = "Configuración de tienda (Portada y Footer)"
        verbose_name_plural = "Configuración de tienda (Portada y Footer)"

    def __str__(self):
        return "Configuración general ISAMAR"
