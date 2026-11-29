const CORRECCIONES = {
  "bolsos": "Bolsos",
  "bolso": "Bolso",
  "cosmetiqueras": "Cosmetiqueras",
  "cosmetiquera": "Cosmetiquera",
  "accesorios adicionales": "Accesorios adicionales",
  "bolso alexa": "Bolso Alexa",
  "bolso minimal": "Bolso Minimal",
  "bolso cadena chic": "Bolso Cadena Chic",
  "bolso nudo esencial": "Bolso Nudo Esencial",
  "bolso tejido elegancia": "Bolso Tejido Elegancia",
  "cosmetiquera dream": "Cosmetiquera Dream",
  "negro": "Negro",
  "marfil": "Marfil",
  "burdeos": "Burdeos",
  "portada": "Original",
  "rosa": "Rosa",
  "verde": "Verde",
  "borgona": "Borgo?a",
  "borgoña": "Borgo?a",
  "fuccia": "Fucsia",
  "fucsia": "Fucsia",
  "morado": "Morado",
};

export function capitalizarTexto(texto = "") {
  const limpio = String(texto || "").trim();
  if (!limpio) return "";
  const clave = limpio.toLowerCase();
  if (CORRECCIONES[clave]) return CORRECCIONES[clave];

  return clave
    .split(/\s+/)
    .map((palabra, idx) => {
      if (CORRECCIONES[palabra]) return CORRECCIONES[palabra];
      const minusculas = ["y", "de", "del", "la", "las", "el", "los", "en", "con", "a"];
      if (idx > 0 && minusculas.includes(palabra)) return palabra;
      return palabra.charAt(0).toUpperCase() + palabra.slice(1);
    })
    .join(" ");
}
