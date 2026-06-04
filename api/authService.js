import { loadData, saveData, removeData, createId } from "./storageService.js";

// Base de la API con json-server local.
const API_BASE = "http://localhost:3000";
const USERS_KEY = "users";
const SESSION_KEY = "session";

// Quita la contrasena antes de exponer el usuario en el frontend.
function sanitizeUser(user) {
  const { password, ...rest } = user;
  return rest;
}

// Ejecuta una peticion fetch contra el backend falso y devuelve JSON.
// Esta funcion se usa para sincronizar datos en segundo plano.
async function requestJson(path, options = {}) {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: {
        "Content-Type": "application/json",
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("API error:", error);
    return null;
  }
}

// Carga usuarios desde el backend falso y los guarda en localStorage.
export async function initializeUsers() {
  const users = await requestJson("/users");
  saveData(USERS_KEY, Array.isArray(users) ? users : []);
}

// Devuelve todos los usuarios guardados en localStorage.
export function getAllUsers() {
  return loadData(USERS_KEY, []);
}

// Busca un usuario por correo, ignorando mayusculas y minusculas.
export function findUserByEmail(email) {
  const users = getAllUsers();
  return users.find((user) => user.email.toLowerCase() === email.toLowerCase());
}

// Busca un usuario por su id.
export function getUserById(id) {
  const users = getAllUsers();
  return users.find((user) => user.id === id);
}

// Devuelve la sesion activa desde localStorage.
export function getSession() {
  return loadData(SESSION_KEY, null);
}

// Devuelve el usuario actualmente autenticado o null si no hay sesion.
export function getCurrentUser() {
  const session = getSession();
  if (!session?.userId) {
    return null;
  }
  const user = getUserById(session.userId);
  return user ? sanitizeUser(user) : null;
}

// Valida credenciales y guarda la sesion si son correctas.
export function login(credentials) {
  const user = findUserByEmail(credentials.email);
  if (!user || user.password !== credentials.password) {
    return null;
  }

  saveData(SESSION_KEY, { userId: user.id });
  return sanitizeUser(user);
}

// Elimina la sesion activa.
export function logout() {
  removeData(SESSION_KEY);
}

// Guarda un nuevo usuario en el backend falso en segundo plano.
async function persistUser(newUser) {
  await requestJson("/users", {
    method: "POST",
    body: JSON.stringify(newUser),
  });
}

// Actualiza un usuario en el backend falso en segundo plano.
async function persistUpdatedUser(user) {
  await requestJson(`/users/${user.id}`, {
    method: "PUT",
    body: JSON.stringify(user),
  });
}

// Elimina un usuario en el backend falso en segundo plano.
async function deleteUserFromServer(userId) {
  await requestJson(`/users/${userId}`, {
    method: "DELETE",
  });
}

// Registra un nuevo usuario y crea la sesion automaticamente.
export function registerUser(payload) {
  const existingUser = findUserByEmail(payload.email);
  if (existingUser) {
    return {
      success: false,
      message: "Ya existe un usuario con ese correo.",
    };
  }

  const users = getAllUsers();
  const newUser = {
    id: createId("user"),
    name: payload.name,
    lastName: payload.lastName,
    email: payload.email,
    password: payload.password,
    role: payload.role || "USER",
  };

  users.push(newUser);
  saveData(USERS_KEY, users);
  saveData(SESSION_KEY, { userId: newUser.id });
  persistUser(newUser).catch((error) => {
    console.error("No se pudo guardar el usuario en db.json:", error);
  });

  return {
    success: true,
    user: sanitizeUser(newUser),
  };
}

// Actualiza los datos del usuario actual.
export function updateCurrentUser(updates) {
  const session = getSession();
  if (!session?.userId) {
    return null;
  }

  const users = getAllUsers();
  const index = users.findIndex((user) => user.id === session.userId);
  if (index === -1) {
    return null;
  }

  const updatedUser = {
    ...users[index],
    name: updates.name ?? users[index].name,
    lastName: updates.lastName ?? users[index].lastName,
    email: updates.email ?? users[index].email,
    password: updates.password ? updates.password : users[index].password,
  };

  if (updatedUser.email !== users[index].email) {
    const conflict = users.find((user) => user.email.toLowerCase() === updatedUser.email.toLowerCase());
    if (conflict) {
      return {
        success: false,
        message: "El correo ya esta en uso por otro usuario.",
      };
    }
  }

  users[index] = updatedUser;
  saveData(USERS_KEY, users);
  persistUpdatedUser(updatedUser).catch((error) => {
    console.error("No se pudo actualizar el usuario en db.json:", error);
  });
  return {
    success: true,
    user: sanitizeUser(updatedUser),
  };
}

// Elimina al usuario actual y cierra su sesion.
export function deleteCurrentUser() {
  const session = getSession();
  if (!session?.userId) {
    return false;
  }

  let users = getAllUsers();
  users = users.filter((user) => user.id !== session.userId);
  saveData(USERS_KEY, users);
  deleteUserFromServer(session.userId).catch((error) => {
    console.error("No se pudo eliminar el usuario de db.json:", error);
  });
  logout();
  return true;
}
