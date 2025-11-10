import {describe, expect, it} from "vitest";
import request from "../request";

describe("Events API", () => {

    it("GET /events returns seeded events", async () => {
        const res = await request.get("/events");
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body).toHaveLength(2);
        expect(res.body[0].title).toContain("Společná večeře");
        expect(res.body[1].title).toContain("Pivo");
    });

    
    it("POST /events creates an event and returns 201", async () => {
        const payload = {
            title: "Nová událost",
            creatorId: "000000000000000000000003",
            groupId: "000000000000000000000011",
            dates: ["2025-12-01T10:00:00Z"]
        };

        const res = await request
            .post("/events")
            .send(payload)
            .set("Accept", "application/json");
        expect(res.status).toBe(201);
        expect(res.body).toHaveProperty("id");
        expect(res.body.title).toBe("Nová událost");
        expect(res.body.creatorId).toBe("000000000000000000000003");
    });

    it("POST /events rejects missing title (400)", async () => {
        const payload = {
            creatorId: "000000000000000000000003",
            groupId: "000000000000000000000011",
            dates: ["2025-12-01T10:00:00Z"]
        };
        const res = await request.post("/events").send(payload).set("Accept", "application/json");
        expect(res.status).toBe(400);
    });

    it("POST /events rejects too short title (400)", async () => {
        const payload = {
            title: "aa",
            creatorId: "000000000000000000000003",
            groupId: "000000000000000000000011",
            dates: ["2025-12-01T10:00:00Z"]
        };
        const res = await request.post("/events").send(payload).set("Accept", "application/json");
        expect(res.status).toBe(400);
    });

    it("POST /events rejects invalid creatorId format (400)", async () => {
        const payload = {
            title: "Valid title",
            creatorId: "invalid-id",
            groupId: "000000000000000000000011",
            dates: ["2025-12-01T10:00:00Z"]
        };
        const res = await request.post("/events").send(payload).set("Accept", "application/json");
        expect(res.status).toBe(400);
    });
});