import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

const API = request(app);

const IDEMPOTENCY_KEY = "test-idempotency-key";

describe("API Integration Tests", () => {
  let createdTaskId: number;

  beforeAll(async () => {
    await prisma.idempotencyRecord.deleteMany({
      where: { key: IDEMPOTENCY_KEY },
    });
  });

  afterAll(async () => {
    await prisma.idempotencyRecord.deleteMany({
      where: { key: IDEMPOTENCY_KEY },
    });

    if (createdTaskId) {
      await prisma.task.delete({ where: { id: createdTaskId } });
    }
  });

  it("Debe rechazar un usuario sin email con el formato de error correcto", async () => {
    const res = await API.post("/users").send({
      name: "Test",
      lastName: "User",
    });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error.code");
    expect(res.body).toHaveProperty("error.message");
  });

  it("Debe honrar la Idempotencia en la creación de tareas", async () => {
    const body = { title: "Tarea de prueba" };

    const res1 = await API.post("/tasks")
      .set("idempotency-key", IDEMPOTENCY_KEY)
      .send(body);

    expect(res1.status).toBe(201);
    createdTaskId = res1.body.id;

    const res2 = await API.post("/tasks")
      .set("idempotency-key", IDEMPOTENCY_KEY)
      .send(body);

    expect(res2.status).toBe(201);
    expect(res2.body).toEqual(res1.body);
  });
});
