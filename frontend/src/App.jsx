import { useEffect, useMemo, useState } from "react";
import { obtenerProductos } from "./services/catalogoApi";
import logoIsamar from "./assets/public/assets/galeria/01_Logos/logo_isamar_principal.jpeg";

const WHATSAPP_NUMERO = "573000000000"; // Cambia por el n?mero real de ISAMAR con c?digo de pa?s

const ETIQUETA_ESTADO = {
  disponible: "Disponible",
  agotado: "Agotado",
  pausado: "Pausado",
};

function formatearCOP(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(valor);
}

function seleccionarVarianteInicial(variantes = []) {
  if (!Array.isArray(variantes) || variantes.length === 0) return null;
  return variantes.find((v) => v.es_principal) || variantes[0];
}

function construirEnlaceWhatsApp(producto, varianteActiva) {
  const colorTexto = varianteActiva?.nombre_color
    ? ` en color ${varianteActiva.nombre_color}`
    : "";
  const mensaje = `Hola ISAMAR, me interesa el producto "${producto.nombre}"${colorTexto} (${formatearCOP(producto.precio_cop)}). ?Est? disponible?`;
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensaje)}`;
}

function TarjetaProducto({ producto }) {
  const variantes = Array.isArray(producto.variantes) ? producto.variantes : [];
  const [varianteActiva, setVarianteActiva] = useState(() =>
    seleccionarVarianteInicial(variantes)
  );
  const [detalleAbierto, setDetalleAbierto] = useState(false);

  useEffect(() => {
    setVarianteActiva(seleccionarVarianteInicial(variantes));
  }, [producto.id, variantes.length]);

  const imagenActual = varianteActiva?.imagen_url || "";
  const colorActual = varianteActiva?.nombre_color || "Original";
  const badgeTexto =
    producto.estado === "agotado"
      ? "Agotado"
      : producto.es_ilustrativa
      ? "Por encargo"
      : "";

  return (
    <article className="isamar-card">
      <div className="isamar-card__media">
        {imagenActual ? (
          <img
            src={imagenActual}
            alt={`${producto.nombre} - ${colorActual}`}
            className="isamar-card__img"
          />
        ) : (
          <div className="isamar-card__placeholder">
            <span>Sin foto cargada</span>
          </div>
        )}

        {badgeTexto && <span className="isamar-badge">{badgeTexto}</span>}

        <button
          type="button"
          className="isamar-detail-btn"
          onClick={() => setDetalleAbierto((prev) => !prev)}
        >
          {detalleAbierto ? "Ocultar" : "Ver detalle"}
        </button>
      </div>

      <div className="isamar-card__body">
        <span className="isamar-card__category">
          {producto.categoria || "Crochet"}
        </span>
        <h2 className="isamar-card__title">{producto.nombre}</h2>
        <p className="isamar-card__price">{formatearCOP(producto.precio_cop)}</p>

        <div className="isamar-variants">
          <span className="isamar-variants__label">
            Color: <strong>{colorActual}</strong>
          </span>

          {variantes.length > 0 ? (
            <div className="isamar-swatches" role="group" aria-label="Colores disponibles">
              {variantes.map((variante) => {
                const activa = varianteActiva?.id === variante.id;
                return (
                  <button
                    key={variante.id}
                    type="button"
                    title={variante.nombre_color}
                    aria-label={variante.nombre_color}
                    onClick={() => setVarianteActiva(variante)}
                    className={`isamar-swatch ${activa ? "isamar-swatch--active" : ""}`}
                    style={{ backgroundColor: variante.hex_color || "#460809" }}
                  />
                );
              })}
            </div>
          ) : (
            <span className="isamar-variants__empty">
              {ETIQUETA_ESTADO[producto.estado] || "Disponible"}
            </span>
          )}
        </div>

        {detalleAbierto && (
          <div className="isamar-card__extra">
            {producto.descripcion && <p>{producto.descripcion}</p>}
            {producto.materiales && (
              <p>
                <strong>Materiales:</strong> {producto.materiales}
              </p>
            )}
            {producto.dimensiones && (
              <p>
                <strong>Dimensiones:</strong> {producto.dimensiones}
              </p>
            )}
            {producto.cuidados && (
              <p>
                <strong>Cuidados:</strong> {producto.cuidados}
              </p>
            )}
          </div>
        )}

        <a
          href={construirEnlaceWhatsApp(producto, varianteActiva)}
          target="_blank"
          rel="noreferrer"
          className="isamar-wa-btn"
        >
          Consultar por WhatsApp
        </a>
      </div>
    </article>
  );
}

export default function App() {
  const [productos, setProductos] = useState([]);
  const [categoriaActiva, setCategoriaActiva] = useState("Todas");
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;

    obtenerProductos()
      .then((items) => {
        if (activo) {
          setProductos(items);
          setError("");
        }
      })
      .catch((err) => {
        if (activo) {
          setError(err.message || "No se pudo cargar el cat?logo");
        }
      })
      .finally(() => {
        if (activo) {
          setCargando(false);
        }
      });

    return () => {
      activo = false;
    };
  }, []);

  const categorias = useMemo(() => {
    const setCats = new Set(
      productos.map((p) => (p.categoria || "").trim()).filter(Boolean)
    );
    return ["Todas", ...Array.from(setCats)];
  }, [productos]);

  const productosFiltrados = useMemo(() => {
    return productos.filter((p) => {
      const cumpleCat =
        categoriaActiva === "Todas" ||
        (p.categoria || "").toLowerCase() === categoriaActiva.toLowerCase();
      const termino = busqueda.trim().toLowerCase();
      const cumpleTexto =
        !termino ||
        (p.nombre || "").toLowerCase().includes(termino) ||
        (p.categoria || "").toLowerCase().includes(termino);
      return cumpleCat && cumpleTexto;
    });
  }, [productos, categoriaActiva, busqueda]);

  return (
    <div className="isamar-page">
      <header className="isamar-header">
        <div className="isamar-header__inner">
          <div className="isamar-brand">
            <img
              src={logoIsamar}
              alt="Logo ISAMAR Artesan?a con Identidad"
              className="isamar-brand__logo"
            />
            <div>
              <p className="isamar-brand__name">ISAMAR</p>
              <p className="isamar-brand__tagline">ARTESAN?A CON IDENTIDAD</p>
            </div>
          </div>

          <nav className="isamar-nav" aria-label="Navegaci?n principal">
            <a href="#catalogo">Tienda</a>
            <a href="#catalogo" onClick={() => setCategoriaActiva("Todas")}>
              Todo el cat?logo
            </a>
          </nav>

          <div className="isamar-search">
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar tejido..."
              aria-label="Buscar tejido"
            />
          </div>
        </div>
      </header>

      <main id="catalogo" className="isamar-main">
        <section className="isamar-toolbar">
          <div>
            <h1 className="isamar-heading">Cat?logo</h1>
            <p className="isamar-subheading">
              Piezas tejidas a mano ? {productosFiltrados.length}{" "}
              {productosFiltrados.length === 1 ? "producto" : "productos"}
            </p>
          </div>

          <div className="isamar-filters">
            {categorias.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoriaActiva(cat)}
                className={`isamar-filter-btn ${
                  categoriaActiva === cat ? "isamar-filter-btn--active" : ""
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {cargando && <p className="isamar-status">Cargando cat?logo...</p>}
        {error && (
          <p className="isamar-status isamar-status--error">{error}</p>
        )}

        {!cargando && !error && productosFiltrados.length === 0 && (
          <p className="isamar-status">
            No hay productos que coincidan con tu b?squeda.
          </p>
        )}

        {!cargando && !error && productosFiltrados.length > 0 && (
          <section className="isamar-grid">
            {productosFiltrados.map((producto) => (
              <TarjetaProducto key={producto.id} producto={producto} />
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
