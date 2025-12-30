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
            // Decode token first to get issuer
            const decoded = jwt.decode(token, { complete: true }) as any;
            if (!decoded || !decoded.payload) {
                reject(new ApiError('Unauthorized', 'Invalid token format', 401));
                return;
            }
            
            const tokenIssuer = decoded.payload.iss;
            // Accept both localhost and keycloak issuer
            const validIssuers = [
                `http://localhost:8080/realms/${Config.keycloak.realm}`,
                `http://keycloak:8080/realms/${Config.keycloak.realm}`
            ];
            
            // Use token's issuer if valid, otherwise try localhost first
            const verifyIssuer = validIssuers.includes(tokenIssuer) ? tokenIssuer : validIssuers[0];
            
            jwt.verify(
                token,
                getKey,
                {
                    issuer: verifyIssuer,
                    algorithms: ['RS256'],
                },
                (err, verifiedDecoded: any) => {
                    if (err) {
                        // If verification fails, try the other issuer
                        if (verifyIssuer !== validIssuers[0] && err.name === 'JsonWebTokenError' && err.message.includes('issuer')) {
                            jwt.verify(
                                token,
                                getKey,
                                {
                                    issuer: validIssuers[0],
                                    algorithms: ['RS256'],
                                },
                                (err2, verifiedDecoded2: any) => {
                                    if (err2) {
                                        reject(new ApiError('Unauthorized', `Invalid token: ${err2.message}`, 401));
                                        return;
                                    }
                                    resolve(verifiedDecoded2 as DecodedToken);
                                }
                            );
                            return;
                        }
                        reject(new ApiError('Unauthorized', `Invalid token: ${err.message}`, 401));
                        return;
                    }
                    resolve(verifiedDecoded as DecodedToken);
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


