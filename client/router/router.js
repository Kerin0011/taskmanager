import { getRouteForPath, normalizePath, buildFullPath, mainRoutes } from "./routes.js";
import { getCurrentUser } from "../../api/authService.js";

// Referencia al contenedor donde se renderizan las vistas.
let appContainer = null;
let currentPath = null;

// Navega a una ruta interna usando el History API.
export function navigateTo(path, replace = false) {
  const fullPath = buildFullPath(path);
  if (fullPath === currentPath) {
    renderRoute(fullPath);
    return;
  }

  if (replace) {
    history.replaceState({}, "", fullPath);
  } else {
    history.pushState({}, "", fullPath);
  }
  renderRoute(fullPath);
}

// Renderiza la ruta actual, aplica guardias de autenticacion y de administrador.
function renderRoute(path) {
  currentPath = path;
  const route = getRouteForPath(path);
  const user = getCurrentUser();

  // Si la ruta requiere auth y no hay usuario, redirige al login.
  if (route.auth && !user) {
    navigateTo("/login", true);
    return;
  }

  const url = new URL(path, window.location.href);
  const pathname = normalizePath(url.pathname);

  // Si el usuario está autenticado, no permitimos volver a login o register.
  if (!route.auth && user && ["/login", "/register"].includes(pathname)) {
    navigateTo("/dashboard", true);
    return;
  }

  // Si la ruta es de administrador y el usuario no es ADMIN, redirige.
  if (route.admin && user?.role !== "ADMIN") {
    navigateTo(user ? "/dashboard" : "/login", true);
    return;
  }

  if (!appContainer) {
    console.warn("App container no inicializado.");
    return;
  }

  document.title = route.title;
  document.body.className = route.bodyClass;
  route.render(appContainer);
  updateAdminNavVisibility(user);
  if (typeof route.setup === "function") {
    route.setup(navigateTo);
  }
}

// Muestra u oculta el enlace al panel admin segun el rol del usuario.
function updateAdminNavVisibility(user) {
  document.querySelectorAll('a[href="/admin"]').forEach((link) => {
    link.style.display = user?.role === "ADMIN" ? "" : "none";
  });
}

// Intercepta clicks en enlaces internos para navegar sin recargar.
function handleLinkClick(event) {
  const anchor = event.target.closest("a");
  if (!anchor) {
    return;
  }

  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("#")) {
    return;
  }

  const url = new URL(href, window.location.href);
  if (url.origin !== window.location.origin) {
    return;
  }

  const normalized = normalizePath(url.pathname);
  if (Object.prototype.hasOwnProperty.call(mainRoutes, normalized) || normalized === "/") {
    event.preventDefault();
    navigateTo(`${url.pathname}${url.search}${url.hash}`);
  }
}

// Inicializa el router y el manejo de popstate para navegacion SPA.
export function setupRouter(rootElement) {
  appContainer = rootElement;
  window.addEventListener("popstate", () => renderRoute(`${window.location.pathname}${window.location.search}${window.location.hash}`));
  document.addEventListener("click", handleLinkClick);
  renderRoute(`${window.location.pathname}${window.location.search}${window.location.hash}`);
}
