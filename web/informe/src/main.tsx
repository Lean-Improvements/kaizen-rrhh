import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { leerDatos } from "./datos";
import "./estilos.css";

// El servidor inyecta los datos del proceso en <script id="datos"> al generar el informe.
const datos = leerDatos();
createRoot(document.getElementById("raiz")!).render(
  <StrictMode>
    {datos ? <App datos={datos} /> : <p style={{ padding: 24 }}>Este informe no contiene datos. Genéralo desde Kaizen RRHH.</p>}
  </StrictMode>,
);
