import {describe, expect, it} from "vitest";
import request from "../request";
import {keycloakService} from "../../src/services/keycloak.service";
import * as jwt from 'jsonwebtoken';

/**
 * Extracts ID from response body, handling both id and _id fields.
 */
const getId = (body: any): string => {
    return body.id || body._id?.toString() || String(body._id);
};

/**
 * Creates a mock JWT token for testing purposes.
 * The token is signed with a dummy secret and contains a 'sub' (subject) claim
 * which represents the Keycloak user ID.
 * @param keycloakId The Keycloak user ID to embed in the token.
 * @returns A mock JWT token string.
 */
const createMockToken = (keycloakId: string): string => {
    const payload = {
        sub: keycloakId,
        preferred_username: `testuser-${keycloakId}`,
        name: `Test User ${keycloakId}`,
        email: `test${keycloakId}@test.com`,
        given_name: 'Test',
        family_name: 'User',
        resource_access: {
            frontend: {
                roles: []
            }
        },
        exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
        iat: Math.floor(Date.now() / 1000)
    };
    // Use a dummy secret for signing in test environment
    return jwt.sign(payload, 'test-secret');
};

/**
 * Helper to set Authorization header with a mock token.
 * @param keycloakId The Keycloak user ID for whom to create the mock token.
 * @returns An object with the Authorization header.
 */
const withAuth = (keycloakId: string) => ({
    Authorization: `Bearer ${createMockToken(keycloakId)}`
});

describe("Users API", () => {

    it("GET /users returns users (authorized)", async () => {
        const res = await request.get("/users")
            .set(withAuth("test-user-1"));
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });

    it("GET /users returns 401 for unauthorized request", async () => {
        const res = await request.get("/users");
        expect(res.status).toBe(401);
    });

    it("POST /users creates a user and returns 201 (authorized)", async () => {
        const payload = {
            keycloakId: "test-keycloak-123",
            email: "test@example.com",
            username: "testuser",
            firstName: "Test",
            lastName: "User",
            name: "Test User"
        };

        const res = await request
            .post("/users")
            .send(payload)
            .set("Accept", "application/json")
            .set(withAuth("test-user-1"));
        expect(res.status).toBe(201);
        expect(res.body).toHaveProperty("id");
        expect(res.body.keycloakId).toBe("test-keycloak-123");
        expect(res.body.email).toBe("test@example.com");
    });

    it("POST /users rejects missing keycloakId (400)", async () => {
        const payload = {
            email: "test@example.com",
            username: "testuser"
        };
        const res = await request.post("/users")
            .send(payload)
            .set("Accept", "application/json")
            .set(withAuth("test-user-1"));
        expect(res.status).toBe(400);
    });

    it("POST /users returns 401 for unauthorized request", async () => {
        const payload = {
            keycloakId: "test-keycloak-123",
            email: "test@example.com"
        };
        const res = await request.post("/users")
            .send(payload)
            .set("Accept", "application/json");
        expect(res.status).toBe(401);
    });

    it("GET /users/:id returns user (authorized)", async () => {
        // create user first
        const createRes = await request.post("/users")
            .send({
                keycloakId: "test-keycloak-get",
                email: "get@example.com",
                username: "getuser"
            })
            .set(withAuth("test-user-1"));
        const id = getId(createRes.body);
        
        // get user
        const res = await request.get(`/users/${id}`)
            .set(withAuth("test-user-1"));
        expect(res.status).toBe(200);
        expect(res.body.id).toBe(id);
        expect(res.body.keycloakId).toBe("test-keycloak-get");
    });

    it("GET /users/:id returns 400 for invalid id", async () => {
        const res = await request.get("/users/invalid-id")
            .set(withAuth("test-user-1"));
        expect(res.status).toBe(400);
    });

    it("GET /users/:id returns 404 for non-existent user", async () => {
        const fakeId = "000000000000000000000999";
        const res = await request.get(`/users/${fakeId}`)
            .set(withAuth("test-user-1"));
        expect(res.status).toBe(404);
    });

    it("GET /users/:id returns 401 for unauthorized request", async () => {
        const fakeId = "000000000000000000000999";
        const res = await request.get(`/users/${fakeId}`);
        expect(res.status).toBe(401);
    });

    it("GET /users/keycloak/:keycloakId returns user (authorized)", async () => {
        // create user first
        await request.post("/users")
            .send({
                keycloakId: "test-keycloak-lookup",
                email: "lookup@example.com",
                username: "lookupuser"
            })
            .set(withAuth("test-user-1"));
        
        // get user by keycloakId
        const res = await request.get("/users/keycloak/test-keycloak-lookup")
            .set(withAuth("test-user-1"));
        expect(res.status).toBe(200);
        expect(res.body.keycloakId).toBe("test-keycloak-lookup");
    });

    it("GET /users/keycloak/:keycloakId returns 404 for non-existent user", async () => {
        const res = await request.get("/users/keycloak/non-existent-keycloak-id")
            .set(withAuth("test-user-1"));
        expect(res.status).toBe(404);
    });

    it("PUT /users/:id updates user (authorized)", async () => {
        // create user first
        const createRes = await request.post("/users")
            .send({
                keycloakId: "test-keycloak-update",
                email: "original@example.com",
                username: "originaluser"
            })
            .set(withAuth("test-user-1"));
        const id = getId(createRes.body);

        // update user
        const updateRes = await request.put(`/users/${id}`)
            .send({ email: "updated@example.com" })
            .set(withAuth("test-user-1"));
        expect(updateRes.status).toBe(202);

        // verify update
        const getRes = await request.get(`/users/${id}`)
            .set(withAuth("test-user-1"));
        expect(getRes.body.email).toBe("updated@example.com");
    });

    it("PUT /users/:id returns 401 for unauthorized request", async () => {
        // create user first
        const createRes = await request.post("/users")
            .send({
                keycloakId: "test-keycloak-update-unauth",
                email: "original@example.com"
            })
            .set(withAuth("test-user-1"));
        const id = getId(createRes.body);

        // update user without auth
        const updateRes = await request.put(`/users/${id}`)
            .send({ email: "updated@example.com" });
        expect(updateRes.status).toBe(401);
    });

    it("PUT /users/:id returns 404 for non-existent user", async () => {
        const fakeId = "000000000000000000000999";
        const res = await request.put(`/users/${fakeId}`)
            .send({ email: "updated@example.com" })
            .set(withAuth("test-user-1"));
        expect(res.status).toBe(404);
    });

    it("DELETE /users/:id deletes user (authorized)", async () => {
        // create user first
        const createRes = await request.post("/users")
            .send({
                keycloakId: "test-keycloak-delete",
                email: "delete@example.com",
                username: "deleteuser"
            })
            .set(withAuth("test-user-1"));
        const id = getId(createRes.body);

        // delete user
        const delRes = await request.delete(`/users/${id}`)
            .set(withAuth("test-user-1"));
        expect(delRes.status).toBe(204);

        // verify deleted
        const getRes = await request.get(`/users/${id}`)
            .set(withAuth("test-user-1"));
        expect(getRes.status).toBe(404);
    });

    it("DELETE /users/:id returns 401 for unauthorized request", async () => {
        // create user first
        const createRes = await request.post("/users")
            .send({
                keycloakId: "test-keycloak-delete-unauth",
                email: "delete@example.com"
            })
            .set(withAuth("test-user-1"));
        const id = getId(createRes.body);

        // delete user without auth
        const delRes = await request.delete(`/users/${id}`);
        expect(delRes.status).toBe(401);
    });

    it("DELETE /users/:id returns 404 for non-existent user", async () => {
        const fakeId = "000000000000000000000999";
        const res = await request.delete(`/users/${fakeId}`)
            .set(withAuth("test-user-1"));
        expect(res.status).toBe(404);
    });

    it("GET /auth/me returns current user (authorized)", async () => {
        const res = await request.get("/auth/me")
            .set(withAuth("test-keycloak-me"));
        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty("keycloakId");
    });

    it("GET /auth/me returns 401 for unauthorized request", async () => {
        const res = await request.get("/auth/me");
        expect(res.status).toBe(401);
    });

    it("POST /users/sync creates or updates current user (authorized)", async () => {
        const res = await request.post("/users/sync")
            .set(withAuth("test-keycloak-sync"));
        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty("id");
        expect(res.body).toHaveProperty("keycloakId");
    });

    it("POST /users/sync returns 401 for unauthorized request", async () => {
        const res = await request.post("/users/sync");
        expect(res.status).toBe(401);
    });
});

