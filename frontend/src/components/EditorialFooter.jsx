import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { resolveAssetUrl } from "../utils/assetUrl";
import "./EditorialFooter.css";

const ENLACES_FOOTER = [
  { href: "#inicio", label: "Inicio", vista: "tienda", ancla: "inicio" },
  { href: "#catalogo", label: "Tienda", vista: "tienda", ancla: "catalogo" },
  { href: "#nosotros", label: "Nosotros", vista: "nosotros", ancla: "top" },
  { href: "#contacto", label: "Contacto", vista: "contacto", ancla: "top" },
];

export default function EditorialFooter({
  texturaSrc,
  whatsappNumero = "573215466617",
  onNavegarSeccion,
}) {
  const [scrolled, setScrolled] = useState(false);
  const footerRef = useRef(null);
  const texturaRef = useRef(null);
  const marcaTopRef = useRef(null);
  const curvaRef = useRef(null);

  const rutaTextura = resolveAssetUrl(
    texturaSrc ||
      "/assets/galeria/bolso_tejido_elegancia/bolso_tejido_elegancia_borgona.jpeg"
  );
  const rutaRespaldoTextura = resolveAssetUrl(
    "/assets/galeria/footer/footer_isamar.jpeg"
  );

  useEffect(() => {
    const alScroll = () => {
      setScrolled(window.scrollY > 80);
    };
    alScroll();
    window.addEventListener("scroll", alScroll, { passive: true });
    return () => window.removeEventListener("scroll", alScroll);
  }, []);

  useEffect(() => {
    const esMovil = window.matchMedia("(max-width: 768px)").matches;
    const ctx = gsap.context(() => {
      if (texturaRef.current) {
        gsap.fromTo(
          texturaRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.9, delay: 0, ease: "power2.out" }
        );

        if (!esMovil) {
          gsap.to(texturaRef.current, {
            y: -4,
            duration: 2.8,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          });
        }
      }

      if (marcaTopRef.current) {
        gsap.fromTo(
          marcaTopRef.current,
          { opacity: 0, y: -12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            delay: 0.6,
            ease: "power2.out",
            clearProps: "transform",
          }
        );
      }

      if (curvaRef.current && typeof curvaRef.current.getTotalLength === "function") {
        const len = curvaRef.current.getTotalLength();
        gsap.set(curvaRef.current, {
          strokeDasharray: len,
          strokeDashoffset: len,
          opacity: 1,
        });
        gsap.to(curvaRef.current, {
          strokeDashoffset: 0,
          duration: 0.95,
          delay: 1.2,
          ease: "power2.inOut",
        });
      }

      gsap.fromTo(
        ".isamar-footer__nav-item",
        { opacity: 0, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          delay: 1.8,
          stagger: 0.12,
          ease: "power2.out",
          clearProps: "transform",
        }
      );
    }, footerRef);

    return () => ctx.revert();
  }, []);

  const waHref = `https://wa.me/${whatsappNumero}?text=${encodeURIComponent(
    "Hola ISAMAR, quiero información sobre sus piezas tejidas a mano."
  )}`;

  return (
    <footer
      ref={footerRef}
      id="footer-isamar"
      className={`isamar-footer ${scrolled ? "is-scrolled" : ""}`}
    >
      {/* Franja superior: textura crochet con borde curvo + marca y eslogan */}
      <div className="isamar-footer__banner">
        <div ref={texturaRef} className="isamar-footer__crochet-side">
          <div className="isamar-footer__crochet-clip">
            <img
              src={rutaTextura}
              alt="Textura crochet en tono borgoña ISAMAR"
              className="isamar-footer__crochet-img"
              onError={(e) => {
                if (
                  e.currentTarget.src !==
                  window.location.origin + rutaRespaldoTextura
                ) {
                  e.currentTarget.src = rutaRespaldoTextura;
                }
              }}
            />
          </div>
          <svg
            className="isamar-footer__crochet-arc"
            viewBox="0 0 110 220"
            fill="none"
            aria-hidden="true"
            preserveAspectRatio="none"
          >
            <path
              d="M 4 2 Q 104 110 4 218"
              stroke="#5A1419"
              strokeWidth="2.2"
              fill="none"
            />
          </svg>
        </div>

        <div ref={marcaTopRef} className="isamar-footer__hero-copy">
          <div className="isamar-footer__brand-block">
            <span className="isamar-footer__brand-name">ISAMAR</span>
            <span className="isamar-footer__brand-tag">ARTESANÍA CON IDENTIDAD</span>
          </div>

          <span className="isamar-footer__v-divider" aria-hidden="true" />

          <div className="isamar-footer__slogan-block">
            <p className="isamar-footer__slogan">
              Detalles que
              <br />
              hacen la diferencia.
            </p>
            <svg
              className="isamar-footer__slogan-curve"
              viewBox="0 0 210 22"
              fill="none"
              aria-hidden="true"
            >
              <path
                ref={curvaRef}
                d="M 6 18 C 72 8, 142 5, 204 4"
                stroke="#5A1419"
                strokeWidth="2.4"
                strokeLinecap="round"
                style={{ opacity: 0 }}
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Franja inferior: marca + enlaces + redes sociales */}
      <div className="isamar-footer__bottom">
        <div className="isamar-footer__bottom-inner">
          <div className="isamar-footer__bottom-brand">
            <span className="isamar-footer__brand-name isamar-footer__brand-name--sm">
              ISAMAR
            </span>
            <span className="isamar-footer__brand-tag isamar-footer__brand-tag--sm">
              ARTESANÍA CON IDENTIDAD
            </span>
          </div>

          <span className="isamar-footer__v-divider isamar-footer__v-divider--sm" aria-hidden="true" />

          <nav aria-label="Navegación del pie de página" className="isamar-footer__nav">
            <ul className="isamar-footer__links">
              {ENLACES_FOOTER.map((item) => (
                <li key={item.href} className="isamar-footer__nav-item">
                  <a
                    href={item.href}
                    onClick={(event) => {
                      if (!onNavegarSeccion) return;
                      event.preventDefault();
                      onNavegarSeccion(item.vista, item.ancla);
                    }}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <span className="isamar-footer__v-divider isamar-footer__v-divider--sm" aria-hidden="true" />

          <div className="isamar-footer__social">
            <a
              href="https://www.instagram.com/isabellmartinezc/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram de ISAMAR"
              title="Instagram"
              className="isamar-footer__social-link"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
            </a>

            <a
              href="https://www.tiktok.com/@isabellmartinezc"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok de ISAMAR"
              title="TikTok"
              className="isamar-footer__social-link"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
              </svg>
            </a>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp de ISAMAR"
              title="WhatsApp"
              className="isamar-footer__social-link"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
