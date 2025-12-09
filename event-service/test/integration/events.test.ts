import {describe, expect, it} from "vitest";
import request from "../request";

/**
 * Extracts ID from response body, handling both id and _id fields.
 */
const getId = (body: any): string => {
    return body.id || body._id?.toString() || String(body._id);
};

describe("Events API", () => {

    it("GET /events returns seeded events", async () => {
        const res = await request.get("/events");
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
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

    it("GET /events/:id returns event", async () => {
        // create event first
        const createRes = await request.post("/events").send({
            title: "Test Event",
            creatorId: "000000000000000000000003",
            groupId: "000000000000000000000011",
            dates: ["2025-12-01T10:00:00Z"]
        });
        const id = getId(createRes.body);
        // get event
        const res = await request.get(`/events/${id}`);
        expect(res.status).toBe(200);
        expect(res.body.id).toBe(id);
        expect(res.body.title).toBe("Test Event");
    });

    it("GET /events/:id returns 400 for invalid id", async () => {
        const res = await request.get("/events/invalid-id");
        expect(res.status).toBe(400);
    });

    it("PUT /events/:id updates event", async () => {
        // create event first
        const createRes = await request.post("/events").send({
            title: "Original",
            creatorId: "000000000000000000000003",
            groupId: "000000000000000000000011",
            dates: ["2025-12-01T10:00:00Z"]
        });
        const id = getId(createRes.body);

        // update event
        const updateRes = await request.put(`/events/${id}`).send({
            title: "Updated"
        });
        expect(updateRes.status).toBe(202);

        // verify update
        const getRes = await request.get(`/events/${id}`);
        expect(getRes.body.title).toBe("Updated");
    });

    it("DELETE /events/:id deletes event", async () => {
        // create event first
        const createRes = await request.post("/events").send({
            title: "To Delete",
            creatorId: "000000000000000000000003",
            groupId: "000000000000000000000011",
            dates: ["2025-12-01T10:00:00Z"]
        });
        const id = getId(createRes.body);

        // delete event
        const delRes = await request.delete(`/events/${id}`);
        expect(delRes.status).toBe(204);

        // verify deleted
        const getRes = await request.get(`/events/${id}`);
        expect(getRes.status).toBe(404);
    });
});