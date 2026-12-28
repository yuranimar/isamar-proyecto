import { useEffect, useRef, useState } from "react";
import { resolveAssetUrl } from "../utils/assetUrl";

const HERO_ITEMS = [
  {
    src: "/assets/galeria/hero/hero-1.jpeg",
    fallback: "/assets/galeria/bolso_tejido_elegancia/hero.jpeg",
    alt: "Pieza artesanal ISAMAR en caja - Vista 1",
    caption: "Empaque artesanal",
  },
  {
    src: "/assets/galeria/hero/hero-2.jpeg",
    fallback: "/assets/galeria/bolso_tejido_elegancia/detalle-1.jpeg",
    alt: "Pieza artesanal ISAMAR en caja - Vista 2",
    caption: "Detalles con identidad",
  },
  {
    src: "/assets/galeria/hero/hero-3.jpeg",
    fallback: "/assets/galeria/bolso_tejido_elegancia/detalle-2.jpeg",
    alt: "Pieza artesanal ISAMAR en caja - Vista 3",
    caption: "Hecho a mano",
  },
  {
    src: "/assets/galeria/hero/hero-4.jpeg",
    fallback: "/assets/galeria/bolso_cadena_chic/portada.jpeg",
    alt: "Pieza artesanal ISAMAR en caja - Vista 4",
    caption: "Edición ISAMAR",
  },
  {
    src: "/assets/galeria/hero/hero-5.jpeg",
    fallback: "/assets/galeria/bolso_minimal/portada.jpeg",
    alt: "Pieza artesanal ISAMAR en caja - Vista 5",
    caption: "Acabados de autor",
  },
  {
    src: "/assets/galeria/hero/hero-6.jpeg",
    fallback: "/assets/galeria/cosmetiquera_dream/portada.jpeg",
    alt: "Pieza artesanal ISAMAR en caja - Vista 6",
    caption: "Listo para regalar",
  },
];

export default function HeroInfiniteLoop({ imagenDestacada }) {
  const viewportRef = useRef(null);
  const touchActiveRef = useRef(false);
  const resumeTouchTimerRef = useRef(null);
  const [esMovil, setEsMovil] = useState(() =>
    window.matchMedia("(max-width: 768px)").matches
  );
  const listaBase = [...HERO_ITEMS];
  if (imagenDestacada) {
    listaBase.unshift({
      src: imagenDestacada,
      fallback: "/assets/galeria/bolso_tejido_elegancia/bolso_tejido_elegancia_portada.jpeg",
      alt: "Destacado ISAMAR",
      caption: "Colección ISAMAR",
    });
  }

  const pistas = [...listaBase, ...listaBase];
  const itemsVisibles = esMovil ? listaBase : pistas;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 768px)");
    const actualizarVista = (event) => setEsMovil(event.matches);
    mediaQuery.addEventListener("change", actualizarVista);
    return () => mediaQuery.removeEventListener("change", actualizarVista);
  }, []);

  useEffect(() => {
    const movimientoReducido = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (!esMovil || movimientoReducido) return undefined;

    const timer = window.setInterval(() => {
      if (touchActiveRef.current || !viewportRef.current) return;

      const viewport = viewportRef.current;
      const slides = Array.from(
        viewport.querySelectorAll(".isamar-hero-loop__slide")
      );
      if (slides.length < 2) return;

      const viewportRect = viewport.getBoundingClientRect();
      const centroViewport = viewportRect.left + viewport.clientWidth / 2;
      let indiceActual = 0;
      let distanciaMenor = Number.POSITIVE_INFINITY;

      slides.forEach((slide, index) => {
        const rect = slide.getBoundingClientRect();
        const distancia = Math.abs(rect.left + rect.width / 2 - centroViewport);
        if (distancia < distanciaMenor) {
          distanciaMenor = distancia;
          indiceActual = index;
        }
      });

      const siguiente = slides[(indiceActual + 1) % slides.length];
      const rectSiguiente = siguiente.getBoundingClientRect();
      const left =
        viewport.scrollLeft +
        rectSiguiente.left -
        viewportRect.left -
        (viewport.clientWidth - rectSiguiente.width) / 2;

      viewport.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
    }, 4500);

    return () => window.clearInterval(timer);
  }, [esMovil, listaBase.length]);

  useEffect(
    () => () => window.clearTimeout(resumeTouchTimerRef.current),
    []
  );

  const pausarMientrasSeDesliza = () => {
    touchActiveRef.current = true;
    window.clearTimeout(resumeTouchTimerRef.current);
  };

  const reanudarDespuesDelDeslizamiento = () => {
    window.clearTimeout(resumeTouchTimerRef.current);
    resumeTouchTimerRef.current = window.setTimeout(() => {
      touchActiveRef.current = false;
    }, 2200);
  };

  return (
    <div className="isamar-hero__visual">
      <div
        ref={viewportRef}
        className="isamar-hero-loop"
        role="region"
        aria-label="Galería de piezas ISAMAR. Desliza horizontalmente para ver las imágenes."
        onTouchStart={pausarMientrasSeDesliza}
        onTouchEnd={reanudarDespuesDelDeslizamiento}
        onTouchCancel={reanudarDespuesDelDeslizamiento}
      >
        <div className="isamar-hero-loop__track">
          {itemsVisibles.map((item, idx) => {
            const urlPrincipal = resolveAssetUrl(item.src);
            const urlRespaldo = resolveAssetUrl(item.fallback);
            return (
              <figure key={`${item.src}-${idx}`} className="isamar-hero-loop__slide">
                <img
                  src={urlPrincipal}
                  alt={item.alt}
                  className="isamar-hero__img isamar-hero-loop__img"
                  loading="eager"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.dataset.fallbackApplied !== "1" && urlRespaldo) {
                      img.dataset.fallbackApplied = "1";
                      img.src = urlRespaldo;
                    }
                  }}
                />
                <figcaption className="isamar-hero-loop__caption">{item.caption}</figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </div>
  );
}
