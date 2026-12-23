import { useState } from "react";
import { resolveAssetUrl } from "../utils/assetUrl";
import { CrochetBagIcon } from "./CrochetCartDrawer";
import "../sections/Header.css";

const ENLACES_MENU = [
  { href: "#inicio", label: "Inicio", targetView: "tienda", anchor: "inicio" },
  { href: "#catalogo", label: "Tienda", targetView: "tienda", anchor: "catalogo" },
  { href: "#nosotros", label: "Nosotros", targetView: "nosotros", anchor: "top" },
  { href: "#contacto", label: "Contacto", targetView: "contacto", anchor: "top" },
];

export default function Header({
  logoSrc,
  busqueda,
  onCambiarBusqueda,
  busquedaAbierta,
  onToggleBusqueda,
  onLimpiarBusqueda,
  onSubmitBusqueda,
  inputBusquedaRef,
  totalPiezas = 0,
  onAbrirCarrito,
  vistaActiva = "tienda",
  onNavegarSeccion,
}) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const rutaLogo = resolveAssetUrl(
    logoSrc || "/assets/galeria/01_Logos/logo_isamar_principal.jpeg"
  );
  const rutaRespaldoLogo = resolveAssetUrl(
    "/assets/galeria/01_Logos/logo_isamar_secundario.png"
  );
  const termino = (busqueda || "").trim();

  const manejarClickEnlace = (e, item) => {
    setMenuAbierto(false);
    if (onNavegarSeccion) {
      e.preventDefault();
      onNavegarSeccion(item.targetView, item.anchor);
    }
  };

  const manejarClickLogo = (e) => {
    setMenuAbierto(false);
    e.preventDefault();
    if (onNavegarSeccion) {
      onNavegarSeccion("tienda", "inicio");
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <header className="isamar-header">
      <div className="isamar-topbar" aria-label="Anuncios de la tienda">
        <div className="isamar-topbar__track">
          <div className="isamar-topbar__group">
            <span>Tejido a mano</span>
            <span className="isamar-topbar__sep" aria-hidden="true">•</span>
            <span>Envíos a toda Colombia</span>
            <span className="isamar-topbar__sep" aria-hidden="true">•</span>
            <span>Pedidos directos por WhatsApp</span>
            <span className="isamar-topbar__sep" aria-hidden="true">•</span>
            <span>Piezas únicas en crochet</span>
            <span className="isamar-topbar__sep" aria-hidden="true">•</span>
          </div>
          <div className="isamar-topbar__group" aria-hidden="true">
            <span>Tejido a mano</span>
            <span className="isamar-topbar__sep">•</span>
            <span>Envíos a toda Colombia</span>
            <span className="isamar-topbar__sep">•</span>
            <span>Pedidos directos por WhatsApp</span>
            <span className="isamar-topbar__sep">•</span>
            <span>Piezas únicas en crochet</span>
            <span className="isamar-topbar__sep">•</span>
          </div>
        </div>
      </div>

      <nav className="isamar-nav" aria-label="Navegación principal">
        <a
          href="#inicio"
          className="isamar-brand"
          onClick={manejarClickLogo}
        >
          <img
            src={rutaLogo}
            alt="Logo ISAMAR"
            className="isamar-brand__logo"
            onError={(e) => {
              if (e.currentTarget.src !== window.location.origin + rutaRespaldoLogo) {
                e.currentTarget.src = rutaRespaldoLogo;
              }
            }}
          />
          <span className="isamar-brand__title">ISAMAR</span>
        </a>

        <ul className={`isamar-nav__links ${menuAbierto ? "is-open" : ""}`}>
          {ENLACES_MENU.map((item) => {
            const estaActiva =
              (item.targetView === "nosotros" && vistaActiva === "nosotros") ||
              (item.targetView === "contacto" && vistaActiva === "contacto") ||
              (item.targetView === "tienda" && vistaActiva === "tienda" && item.anchor === "inicio");
            return (
              <li key={item.href}>
                <a
                  href={item.href}
                  className={estaActiva ? "is-active" : ""}
                  onClick={(e) => manejarClickEnlace(e, item)}
                >
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="isamar-nav__actions">
          <button
            type="button"
            className="isamar-menu-toggle"
            aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuAbierto}
            onClick={() => setMenuAbierto((prev) => !prev)}
          >
            {menuAbierto ? "✕" : "☰"}
          </button>
          <div className="isamar-nav__search">
            {busquedaAbierta && (
              <form
                onSubmit={onSubmitBusqueda}
                className="isamar-search-form"
                role="search"
                aria-label="Buscar productos en el catálogo"
              >
                <input
                  ref={inputBusquedaRef}
                  type="search"
                  value={busqueda}
                  onChange={(e) => onCambiarBusqueda(e.target.value)}
                  placeholder="Buscar bolso, color..."
                  className="isamar-search-input"
                  aria-label="Buscar producto o color"
                />
                {termino && (
                  <button
                    type="button"
                    onClick={onLimpiarBusqueda}
                    className="isamar-search-clear"
                    aria-label="Limpiar búsqueda"
                    title="Limpiar"
                  >
                    ✕
                  </button>
                )}
              </form>
            )}

            <button
              type="button"
              onClick={onToggleBusqueda}
              className={`isamar-search-btn ${busquedaAbierta ? "is-open" : ""}`}
              aria-expanded={busquedaAbierta}
              aria-label="Buscar en el catálogo"
              title="Buscar"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span>Buscar</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onAbrirCarrito}
            className="isamar-crochet-bag-btn"
            aria-label={`Abrir carrito con ${totalPiezas} piezas`}
            title="Carrito"
          >
            <CrochetBagIcon size={20} />
            <span className="isamar-crochet-bag-count">{totalPiezas}</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
