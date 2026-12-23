(() => {
  const PALETA_COLORES = [
    { nombre: "Mostaza", hex: "#D4A017" },
    { nombre: "Ocre", hex: "#CC7722" },
    { nombre: "Terracota", hex: "#C65D3A" },
    { nombre: "Ladrillo", hex: "#A84432" },
    { nombre: "Coral", hex: "#F08070" },
    { nombre: "Salmón", hex: "#E9967A" },
    { nombre: "Rosa", hex: "#E8A0B5" },
    { nombre: "Rosa pastel", hex: "#F2C6D2" },
    { nombre: "Palo de Rosa", hex: "#C08081" },
    { nombre: "Rosa viejo", hex: "#B7848A" },
    { nombre: "Fucsia", hex: "#D50078" },
    { nombre: "Vino", hex: "#722F37" },
    { nombre: "Borgoña", hex: "#460809" },
    { nombre: "Rojo", hex: "#C10007" },
    { nombre: "Naranja", hex: "#E87524" },
    { nombre: "Durazno", hex: "#F4B183" },
    { nombre: "Lila", hex: "#B59AC8" },
    { nombre: "Lavanda", hex: "#C4B5D6" },
    { nombre: "Morado", hex: "#5A2D6E" },
    { nombre: "Violeta", hex: "#75449A" },
    { nombre: "Azul cielo", hex: "#75B9E7" },
    { nombre: "Azul bebé", hex: "#A9CFE8" },
    { nombre: "Azul rey", hex: "#2455A4" },
    { nombre: "Azul oscuro", hex: "#1D3557" },
    { nombre: "Azul petróleo", hex: "#1F5B66" },
    { nombre: "Turquesa", hex: "#35AFA0" },
    { nombre: "Verde menta", hex: "#A8CDB7" },
    { nombre: "Verde oliva", hex: "#808000" },
    { nombre: "Verde militar", hex: "#596244" },
    { nombre: "Verde esmeralda", hex: "#16866A" },
    { nombre: "Verde", hex: "#2F5D46" },
    { nombre: "Verde botella", hex: "#174A3A" },
    { nombre: "Amarillo", hex: "#F2D13D" },
    { nombre: "Dorado", hex: "#C9A227" },
    { nombre: "Crudo", hex: "#E8DDC8" },
    { nombre: "Marfil", hex: "#F4EFE6" },
    { nombre: "Beige", hex: "#D8C3A5" },
    { nombre: "Arena", hex: "#CBB994" },
    { nombre: "Camel", hex: "#B58863" },
    { nombre: "Café", hex: "#6F4E37" },
    { nombre: "Chocolate", hex: "#4B3025" },
    { nombre: "Gris perla", hex: "#D1D1D1" },
    { nombre: "Gris", hex: "#808080" },
    { nombre: "Gris oscuro", hex: "#4A4A4A" },
    { nombre: "Negro", hex: "#1A1A1A" },
    { nombre: "Blanco", hex: "#FFFFFF" },
  ];

  // Se conservan los tonos y botones rápidos que ya estaban disponibles.
  const colores = [
    { nombre: "Borgoña", hex: "#460809" },
    { nombre: "Negro", hex: "#1A1A1A" },
    { nombre: "Marfil", hex: "#F4EFE6" },
    { nombre: "Fucsia", hex: "#D50078" },
    { nombre: "Verde", hex: "#2F5D46" },
    { nombre: "Azul", hex: "#24476E" },
    { nombre: "Mostaza", hex: "#D4A017" },
  ];

  function hexadecimalARgb(hex) {
    const coincidencia = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || "");
    return coincidencia
      ? [parseInt(coincidencia[1], 16), parseInt(coincidencia[2], 16), parseInt(coincidencia[3], 16)]
      : null;
  }

  function nombreMasCercano(hex) {
    const rgbObjetivo = hexadecimalARgb(hex);
    if (!rgbObjetivo) return "";

    let mejorCoincidencia = PALETA_COLORES[0];
    let menorDistancia = Infinity;
    PALETA_COLORES.forEach((color) => {
      const rgbColor = hexadecimalARgb(color.hex);
      const distancia = Math.sqrt(
        rgbObjetivo.reduce((total, canal, indice) => total + (canal - rgbColor[indice]) ** 2, 0)
      );
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        mejorCoincidencia = color;
      }
    });
    return mejorCoincidencia.nombre;
  }

  // Delegación: también atiende inputs de color insertados después por Django.
  document.addEventListener("input", (event) => {
    const selector = event.target;
    if (!(selector instanceof HTMLInputElement) || selector.type !== "color") return;

    const inline = selector.closest(".inline-related");
    if (!inline) return;
    const campoNombre = inline.querySelector('input[name$="-nombre_color"]');
    if (!campoNombre) return;

    campoNombre.value = nombreMasCercano(selector.value);
    campoNombre.dispatchEvent(new Event("input", { bubbles: true }));
    campoNombre.dispatchEvent(new Event("change", { bubbles: true }));
  });

  function agregarPaleta(input) {
    if (input.dataset.paletaIsamar === "lista") return;
    input.dataset.paletaIsamar = "lista";

    const bloque = document.createElement("div");
    bloque.style.cssText = "margin-top:8px;max-width:440px";

    const titulo = document.createElement("div");
    titulo.textContent = "Colores rápidos (o elige otro con el selector)";
    titulo.style.cssText = "font-size:12px;color:#666;margin-bottom:6px";
    bloque.appendChild(titulo);

    const opciones = document.createElement("div");
    opciones.style.cssText = "display:grid;grid-template-columns:repeat(3,minmax(100px,1fr));gap:6px";

    const filaVariante = input.closest(".inline-related");
    const campoNombre = filaVariante?.querySelector('input[name$="-nombre_color"]');

    function actualizarNombreSiEsColorRapido() {
      const seleccionado = colores.find(
        ({ hex }) => hex.toLowerCase() === input.value.toLowerCase()
      );
      if (seleccionado && campoNombre) {
        campoNombre.value = seleccionado.nombre;
        campoNombre.dispatchEvent(new Event("input", { bubbles: true }));
        campoNombre.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    colores.forEach(({ nombre, hex }) => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.setAttribute("aria-label", `${nombre} ${hex}`);
      boton.style.cssText = "display:flex;align-items:center;gap:6px;padding:4px 7px;border:1px solid #d8d2ce;border-radius:6px;background:#fff;cursor:pointer;font-size:12px;text-align:left";

      const muestra = document.createElement("span");
      muestra.style.cssText = `width:18px;height:18px;flex:none;border-radius:50%;background:${hex};border:1px solid #aaa`;

      const etiqueta = document.createElement("span");
      etiqueta.textContent = nombre;
      boton.append(muestra, etiqueta);

      boton.addEventListener("click", () => {
        input.value = hex;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
        if (campoNombre) {
          campoNombre.value = nombre;
          campoNombre.dispatchEvent(new Event("input", { bubbles: true }));
          campoNombre.dispatchEvent(new Event("change", { bubbles: true }));
        }
        actualizarSeleccion();
      });

      opciones.appendChild(boton);
    });

    bloque.appendChild(opciones);
    input.insertAdjacentElement("afterend", bloque);

    function actualizarSeleccion() {
      opciones.querySelectorAll("button").forEach((boton, indice) => {
        const seleccionado = input.value.toLowerCase() === colores[indice].hex.toLowerCase();
        boton.setAttribute("aria-pressed", String(seleccionado));
        boton.style.outline = seleccionado ? "2px solid #460809" : "none";
        boton.style.outlineOffset = "1px";
      });
    }

    input.addEventListener("input", actualizarSeleccion);
    input.addEventListener("change", actualizarSeleccion);
    input.addEventListener("change", actualizarNombreSiEsColorRapido);
    actualizarSeleccion();
  }

  function iniciar() {
    document.querySelectorAll('input[type="color"][name$="hex_color"]').forEach(agregarPaleta);
    const observador = new MutationObserver(() => {
      document.querySelectorAll('input[type="color"][name$="hex_color"]').forEach(agregarPaleta);
    });
    observador.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
