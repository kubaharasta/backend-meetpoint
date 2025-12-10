import { Config } from "../../config";
import * as jwt from 'jsonwebtoken';
const jwksClient = require('jwks-rsa');
import { ApiError } from "../types/api.error";

// JWKS client for fetching Keycloak public keys
const client = jwksClient({
    jwksUri: `${Config.keycloak.baseUrl}/realms/${Config.keycloak.realm}/protocol/openid-connect/certs`,
    cache: true,
    cacheMaxAge: 86400000, // 24 hours
});

/**
 * Retrieves the public key for JWT verification from Keycloak JWKS endpoint.
 */
function getKey(header: jwt.JwtHeader, callback: jwt.SigningKeyCallback) {
    client.getSigningKey(header.kid, (err, key) => {
        if (err) {
            callback(err);
            return;
        }
        const signingKey = key?.getPublicKey();
        callback(null, signingKey);
    });
}

/**
 * Structure of decoded JWT token from Keycloak.
 */
export interface DecodedToken {
    sub: string;
    email?: string;
    preferred_username?: string;
    name?: string;
    given_name?: string;
    family_name?: string;
    roles?: string[];
    resource_access?: {
        [clientId: string]: {
            roles: string[];
        };
    };
    exp: number;
    iat: number;
}

/**
 * Service for Keycloak JWT token validation and user information extraction.
 */
export const keycloakService = {
    /**
     * Validates JWT token from Keycloak by verifying signature and issuer.
     * @param token JWT token string
     * @returns Decoded token payload
     * @throws ApiError if token is invalid or expired
     */
    async validateToken(token: string): Promise<DecodedToken> {
        return new Promise((resolve, reject) => {
            jwt.verify(
                token,
                getKey,
                {
                    audience: Config.keycloak.clientId,
                    issuer: `${Config.keycloak.baseUrl}/realms/${Config.keycloak.realm}`,
                    algorithms: ['RS256'],
                },
                (err, decoded) => {
                    if (err) {
                        reject(new ApiError('Unauthorized', 'Invalid or expired token', 401));
                        return;
                    }
                    resolve(decoded as DecodedToken);
                }
            );
        });
    },

    /**
     * Extracts user roles from decoded token (realm roles + client roles).
     * @param token Decoded token
     * @returns Array of user roles
     */
    getUserRoles(token: DecodedToken): string[] {
        const clientRoles = token.resource_access?.[Config.keycloak.clientId]?.roles || [];
        const realmRoles = token.roles || [];
        return [...realmRoles, ...clientRoles];
    },

    /**
     * Extracts user information from decoded token.
     * @param token Decoded token
     * @returns User info object with id, email, username, name, and roles
     */
    getUserInfo(token: DecodedToken) {
        return {
            id: token.sub,
            email: token.email,
            username: token.preferred_username,
            name: token.name,
            givenName: token.given_name,
            familyName: token.family_name,
            roles: this.getUserRoles(token),
        };
    },
};


