import "reflect-metadata";
import {Request, Response} from "express";
import {validateBody} from "../../../middleware/validation.middleware";
import {ValidateTokenDto} from "../../../types/dto/auth/validate-token.dto";
import {TokenResponseDto} from "../../../types/dto/auth/token-response.dto";
import {keycloakService} from "../../../services/keycloak.service";
import {plainToInstance} from "class-transformer";
import {ApiError} from "../../../types/api.error";

/**
 * Controller handling authentication endpoints.
 * Validates JWT tokens and returns user information.
 */
export class AuthController {
    /**
     * Validates a JWT token and returns user information.
     * POST /auth/validate
     */
    async validateToken(req: Request, res: Response) {
        const dto = await validateBody(req, ValidateTokenDto);

        try {
            const decodedToken = await keycloakService.validateToken(dto.token);
            const userInfo = keycloakService.getUserInfo(decodedToken);

            const response = plainToInstance(TokenResponseDto, {
                valid: true,
                user: userInfo,
            }, { excludeExtraneousValues: true });

            res.status(200).send(response);
        } catch (error) {
            if (error instanceof ApiError) {
                const response = plainToInstance(TokenResponseDto, {
                    valid: false,
                    error: error.message,
                }, { excludeExtraneousValues: true });
                res.status(error.statusCode).send(response);
            } else {
                const response = plainToInstance(TokenResponseDto, {
                    valid: false,
                    error: 'Token validation failed',
                }, { excludeExtraneousValues: true });
                res.status(401).send(response);
            }
        }
    }
    
    /**
     * Returns current user information from authenticated request.
     * GET /auth/me (requires authentication middleware)
     */
    async getCurrentUser(req: Request, res: Response) {
        const user = (req as any).user;
        
        if (!user) {
            res.status(401).json({ message: 'Not authenticated' });
            return;
        }

        res.status(200).json(user);
    }
}


