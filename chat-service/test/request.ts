import {server} from "../src/api/server";

const supertest = require("supertest");

const request = supertest(server);

/**
 * Creates a mock JWT token for testing.
 * In test environment, authenticate middleware accepts tokens in format "test-{userId}".
 */
export function createMockToken(userId: string): string {
    return `test-${userId}`;
}

/**
 * Wraps a request with authentication header.
 */
export function withAuth(req: any, userId: string = 'test-user-1') {
    return req.set('Authorization', `Bearer ${createMockToken(userId)}`);
}

export default request;

