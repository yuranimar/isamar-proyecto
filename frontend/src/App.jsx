import Header from "./components/Header";
import EditorialFooter from "./components/EditorialFooter";
import { useEffect, useMemo, useRef, useState } from "react";
import { obtenerConfiguracionTienda, obtenerProductos } from "./services/catalogoApi";
import ProductCard, { normalizarProductoApi } from "./components/ProductCard";
import ProductDetailModal from "./components/ProductDetailModal";
import CrochetCartDrawer, { CrochetBagIcon } from "./components/CrochetCartDrawer";
import { CategoryBadgeIcon } from "./components/CategoryIcons";
import { resolveAssetUrl } from "./utils/assetUrl";
import { capitalizarTexto } from "./utils/formatoTexto";
import "./sections/Header.css";
import "./sections/HeroLookbook.css";

const STORAGE_KEY = "isamar_bolsito_v1";
const WHATSAPP_NUMERO =
  import.meta.env.VITE_WHATSAPP_NUMERO || "573000000000";

export default function App() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [configTienda, setConfigTienda] = useState(null);
  const [seleccion, setSeleccion] = useState(null);
  const [categoriaActiva, setCategoriaActiva] = useState("Todos");
  const [busqueda, setBusqueda] = useState("");
  const [busquedaAbierta, setBusquedaAbierta] = useState(false);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [carrito, setCarrito] = useState(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      return guardado ? JSON.parse(guardado) : [];
    } catch {
      return [];
    }
  });

  const inputBusquedaRef = useRef(null);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    obtenerProductos()
      .then((items) => {
        if (!activo) return;
        const normalizados = (Array.isArray(items) ? items : []).map(
          normalizarProductoApi
        );
        setProductos(normalizados);
        setError("");
      })
      .catch((err) => {
        if (!activo) return;
        setError(
          err?.message ||
            "No se pudo conectar con el catálogo de Django (http://127.0.0.1:8000/api/productos/)."
        );
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    obtenerConfiguracionTienda()
      .then((cfg) => {
        if (activo && cfg) setConfigTienda(cfg);
      })
      .catch(() => {});

    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(carrito));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, [carrito]);

  useEffect(() => {
    if (busquedaAbierta && inputBusquedaRef.current) {
      inputBusquedaRef.current.focus();
    }
  }, [busquedaAbierta]);

  const categorias = useMemo(() => {
    const base = ["Todos", "Bolsos", "Cosmetiqueras", "Accesorios"];
    const extras = productos
      .map((p) => capitalizarTexto(p.categoria || ""))
      .filter(
        (c) =>
          c &&
          !["bolsos", "cosmetiqueras", "accesorios"].includes(c.toLowerCase())
      );
    return [...base, ...Array.from(new Set(extras))];
  }, [productos]);

  const handleAgregarAlCarrito = (producto, variante) => {
    const colorNombre = variante?.color || "Original";
    const clave = `${producto.id}__${colorNombre}`;
    const foto = variante?.archivo || producto.fotoOriginal;

    setCarrito((prev) => {
      const existente = prev.find((item) => item.clave === clave);
      if (existente) {
        return prev.map((item) =>
          item.clave === clave ? { ...item, cantidad: item.cantidad + 1 } : item
        );
      }
      return [
        ...prev,
        {
          clave,
          id: producto.id,
          nombre: producto.nombre,
          precioCOP: Number(producto.precioCOP) || 0,
          color: colorNombre,
          hex: variante?.hex || "#460809",
          foto,
          cantidad: 1,
        },
      ];
    });
  };

  const handleIncrementar = (clave) => {
    setCarrito((prev) =>
      prev.map((item) =>
        item.clave === clave ? { ...item, cantidad: item.cantidad + 1 } : item
      )
    );
  };

  const handleDecrementar = (clave) => {
    setCarrito((prev) =>
      prev
        .map((item) =>
          item.clave === clave ? { ...item, cantidad: item.cantidad - 1 } : item
        )
        .filter((item) => item.cantidad > 0)
    );
  };

  const handleEliminar = (clave) => {
    setCarrito((prev) => prev.filter((item) => item.clave !== clave));
  };

  const handleVaciar = () => {
    setCarrito([]);
  };

  const totalPiezas = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  const termino = busqueda.trim().toLowerCase();

  const productosFiltrados = useMemo(() => {
    return productos.filter((p) => {
      const catProd = (p.categoria || "").toLowerCase();
      const coincideCategoria =
        categoriaActiva === "Todos"
          ? true
          : catProd === categoriaActiva.toLowerCase();

      if (!coincideCategoria) return false;
      if (!termino) return true;

      const coincideNombre = (p.nombre || "").toLowerCase().includes(termino);
      const coincideCatTexto = catProd.includes(termino);
      const coincideColor = (p.variantesColor || []).some((v) =>
        (v.color || "").toLowerCase().includes(termino)
      );

      return coincideNombre || coincideCatTexto || coincideColor;
    });
  }, [productos, categoriaActiva, termino]);

  const handleSubmitBusqueda = (e) => {
    e.preventDefault();
    const catalogoEl = document.getElementById("catalogo");
    if (catalogoEl) {
      catalogoEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const fotoHero = resolveAssetUrl(
    configTienda?.imagen_portada_url ||
      "/assets/galeria/bolso_tejido_elegancia/hero.jpeg"
  );
  const fotoRespaldo = resolveAssetUrl(
    "/assets/galeria/bolso_tejido_elegancia/bolso_tejido_elegancia_portada.jpeg"
  );
  const fotoDetalle = resolveAssetUrl(
    configTienda?.imagen_detalle_url ||
      "/assets/galeria/footer/footer_isamar.jpeg"
  );
  const logoPrincipal = resolveAssetUrl(
    "/assets/galeria/01_Logos/logo_isamar_principal.jpeg"
  );

  return (
    <div id="inicio" style={{ backgroundColor: "#FFFFFF", color: "#000000" }}>
      <Header
        logoSrc="/assets/galeria/01_Logos/logo_isamar_principal.jpeg"
        texturaSrc="/assets/galeria/bolso_tejido_elegancia/bolso_tejido_elegancia_borgona.jpeg"
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        busquedaAbierta={busquedaAbierta}
        onToggleBusqueda={() => {
          if (busquedaAbierta && termino) {
            const catalogoEl = document.getElementById("catalogo");
            if (catalogoEl) {
              catalogoEl.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          } else {
            setBusquedaAbierta((prev) => !prev);
          }
        }}
        onLimpiarBusqueda={() => setBusqueda("")}
        onSubmitBusqueda={handleSubmitBusqueda}
        inputBusquedaRef={inputBusquedaRef}
        totalPiezas={totalPiezas}
        onAbrirCarrito={() => setCarritoAbierto(true)}
      />

      <section className="isamar-hero">
        <div className="isamar-hero__content">
          <span
            style={{
              display: "inline-block",
              width: "fit-content",
              padding: "5px 14px",
              borderRadius: "999px",
              border: "1px solid #D8CFCB",
              fontSize: "0.72rem",
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#460809",
            }}
          >
            {configTienda?.etiqueta_coleccion || "PRIMERA COLECCIÓN"}
          </span>

          <h1 className="isamar-hero__title">{configTienda?.titulo_hero || "Lleva contigo lo hecho a mano"}</h1>

          <p className="isamar-hero__text">
            {configTienda?.subtitulo_hero ||
              "Bolsos y cosmetiqueras que realzan tu esencia con estilo y autenticidad."}
          </p>

          <div className="isamar-hero__actions">
            <a href="#catalogo" className="isamar-btn isamar-btn--primary">
              Explorar catálogo →
            </a>
          </div>
        </div>

        <div className="isamar-hero__visual">
          <img
            src={fotoHero}
            alt="Bolso Tejido Elegancia - Colección ISAMAR"
            className="isamar-hero__img"
            onError={(e) => {
              if (e.currentTarget.src !== window.location.origin + fotoRespaldo) {
                e.currentTarget.src = fotoRespaldo;
              }
            }}
          />
        </div>
      </section>

      <main
        id="catalogo"
        style={{ maxWidth: "1200px", margin: "0 auto", padding: "24px 20px 56px" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "32px",
          }}
        >
          {categorias.map((cat) => {
            const activa = categoriaActiva === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoriaActiva(cat)}
                style={{
                  padding: "10px 24px",
                  borderRadius: "999px",
                  fontSize: "0.9rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  border: activa ? "1px solid #460809" : "1px solid #D8CFCB",
                  backgroundColor: activa ? "#460809" : "#FFFFFF",
                  color: activa ? "#FFFFFF" : "#1A1A1A",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "7px" }}>
                  {cat !== "Todos" && <CategoryBadgeIcon categoria={cat} size={16} />}
                  <span>{cat}</span>
                </span>
              </button>
            );
          })}
        </div>

        {cargando && (
          <p style={{ textAlign: "center", padding: "36px 16px", color: "#5E3125" }}>
            Cargando catálogo desde Django...
          </p>
        )}

        {!cargando && error && (
          <div
            style={{
              textAlign: "center",
              padding: "32px 20px",
              border: "1px solid #EAE3E0",
              borderRadius: "12px",
              backgroundColor: "#FAF8F7",
              color: "#460809",
            }}
          >
            <p style={{ margin: "0 0 8px", fontWeight: 600 }}>{error}</p>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "#5E3125" }}>
              Verifica que el servidor de Django está corriendo en http://127.0.0.1:8000.
            </p>
          </div>
        )}

        {!cargando && !error && termino && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "12px",
              flexWrap: "wrap",
              marginBottom: "20px",
              fontSize: "0.9rem",
              color: "#460809",
            }}
          >
            <span>
              Resultados para <strong>"{busqueda.trim()}"</strong> ({productosFiltrados.length})
            </span>
            <button
              type="button"
              onClick={() => setBusqueda("")}
              style={{
                background: "transparent",
                border: "1px solid #460809",
                color: "#460809",
                borderRadius: "999px",
                padding: "3px 12px",
                fontSize: "0.8rem",
                cursor: "pointer",
              }}
            >
              Limpiar filtro
            </button>
          </div>
        )}

        {!cargando && !error && productosFiltrados.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "48px 20px",
              border: "1px solid #EAE3E0",
              borderRadius: "12px",
              backgroundColor: "#FAF8F7",
            }}
          >
            <p
              style={{
                margin: "0 0 12px",
                fontSize: "1rem",
                color: "#460809",
                fontWeight: 600,
              }}
            >
              No encontramos piezas con ese filtro.
            </p>
            <button
              type="button"
              onClick={() => {
                setBusqueda("");
                setCategoriaActiva("Todos");
              }}
              className="isamar-btn isamar-btn--primary"
            >
              Ver todo el catálogo
            </button>
          </div>
        ) : (
          !cargando &&
          !error && (
            <section
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                gap: "24px",
              }}
            >
              {productosFiltrados.map((producto) => (
                <ProductCard
                  key={producto.id}
                  producto={producto}
                  whatsappNumero={WHATSAPP_NUMERO}
                  onSelectProduct={(prod, variante) =>
                    setSeleccion({ producto: prod, variante })
                  }
                  onAddToCart={handleAgregarAlCarrito}
                />
              ))}
            </section>
          )
        )}
      </main>

      <EditorialFooter
        logoSrc="/assets/galeria/01_Logos/logo_isamar_principal.jpeg"
        texturaSrc={configTienda?.imagen_footer_url || "/assets/galeria/bolso_tejido_elegancia/bolso_tejido_elegancia_borgona.jpeg"}
        whatsappNumero={WHATSAPP_NUMERO}
      />

      <ProductDetailModal
        producto={seleccion?.producto || null}
        varianteInicial={seleccion?.variante || null}
        whatsappNumero={WHATSAPP_NUMERO}
        onClose={() => setSeleccion(null)}
        onAddToCart={handleAgregarAlCarrito}
      />

      <CrochetCartDrawer
        abierto={carritoAbierto}
        onClose={() => setCarritoAbierto(false)}
        items={carrito}
        whatsappNumero={WHATSAPP_NUMERO}
        onIncrementar={handleIncrementar}
        onDecrementar={handleDecrementar}
        onEliminar={handleEliminar}
        onVaciar={handleVaciar}
      />
    </div>
  );
}
