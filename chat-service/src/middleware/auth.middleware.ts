import {NextFunction, Request, Response} from "express";
import {ApiError} from "../types/api.error";
import {Config} from "../../config";
import * as jwt from 'jsonwebtoken';
const jwksClient = require('jwks-rsa');

const client = jwksClient({
    jwksUri: `${Config.keycloak.baseUrl}/realms/${Config.keycloak.realm}/protocol/openid-connect/certs`,
    cache: true,
    cacheMaxAge: 86400000,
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
 * Express middleware to authenticate requests using Keycloak JWT tokens.
 * Extracts token from Authorization header, validates it, and attaches user info to req.user.
 */
export const authenticate = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new ApiError('Unauthorized', 'No token provided', 401);
        }

        const token = authHeader.replace('Bearer ', '');

        if (process.env.NODE_ENV === 'test' && token.startsWith('test-')) {
            const userId = token.replace('test-', '');
            (req as any).user = {
                id: userId,
                username: `testuser-${userId}`,
                name: `Test User ${userId}`,
                email: `test${userId}@test.com`,
                roles: []
            };
            return next();
        }

        try {
            const decoded = jwt.decode(token, { complete: true }) as any;
            if (!decoded || !decoded.payload) {
                throw new ApiError('Unauthorized', 'Invalid token format', 401);
            }
            
            const tokenIssuer = decoded.payload.iss;
            const issuerUrl = Config.keycloak.issuerUrl || Config.keycloak.baseUrl;
            const validIssuers = [
                `${issuerUrl}/realms/${Config.keycloak.realm}`,
                `${issuerUrl?.replace('keycloak:8080', 'localhost:8080') || issuerUrl}/realms/${Config.keycloak.realm}`
            ];
            
            const verifyIssuer = validIssuers.includes(tokenIssuer) ? tokenIssuer : validIssuers[0];
            
            await new Promise<void>((resolve, reject) => {
                jwt.verify(
                    token,
                    getKey,
                    {
                        issuer: verifyIssuer,
                        algorithms: ['RS256'],
                    },
                    (err, verifiedDecoded: any) => {
                        if (err) {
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
                                        const userInfo = {
                                            id: verifiedDecoded2.sub,
                                            username: verifiedDecoded2.preferred_username,
                                            name: verifiedDecoded2.name,
                                            email: verifiedDecoded2.email,
                                            roles: verifiedDecoded2.resource_access?.[Config.keycloak.clientId]?.roles ?? []
                                        };
                                        (req as any).user = userInfo;
                                        resolve();
                                    }
                                );
                                return;
                            }
                            reject(new ApiError('Unauthorized', `Invalid token: ${err.message}`, 401));
                            return;
                        }
                        const userInfo = {
                            id: verifiedDecoded.sub,
                            username: verifiedDecoded.preferred_username,
                            name: verifiedDecoded.name,
                            email: verifiedDecoded.email,
                            roles: verifiedDecoded.resource_access?.[Config.keycloak.clientId]?.roles ?? []
                        };
                        (req as any).user = userInfo;
                        resolve();
                    }
                );
            });
            next();
        } catch (error) {
            if (error instanceof ApiError) {
                next(error);
            } else {
                next(new ApiError('Unauthorized', 'Token validation failed', 401));
            }
        }
    } catch (error) {
        if (error instanceof ApiError) {
            next(error);
        } else {
            next(new ApiError('Unauthorized', 'Token validation failed', 401));
        }
    }
};

/**
 * Express middleware to authorize requests based on roles.
 * Must be used after authenticate middleware.
 * @param roles Required roles (user must have at least one)
 */
export const authorize = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const user = (req as any).user;
        
        if (!user) {
            return next(new ApiError('Unauthorized', 'User not authenticated', 401));
        }

        const userRoles = user.roles || [];
        const hasRequiredRole = roles.some(role => userRoles.includes(role));

        if (!hasRequiredRole) {
            return next(new ApiError('Forbidden', 'Insufficient permissions', 403));
        }

        next();
    };
};

