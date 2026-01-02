import {describe, expect, it} from "vitest";
import request, {createMockToken} from "../request";

/**
 * Extracts ID from response body, handling both id and _id fields.
 */
const getId = (body: any): string => {
    return body.id || body._id?.toString() || String(body._id);
};

/**
 * Helper to add Authorization header with mock token for authenticated requests.
 */
const withAuth = (userId: string) => {
    return { Authorization: `Bearer ${createMockToken(userId)}` };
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
            .set("Accept", "application/json")
            .set(withAuth("000000000000000000000003"));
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
        const res = await request.post("/events")
            .send(payload)
            .set("Accept", "application/json")
            .set(withAuth("000000000000000000000003"));
        expect(res.status).toBe(400);
    });

    it("GET /events/:id returns event", async () => {
        // create event first
        const createRes = await request.post("/events")
            .send({
                title: "Test Event",
                creatorId: "000000000000000000000003",
                groupId: "000000000000000000000011",
                dates: ["2025-12-01T10:00:00Z"]
            })
            .set(withAuth("000000000000000000000003"));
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
        const createRes = await request.post("/events")
            .send({
                title: "Original",
                creatorId: "000000000000000000000003",
                groupId: "000000000000000000000011",
                dates: ["2025-12-01T10:00:00Z"]
            })
            .set(withAuth("000000000000000000000003"));
        const id = getId(createRes.body);

        // update event
        const updateRes = await request.put(`/events/${id}`)
            .send({ title: "Updated" })
            .set(withAuth("000000000000000000000003"));
        expect(updateRes.status).toBe(202);

        // verify update
        const getRes = await request.get(`/events/${id}`);
        expect(getRes.body.title).toBe("Updated");
    });

    it("DELETE /events/:id deletes event", async () => {
        // create event first
        const createRes = await request.post("/events")
            .send({
                title: "To Delete",
                creatorId: "000000000000000000000003",
                groupId: "000000000000000000000011",
                dates: ["2025-12-01T10:00:00Z"]
            })
            .set(withAuth("000000000000000000000003"));
        const id = getId(createRes.body);

        // delete event
        const delRes = await request.delete(`/events/${id}`)
            .set(withAuth("000000000000000000000003"));
        expect(delRes.status).toBe(204);

        // verify deleted
        const getRes = await request.get(`/events/${id}`);
        expect(getRes.status).toBe(404);
    });

    it("PUT /events/:id returns 404 for non-existent event", async () => {
        const fakeId = "000000000000000000000999";
        const res = await request.put(`/events/${fakeId}`)
            .send({ title: "Updated" })
            .set(withAuth("000000000000000000000003"));
        expect(res.status).toBe(404);
    });

    it("POST /events rejects missing groupId (400)", async () => {
        const payload = {
            title: "Test Event",
            creatorId: "000000000000000000000003",
            dates: ["2025-12-01T10:00:00Z"]
        };
        const res = await request.post("/events")
            .send(payload)
            .set("Accept", "application/json")
            .set(withAuth("000000000000000000000003"));
        expect(res.status).toBe(400);
    });

    it("POST /events rejects missing dates (400)", async () => {
        const payload = {
            title: "Test Event",
            creatorId: "000000000000000000000003",
            groupId: "000000000000000000000011"
        };
        const res = await request.post("/events")
            .send(payload)
            .set("Accept", "application/json")
            .set(withAuth("000000000000000000000003"));
        expect(res.status).toBe(400);
    });

    it("POST /events/:id/vote adds vote to event option", async () => {
        // create event first
        const createRes = await request.post("/events")
            .send({
                title: "Voting Event",
                creatorId: "000000000000000000000003",
                groupId: "000000000000000000000011",
                dates: ["2025-12-01T10:00:00Z", "2025-12-02T10:00:00Z"]
            })
            .set(withAuth("000000000000000000000003"));
        const id = getId(createRes.body);

        // vote for first option (index 0)
        const voteRes = await request.post(`/events/${id}/vote`)
            .send({ optionIndex: 0 })
            .set(withAuth("000000000000000000000001"));
        expect(voteRes.status).toBe(200);
        expect(voteRes.body.options[0].votes.length).toBe(1);
        expect(voteRes.body.options[0].votes[0].userId).toBe("000000000000000000000001");
    });

    it("POST /events/:id/vote returns 400 for invalid optionIndex", async () => {
        // create event first
        const createRes = await request.post("/events")
            .send({
                title: "Voting Event",
                creatorId: "000000000000000000000003",
                groupId: "000000000000000000000011",
                dates: ["2025-12-01T10:00:00Z"]
            })
            .set(withAuth("000000000000000000000003"));
        const id = getId(createRes.body);

        // vote with invalid optionIndex (not a number)
        const voteRes = await request.post(`/events/${id}/vote`)
            .send({ optionIndex: "invalid" })
            .set(withAuth("000000000000000000000001"));
        expect(voteRes.status).toBe(400);
    });

    it("POST /events/:id/vote returns 400 for missing optionIndex", async () => {
        // create event first
        const createRes = await request.post("/events")
            .send({
                title: "Voting Event",
                creatorId: "000000000000000000000003",
                groupId: "000000000000000000000011",
                dates: ["2025-12-01T10:00:00Z"]
            })
            .set(withAuth("000000000000000000000003"));
        const id = getId(createRes.body);

        // vote without optionIndex
        const voteRes = await request.post(`/events/${id}/vote`)
            .send({})
            .set(withAuth("000000000000000000000001"));
        expect(voteRes.status).toBe(400);
    });

    it("POST /events/:id/vote returns 404 for non-existent event", async () => {
        const fakeId = "000000000000000000000999";
        const voteRes = await request.post(`/events/${fakeId}/vote`)
            .send({ optionIndex: 0 })
            .set(withAuth("000000000000000000000001"));
        expect(voteRes.status).toBe(404);
    });

    it("POST /events/:id/unvote removes vote from event option", async () => {
        // create event first
        const createRes = await request.post("/events")
            .send({
                title: "Unvote Event",
                creatorId: "000000000000000000000003",
                groupId: "000000000000000000000011",
                dates: ["2025-12-01T10:00:00Z"]
            })
            .set(withAuth("000000000000000000000003"));
        const id = getId(createRes.body);

        // vote first
        await request.post(`/events/${id}/vote`)
            .send({ optionIndex: 0 })
            .set(withAuth("000000000000000000000001"));

        // unvote
        const unvoteRes = await request.post(`/events/${id}/unvote`)
            .send({ optionIndex: 0 })
            .set(withAuth("000000000000000000000001"));
        expect(unvoteRes.status).toBe(200);
        expect(unvoteRes.body.options[0].votes.length).toBe(0);
    });

    it("POST /events/:id/unvote returns 400 for invalid optionIndex", async () => {
        // create event first
        const createRes = await request.post("/events")
            .send({
                title: "Unvote Event",
                creatorId: "000000000000000000000003",
                groupId: "000000000000000000000011",
                dates: ["2025-12-01T10:00:00Z"]
            })
            .set(withAuth("000000000000000000000003"));
        const id = getId(createRes.body);

        // unvote with invalid optionIndex
        const unvoteRes = await request.post(`/events/${id}/unvote`)
            .send({ optionIndex: "invalid" })
            .set(withAuth("000000000000000000000001"));
        expect(unvoteRes.status).toBe(400);
    });

    it("POST /events/:id/unvote returns 404 for non-existent event", async () => {
        const fakeId = "000000000000000000000999";
        const unvoteRes = await request.post(`/events/${fakeId}/unvote`)
            .send({ optionIndex: 0 })
            .set(withAuth("000000000000000000000001"));
        expect(unvoteRes.status).toBe(404);
    });
});