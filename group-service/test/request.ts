import {server} from "../src/api/server";
import * as jwt from 'jsonwebtoken';
const supertest = require("supertest");

const request = supertest(server);

/**
 * Creates a mock JWT token for testing purposes.
 * The token is signed with a dummy secret and contains a 'sub' (subject) claim
 * which represents the user ID.
 * @param userId The user ID to embed in the token.
 * @returns A mock JWT token string.
 */
export const createMockToken = (userId: string): string => {
    // In a real application, this would involve a proper signing key and issuer.
    // For testing, a simple mock is sufficient.
    const payload = {
        sub: userId, // Subject (user ID)
        preferred_username: `testuser-${userId}`,
        name: `Test User ${userId}`,
        email: `test${userId}@test.com`,
        resource_access: {
            frontend: {
                roles: []
            }
        }
    };
    // Use a dummy secret for signing in test environment
    return jwt.sign(payload, 'test-secret', { expiresIn: '1h' });
};

/**
 * Helper to set Authorization header with a mock token.
 * @param userId The user ID for whom to create the mock token.
 * @returns An object with the Authorization header.
 */
export const withAuth = (userId: string) => ({
    Authorization: `Bearer test-${userId}` // Use "test-" prefix for mock tokens
});

export default request;