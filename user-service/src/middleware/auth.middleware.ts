import {NextFunction, Request, Response} from "express";
import {ApiError} from "../types/api.error";
import {keycloakService} from "../services/keycloak.service";
import {userService} from "../services/user.service";

/**
 * Express middleware to authenticate requests using Keycloak JWT tokens.
 * Extracts token from Authorization header, validates it, and synchronizes user with database.
 * Attaches user info to req.user (both from Keycloak and database).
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

        const decodedToken = await keycloakService.validateToken(token);
        const keycloakUserInfo = keycloakService.getUserInfo(decodedToken);

        // Synchronize user with database (create or update)
        const dbUser = await userService.createOrUpdateByKeycloakId(
            keycloakUserInfo.id,
            {
                keycloakId: keycloakUserInfo.id,
                email: keycloakUserInfo.email,
                username: keycloakUserInfo.username,
                firstName: keycloakUserInfo.givenName,
                lastName: keycloakUserInfo.familyName,
                name: keycloakUserInfo.name
            }
        );

        // Attach both Keycloak info and database user to request
        (req as any).user = {
            ...keycloakUserInfo,
            dbId: dbUser._id.toString(),
            dbUser: dbUser
        };
        next();
    } catch (error) {
        if (error instanceof ApiError) {
            next(error);
        } else {
            next(new ApiError('Unauthorized', 'Token validation failed', 401));
        }
    }
};

/**
 * Express middleware to authorize requests based on roles
 * Must be used after authenticate middleware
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


