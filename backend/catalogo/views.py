from django.http import JsonResponse
from django.views.decorators.http import require_GET
from .models import Producto


def _resolver_imagen_url(request, variante):
    if variante.imagen:
        return request.build_absolute_uri(variante.imagen.url)
    return variante.imagen_url or ""


@require_GET
def lista_productos(request):
    productos = Producto.objects.prefetch_related("variantes").exclude(estado="pausado")
    data = []

    for p in productos:
        variantes = [
            {
                "id": v.id,
                "nombre_color": v.nombre_color,
                "hex_color": v.hex_color,
                "imagen_url": _resolver_imagen_url(request, v),
                "es_principal": v.es_principal,
            }
            for v in p.variantes.all()
        ]
        data.append(
            {
                "id": p.id,
                "nombre": p.nombre,
                "slug": p.slug,
                "categoria": p.categoria,
                "precio_cop": p.precio_cop,
                "estado": p.estado,
                "descripcion": p.descripcion,
                "dimensiones": p.dimensiones,
                "materiales": p.materiales,
                "cuidados": p.cuidados,
                "es_ilustrativa": p.es_ilustrativa,
                "variantes": variantes,
            }
        )

    return JsonResponse({"productos": data})
