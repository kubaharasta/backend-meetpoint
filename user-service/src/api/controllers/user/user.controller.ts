import "reflect-metadata";
import {Request, Response} from "express";
import {userService} from "../../../services/user.service";
import {validateBody, validateParams, transformResponse} from "../../../middleware/validation.middleware";
import {IdParam} from "../../../types/base.dto";
import {CreateUserDto} from "../../../types/dto/user/create-user.dto";
import {UpdateUserDto} from "../../../types/dto/user/update-user.dto";
import {UserResponseDto} from "../../../types/dto/user/user-response.dto";

/**
 * Controller handling HTTP requests for users.
 * Validates input, calls service layer, and transforms responses to DTOs.
 */
export class UserController {
    /**
     * Retrieves all users.
     */
    async getAll(req: Request, res: Response) {
        const users = await userService.getAll();
        const response = await transformResponse(users, UserResponseDto);
        res.status(200).send(response);
    }

    /**
     * Retrieves a single user by MongoDB ID.
     */
    async getById(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const user = await userService.getById(id);

        if (user === null) {
            res.status(404).send();
            return;
        }
        
        const response = await transformResponse(user, UserResponseDto);
        res.status(200).send(response);
    }

    /**
     * Retrieves a user by Keycloak ID (UUID).
     */
    async getByKeycloakId(req: Request, res: Response) {
        const keycloakId = req.params.keycloakId;
        if (!keycloakId) {
            res.status(400).json({ message: 'keycloakId parameter is required' });
            return;
        }

        const user = await userService.getByKeycloakId(keycloakId);

        if (user === null) {
            res.status(404).send();
            return;
        }
        
        const response = await transformResponse(user, UserResponseDto);
        res.status(200).send(response);
    }

    /**
     * Creates a new user.
     */
    async create(req: Request, res: Response) {
        const dto = await validateBody(req, CreateUserDto);
        const user = await userService.create(dto);
        const response = await transformResponse(user, UserResponseDto);
        res.status(201).send(response);
    }

    /**
     * Updates an existing user by ID.
     */
    async update(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const dto = await validateBody(req, UpdateUserDto);
        const user = await userService.update(id, dto);

        if (user === null) {
            res.status(404).send();
            return;
        }

        const response = await transformResponse(user, UserResponseDto);
        res.status(202).send(response);
    }

    /**
     * Deletes a user by ID.
     */
    async delete(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const existingUser = await userService.getById(id);

        if (existingUser === null) {
            res.status(404).send();
            return;
        }
        
        await userService.delete(id);
        res.status(204).send();
    }

    /**
     * Returns current authenticated user information.
     * User info is extracted from the authenticated request (req.user).
     * GET /auth/me
     */
    async getCurrentUser(req: Request, res: Response) {
        const user = (req as any).user;
        
        if (!user || !user.id) {
            res.status(401).json({ message: 'Not authenticated' });
            return;
        }

        if (user.dbUser) {
            const response = await transformResponse(user.dbUser, UserResponseDto);
            res.status(200).send(response);
        } else {
            res.status(200).json({
                id: user.dbId || null,
                keycloakId: user.id,
                email: user.email,
                username: user.username,
                name: user.name,
                firstName: user.givenName,
                lastName: user.familyName
            });
        }
    }

    /**
     * Creates or updates the current authenticated user based on Keycloak ID.
     * Used for explicit user synchronization from Keycloak.
     * User info is extracted from the authenticated request (req.user).
     */
    async syncCurrentUser(req: Request, res: Response) {
        const user = (req as any).user;
        if (!user || !user.id) {
            res.status(401).json({ message: 'Not authenticated' });
            return;
        }

        const syncedUser = await userService.createOrUpdateByKeycloakId(
            user.id,
            {
                keycloakId: user.id,
                email: user.email,
                username: user.username,
                firstName: user.givenName,
                lastName: user.familyName,
                name: user.name
            }
        );

        const response = await transformResponse(syncedUser, UserResponseDto);
        res.status(200).send(response);
    }
}

