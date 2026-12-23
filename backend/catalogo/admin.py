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

    class Media:
        js = ("catalogo/js/admin_variante_colores.js",)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["nombre_color"].label = "Color de la variante"
        self.fields["nombre_color"].help_text = "Nombre del color que verá el cliente."
        self.fields["hex_color"].label = "Color del selector"
        self.fields["hex_color"].help_text = "Tono que se muestra en el selector de colores."
        self.fields["imagen"].label = "Foto principal (frente)"
        self.fields["imagen"].help_text = "Imagen principal de este producto y color."
        self.fields["imagen_hover"].label = "Hover de la primera foto (otro estilo)"
        self.fields["imagen_hover"].help_text = (
            "Esta es la segunda foto que aparece al pasar el cursor sobre la primera. "
            "Úsala solo para mostrar otro estilo; en las variantes de color adicionales, déjala vacía."
        )
        self.fields["es_principal"].label = "Mostrar como color inicial"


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


class ConfiguracionTiendaAdminForm(forms.ModelForm):
    class Meta:
        model = ConfiguracionTienda
        fields = "__all__"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["etiqueta_coleccion"].label = "Texto pequeño de colección en inicio"
        self.fields["etiqueta_coleccion"].help_text = "Rótulo decorativo de la portada; no es una colección del catálogo."
        self.fields["titulo_hero"].label = "Título principal de inicio"
        self.fields["subtitulo_hero"].label = "Descripción breve de inicio"
        self.fields["imagen_portada"].label = "Foto principal de inicio"
        self.fields["imagen_detalle"].label = "Foto de la franja informativa"
        self.fields["imagen_footer"].label = "Foto decorativa del pie de página"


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


class VarianteColorInline(admin.StackedInline):
    model = VarianteColor
    form = VarianteColorForm
    extra = 0
    show_change_link = False
    readonly_fields = ("vista_imagen", "vista_imagen_hover")
    fieldsets = (
        (
            "Color de esta variante",
            {"fields": ("nombre_color", "hex_color", "es_principal")},
        ),
        (
            "Foto del color y hover inicial",
            {
                "fields": (
                    "imagen",
                    "vista_imagen",
                    "imagen_hover",
                    "vista_imagen_hover",
                ),
                "description": (
                    "La primera foto tiene una segunda imagen de otro estilo al pasar el cursor. "
                    "Las fotos de los demás colores solo muestran su color y no llevan hover."
                ),
            },
        ),
    )

    def get_extra(self, request, obj=None, **kwargs):
        # Al crear el producto ofrece una fila inicial; al editar evita una fila vac�a extra.
        return 1 if obj is None else 0

    @admin.display(description="Vista previa de la foto principal")
    def vista_imagen(self, obj):
        if not obj or not obj.imagen:
            return "Todavía no hay foto principal."
        return format_html(
            '<img src="{}" alt="{} en color {}" style="max-width:220px;max-height:180px;object-fit:contain;border:1px solid #dfd2c0;border-radius:8px;padding:4px;" />',
            obj.imagen.url,
            obj.producto.nombre,
            obj.nombre_color,
        )

    @admin.display(description="Vista previa del hover de estilo")
    def vista_imagen_hover(self, obj):
        if not obj or not obj.imagen_hover:
            return "Sin foto secundaria (opcional)."
        return format_html(
            '<img src="{}" alt="Otro estilo de {}" style="max-width:220px;max-height:180px;object-fit:contain;border:1px solid #dfd2c0;border-radius:8px;padding:4px;" />',
            obj.imagen_hover.url,
            obj.producto.nombre,
        )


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


@admin.register(ConfiguracionTienda)
class ConfiguracionTiendaAdmin(admin.ModelAdmin):
    form = ConfiguracionTiendaAdminForm
    list_display = ("__str__", "actualizado_en")
    fieldsets = (
        (
            "Textos de la página de inicio",
            {
                "fields": ("etiqueta_coleccion", "titulo_hero", "subtitulo_hero"),
                "description": "Contenido general de la portada; no modifica nombres ni datos de productos.",
            },
        ),
        (
            "Imágenes generales del sitio",
            {
                "fields": ("imagen_portada", "imagen_detalle", "imagen_footer"),
                "description": "Estas fotos son de inicio y pie de página. Las fotos del catálogo se editan dentro de cada producto.",
            },
        ),
    )

    def get_queryset(self, request):
        queryset = super().get_queryset(request)
        configuracion_principal_id = (
            ConfiguracionTienda.objects.order_by("-actualizado_en", "-id")
            .values_list("id", flat=True)
            .first()
        )
        if configuracion_principal_id is None:
            return queryset.none()
        return queryset.filter(id=configuracion_principal_id)

    def has_add_permission(self, request):
        if ConfiguracionTienda.objects.exists():
            return False
        return super().has_add_permission(request)

    def has_delete_permission(self, request, obj=None):
        return False
