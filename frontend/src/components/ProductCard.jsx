import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { resolveAssetUrl } from "../utils/assetUrl";
import { capitalizarTexto } from "../utils/formatoTexto";
import { formatCOP, buildWhatsAppOrderUrl } from "../utils/whatsapp";
import { CrochetBagIcon } from "./CrochetCartDrawer";
import { CategoryBadgeIcon } from "./CategoryIcons";
import "./ProductCard.css";

const FOTO_GENERAL_RESPALDO =
  "/assets/galeria/bolso_tejido_elegancia/bolso_tejido_elegancia_portada.jpeg";

function obtenerRespaldoLocal(nombreProducto = "", color = "") {
  const prod = String(nombreProducto || "").toLowerCase();
  const col = String(color || "").toLowerCase();

  if (prod.includes("minimal")) {
    if (col.includes("burdeos")) return "/assets/galeria/bolso_minimal/burdeos.jpeg";
    if (col.includes("marfil")) return "/assets/galeria/bolso_minimal/marfil.jpeg";
    if (col.includes("hover")) return "/assets/galeria/bolso_minimal/hover.jpeg";
    return "/assets/galeria/bolso_minimal/portada.jpeg";
  }

  if (prod.includes("alexa") || prod.includes("cadena")) {
    if (col.includes("marfil")) return "/assets/galeria/bolso_cadena_chic/marfil.jpeg";
    if (col.includes("negro")) return "/assets/galeria/bolso_cadena_chic/negro.jpeg";
    if (col.includes("hover")) return "/assets/galeria/bolso_cadena_chic/hover.jpeg";
    return "/assets/galeria/bolso_cadena_chic/portada.jpeg";
  }

  return FOTO_GENERAL_RESPALDO;
}

export function normalizarProductoApi(producto) {
  const nombreFormateado = capitalizarTexto(producto?.nombre || "Pieza artesanal");
  const categoriaFormateada = capitalizarTexto(producto?.categoria || "Crochet");
  const variantesApi = Array.isArray(producto?.variantes) ? producto.variantes : [];

  const fotoFallback =
    producto?.fotoOriginal ||
    producto?.imagen_url ||
    variantesApi.find((v) => v?.imagen_url)?.imagen_url ||
    obtenerRespaldoLocal(nombreFormateado, "");

  const variantesMapeadas =
    variantesApi.length > 0
      ? variantesApi.map((v, idx) => {
          const colorFormateado = capitalizarTexto(
            (v.nombre_color || v.color || "Original").trim()
          );
          const respaldoColor = obtenerRespaldoLocal(
            nombreFormateado,
            v.nombre_color || v.color || ""
          );
          const imagenSubida = v.imagen_url || v.archivo || "";
          const hoverSubido = v.imagen_hover_url || v.imagen_hover || "";
          return {
            id: v.id ?? idx,
            color: colorFormateado,
            hex: v.hex_color || v.hex || "#460809",
            archivo: imagenSubida || respaldoColor,
            archivoHover: hoverSubido,
            respaldo: respaldoColor,
            esPrincipal: Boolean(v.es_principal),
            _ordenOriginal: idx,
          };
        })
      : [
          {
            id: "default",
            color: "Original",
            hex: "#460809",
            archivo: fotoFallback,
            archivoHover: "",
            respaldo: obtenerRespaldoLocal(nombreFormateado, ""),
            esPrincipal: true,
            _ordenOriginal: 0,
          },
        ];

  if (!variantesMapeadas.some((v) => v.esPrincipal)) {
    variantesMapeadas[0].esPrincipal = true;
  }

  const variantesColor = [...variantesMapeadas].sort((a, b) => {
    if (a.esPrincipal === b.esPrincipal) return a._ordenOriginal - b._ordenOriginal;
    return a.esPrincipal ? -1 : 1;
  });

  const indicePrincipal = 0;

  const precioCOP =
    producto?.precio_cop !== undefined && producto?.precio_cop !== null
      ? Number(producto.precio_cop)
      : Number(producto?.precioCOP) || 0;

  const disponible =
    producto?.disponible !== undefined
      ? Boolean(producto.disponible)
      : producto?.estado !== "agotado" && !producto?.es_ilustrativa;

  return {
    ...producto,
    nombre: nombreFormateado,
    categoria: categoriaFormateada,
    precioCOP,
    disponible,
    fotoOriginal: fotoFallback,
    medidas: producto?.dimensiones || producto?.medidas || "Consultar medidas",
    materiales: producto?.materiales || "Hilo tejido a mano",
    cuidados:
      producto?.cuidados || "Lavar a mano con agua fría y secar a la sombra",
    variantesColor,
    indicePrincipal,
  };
}

export default function ProductCard({
  producto,
  whatsappNumero = "573000000000",
  onSelectProduct,
  onAddToCart,
}) {
  const item = normalizarProductoApi(producto);
  const variantes = item.variantesColor;
  const [indiceColor, setIndiceColor] = useState(item.indicePrincipal || 0);
  const [hoverActivo, setHoverActivo] = useState(false);
  const [agregado, setAgregado] = useState(false);
  const [nivelRespaldo, setNivelRespaldo] = useState(0);

  const cardRef = useRef(null);
  const imgRef = useRef(null);
  const etiquetaColorRef = useRef(null);

  useEffect(() => {
    setIndiceColor(item.indicePrincipal || 0);
    setNivelRespaldo(0);
  }, [item.id, item.indicePrincipal]);

  const varianteActiva = variantes[indiceColor] || variantes[0];
  const fotoPortadaActiva = varianteActiva?.archivo || item.fotoOriginal || FOTO_GENERAL_RESPALDO;
  const otraVarianteConFoto = variantes.find(
    (v, idx) => idx !== indiceColor && v?.archivo && v.archivo !== fotoPortadaActiva
  );
  const fotoSecundaria =
    varianteActiva?.archivoHover || otraVarianteConFoto?.archivo || null;

  const rutaPrincipal =
    hoverActivo && fotoSecundaria ? fotoSecundaria : fotoPortadaActiva;

  const rutaSeleccionada =
    nivelRespaldo === 0
      ? rutaPrincipal
      : nivelRespaldo === 1
      ? varianteActiva?.respaldo || obtenerRespaldoLocal(item.nombre, varianteActiva?.color)
      : FOTO_GENERAL_RESPALDO;

  const imagenMostrada = resolveAssetUrl(rutaSeleccionada);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(cardRef.current, {
        y: 16,
        opacity: 0,
        duration: 0.45,
        ease: "power2.out",
        clearProps: "transform",
      });
    }, cardRef);
    return () => ctx.revert();
  }, []);

  const handleSelectColor = (nuevoIndice) => {
    if (nuevoIndice === indiceColor) return;
    setIndiceColor(nuevoIndice);
    setHoverActivo(false);
    setNivelRespaldo(0);

    if (imgRef.current) {
      gsap.fromTo(
        imgRef.current,
        { opacity: 0.4, scale: 1.02 },
        { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out", clearProps: "transform" }
      );
    }
    if (etiquetaColorRef.current) {
      gsap.fromTo(
        etiquetaColorRef.current,
        { y: -4, opacity: 0.5 },
        { y: 0, opacity: 1, duration: 0.25, ease: "power1.out", clearProps: "transform" }
      );
    }
  };

  const handleAdd = (e) => {
    e.stopPropagation();
    if (onAddToCart) {
      onAddToCart(item, varianteActiva);
    }
    setAgregado(true);
    window.setTimeout(() => setAgregado(false), 1100);
  };

  const waUrl = buildWhatsAppOrderUrl({
    numero: whatsappNumero,
    producto: item,
    variante: varianteActiva,
  });

  const badgeTexto =
    item.estado === "agotado"
      ? "Agotado"
      : item.disponible
      ? "Disponible"
      : "Por encargo";

  return (
    <article ref={cardRef} className="isamar-card">
      <div
        className="isamar-card__media"
        onMouseEnter={() => setHoverActivo(true)}
        onMouseLeave={() => setHoverActivo(false)}
        onClick={() => onSelectProduct && onSelectProduct(item, varianteActiva)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectProduct && onSelectProduct(item, varianteActiva);
          }
        }}
        aria-label={`Ver detalles de ${item.nombre}`}
      >
        {imagenMostrada ? (
          <img
            ref={imgRef}
            src={imagenMostrada}
            alt={`${item.nombre} - ${varianteActiva.color}`}
            className="isamar-card__img"
            onError={() => setNivelRespaldo((n) => Math.min(2, n + 1))}
          />
        ) : (
          <div className="isamar-card__placeholder">Sin foto</div>
        )}

        <span className="isamar-card__badge">{badgeTexto}</span>
      </div>

      <div className="isamar-card__body">
        <div className="isamar-card__top">
          <span
            className="isamar-card__categoria"
            style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}
          >
            <CategoryBadgeIcon categoria={item.categoria} size={13} />
            <span>{item.categoria}</span>
          </span>
          <button
            type="button"
            onClick={() => onSelectProduct && onSelectProduct(item, varianteActiva)}
            className="isamar-card__detail-link"
          >
            Ver detalle
          </button>
        </div>

        <h3 className="isamar-card__titulo">{item.nombre}</h3>
        <strong className="isamar-card__precio">{formatCOP(item.precioCOP)}</strong>

        <div className="isamar-card__swatches-block">
          <div className="isamar-card__color-label">
            <span>Color:</span>
            <strong ref={etiquetaColorRef}>{varianteActiva.color}</strong>
          </div>

          <div
            className="isamar-card__swatches"
            role="radiogroup"
            aria-label={`Colores disponibles para ${item.nombre}`}
          >
            {variantes.map((v, idx) => {
              const activa = idx === indiceColor;
              return (
                <button
                  key={`${item.id}-${v.id}-${v.color}`}
                  type="button"
                  onClick={() => handleSelectColor(idx)}
                  className={`isamar-swatch ${activa ? "is-active" : ""}`}
                  style={{ "--swatch-color": v.hex }}
                  title={v.color}
                  aria-label={`Seleccionar color ${v.color}`}
                  aria-checked={activa}
                  role="radio"
                >
                  <span className="isamar-swatch__dot" />
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="isamar-card__actions"
          style={{ display: "flex", flexDirection: "column", gap: "8px" }}
        >
          <button
            type="button"
            onClick={handleAdd}
            className="isamar-btn isamar-btn--primary"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              width: "100%",
              cursor: "pointer",
            }}
          >
            <CrochetBagIcon size={17} />
            <span>{agregado ? "✓ Agregado al bolsito!" : "Añadir al bolsito"}</span>
          </button>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="isamar-btn isamar-btn--outline"
          >
            Consultar por WhatsApp
          </a>
        </div>
      </div>
    </article>
  );
}
