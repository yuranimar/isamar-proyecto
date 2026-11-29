from django.contrib import admin
from .models import Coleccion, ConfiguracionTienda, Producto, VarianteColor


class VarianteColorInline(admin.TabularInline):
    model = VarianteColor
    extra = 1
    fields = ("nombre_color", "hex_color", "imagen", "imagen_hover", "es_principal")


@admin.register(Coleccion)
class ColeccionAdmin(admin.ModelAdmin):
    list_display = ("nombre", "activa", "orden")
    list_filter = ("activa",)
    search_fields = ("nombre", "subtitulo")
    prepopulated_fields = {"slug": ("nombre",)}


@admin.register(Producto)
class ProductoAdmin(admin.ModelAdmin):
    list_display = ("nombre", "categoria", "coleccion", "precio_cop", "estado", "orden")
    list_filter = ("estado", "categoria", "coleccion")
    search_fields = ("nombre", "categoria", "materiales")
    prepopulated_fields = {"slug": ("nombre",)}
    inlines = [VarianteColorInline]


@admin.register(VarianteColor)
class VarianteColorAdmin(admin.ModelAdmin):
    list_display = ("producto", "nombre_color", "hex_color", "es_principal")
    list_filter = ("es_principal",)
    search_fields = ("producto__nombre", "nombre_color")


@admin.register(ConfiguracionTienda)
class ConfiguracionTiendaAdmin(admin.ModelAdmin):
    list_display = ("__str__", "titulo_hero", "actualizado_en")
