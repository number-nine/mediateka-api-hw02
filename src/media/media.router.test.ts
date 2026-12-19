import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media sorting", () => {
  // Creation order: A (5), B (no rating), C (3), D (5), E (no rating), F (1).
  beforeEach(async () => {
    const items = [
      { title: "A", status: "completed", rating: 5 },
      { title: "B", status: "planned" },
      { title: "C", status: "completed", rating: 3 },
      { title: "D", status: "completed", rating: 5 },
      { title: "E", status: "in_progress" },
      { title: "F", status: "completed", rating: 1 },
    ];
    for (const item of items) {
      await agent.post("/media").send({ type: "book", ...item });
    }
  });

  async function titles(query: string): Promise<string[]> {
    const res = await agent.get(`/media${query}`);
    expect(res.status).toBe(200);
    const body = res.body as { items: { title: string }[] };
    return body.items.map((i) => i.title);
  }

  it("keeps newest first without sort and order", async () => {
    expect(await titles("")).toEqual(["F", "E", "D", "C", "B", "A"]);
  });

  it("sorts by the highest rating first by default", async () => {
    expect(await titles("?sort=rating")).toEqual([
      "D",
      "A",
      "C",
      "F",
      "E",
      "B",
    ]);
  });

  it("sorts by the lowest rating first with order=asc", async () => {
    expect(await titles("?sort=rating&order=asc")).toEqual([
      "F",
      "C",
      "D",
      "A",
      "E",
      "B",
    ]);
  });

  it("sorts by rating descending with order=desc", async () => {
    expect(await titles("?sort=rating&order=desc")).toEqual(
      await titles("?sort=rating"),
    );
  });

  it("sorts by creation time with sort=createdAt", async () => {
    expect(await titles("?sort=createdAt&order=asc")).toEqual([
      "A",
      "B",
      "C",
      "D",
      "E",
      "F",
    ]);
  });

  it("applies order to creation time when sort is missing", async () => {
    expect(await titles("?order=asc")).toEqual(["A", "B", "C", "D", "E", "F"]);
    expect(await titles("?order=desc")).toEqual(["F", "E", "D", "C", "B", "A"]);
  });

  it("accepts values in any letter case", async () => {
    expect(await titles("?sort=RATING&order=ASC")).toEqual(
      await titles("?sort=rating&order=asc"),
    );
  });

  it("uses the first value of a repeated parameter", async () => {
    expect(await titles("?sort=rating&sort=createdAt")).toEqual(
      await titles("?sort=rating"),
    );
    expect(await titles("?sort=createdAt&sort=rating")).toEqual(
      await titles(""),
    );
  });

  it.each(["sort=bad", "sort=", "order=bad", "order=", "sort=rating&order="])(
    "rejects %s",
    async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors");
    },
  );

  it("works with the status filter", async () => {
    const res = await agent.get("/media?status=completed&sort=rating");

    const body = res.body as { items: { title: string }[]; totalItems: number };
    expect(body.items.map((i) => i.title)).toEqual(["D", "A", "C", "F"]);
    expect(body.totalItems).toBe(4);
  });

  it("gives newest first for a status without ratings", async () => {
    expect(await titles("?status=planned&sort=rating")).toEqual(["B"]);
    await agent.post("/media").send({ title: "G", type: "book" });
    expect(await titles("?status=planned&sort=rating&order=asc")).toEqual([
      "G",
      "B",
    ]);
  });

  it("works with pagination", async () => {
    const res = await agent.get("/media?sort=rating&perPage=2&page=2");

    expect(res.body).toMatchObject({
      items: [{ title: "C" }, { title: "F" }],
      page: 2,
      totalItems: 6,
      totalPages: 3,
    });
  });
});

describe("GET /media type filter", () => {
  // Creation order: B1 book/completed, M1 movie/completed, B2 book/planned,
  // G1 game/planned, B3 book/completed.
  beforeEach(async () => {
    const items = [
      { title: "B1", type: "book", status: "completed" },
      { title: "M1", type: "movie", status: "completed" },
      { title: "B2", type: "book", status: "planned" },
      { title: "G1", type: "game", status: "planned" },
      { title: "B3", type: "book", status: "completed" },
    ];
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  });

  async function titles(query: string): Promise<string[]> {
    const res = await agent.get(`/media${query}`);
    expect(res.status).toBe(200);
    const body = res.body as { items: { title: string }[] };
    return body.items.map((i) => i.title);
  }

  it("returns all types without the parameter", async () => {
    expect(await titles("")).toEqual(["B3", "G1", "B2", "M1", "B1"]);
  });

  it("returns only items of one type", async () => {
    expect(await titles("?type=book")).toEqual(["B3", "B2", "B1"]);
    expect(await titles("?type=movie")).toEqual(["M1"]);
  });

  it("ignores the case of the value", async () => {
    expect(await titles("?type=BOOK")).toEqual(await titles("?type=book"));
    expect(await titles("?type=Movie")).toEqual(["M1"]);
  });

  it("uses the first value of a repeated parameter", async () => {
    expect(await titles("?type=book&type=movie")).toEqual(["B3", "B2", "B1"]);
    expect(await titles("?type=book&type=music")).toEqual(["B3", "B2", "B1"]);
  });

  it("returns 400 when the first value of a repeated parameter is invalid", async () => {
    const res = await agent.get("/media?type=music&type=book");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });

  it.each(["type=music", "type=", "type=%20book", "type=book%20"])(
    "returns 400 for %s",
    async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.type");
    },
  );

  it("combines with the status filter", async () => {
    expect(await titles("?type=book&status=completed")).toEqual(["B3", "B1"]);
  });

  it("combines with sorting and pagination, totals count after the filters", async () => {
    const res = await agent.get(
      "/media?type=book&status=completed&order=asc&perPage=1&page=2",
    );

    expect(res.body).toMatchObject({
      items: [{ title: "B3" }],
      page: 2,
      totalItems: 2,
      totalPages: 2,
    });
  });

  it("returns an empty list when no item has the type", async () => {
    const res = await agent.get("/media?type=series");

    expect(res.body).toMatchObject({ items: [], totalItems: 0, totalPages: 0 });
  });

  it("never returns another user's items", async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Theirs", type: "book" });

    expect(await titles("?type=book")).toEqual(["B3", "B2", "B1"]);
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
