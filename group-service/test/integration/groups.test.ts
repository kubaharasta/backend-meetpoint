import {describe, expect, it} from "vitest";
import request from "../request";

/**
 * Extracts ID from response body, handling both id and _id fields.
 */
const getId = (body: any): string => {
    return body.id || body._id?.toString() || String(body._id);
};

describe("Groups API", () => {

    it("GET /groups returns seeded groups", async () => {
        const res = await request.get("/groups");
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });

    
    it("POST /groups creates a group and returns 201", async () => {
        const payload = {
            name: "Nová skupina",
            creatorId: "a00000000000000000000001",
            members: ["a00000000000000000000002"]
        };

        const res = await request
            .post("/groups")
            .send(payload)
            .set("Accept", "application/json");
        expect(res.status).toBe(201);
        expect(res.body).toHaveProperty("id");
        expect(res.body.name).toBe("Nová skupina");
        expect(res.body.creatorId).toBe("a00000000000000000000001");
    });

    it("POST /groups rejects missing name (400)", async () => {
        const payload = {
            creatorId: "a00000000000000000000001",
            members: ["a00000000000000000000002"]
        };
        const res = await request.post("/groups").send(payload).set("Accept", "application/json");
        expect(res.status).toBe(400);
    });

    it("GET /groups/:id returns group", async () => {
        // create group first
        const createRes = await request.post("/groups").send({
            name: "Test Group",
            creatorId: "a00000000000000000000001",
            members: ["a00000000000000000000002"]
        });
        const id = getId(createRes.body);
        // get group
        const res = await request.get(`/groups/${id}`);
        expect(res.status).toBe(200);
        expect(res.body.id).toBe(id);
        expect(res.body.name).toBe("Test Group");
    });

    it("GET /groups/:id returns 400 for invalid id", async () => {
        const res = await request.get("/groups/invalid-id");
        expect(res.status).toBe(400);
    });

    it("PUT /groups/:id updates group", async () => {
        // create group first
        const createRes = await request.post("/groups").send({
            name: "Original",
            creatorId: "a00000000000000000000001",
            members: ["a00000000000000000000002"]
        });
        const id = getId(createRes.body);

        // update group
        const updateRes = await request.put(`/groups/${id}`).send({
            name: "Updated"
        });
        expect(updateRes.status).toBe(202);

        // verify update
        const getRes = await request.get(`/groups/${id}`);
        expect(getRes.body.name).toBe("Updated");
    });

    it("DELETE /groups/:id deletes group", async () => {
        // create group first
        const createRes = await request.post("/groups").send({
            name: "To Delete",
            creatorId: "a00000000000000000000001",
            members: ["a00000000000000000000002"]
        });
        const id = getId(createRes.body);

        // delete group
        const delRes = await request.delete(`/groups/${id}`);
        expect(delRes.status).toBe(204);

        // verify deleted
        const getRes = await request.get(`/groups/${id}`);
        expect(getRes.status).toBe(404);
    });
});
