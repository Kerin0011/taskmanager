// Mapa de claves usadas en localStorage para cada tipo de datos de la aplicación.
const STORAGE_KEYS = {
  users: "taskflowspa.users",
  tasks: "taskflowspa.tasks",
  session: "taskflowspa.session",
};

// Carga un valor de localStorage y lo convierte desde JSON.
// Si no existe el valor o ocurre un error, devuelve el valor de respaldo.
export function loadData(key, fallback) {
  const raw = localStorage.getItem(STORAGE_KEYS[key]);
  if (!raw) {
    return fallback;
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error(`Error parsing storage key ${key}:`, error);
    return fallback;
  }
}

// Guarda un valor en localStorage convertiéndolo a JSON.
export function saveData(key, value) {
  localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(value));
}

// Elimina un valor de localStorage.
export function removeData(key) {
  localStorage.removeItem(STORAGE_KEYS[key]);
}

// Genera un identificador simple para usuarios o tareas.
export function createId(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
