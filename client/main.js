import "./styles/global.css";
import { initializeUsers } from "../api/authService.js";
import { initializeTasks } from "../api/taskService.js";
import { setupRouter } from "./router/router.js";

// Punto de entrada principal de la aplicacion.
// Inicializa los datos de usuarios y tareas antes de montar el router.
async function bootstrap() {
  await initializeUsers();
  await initializeTasks();

  const app = document.querySelector("#app");
  if (app) {
    setupRouter(app);
  } else {
    console.error("No se encontro el contenedor #app para la SPA.");
  }
}

bootstrap();
