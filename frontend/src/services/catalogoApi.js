const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export async function obtenerProductos() {
  const response = await fetch(`${API_BASE_URL}/api/productos/`);

  if (!response.ok) {
    throw new Error(`Error al cargar el cat?logo (${response.status})`);
  }

  const data = await response.json();
  return Array.isArray(data.productos) ? data.productos : [];
}

export async function obtenerConfiguracionTienda() {
  const response = await fetch(`${API_BASE_URL}/api/configuracion/`);
  if (!response.ok) {
    return null;
  }
  const data = await response.json();
  return data?.configuracion || null;
}
