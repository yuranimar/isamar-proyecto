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
import HeroInfiniteLoop from "./components/HeroInfiniteLoop";
import { COLECCIONES_RESPALDO_ISAMAR } from "./data/coleccionesRespaldo";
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
  const [coleccionActiva, setColeccionActiva] = useState("Todas");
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

  const catalogoEfectivo = useMemo(() => {
    const baseApi = Array.isArray(productos) ? productos : [];
    const combinados = [...baseApi];
    const claves = new Set(
      baseApi.map((item) => {
        const idPart = (item.id ?? "").toString().trim().toLowerCase();
        const nomPart = (item.nombre ?? "").toString().trim().toLowerCase();
        const colPart = (item.coleccion_nombre ?? "").toString().trim().toLowerCase();
        return `${idPart}__${nomPart}__${colPart}`;
      })
    );

    COLECCIONES_RESPALDO_ISAMAR.forEach((item) => {
      const colRespaldo = (item.coleccion_nombre || "").trim().toLowerCase();
      const yaTieneColeccion = baseApi.some(
        (p) => (p.coleccion_nombre || "").trim().toLowerCase() === colRespaldo
      );
      const clave = `${String(item.id || "").toLowerCase()}__${String(item.nombre || "").toLowerCase()}__${colRespaldo}`;
      if (!yaTieneColeccion && !claves.has(clave)) {
        combinados.push(item);
      }
    });

    return combinados;
  }, [productos]);

  const categorias = useMemo(() => {
    const dinamicas = catalogoEfectivo
      .map((p) => capitalizarTexto((p.categoria || "").trim()))
      .filter(Boolean);
    const unicas = Array.from(new Set(dinamicas));
    return ["Todos", ...unicas];
  }, [catalogoEfectivo]);

  const coleccionesDisponibles = useMemo(() => {
    const mapa = new Map();
    const catFiltro = categoriaActiva === "Todos" ? "" : categoriaActiva.trim().toLowerCase();
    const coleccionesOcultas = new Set([
      "primera colección",
      "primera coleccion",
      "esenciales de tocador",
    ]);

    catalogoEfectivo.forEach((p) => {
      const nombreCol = (p.coleccion_nombre || "").trim();
      if (!nombreCol || coleccionesOcultas.has(nombreCol.toLowerCase())) return;
      if (!nombreCol) return;

      const catProd = (p.categoria || "").trim().toLowerCase();
      const catCol = (p.coleccion_categoria || "").trim().toLowerCase();

      if (catFiltro) {
        const coincidePorProducto = catProd === catFiltro;
        const coincidePorColeccion = catCol && catCol === catFiltro;
        if (!coincidePorProducto && !coincidePorColeccion) return;
      }

      const clave = nombreCol.toLowerCase();
      if (!mapa.has(clave)) {
        mapa.set(clave, {
          nombre: capitalizarTexto(nombreCol),
          subtitulo: p.coleccion_subtitulo || "",
          imagenUrl: p.coleccion_imagen_url || "",
          categoria: p.coleccion_categoria || p.categoria || "",
        });
      }
    });

    return Array.from(mapa.values());
  }, [catalogoEfectivo, categoriaActiva]);

  const coleccionSeleccionadaObj = useMemo(() => {
    if (coleccionActiva === "Todas") return null;
    return (
      coleccionesDisponibles.find(
        (c) => c.nombre.toLowerCase() === coleccionActiva.toLowerCase()
      ) || null
    );
  }, [coleccionActiva, coleccionesDisponibles]);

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
    return catalogoEfectivo.filter((p) => {
      const catProd = (p.categoria || "").toLowerCase();
      const colProd = (p.coleccion_nombre || "").toLowerCase();

      const coincideCategoria =
        categoriaActiva === "Todos"
          ? true
          : catProd === categoriaActiva.toLowerCase();

      const coincideColeccion =
        coleccionActiva === "Todas"
          ? true
          : colProd === coleccionActiva.toLowerCase();

      if (!coincideCategoria || !coincideColeccion) return false;
      if (!termino) return true;

      const coincideNombre = (p.nombre || "").toLowerCase().includes(termino);
      const coincideCatTexto = catProd.includes(termino);
      const coincideColTexto = colProd.includes(termino);
      const coincideColor = (p.variantesColor || []).some((v) =>
        (v.color || "").toLowerCase().includes(termino)
      );

      return coincideNombre || coincideCatTexto || coincideColTexto || coincideColor;
    });
  }, [catalogoEfectivo, categoriaActiva, coleccionActiva, termino]);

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

        <HeroInfiniteLoop imagenDestacada={configTienda?.imagen_portada_url || ""} />
      </section>

      <main
        id="catalogo"
        style={{ maxWidth: "1200px", margin: "0 auto", padding: "24px 20px 56px" }}
      >
        {coleccionesDisponibles.length > 0 && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap",
              marginBottom: "18px",
            }}
          >
            <button
              type="button"
              onClick={() => setColeccionActiva("Todas")}
              style={{
                padding: "7px 16px",
                borderRadius: "999px",
                fontSize: "0.82rem",
                fontWeight: 600,
                whiteSpace: "nowrap",
                flexShrink: 0,
                cursor: "pointer",
                border: coleccionActiva === "Todas" ? "1px solid #5E3125" : "1px solid #E5DDD9",
                backgroundColor: coleccionActiva === "Todas" ? "#5E3125" : "#FAF8F7",
                color: coleccionActiva === "Todas" ? "#FFFFFF" : "#460809",
              }}
            >
              Todas las colecciones
            </button>
            {coleccionesDisponibles.map((col) => {
              const activa = coleccionActiva.toLowerCase() === col.nombre.toLowerCase();
              return (
                <button
                  key={col.nombre}
                  type="button"
                  onClick={() => setColeccionActiva(col.nombre)}
                  style={{
                    padding: "7px 18px",
                    borderRadius: "999px",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    border: activa ? "1px solid #5E3125" : "1px solid #E5DDD9",
                    backgroundColor: activa ? "#5E3125" : "#FAF8F7",
                    color: activa ? "#FFFFFF" : "#460809",
                  }}
                >
                  {col.nombre}
                </button>
              );
            })}
          </div>
        )}

        {coleccionSeleccionadaObj && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "16px",
              flexWrap: "wrap",
              padding: "16px 20px",
              marginBottom: "24px",
              borderRadius: "14px",
              border: "1px solid #EAE3E0",
              backgroundColor: "#FAF8F7",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              {coleccionSeleccionadaObj.imagenUrl && (
                <img
                  src={resolveAssetUrl(coleccionSeleccionadaObj.imagenUrl)}
                  alt={coleccionSeleccionadaObj.nombre}
                  style={{
                    width: "64px",
                    height: "64px",
                    objectFit: "cover",
                    borderRadius: "10px",
                    border: "1px solid #E5DDD9",
                  }}
                />
              )}
              <div>
                <h2 style={{ margin: 0, fontSize: "1.1rem", color: "#460809" }}>
                  Colección: {coleccionSeleccionadaObj.nombre}
                </h2>
                {coleccionSeleccionadaObj.subtitulo && (
                  <p style={{ margin: "4px 0 0", fontSize: "0.88rem", color: "#5E3125" }}>
                    {coleccionSeleccionadaObj.subtitulo}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setColeccionActiva("Todas")}
              style={{
                background: "transparent",
                border: "1px solid #460809",
                color: "#460809",
                borderRadius: "999px",
                padding: "5px 14px",
                fontSize: "0.82rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Ver todas
            </button>
          </div>
        )}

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
                onClick={() => {
                    setCategoriaActiva(cat);
                    setColeccionActiva("Todas");
                  }}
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
                setColeccionActiva("Todas");
              }}
              className="isamar-btn isamar-btn--primary"
            >
              Ver todo el catálogo
            </button>
          </div>
        ) : (
          !cargando &&
          !error && (
            <section className="isamar-grid">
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
