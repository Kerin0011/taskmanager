// Importa las vistas del cliente y sus clases de estilo de body.
import { render as renderHome, homeBodyClass } from "../views/home.js";
import { render as renderLogin, loginBodyClass } from "../views/login.js";
import { render as renderRegister, registerBodyClass } from "../views/register.js";
import { render as renderDashboard, dashboardBodyClass } from "../views/dashboard.js";
import { render as renderTasks, tasksBodyClass } from "../views/tasks.js";
import { render as renderTaskForm, task_formBodyClass } from "../views/task-form.js";
import { render as renderProfile, profileBodyClass } from "../views/profile.js";
import { render as renderAdmin, adminBodyClass } from "../views/admin.js";
import { render as renderNotFound, not_foundBodyClass } from "../views/not-found.js";

// Importa las funciones del servicio de autenticacion que usa el router.
import {
  getCurrentUser,
  login,
  registerUser,
  logout,
  getAllUsers,
  updateCurrentUser,
  deleteCurrentUser,
} from "../../api/authService.js";

// Importa los servicios de tareas que se usan en las vistas protegidas.
import {
  getTasksForUser,
  getTaskById,
  saveTask,
  deleteTask,
} from "../../api/taskService.js";

// Constructores de tipos de ruta para simplificar la definicion del router.
const publicRoute = (title, render, bodyClass, setup) => ({
  title,
  render,
  bodyClass,
  setup,
});

const privateRoute = (title, render, bodyClass, setup) => ({
  title,
  render,
  bodyClass,
  auth: true,
  setup,
});

const adminRoute = (title, render, bodyClass, setup) => ({
  title,
  render,
  bodyClass,
  auth: true,
  admin: true,
  setup,
});

// Configura la logica de la pagina de login.
// Esta funcion se ejecuta despues de renderizar la vista.
function setupLogin(navigate) {
  const form = document.querySelector("form");
  if (!form) return;

  const emailField = form.querySelector("#email");
  const passwordField = form.querySelector("#password");
  const messageBox = document.querySelector("#login-message");
  const submitLink = document.querySelector("#login-submit");

  const showLoginMessage = (message, variant = "success") => {
    if (!messageBox) return;
    messageBox.textContent = message;
    messageBox.className = "rounded-2xl border px-4 py-3 text-sm font-medium";

    if (variant === "success") {
      messageBox.classList.add("border-emerald-200", "bg-emerald-50", "text-emerald-700");
    } else {
      messageBox.classList.add("border-red-200", "bg-red-50", "text-red-700");
    }

    messageBox.classList.remove("hidden");
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
  });

  const doLogin = () => {
    const user = login({
      email: emailField.value.trim(),
      password: passwordField.value.trim(),
    });

    if (!user) {
      showLoginMessage("Credenciales inválidas. Verifica tu correo y contraseña.", "error");
      return;
    }

    showLoginMessage("Inicio de sesión correcto", "success");
    setTimeout(() => {
      navigate("/dashboard");
    }, 900);
  };

  if (submitLink) {
    submitLink.addEventListener("click", (event) => {
      event.preventDefault();
      doLogin();
    });
  }
}

// Configura el flujo de registro de usuarios una vez que la vista se ha renderizado.
function setupRegister(navigate) {
  const form = document.querySelector("form");
  if (!form) return;

  const nameField = form.querySelector("#register-name");
  const lastNameField = form.querySelector("#register-lastname");
  const emailField = form.querySelector("#register-email");
  const passwordField = form.querySelector("#register-password");
  const roleField = form.querySelector("#register-role");
  const submitLink = document.querySelector("#register-submit");

  form.addEventListener("submit", (event) => {
    event.preventDefault();
  });

  const doRegister = () => {
    const result = registerUser({
      name: nameField.value.trim(),
      lastName: lastNameField.value.trim(),
      email: emailField.value.trim(),
      password: passwordField.value.trim(),
      role: roleField.value,
    });

    if (!result.success) {
      alert(result.message);
      return;
    }

    navigate("/dashboard");
  };

  if (submitLink) {
    submitLink.addEventListener("click", (event) => {
      event.preventDefault();
      doRegister();
    });
  }
}

// Configura los datos del dashboard despues de renderizar la vista.
// Muestra informacion resumida y conecta el boton de logout.
function setupDashboard(navigate) {
  const user = getCurrentUser();
  if (!user) return;

  const greeting = document.querySelector("#dashboard-username");
  if (greeting) {
    greeting.textContent = `${user.name} ${user.lastName || ""}`.trim();
  }

  const tasks = getTasksForUser(user);
  const counts = {
    active: tasks.filter((task) => task.status !== "Completada").length,
    completed: tasks.filter((task) => task.status === "Completada").length,
    dueToday: tasks.filter((task) => !!task.dueDate).length,
  };

  const activeNode = document.querySelector("#dashboard-active-count");
  const completedNode = document.querySelector("#dashboard-completed-count");
  const dueTodayNode = document.querySelector("#dashboard-due-count");

  if (activeNode) activeNode.textContent = `${counts.active}`;
  if (completedNode) completedNode.textContent = `${counts.completed}`;
  if (dueTodayNode) dueTodayNode.textContent = `${counts.dueToday}`;

  const logoutButton = document.querySelector("#logout-button");
  if (logoutButton) {
    logoutButton.addEventListener("click", (event) => {
      event.preventDefault();
      logout();
      navigate("/login");
    });
  }
}

// Configura la lista de tareas del usuario actual y agrega los eventos de edicion/eliminacion.
function setupTasks(navigate) {
  const user = getCurrentUser();
  if (!user) return;

  const tasksList = document.querySelector("#tasks-list");
  if (!tasksList) return;

  const tasks = getTasksForUser(user);
  if (tasks.length === 0) {
    tasksList.innerHTML = `<div class="rounded-3xl border border-blue-100 bg-white p-6 shadow-lg shadow-blue-50 text-slate-600">No hay tareas registradas. Usa el formulario para crear una nueva tarea.</div>`;
    return;
  }

  tasksList.innerHTML = tasks
    .map(
      (task) => `
          <article class="rounded-3xl border border-blue-100 bg-white p-6 shadow-lg shadow-blue-50">
            <div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <p class="text-xs font-bold uppercase tracking-[0.25em] text-blue-600">${task.status}</p>
                <h2 class="mt-2 text-2xl font-bold text-slate-900">${task.title}</h2>
                <p class="mt-3 max-w-2xl text-slate-600">${task.description}</p>
                <p class="mt-3 text-sm text-slate-500">Fecha limite: ${task.dueDate || "No definida"}</p>
              </div>
              <div class="flex gap-3">
                <button data-action="edit-task" data-id="${task.id}" class="rounded-full border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">Editar</button>
                <button data-action="delete-task" data-id="${task.id}" class="rounded-full border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">Eliminar</button>
              </div>
            </div>
          </article>
        `,
    )
    .join("");

  tasksList.querySelectorAll("button[data-action='edit-task']").forEach((button) => {
    button.addEventListener("click", () => {
      navigate(`/task-form?id=${button.dataset.id}`);
    });
  });

  tasksList.querySelectorAll("button[data-action='delete-task']").forEach((button) => {
    button.addEventListener("click", () => {
      deleteTask(button.dataset.id);
      navigate("/tasks");
    });
  });
}

// Configura el formulario de tarea para crear o editar una tarea existente.
function setupTaskForm(navigate) {
  const user = getCurrentUser();
  if (!user) return;

  const queryParams = new URLSearchParams(window.location.search);
  const taskId = queryParams.get("id");
  const task = taskId ? getTaskById(taskId) : null;

  const form = document.querySelector("form");
  const titleField = form.querySelector("#title");
  const descriptionField = form.querySelector("#description");
  const statusField = form.querySelector("#status");
  const dateField = form.querySelector("#date");
  const saveButton = document.querySelector("#task-submit");
  const cancelButton = document.querySelector("#task-cancel");

  if (task) {
    titleField.value = task.title;
    descriptionField.value = task.description;
    statusField.value = task.status;
    dateField.value = task.dueDate;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
  });

  const doSave = () => {
    const payload = {
      id: task?.id,
      userId: user.id,
      title: titleField.value.trim(),
      description: descriptionField.value.trim(),
      status: statusField.value,
      dueDate: dateField.value,
    };

    if (!payload.title) {
      alert("El titulo es obligatorio.");
      return;
    }

    saveTask(payload);
    navigate("/tasks");
  };

  if (saveButton) {
    saveButton.addEventListener("click", (event) => {
      event.preventDefault();
      doSave();
    });
  }

  if (cancelButton) {
    cancelButton.addEventListener("click", (event) => {
      event.preventDefault();
      navigate("/tasks");
    });
  }
}

// Configura la vista de perfil y los botones para actualizar o eliminar la cuenta.
function setupProfile(navigate) {
  const user = getCurrentUser();
  if (!user) return;

  const form = document.querySelector("form");
  const nameField = form.querySelector("#name");
  const lastNameField = form.querySelector("#profile-lastname");
  const emailField = form.querySelector("#profile-email");
  const passwordField = form.querySelector("#password-new");
  const saveButton = document.querySelector("#profile-save");
  const deleteButton = document.querySelector("#profile-delete");

  if (nameField) nameField.value = user.name;
  if (lastNameField) lastNameField.value = user.lastName || "";
  if (emailField) emailField.value = user.email;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
  });

  if (saveButton) {
    saveButton.addEventListener("click", (event) => {
      event.preventDefault();
      const result = updateCurrentUser({
        name: nameField.value.trim(),
        lastName: lastNameField.value.trim(),
        email: emailField.value.trim(),
        password: passwordField.value.trim(),
      });
      if (!result.success) {
        alert(result.message);
        return;
      }
      alert("Perfil actualizado correctamente.");
      navigate("/profile");
    });
  }

  if (deleteButton) {
    deleteButton.addEventListener("click", (event) => {
      event.preventDefault();
      const confirmed = confirm("¿Seguro que quieres eliminar tu cuenta? Esta accion no se puede deshacer.");
      if (!confirmed) {
        return;
      }
      deleteCurrentUser();
      navigate("/login");
    });
  }
}

// Configura la vista administrativa mostrando los usuarios del sistema.
function setupAdmin() {
  const usersContainer = document.querySelector("#admin-users-list");
  if (!usersContainer) return;

  const users = getAllUsers();
  usersContainer.innerHTML = users
    .map(
      (user) => `
            <div class="rounded-2xl bg-blue-50 p-4">
              <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <p class="font-bold text-slate-900">${user.name} ${user.lastName}</p>
                  <p class="text-sm text-slate-500">${user.email}</p>
                </div>
                <div class="flex gap-2">
                  <span class="rounded-full bg-white px-3 py-1 text-xs font-bold text-blue-700">${user.role}</span>
                </div>
              </div>
            </div>
          `,
    )
    .join("");
}

// Definicion de rutas principales de la aplicacion.
// Cada ruta puede ser publica, privada o exclusiva para ADMIN.
export const mainRoutes = {
  "/": publicRoute("Home | TaskFlowSPA", renderHome, homeBodyClass),
  "/login": publicRoute("Login | TaskFlowSPA", renderLogin, loginBodyClass, setupLogin),
  "/register": publicRoute("Registro | TaskFlowSPA", renderRegister, registerBodyClass, setupRegister),
  "/dashboard": privateRoute("Dashboard | TaskFlowSPA", renderDashboard, dashboardBodyClass, setupDashboard),
  "/tasks": privateRoute("Mis tareas | TaskFlowSPA", renderTasks, tasksBodyClass, setupTasks),
  "/task-form": privateRoute("Formulario de tarea | TaskFlowSPA", renderTaskForm, task_formBodyClass, setupTaskForm),
  "/profile": privateRoute("Mi perfil | TaskFlowSPA", renderProfile, profileBodyClass, setupProfile),
  "/admin": adminRoute("Panel administrativo | TaskFlowSPA", renderAdmin, adminBodyClass, setupAdmin),
  "/404": publicRoute("404 | TaskFlowSPA", renderNotFound, not_foundBodyClass),
};

// Normaliza una ruta eliminando /index.html y barras finales.
export function normalizePath(path) {
  const url = new URL(path, window.location.href);
  const pathname = url.pathname.replace(/\/index\.html$/i, "/").replace(/\/+$/g, "");
  return pathname === "" ? "/" : pathname;
}

// Construye una ruta completa respetando query string y hash.
export function buildFullPath(path) {
  const url = new URL(path, window.location.href);
  return `${normalizePath(url.pathname)}${url.search}${url.hash}`;
}

// Obtiene la configuracion de ruta para una ruta dada, con fallback a 404.
export function getRouteForPath(path) {
  const url = new URL(path, window.location.href);
  return mainRoutes[normalizePath(url.pathname)] || mainRoutes["/404"];
}
