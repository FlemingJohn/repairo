import { join } from "node:path";
import { buildServer } from "./build-server.js";
import { environmentVariables } from "./config/environment-variables.js";

const server = await buildServer({
  repairoApiKey: environmentVariables.repairoApiKey,
  logRequests: true,
  landingFolder: join(process.cwd(), "landing", "dist"),
});

await server.listen({ port: environmentVariables.port, host: "0.0.0.0" });
