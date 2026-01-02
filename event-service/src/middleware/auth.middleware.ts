/**
 * Authentication middleware for Keycloak JWT token validation.
 */
import {Config} from "../../config";

const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');

// JWKS client for fetching Keycloak public keys
const client = jwksClient({
    jwksUri: `${Config.keycloak.baseUrl}/realms/${Config.keycloak.realm}/protocol/openid-connect/certs`,
});

/**
 * Retrieves the public key for JWT verification from Keycloak JWKS endpoint.
 */
const getKey = (header, callback) => {
    client.getSigningKey(header.kid, (err, key) => {
        if (err) {
            console.error('Failed to get signing key from Keycloak:', err);
            return callback(err);
        }
        const signingKey = key.getPublicKey();
        callback(null, signingKey);
    });
}

/**
 * Verifies JWT token using the provided key and options.
 */
const jwtVerify = (accessToken: string, key, options) => {
    return new Promise((resolve, reject) => {
        jwt.verify(accessToken, key, options, (err, decoded) => {
            if (err) {
                console.error('JWT verification failed:', err.message);
                return reject(err);
            }
            resolve(decoded);
        });
    });
}

/**
 * Extracts user information from decoded JWT token.
 */
const parseUserDataFromToken = (decoded) => {
    return {
        id: decoded.sub,
        username: decoded.preferred_username,
        name: decoded.name,
        email: decoded.email,
        roles: decoded.resource_access?.[Config.keycloak.clientId]?.roles ?? []
    }
}

/**
 * OAuth2 model for @node-oauth/express-oauth-server.
 * Validates JWT tokens from Keycloak and extracts user data.
 */
export const oAuthModel = {
    /**
     * Validates access token by verifying JWT signature and issuer.
     * Returns token data with user information for use in request handlers.
     * In test environment, accepts mock tokens in format "test-{userId}".
     */
    async getAccessToken(accessToken: string) {
        // Allow mock tokens for testing (format: "test-{userId}")
        if (process.env.NODE_ENV === 'test' && accessToken.startsWith('test-')) {
            const userId = accessToken.replace('test-', '');
            return {
                accessToken,
                client: { id: Config.keycloak.clientId },
                user: {
                    id: userId,
                    username: `testuser-${userId}`,
                    name: `Test User ${userId}`,
                    email: `test${userId}@test.com`,
                    roles: []
                },
                accessTokenExpiresAt: new Date(Date.now() + 3600000), // 1 hour from now
            };
        }

        // Accept both localhost and keycloak hostname for issuer (for Docker vs localhost)
        // Frontend connects to localhost:8080, but backend in Docker sees keycloak:8080
        const issuerUrl = Config.keycloak.issuerUrl || Config.keycloak.baseUrl;
        const expectedIssuer = `${issuerUrl}/realms/${Config.keycloak.realm}`;
        // Also accept localhost version if backend is in Docker but frontend uses localhost
        const localhostIssuer = issuerUrl?.replace('keycloak:8080', 'localhost:8080') || issuerUrl;
        const alternativeIssuer = localhostIssuer !== issuerUrl ? `${localhostIssuer}/realms/${Config.keycloak.realm}` : null;
        
        // Try with expected issuer first
        let options: any = {
            algorithms: ['RS256'],
            issuer: expectedIssuer,
        };
        
        try {
            const decodedToken = await jwtVerify(accessToken, getKey, options) as any;
            return {
                accessToken,
                client: { id: Config.keycloak.clientId },
                user: parseUserDataFromToken(decodedToken),
                accessTokenExpiresAt: new Date(decodedToken.exp * 1000),
            }
        } catch (firstError: any) {
            // If first attempt fails and we have alternative issuer, try that
            if (alternativeIssuer && (firstError.message?.includes('issuer') || firstError.message?.includes('invalid'))) {
                options.issuer = alternativeIssuer;
                try {
                    const decodedToken = await jwtVerify(accessToken, getKey, options) as any;
                    return {
                        accessToken,
                        client: { id: Config.keycloak.clientId },
                        user: parseUserDataFromToken(decodedToken),
                        accessTokenExpiresAt: new Date(decodedToken.exp * 1000),
                    }
                } catch (secondError: any) {
                    throw new Error(`Invalid token: ${secondError.message}`);
                }
            }
            // If JWT verification fails, throw error that will be handled by express-oauth-server
            throw new Error(`Invalid token: ${firstError.message}`);
        }
    },

    getClient(clientId, clientSecret) {
        if (clientId === Config.keycloak.clientId) {
            return {
                id: Config.keycloak.clientId,
                grants: ['password', 'refresh_token']
            }
        }
        return null;
    },

    saveToken(token, client, user) {
        return {
            ...token,
            client,
            user,
        };
    },

    verifyScope(token, scope) {
        return true;
    },
};

/**
 * Middleware factory that checks if the authenticated user has at least one of the required roles.
 * Returns 401 if not authenticated, 403 if missing required roles.
 */
export function hasAnyRole(...roles: Array<string>) {
    return (req, res, next) => {
        const user = res.locals.oauth?.token?.user

        if (!user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        if (!roles.some(role => user.roles?.includes(role))) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        next();
    };
}
