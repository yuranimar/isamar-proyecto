from django.db import models


class Producto(models.Model):
    ESTADOS = [
        ("disponible", "Disponible"),
        ("agotado", "Agotado"),
        ("pausado", "Pausado"),
    ]

    nombre = models.CharField("Nombre", max_length=120)
    slug = models.SlugField("Slug", unique=True)
    categoria = models.CharField("Categoría", max_length=80)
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
    imagen = models.ImageField("Imagen", upload_to="variantes/", blank=True, null=True)
    imagen_url = models.URLField("URL de imagen (opcional)", blank=True)
    imagen_public_id = models.CharField("ID público en nube", max_length=255, blank=True)
    es_principal = models.BooleanField("Es variante principal", default=False)

    class Meta:
        verbose_name = "Variante de color"
        verbose_name_plural = "Variantes de color"

    def __str__(self):
        return f"{self.producto.nombre} - {self.nombre_color}"
