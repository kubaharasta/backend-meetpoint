import {describe, expect, it} from "vitest";
import request, {withAuth} from "../request";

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

    it("POST /groups creates a group and returns 201 (authorized)", async () => {
        const payload = {
            name: "Nová skupina",
            members: ["a00000000000000000000002"]
        };

        const res = await request
            .post("/groups")
            .send(payload)
            .set("Accept", "application/json")
            .set(withAuth("a00000000000000000000001"));
        expect(res.status).toBe(201);
        expect(res.body).toHaveProperty("id");
        expect(res.body.name).toBe("Nová skupina");
        expect(res.body.creatorId).toBe("a00000000000000000000001");
    });

    it("POST /groups rejects missing name (400)", async () => {
        const payload = {
            members: ["a00000000000000000000002"]
        };
        const res = await request.post("/groups")
            .send(payload)
            .set("Accept", "application/json")
            .set(withAuth("a00000000000000000000001"));
        expect(res.status).toBe(400);
    });

    it("POST /groups returns 401 for unauthorized request", async () => {
        const payload = {
            name: "Nová skupina",
            members: ["a00000000000000000000002"]
        };
        const res = await request.post("/groups")
            .send(payload)
            .set("Accept", "application/json");
        expect(res.status).toBe(401);
    });

    it("GET /groups/:id returns group", async () => {
        // create group first
        const createRes = await request.post("/groups")
            .send({
                name: "Test Group",
                members: ["a00000000000000000000002"]
            })
            .set(withAuth("a00000000000000000000001"));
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

    it("GET /groups/:id returns 404 for non-existent group", async () => {
        const fakeId = "000000000000000000000999";
        const res = await request.get(`/groups/${fakeId}`);
        expect(res.status).toBe(404);
    });

    it("PUT /groups/:id updates group (authorized)", async () => {
        // create group first
        const createRes = await request.post("/groups")
            .send({
                name: "Original",
                members: ["a00000000000000000000002"]
            })
            .set(withAuth("a00000000000000000000001"));
        const id = getId(createRes.body);

        // update group
        const updateRes = await request.put(`/groups/${id}`)
            .send({ name: "Updated" })
            .set(withAuth("a00000000000000000000001"));
        expect(updateRes.status).toBe(202);

        // verify update
        const getRes = await request.get(`/groups/${id}`);
        expect(getRes.body.name).toBe("Updated");
    });

    it("PUT /groups/:id returns 401 for unauthorized request", async () => {
        // create group first
        const createRes = await request.post("/groups")
            .send({
                name: "Original",
                members: ["a00000000000000000000002"]
            })
            .set(withAuth("a00000000000000000000001"));
        const id = getId(createRes.body);

        // update group without auth
        const updateRes = await request.put(`/groups/${id}`)
            .send({ name: "Updated" });
        expect(updateRes.status).toBe(401);
    });

    it("PUT /groups/:id returns 404 for non-existent group", async () => {
        const fakeId = "000000000000000000000999";
        const res = await request.put(`/groups/${fakeId}`)
            .send({ name: "Updated" })
            .set(withAuth("a00000000000000000000001"));
        expect(res.status).toBe(404);
    });

    it("PUT /groups/:id rejects invalid name (400)", async () => {
        // create group first
        const createRes = await request.post("/groups")
            .send({
                name: "Original",
                members: ["a00000000000000000000002"]
            })
            .set(withAuth("a00000000000000000000001"));
        const id = getId(createRes.body);

        // update with invalid name (too short)
        const updateRes = await request.put(`/groups/${id}`)
            .send({ name: "AB" })
            .set(withAuth("a00000000000000000000001"));
        expect(updateRes.status).toBe(400);
    });

    it("DELETE /groups/:id deletes group (authorized)", async () => {
        // create group first
        const createRes = await request.post("/groups")
            .send({
                name: "To Delete",
                members: ["a00000000000000000000002"]
            })
            .set(withAuth("a00000000000000000000001"));
        const id = getId(createRes.body);

        // delete group
        const delRes = await request.delete(`/groups/${id}`)
            .set(withAuth("a00000000000000000000001"));
        expect(delRes.status).toBe(204);

        // verify deleted
        const getRes = await request.get(`/groups/${id}`);
        expect(getRes.status).toBe(404);
    });

    it("DELETE /groups/:id returns 401 for unauthorized request", async () => {
        // create group first
        const createRes = await request.post("/groups")
            .send({
                name: "To Delete",
                members: ["a00000000000000000000002"]
            })
            .set(withAuth("a00000000000000000000001"));
        const id = getId(createRes.body);

        // delete group without auth
        const delRes = await request.delete(`/groups/${id}`);
        expect(delRes.status).toBe(401);
    });

    it("DELETE /groups/:id returns 404 for non-existent group", async () => {
        const fakeId = "000000000000000000000999";
        const res = await request.delete(`/groups/${fakeId}`)
            .set(withAuth("a00000000000000000000001"));
        expect(res.status).toBe(404);
    });
});
