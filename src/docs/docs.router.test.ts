import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";

describe("GET /docs", () => {
  it("serves the Swagger UI page without login", async () => {
    const res = await request(app).get("/docs");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/html/);
    expect(res.headers["location"]).toBeUndefined();
  });

  it("serves the Swagger UI files without login", async () => {
    const res = await request(app).get("/docs/swagger-ui-bundle.js");

    expect(res.status).toBe(200);
  });

  it("does not serve other files of the Swagger UI package", async () => {
    for (const file of ["package.json", "index.html", "README.md"]) {
      const res = await request(app).get(`/docs/${file}`);

      expect(res.status).toBe(404);
    }
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("returns the API description without login", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/yaml/);
    expect(res.text).toMatch(/^openapi: 3\.0\.3/);
  });
});
