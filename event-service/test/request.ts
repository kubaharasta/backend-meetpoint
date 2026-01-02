import {server} from "../src/api/server";

const supertest = require("supertest");

const request = supertest(server);

/**
 * Creates a mock JWT token for testing.
 * In test environment, oAuthModel accepts tokens in format "test-{userId}".
 */
export function createMockToken(userId: string): string {
    return `test-${userId}`;
}

export default request;