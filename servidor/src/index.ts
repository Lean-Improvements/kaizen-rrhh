/** Punto de entrada: servidor MCP local por stdio (lo arranca el plugin a partir del paquete MCPB). */
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { config } from "./config";
import { crearServidor } from "./mcp";
import { Servicio } from "./servicio";

const servicio = new Servicio(config());
await servicio.prepararCarpetaTrabajo();
await crearServidor(servicio).connect(new StdioServerTransport());
