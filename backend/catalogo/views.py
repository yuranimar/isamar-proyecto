from django.http import JsonResponse
from django.views.decorators.http import require_GET
from .models import ConfiguracionTienda, Producto


def _resolver_archivo_url(request, file_field, fallback_url=""):
    if file_field:
        return request.build_absolute_uri(file_field.url)
    return fallback_url or ""


def _serializar_variante(request, variante):
    return {
        "id": variante.id,
        "nombre_color": variante.nombre_color,
        "hex_color": variante.hex_color,
        "imagen_url": _resolver_archivo_url(request, variante.imagen, variante.imagen_url),
        "imagen_hover_url": _resolver_archivo_url(request, variante.imagen_hover, ""),
        "es_principal": variante.es_principal,
    }


def _serializar_producto(request, producto):
    coleccion = (
        producto.coleccion
        if producto.coleccion and producto.coleccion.activa
        else None
    )
    return {
        "id": producto.id,
        "nombre": producto.nombre,
        "slug": producto.slug,
        "categoria": producto.categoria,
        "coleccion_id": coleccion.id if coleccion else None,
        "coleccion_nombre": coleccion.nombre if coleccion else "",
        "coleccion_slug": coleccion.slug if coleccion else "",
        "coleccion_subtitulo": coleccion.subtitulo if coleccion else "",
        "coleccion_imagen_url": _resolver_archivo_url(request, coleccion.imagen) if coleccion else "",
        "precio_cop": producto.precio_cop,
        "estado": producto.estado,
        "descripcion": producto.descripcion,
        "dimensiones": producto.dimensiones,
        "materiales": producto.materiales,
        "cuidados": producto.cuidados,
        "es_ilustrativa": producto.es_ilustrativa,
        "variantes": [
            _serializar_variante(request, variante)
            for variante in producto.variantes.all()
        ],
    }


@require_GET
def lista_productos(request):
    productos = (
        Producto.objects.select_related("coleccion")
        .prefetch_related("variantes")
        .exclude(estado="pausado")
    )
    data = [_serializar_producto(request, producto) for producto in productos]
    return JsonResponse({"productos": data})


@require_GET
def configuracion_tienda(request):
    # Si hay filas heredadas duplicadas, prevalece la configuracion editada mas recientemente.
    cfg = ConfiguracionTienda.objects.order_by("-actualizado_en", "-id").first()
    if not cfg:
        return JsonResponse(
            {
                "configuracion": {
                    "etiqueta_coleccion": "PRIMERA COLECCIÓN",
                    "titulo_hero": "Lleva contigo lo hecho a mano",
                    "subtitulo_hero": "Bolsos y cosmetiqueras que realzan tu esencia con estilo y autenticidad.",
                    "imagen_portada_url": "",
                    "imagen_detalle_url": "",
                    "imagen_footer_url": "",
                }
            }
        )

    return JsonResponse(
        {
            "configuracion": {
                "etiqueta_coleccion": cfg.etiqueta_coleccion,
                "titulo_hero": cfg.titulo_hero,
                "subtitulo_hero": cfg.subtitulo_hero,
                "imagen_portada_url": _resolver_archivo_url(request, cfg.imagen_portada),
                "imagen_detalle_url": _resolver_archivo_url(request, cfg.imagen_detalle),
                "imagen_footer_url": _resolver_archivo_url(request, cfg.imagen_footer),
            }
        }
    )
