import { Test } from "@nestjs/testing";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { HealthModule } from "../src/modules/health/health.module";

describe("HealthModule", () => {
  it("returns a healthy response", async () => {
    const module = await Test.createTestingModule({
      imports: [HealthModule],
    }).compile();
    const app = module.createNestApplication();
    await app.init();

    const response = await request(app.getHttpServer()).get("/health");
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: "ok",
      service: "goshop-api",
    });

    await app.close();
  });
});
