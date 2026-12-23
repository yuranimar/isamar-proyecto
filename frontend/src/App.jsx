import Header from "./components/Header";
import EditorialFooter from "./components/EditorialFooter";
import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { obtenerConfiguracionTienda, obtenerProductos } from "./services/catalogoApi";
import ProductCard, { normalizarProductoApi } from "./components/ProductCard";
import ProductDetailModal from "./components/ProductDetailModal";
import CrochetCartDrawer, { CrochetBagIcon } from "./components/CrochetCartDrawer";
import { resolveAssetUrl } from "./utils/assetUrl";
import { capitalizarTexto } from "./utils/formatoTexto";
import HeroInfiniteLoop from "./components/HeroInfiniteLoop";
import "./sections/Header.css";
import "./sections/HeroLookbook.css";
import "./sections/EditorialNosotrosContacto.css";

const STORAGE_KEY = "isamar_bolsito_v1";
const WHATSAPP_NUMERO =
  import.meta.env.VITE_WHATSAPP_NUMERO || "573046523327";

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
  const [whatsappHover, setWhatsappHover] = useState(false);
  const [esVistaMovil, setEsVistaMovil] = useState(() =>
    window.matchMedia("(max-width: 768px)").matches
  );
  const [vistaActiva, setVistaActiva] = useState(() => {
    if (window.location.hash === "#nosotros") return "nosotros";
    if (window.location.hash === "#contacto") return "contacto";
    return "tienda";
  });
  const [faqAbierta, setFaqAbierta] = useState(0);
  const [carrito, setCarrito] = useState(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      return guardado ? JSON.parse(guardado) : [];
    } catch {
      return [];
    }
  });

  const inputBusquedaRef = useRef(null);
  const heroContentRef = useRef(null);
  const heroTitleRef = useRef(null);
  const heroStitchRef = useRef(null);
  const heroTextRef = useRef(null);
  const heroActionsRef = useRef(null);

  useEffect(() => {
    if (vistaActiva !== "tienda" || !heroContentRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const context = gsap.context(() => {
      const timeline = gsap.timeline({ defaults: { ease: "power2.out" } });
      timeline
        .fromTo(
          heroTitleRef.current,
          { clipPath: "inset(0 100% 0 0)" },
          { clipPath: "inset(0 0% 0 0)", duration: 1.3, ease: "power1.inOut" }
        )
        .fromTo(
          heroStitchRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 1.15, ease: "power1.inOut" },
          0.12
        )
        .from(
          heroTextRef.current,
          { autoAlpha: 0, y: 12, duration: 0.48 },
          "-=0.12"
        )
        .from(
          heroActionsRef.current,
          { autoAlpha: 0, y: 10, duration: 0.42 },
          "-=0.18"
        );
    }, heroContentRef);

    return () => context.revert();
  }, [vistaActiva]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 768px)");
    const actualizarVista = (event) => setEsVistaMovil(event.matches);
    mediaQuery.addEventListener("change", actualizarVista);
    return () => mediaQuery.removeEventListener("change", actualizarVista);
  }, []);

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

  const catalogoEfectivo = useMemo(
    () => (Array.isArray(productos) ? productos : []),
    [productos]
  );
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

  const manejarNavegacionSeccion = (destinoVista, ancla = "inicio") => {
    setVistaActiva(destinoVista);
    window.location.hash =
      destinoVista === "nosotros"
        ? "#nosotros"
        : destinoVista === "contacto"
        ? "#contacto"
        : `#${ancla}`;
    if (destinoVista === "tienda" && ancla === "inicio") {
      window.setTimeout(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }, 40);
      return;
    }
    window.setTimeout(() => {
      if (ancla === "top") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        const el = document.getElementById(ancla);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    }, 40);
  };

  const preguntasFrecuentes = [
    {
      pregunta: "¿Cómo se elaboran las piezas de Isamar?",
      respuesta:
        "Cada bolso y accesorio se teje a mano en crochet con dedicación en el detalle, el acabado y la estructura para acompañarte en tu día a día.",
    },
    {
      pregunta: "¿Puedo pedir una pieza en otro color o por encargo?",
      respuesta:
        "Sí. Puedes revisar las variantes disponibles en cada producto o escribirnos directamente por WhatsApp para consultar disponibilidad y tonos de colección.",
    },
    {
      pregunta: "¿Cómo realizo mi pedido y coordinamos el envío?",
      respuesta:
        "Puedes añadir tus piezas al carrito o elegir una directamente y continuar por WhatsApp para confirmar disponibilidad, valor total y envío a tu ciudad en Colombia.",
    },
    {
      pregunta: "¿Cómo debo cuidar y limpiar mi tejido?",
      respuesta:
        "Recomendamos limpieza suave localizada o a mano con agua fría y jabón delicado, sin retorcer ni exponer directamente al sol fuerte, secando en superficie plana a la sombra.",
    },
  ];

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
        vistaActiva={vistaActiva}
        onNavegarSeccion={manejarNavegacionSeccion}
      />

      {vistaActiva === "tienda" ? (
      <>
      <section className="isamar-hero">
        <div className="isamar-hero__content" ref={heroContentRef}>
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

          <div className="isamar-hero__title-wrap">
            <h1 className="isamar-hero__title" ref={heroTitleRef}>
              {configTienda?.titulo_hero || "Lleva contigo lo hecho a mano"}
            </h1>
            <span className="isamar-hero__stitch" ref={heroStitchRef} aria-hidden="true" />
          </div>

          <p className="isamar-hero__text" ref={heroTextRef}>
            {configTienda?.subtitulo_hero ||
              "Bolsos y cosmetiqueras que realzan tu esencia con estilo y autenticidad."}
          </p>

          <div className="isamar-hero__actions" ref={heroActionsRef}>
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
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "end",
            gap: "14px",
            flexWrap: "wrap",
            marginBottom: "24px",
          }}
        >
          <label style={{ display: "grid", gap: "6px", color: "#5E3125", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Categoría
            <select
              value={categoriaActiva}
              onChange={(event) => {
                setCategoriaActiva(event.target.value);
                setColeccionActiva("Todas");
              }}
              style={{ minWidth: "210px", padding: "11px 40px 11px 14px", border: "1px solid rgba(70, 8, 9, 0.28)", borderRadius: "3px", background: "#FAF8F7", color: "#460809", fontSize: "0.9rem", fontWeight: 600, cursor: "pointer" }}
            >
              {categorias.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </label>
          {coleccionesDisponibles.length > 0 && (
            <label style={{ display: "grid", gap: "6px", color: "#5E3125", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Colección
              <select
                value={coleccionActiva}
                onChange={(event) => setColeccionActiva(event.target.value)}
                style={{ minWidth: "230px", maxWidth: "min(340px, 85vw)", padding: "11px 40px 11px 14px", border: "1px solid rgba(70, 8, 9, 0.28)", borderRadius: "3px", background: "#FAF8F7", color: "#460809", fontSize: "0.9rem", fontWeight: 600, cursor: "pointer" }}
              >
                <option value="Todas">Todas las colecciones</option>
                {coleccionesDisponibles.map((col) => (
                  <option key={col.nombre} value={col.nombre}>{col.nombre}</option>
                ))}
              </select>
            </label>
          )}
        </div>

        {coleccionSeleccionadaObj && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "18px",
              flexWrap: "wrap",
              padding: "20px 24px",
              marginBottom: "26px",
              borderRadius: "2px",
              border: "1px solid rgba(70, 8, 9, 0.16)",
              backgroundColor: "#FAF8F7",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
              {coleccionSeleccionadaObj.imagenUrl && (
                <img
                  src={resolveAssetUrl(coleccionSeleccionadaObj.imagenUrl)}
                  alt={coleccionSeleccionadaObj.nombre}
                  style={{
                    width: "76px",
                    height: "76px",
                    objectFit: "cover",
                    borderRadius: "2px",
                    border: "1px solid rgba(70, 8, 9, 0.14)",
                  }}
                />
              )}
              <div>
                <span
                  style={{
                    display: "block",
                    fontSize: "0.68rem",
                    fontWeight: 600,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: "#5E3125",
                    marginBottom: "4px",
                  }}
                >
                  Colección
                </span>
                <h2
                  style={{
                    margin: 0,
                    fontFamily: "var(--font-display)",
                    fontSize: "1.45rem",
                    color: "#460809",
                  }}
                >
                  {coleccionSeleccionadaObj.nombre}
                </h2>
                {coleccionSeleccionadaObj.subtitulo && (
                  <p style={{ margin: "6px 0 0", fontSize: "0.9rem", color: "#5E3125" }}>
                    {coleccionSeleccionadaObj.subtitulo}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setColeccionActiva("Todas")}
              style={{
                background: "#FFFFFF",
                border: "1px solid #460809",
                color: "#460809",
                borderRadius: "2px",
                padding: "8px 16px",
                fontSize: "0.78rem",
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              ← Todas las colecciones
            </button>
          </div>
        )}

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
      </>
      ) : vistaActiva === "nosotros" ? (
        <div id="nosotros" className="isamar-about-page">
          <section className="isamar-about-hero" aria-labelledby="isamar-about-hero-titulo">
            <div className="isamar-about-hero__inner">
              <button
                type="button"
                className="isamar-about-hero__back"
                onClick={() => manejarNavegacionSeccion("tienda", "catalogo")}
              >
                ← Volver a la tienda
              </button>

              <div className="isamar-about-hero__grid">
                <div>
                  <span className="isamar-editorial-story__eyebrow">Sobre nosotros</span>
                  <h1 id="isamar-about-hero-titulo" className="isamar-about-hero__title">
                    Hecho a mano con alma e identidad
                  </h1>
                  <p className="isamar-about-hero__desc">
                    En Isamar creamos piezas tejidas a crochet que unen calidez artesanal, diseño
                    atemporal y el carácter de cada color. Cada pieza nace para acompañarte con
                    autenticidad en tus planes diarios o especiales.
                  </p>
                  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => manejarNavegacionSeccion("tienda", "catalogo")}
                      className="isamar-btn isamar-btn--primary"
                    >
                      Ver catálogo
                    </button>
                    <a
                      href={`https://wa.me/${String(WHATSAPP_NUMERO).replace(/\D/g, "")}?text=${encodeURIComponent("Hola ISAMAR, quiero información sobre sus piezas y colecciones.")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="isamar-btn isamar-btn--outline"
                    >
                      Hablar por WhatsApp
                    </a>
                  </div>
                </div>

                <div className="isamar-about-hero__media">
                  <img
                    src={resolveAssetUrl("/assets/galeria/bolso_tejido_elegancia/hero.jpeg")}
                    alt="Pieza destacada tejida a mano de Isamar"
                    className="isamar-about-hero__img"
                  />
                </div>
              </div>
            </div>
          </section>

          <section id="detalles" className="isamar-editorial-story" aria-labelledby="isamar-nosotros-titulo">
            <div className="isamar-floating-layer" aria-hidden="true">
              <div className="isamar-float-shape isamar-float-shape--circle isamar-float-shape--1">
                <img src={resolveAssetUrl("/assets/galeria/bolso_minimal/burdeos.jpeg")} alt="" />
              </div>
              <div className="isamar-float-shape isamar-float-shape--arch isamar-float-shape--2">
                <img src={resolveAssetUrl("/assets/galeria/bolso_tejido_elegancia/bolso_tejido_elegancia_borgona.jpeg")} alt="" />
              </div>
              <div className="isamar-float-shape isamar-float-shape--pill isamar-float-shape--3">
                <img src={resolveAssetUrl("/assets/galeria/bolso_nudo_esencial/rosa.jpeg")} alt="" />
              </div>
              <div className="isamar-float-shape isamar-float-shape--circle isamar-float-shape--4">
                <img src={resolveAssetUrl("/assets/galeria/bolso_cadena_chic/marfil.jpeg")} alt="" />
              </div>
              <div className="isamar-float-shape isamar-float-shape--arch isamar-float-shape--5">
                <img src={resolveAssetUrl("/assets/galeria/bolso_minimal/marfil.jpeg")} alt="" />
              </div>
              <div className="isamar-float-shape isamar-float-shape--pill isamar-float-shape--6">
                <img src={resolveAssetUrl("/assets/galeria/bolso_nudo_esencial/verde.jpeg")} alt="" />
              </div>
            </div>

            <div className="isamar-editorial-story__inner">
              <span className="isamar-editorial-story__eyebrow">Nuestra esencia artesanal</span>
              <h2 id="isamar-nosotros-titulo" className="isamar-editorial-story__title">
                Tejido con calma en Isamar
              </h2>
              <p className="isamar-editorial-story__subtitle">
                Tu estilo. Tu ritmo. Piezas hechas a mano con cuidado y carácter.
              </p>

              <div className="isamar-editorial-card">
                <div className="isamar-editorial-card__grid">
                  <div className="isamar-editorial-pillar">
                    <span className="isamar-editorial-pillar__num">01 · Artesanía</span>
                    <h3 className="isamar-editorial-pillar__heading">Hecho a mano</h3>
                    <p className="isamar-editorial-pillar__copy">
                      Cada bolso y accesorio se teje punto a punto con atención a la textura, forma y acabado.
                    </p>
                  </div>
                  <div className="isamar-editorial-pillar">
                    <span className="isamar-editorial-pillar__num">02 · Identidad</span>
                    <h3 className="isamar-editorial-pillar__heading">Tonos y variantes</h3>
                    <p className="isamar-editorial-pillar__copy">
                      Paleta cálida en borgoña, marfil y tonos de colección pensados para acompañarte a diario.
                    </p>
                  </div>
                  <div className="isamar-editorial-pillar">
                    <span className="isamar-editorial-pillar__num">03 · Cercanía</span>
                    <h3 className="isamar-editorial-pillar__heading">Atención directa</h3>
                    <p className="isamar-editorial-pillar__copy">
                      Resolvemos disponibilidad, encargos y envíos a toda Colombia de forma directa y clara.
                    </p>
                  </div>
                </div>

                <div id="contacto" className="isamar-editorial-contact-bar">
                  <div>
                    <span className="isamar-editorial-contact-bar__label">Contacto directo</span>
                    <p className="isamar-editorial-contact-bar__text">
                      ¿Tienes dudas sobre una colección o pedido? Escríbenos por WhatsApp.
                    </p>
                  </div>
                  <a
                    href={`https://wa.me/${String(WHATSAPP_NUMERO).replace(/\D/g, "")}?text=${encodeURIComponent("Hola ISAMAR, tengo una consulta sobre pedidos y disponibilidad.")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="isamar-btn isamar-btn--primary"
                  >
                    Escribir por WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section id="preguntas-frecuentes" className="isamar-faq-section" aria-labelledby="isamar-faq-titulo">
            <div className="isamar-faq-header">
              <span className="isamar-editorial-story__eyebrow">Resolvemos tus dudas</span>
              <h2 id="isamar-faq-titulo" className="isamar-faq-title">
                Preguntas frecuentes
              </h2>
              <p className="isamar-editorial-story__subtitle" style={{ marginBottom: 0 }}>
                Todo lo que necesitas saber sobre nuestras piezas, pedidos y envíos.
              </p>
            </div>

            <div className="isamar-faq-list">
              {preguntasFrecuentes.map((item, idx) => {
                const abierta = faqAbierta === idx;
                return (
                  <div key={item.pregunta} className="isamar-faq-item">
                    <button
                      type="button"
                      className="isamar-faq-trigger"
                      id={`isamar-faq-trigger-${idx}`}
                      aria-expanded={abierta}
                      aria-controls={`isamar-faq-panel-${idx}`}
                      onClick={() => setFaqAbierta(abierta ? null : idx)}
                    >
                      <span>{item.pregunta}</span>
                      <span className="isamar-faq-icon" aria-hidden="true">
                        {abierta ? "−" : "+"}
                      </span>
                    </button>
                    <div
                      id={`isamar-faq-panel-${idx}`}
                      className="isamar-faq-panel"
                      role="region"
                      aria-labelledby={`isamar-faq-trigger-${idx}`}
                      hidden={!abierta}
                    >
                      {item.respuesta}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <main id="contacto" className="isamar-contact-page">
          <section className="isamar-contact-section" aria-labelledby="isamar-contact-title">
            <div className="isamar-contact-layout">
              <div className="isamar-contact-copy">
                <span className="isamar-editorial-story__eyebrow">Contacto directo</span>
                <h1 id="isamar-contact-title" className="isamar-contact-title">
                  Hablemos de tu próxima pieza
                </h1>
                <p className="isamar-contact-description">
                  Cuéntanos qué producto te interesa, qué color buscas o si tienes una consulta sobre tu pedido.
                  Te ayudaremos a revisar disponibilidad y opciones de envío.
                </p>
                <button
                  type="button"
                  className="isamar-btn isamar-btn--outline"
                  onClick={() => manejarNavegacionSeccion("tienda", "catalogo")}
                >
                  Explorar el catálogo
                </button>
              </div>

              <div className="isamar-contact-card">
                <span className="isamar-contact-card__eyebrow">Canal de atención</span>
                <h2 className="isamar-contact-card__title">WhatsApp</h2>
                <p className="isamar-contact-card__number">+57 304 652 3327</p>
                <p className="isamar-contact-card__description">
                  Escríbenos directamente para consultar productos, disponibilidad y pedidos.
                </p>
                <a
                  className="isamar-btn isamar-btn--primary isamar-contact-card__button"
                  href={`https://wa.me/${String(WHATSAPP_NUMERO).replace(/\D/g, "")}?text=${encodeURIComponent("Hola ISAMAR, quiero hacer una consulta.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Escribir por WhatsApp
                </a>
              </div>
            </div>

            <form
              className="isamar-contact-form"
              onSubmit={(event) => {
                event.preventDefault();
                const campos = new FormData(event.currentTarget);
                const partes = [
                  "Hola ISAMAR, quiero hacer una consulta.",
                  `Nombre: ${campos.get("nombre")}`,
                  `Tema: ${campos.get("tema")}`,
                  `Mensaje: ${campos.get("mensaje")}`,
                ];
                const correo = String(campos.get("correo") || "").trim();
                const telefono = String(campos.get("telefono") || "").trim();
                if (correo) partes.push(`Correo: ${correo}`);
                if (telefono) partes.push(`Teléfono: ${telefono}`);

                const destino = String(WHATSAPP_NUMERO).replace(/\D/g, "");
                const url = `https://wa.me/${destino}?text=${encodeURIComponent(partes.join("\n"))}`;
                window.open(url, "_blank", "noopener,noreferrer");
              }}
            >
              <div className="isamar-contact-form__heading">
                <span className="isamar-editorial-story__eyebrow">Atención directa</span>
                <h2>Cuéntanos cómo podemos ayudarte</h2>
                <p>Al enviar, se abrirá WhatsApp con tu consulta lista para revisar y confirmar.</p>
              </div>

              <div className="isamar-contact-form__fields">
                <label className="isamar-contact-field">
                  <span>Tu nombre</span>
                  <input name="nombre" type="text" autoComplete="name" placeholder="Nombre completo" required />
                </label>
                <label className="isamar-contact-field">
                  <span>Correo electrónico (opcional)</span>
                  <input name="correo" type="email" autoComplete="email" placeholder="Correo electrónico" />
                </label>
                <label className="isamar-contact-field isamar-contact-field--full">
                  <span>Teléfono (opcional)</span>
                  <input name="telefono" type="tel" autoComplete="tel" placeholder="Número de teléfono" />
                </label>
                <fieldset className="isamar-contact-topics isamar-contact-field--full">
                  <legend>¿Sobre qué trata tu consulta?</legend>
                  <div className="isamar-contact-topics__options">
                    <label><input type="radio" name="tema" value="Pedido existente" /><span>Pedido existente</span></label>
                    <label><input type="radio" name="tema" value="Pregunta sobre un producto" defaultChecked /><span>Pregunta sobre un producto</span></label>
                    <label><input type="radio" name="tema" value="Entrega" /><span>Entrega</span></label>
                    <label><input type="radio" name="tema" value="Otra consulta" /><span>Otra consulta</span></label>
                  </div>
                </fieldset>
                <label className="isamar-contact-field isamar-contact-field--full">
                  <span>Tu mensaje</span>
                  <textarea name="mensaje" rows="5" placeholder="Cuéntanos un poco más..." required />
                </label>
              </div>

              <button type="submit" className="isamar-btn isamar-btn--primary isamar-contact-form__submit">
                Continuar por WhatsApp
              </button>
              <p className="isamar-contact-form__privacy">
                La consulta se abre en WhatsApp; este formulario no almacena tus datos.
              </p>
            </form>
          </section>
        </main>
      )}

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

      {!carritoAbierto && !seleccion && vistaActiva !== "contacto" && (
        <a
          href={`https://wa.me/${String(WHATSAPP_NUMERO).replace(/\D/g, "")}?text=${encodeURIComponent("Hola ISAMAR, quiero hacer un pedido.")}`}
          target="_blank"
          rel="noreferrer"
          className="wa-flotante-isamar"
          aria-label="Pedir por WhatsApp"
          onMouseEnter={() => setWhatsappHover(true)}
          onMouseLeave={() => setWhatsappHover(false)}
          onFocus={() => setWhatsappHover(true)}
          onBlur={() => setWhatsappHover(false)}
          style={{
            position: "fixed",
            right: "24px",
            bottom: "24px",
            zIndex: 1100,
            display: "inline-flex",
            alignItems: "center",
            gap: "9px",
            padding: esVistaMovil ? "12px 15px" : "14px 18px",
            color: whatsappHover ? "#460809" : "#FAF8F7",
            background: whatsappHover ? "#FAF8F7" : "#460809",
            border: whatsappHover
              ? "1px solid rgba(70, 8, 9, 0.48)"
              : "1px dotted rgba(250, 248, 247, 0.55)",
            borderRadius: "999px",
            boxShadow: whatsappHover
              ? "0 10px 26px rgba(70, 8, 9, 0.2)"
              : "0 5px 18px rgba(70, 8, 9, 0.12)",
            fontWeight: 700,
            fontSize: "14px",
            textDecoration: "none",
            transform: whatsappHover ? "translateY(-3px) scale(1.03)" : "translateY(0) scale(1)",
            transition: "transform 220ms ease, box-shadow 220ms ease, background-color 220ms ease, border 220ms ease",
          }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="currentColor"
          >
            <path d="M20.52 3.48A11.86 11.86 0 0 0 12.08 0C5.5 0 .14 5.36.14 11.94c0 2.1.55 4.16 1.6 5.98L0 24l6.23-1.63a11.93 11.93 0 0 0 5.85 1.49h.01c6.58 0 11.94-5.36 11.94-11.94 0-3.19-1.24-6.19-3.51-8.44ZM12.09 21.84a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.7.97.99-3.61-.23-.37a9.86 9.86 0 0 1-1.51-5.3c0-5.44 4.43-9.87 9.88-9.87a9.8 9.8 0 0 1 6.98 2.89 9.8 9.8 0 0 1 2.89 6.99c0 5.44-4.43 9.87-9.88 9.87Zm5.42-7.39c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.23-.65.08-.3-.15-1.26-.46-2.4-1.47-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.38-.03-.53-.08-.15-.67-1.62-.92-2.22-.24-.58-.48-.5-.67-.51h-.57c-.2 0-.52.08-.79.38-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.09 4.49.71.31 1.27.5 1.71.64.72.23 1.37.2 1.89.12.58-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.08-.13-.27-.2-.57-.35Z" />
          </svg>
          {esVistaMovil ? "Pedir" : "WhatsApp"}
        </a>
      )}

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
