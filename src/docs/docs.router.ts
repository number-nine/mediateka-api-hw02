import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { Router } from "express";

const require = createRequire(import.meta.url);
const swaggerUiDir = dirname(require.resolve("swagger-ui-dist/package.json"));
const openApiFile = join(import.meta.dirname, "../../docs/openapi.yaml");

const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mediateka API</title>
    <link rel="stylesheet" href="/docs/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/docs/swagger-ui-bundle.js"></script>
    <script>
      SwaggerUIBundle({
        url: "/docs/openapi.yaml",
        dom_id: "#swagger-ui",
        tryItOutEnabled: true,
      });
    </script>
  </body>
</html>
`;

export const docsRouter = Router();

docsRouter.get("/", (_req, res) => {
  res.type("html").send(page);
});

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.type("application/yaml").sendFile(openApiFile);
});

// Only the files the page loads, not the whole package folder.
for (const file of ["swagger-ui.css", "swagger-ui-bundle.js"]) {
  docsRouter.get(`/${file}`, (_req, res) => {
    res.sendFile(join(swaggerUiDir, file));
  });
}
