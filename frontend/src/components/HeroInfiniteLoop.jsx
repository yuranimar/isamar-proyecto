import { useRef, useState } from "react";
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
  const touchStartXRef = useRef(null);
  const [indiceInicio, setIndiceInicio] = useState(0);
  const listaBase = [...HERO_ITEMS];
  if (imagenDestacada) {
    listaBase.unshift({
      src: imagenDestacada,
      fallback: "/assets/galeria/bolso_tejido_elegancia/bolso_tejido_elegancia_portada.jpeg",
      alt: "Destacado ISAMAR",
      caption: "Colección ISAMAR",
    });
  }

  const listaRotada = [
    ...listaBase.slice(indiceInicio),
    ...listaBase.slice(0, indiceInicio),
  ];
  const pistas = [...listaRotada, ...listaRotada];

  const moverGaleria = (direccion) => {
    setIndiceInicio((actual) =>
      (actual + direccion + listaBase.length) % listaBase.length
    );
  };

  const iniciarDeslizamiento = (event) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const terminarDeslizamiento = (event) => {
    if (touchStartXRef.current === null) return;
    const touchX = event.changedTouches[0]?.clientX;
    if (touchX === undefined) {
      touchStartXRef.current = null;
      return;
    }
    const distancia = touchX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(distancia) < 40) return;
    moverGaleria(distancia < 0 ? 1 : -1);
  };

  return (
    <div className="isamar-hero__visual">
      <div
        className="isamar-hero-loop"
        role="region"
        aria-label="Galería en movimiento continuo de piezas ISAMAR. Desliza o usa los controles para cambiar la imagen."
        onTouchStart={iniciarDeslizamiento}
        onTouchEnd={terminarDeslizamiento}
        onTouchCancel={() => {
          touchStartXRef.current = null;
        }}
      >
        <div
          key={indiceInicio}
          className="isamar-hero-loop__track"
          aria-live="off"
        >
          {pistas.map((item, idx) => {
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
        <div className="isamar-hero-loop__controls">
          <button
            type="button"
            className="isamar-hero-loop__control"
            aria-label="Mostrar imagen anterior"
            onClick={() => moverGaleria(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="isamar-hero-loop__control"
            aria-label="Mostrar imagen siguiente"
            onClick={() => moverGaleria(1)}
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
}
