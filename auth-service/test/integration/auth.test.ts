import {describe, expect, it} from "vitest";
import request from "../request";

describe("Auth API", () => {
    it("POST /auth/validate rejects missing token (400)", async () => {
        const res = await request
            .post("/auth/validate")
            .send({})
            .set("Accept", "application/json");
        expect(res.status).toBe(400);
    });

    it("POST /auth/validate rejects invalid token (401)", async () => {
        const res = await request
            .post("/auth/validate")
            .send({ token: "invalid-token" })
            .set("Accept", "application/json");
        expect(res.status).toBe(401);
        expect(res.body).toHaveProperty("valid", false);
        expect(res.body).toHaveProperty("error");
    });

    it("GET /auth/me returns 401 without token", async () => {
        const res = await request.get("/auth/me");
        expect(res.status).toBe(401);
    });
});

