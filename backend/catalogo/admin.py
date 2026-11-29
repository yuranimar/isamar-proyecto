from django.contrib import admin
from .models import Producto, VarianteColor


class VarianteColorInline(admin.TabularInline):
    model = VarianteColor
    extra = 1


@admin.register(Producto)
class ProductoAdmin(admin.ModelAdmin):
    list_display = ("nombre", "categoria", "precio_cop", "estado", "orden")
    list_filter = ("estado", "categoria")
    search_fields = ("nombre", "categoria", "materiales")
    prepopulated_fields = {"slug": ("nombre",)}
    inlines = [VarianteColorInline]


@admin.register(VarianteColor)
class VarianteColorAdmin(admin.ModelAdmin):
    list_display = ("producto", "nombre_color", "hex_color", "es_principal")
    list_filter = ("es_principal",)
    search_fields = ("producto__nombre", "nombre_color")
