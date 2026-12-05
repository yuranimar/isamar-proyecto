import json
from django import forms
from django.contrib import admin
from django.urls import reverse
from django.utils.html import format_html
from .models import Coleccion, ConfiguracionTienda, Producto, VarianteColor


def _obtener_categorias_existentes(extra=None):
    base_cats = ["Bolsos", "Cosmetiqueras", "Accesorios"]
    valores = (
        base_cats
        + list(
            Producto.objects.exclude(categoria="").values_list("categoria", flat=True).distinct()
        )
        + list(
            Coleccion.objects.exclude(categoria="").values_list("categoria", flat=True).distinct()
        )
    )
    if extra:
        valores.append(extra)
    limpias = []
    vistas = set()
    for item in valores:
        txt = (item or "").strip()
        if txt and txt.lower() not in vistas:
            vistas.add(txt.lower())
            limpias.append(txt)
    return limpias


class VarianteColorForm(forms.ModelForm):
    class Meta:
        model = VarianteColor
        fields = "__all__"
        widgets = {
            "hex_color": forms.TextInput(
                attrs={
                    "type": "color",
                    "style": "width: 56px; height: 30px; padding: 2px; cursor: pointer;",
                }
            ),
        }


class ColeccionAdminForm(forms.ModelForm):
    class Meta:
        model = Coleccion
        fields = "__all__"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        actual = (self.instance.categoria or "").strip() if self.instance and self.instance.pk else ""
        cats = _obtener_categorias_existentes(actual)
        choices = [("", "--- Selecciona una categoría ---")] + [(c, c) for c in cats]
        self.fields["categoria"].widget = forms.Select(
            choices=choices,
            attrs={"style": "min-width: 220px;"},
        )


class ProductoAdminForm(forms.ModelForm):
    class Meta:
        model = Producto
        fields = "__all__"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        actual = (self.instance.categoria or "").strip() if self.instance and self.instance.pk else ""
        cats = _obtener_categorias_existentes(actual)
        choices = [("", "--- Selecciona una categoría ---")] + [(c, c) for c in cats]
        self.fields["categoria"].widget = forms.Select(
            choices=choices,
            attrs={"id": "id_categoria", "style": "min-width: 220px;"},
        )

        mapa_cat_col = {}
        col_a_cat = {}
        todas_cols = list(Coleccion.objects.all().order_by("orden", "nombre"))
        for col in todas_cols:
            cat_key = (col.categoria or "").strip().lower()
            if cat_key:
                col_a_cat[str(col.id)] = (col.categoria or "").strip()
                mapa_cat_col.setdefault(cat_key, [])
                if col.id not in mapa_cat_col[cat_key]:
                    mapa_cat_col[cat_key].append(col.id)

        col_choices = [("", "--- Elige una colección ---")] + [(c.id, str(c)) for c in todas_cols]
        self.fields["coleccion"].widget = forms.Select(
            choices=col_choices,
            attrs={
                "id": "id_coleccion",
                "data-cat-colecciones": json.dumps(mapa_cat_col),
                "data-col-categoria": json.dumps(col_a_cat),
                "style": "min-width: 220px;",
            },
        )

    class Media:
        js = ("catalogo/js/admin_categoria_coleccion.js",)


class VarianteColorInline(admin.TabularInline):
    model = VarianteColor
    form = VarianteColorForm
    extra = 1
    fields = ("nombre_color", "hex_color", "imagen", "imagen_hover", "es_principal")


@admin.register(Coleccion)
class ColeccionAdmin(admin.ModelAdmin):
    form = ColeccionAdminForm
    list_display = ("nombre", "categoria", "activa", "orden")
    list_filter = ("categoria", "activa")
    search_fields = ("nombre", "categoria", "subtitulo")
    prepopulated_fields = {"slug": ("nombre",)}
    fields = ("categoria", "nombre", "slug", "subtitulo", "imagen", "activa", "orden")


@admin.register(Producto)
class ProductoAdmin(admin.ModelAdmin):
    form = ProductoAdminForm
    list_display = (
        "nombre",
        "categoria",
        "coleccion",
        "precio_cop",
        "estado",
        "orden",
        "acciones_rapidas",
    )
    list_filter = ("estado", "categoria", "coleccion")
    search_fields = ("nombre", "categoria", "coleccion__nombre")
    prepopulated_fields = {"slug": ("nombre",)}
    inlines = [VarianteColorInline]
    fieldsets = (
        (
            "Clasificación",
            {
                "fields": ("categoria", "coleccion"),
            },
        ),
        (
            "Información principal",
            {
                "fields": ("nombre", "slug", "precio_cop", "estado", "descripcion", "orden"),
            },
        ),
        (
            "Detalles de la pieza",
            {
                "fields": ("dimensiones", "materiales", "cuidados"),
                "classes": ("collapse",),
            },
        ),
    )

    @admin.display(description="Acciones")
    def acciones_rapidas(self, obj):
        edit_url = reverse("admin:catalogo_producto_change", args=[obj.pk])
        del_url = reverse("admin:catalogo_producto_delete", args=[obj.pk])
        return format_html(
            '<a href="{}" style="margin-right:10px;font-weight:700;">Modificar</a>'
            '<a href="{}" style="color:#991b1b;font-weight:700;">Borrar</a>',
            edit_url,
            del_url,
        )

    def save_related(self, request, form, formsets, change):
        super().save_related(request, form, formsets, change)
        producto = form.instance
        variantes = list(producto.variantes.order_by("id"))
        if not variantes:
            return
        marcadas = [v for v in variantes if v.es_principal]
        elegida = marcadas[-1] if marcadas else variantes[0]
        for v in variantes:
            debe_ser = (v.pk == elegida.pk)
            if v.es_principal != debe_ser:
                VarianteColor.objects.filter(pk=v.pk).update(es_principal=debe_ser)


@admin.register(VarianteColor)
class VarianteColorAdmin(admin.ModelAdmin):
    form = VarianteColorForm
    list_display = ("vista_imagen", "producto", "nombre_color", "hex_color", "es_principal")
    list_display_links = ("vista_imagen", "producto")
    list_filter = ("es_principal", "producto__categoria", "producto__coleccion")
    search_fields = ("producto__nombre", "nombre_color")
    fields = ("producto", "nombre_color", "hex_color", "imagen", "imagen_hover", "es_principal")

    @admin.display(description="Imagen")
    def vista_imagen(self, obj):
        if obj.imagen:
            return format_html(
                '<img src="{}" alt="{}" style="width:44px;height:44px;object-fit:cover;border-radius:6px;border:1px solid #dfd2c0;" />',
                obj.imagen.url,
                obj.nombre_color,
            )
        return "Sin foto"


@admin.register(ConfiguracionTienda)
class ConfiguracionTiendaAdmin(admin.ModelAdmin):
    list_display = ("__str__", "actualizado_en")
