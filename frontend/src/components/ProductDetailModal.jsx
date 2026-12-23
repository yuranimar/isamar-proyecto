import { useEffect, useState } from "react";
import { resolveAssetUrl } from "../utils/assetUrl";
import { formatCOP, buildWhatsAppOrderUrl } from "../utils/whatsapp";
import { normalizarProductoApi } from "./ProductCard";
import { CrochetBagIcon } from "./CrochetCartDrawer";
import "./ProductDetailModal.css";

export default function ProductDetailModal({
  producto,
  varianteInicial,
  whatsappNumero = "573000000000",
  onClose,
  onAddToCart,
}) {
  const item = producto ? normalizarProductoApi(producto) : null;
  const variantes = item?.variantesColor || [];

  const indiceInicial = Math.max(
    0,
    variantes.findIndex(
      (v) =>
        (varianteInicial?.id !== undefined && v.id === varianteInicial?.id) ||
        v.color === (varianteInicial?.color || varianteInicial?.nombre_color)
    )
  );

  const [indiceColor, setIndiceColor] = useState(indiceInicial);
  const [imagenError, setImagenError] = useState(false);

  useEffect(() => {
    setIndiceColor(indiceInicial);
    setImagenError(false);
  }, [item?.id, indiceInicial]);

  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const varianteActiva = variantes[indiceColor] || variantes[0];

  const waUrl = buildWhatsAppOrderUrl({
    numero: whatsappNumero,
    producto: item,
    variante: varianteActiva,
  });

  return (
    <div
      className="isamar-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="isamar-modal-title"
    >
      <div className="isamar-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="isamar-modal__close"
          onClick={onClose}
          aria-label="Cerrar detalle del producto"
        >
          ×
        </button>

        <div className="isamar-modal__grid">
          <div className="isamar-modal__media">
            {varianteActiva?.archivo && !imagenError ? (
              <img
                src={resolveAssetUrl(varianteActiva.archivo)}
                alt={`${item.nombre} en color ${varianteActiva?.color || "Original"}`}
                className="isamar-modal__img"
                onError={() => setImagenError(true)}
              />
            ) : (
              <div className="isamar-card__placeholder">Sin foto disponible</div>
            )}
          </div>

          <div className="isamar-modal__info">
            <span className="isamar-modal__categoria">{item.categoria || "Crochet"}</span>
            <h2 id="isamar-modal-title" className="isamar-modal__titulo">
              {item.nombre}
            </h2>
            <p className="isamar-modal__precio">{formatCOP(item.precioCOP)}</p>

            <p className="isamar-modal__estado">
              Estado:{" "}
              <strong>
                {item.estado === "agotado"
                  ? "Agotado"
                  : item.disponible
                  ? "Disponible / Elaboración artesanal"
                  : "Por encargo"}
              </strong>
            </p>

            {item.descripcion && (
              <p className="isamar-modal__descripcion">{item.descripcion}</p>
            )}

            <div className="isamar-modal__swatches-wrap">
              <span className="isamar-modal__color-label">
                Color elegido: <strong>{varianteActiva?.color || "Original"}</strong>
              </span>
              <div className="isamar-modal__swatches">
                {variantes.map((v, idx) => (
                  <button
                    key={`${item.id}-modal-${v.id}-${v.color}`}
                    type="button"
                    onClick={() => {
                      setIndiceColor(idx);
                      setImagenError(false);
                    }}
                    className={`isamar-modal__swatch ${
                      idx === indiceColor ? "is-active" : ""
                    }`}
                    style={{ "--swatch-color": v.hex }}
                    title={v.color}
                    aria-label={`Elegir color ${v.color}`}
                  />
                ))}
              </div>
            </div>

            <dl className="isamar-modal__specs">
              <div>
                <dt>Medidas</dt>
                <dd>{item.medidas}</dd>
              </div>
              <div>
                <dt>Materiales</dt>
                <dd>{item.materiales}</dd>
              </div>
              <div>
                <dt>Cuidados</dt>
                <dd>{item.cuidados}</dd>
              </div>
            </dl>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                marginTop: "14px",
              }}
            >
              {onAddToCart && (
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(item, varianteActiva);
                    onClose();
                  }}
                  className="isamar-btn isamar-btn--primary isamar-modal__cta"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    cursor: "pointer",
                  }}
                >
                  <CrochetBagIcon size={18} />
                  <span>Añadir ({varianteActiva?.color || "Original"})</span>
                </button>
              )}

              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="isamar-btn isamar-btn--outline isamar-modal__cta"
              >
                Confirmar pedido por WhatsApp ({varianteActiva?.color || "Original"})
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
