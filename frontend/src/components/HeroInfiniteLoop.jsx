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

  return (
    <div className="isamar-hero__visual" aria-label="Galería en movimiento continuo de piezas ISAMAR">
      <div className="isamar-hero-loop">
        <div className="isamar-hero-loop__track">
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
      </div>
    </div>
  );
}
