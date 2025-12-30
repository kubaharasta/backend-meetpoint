import "reflect-metadata";
import {Request, Response} from "express";
import {userService} from "../../../services/user.service";
import {validateBody, validateParams} from "../../../middleware/validation.middleware";
import {IdParam} from "../../../types/base.dto";
import {CreateUserDto} from "../../../types/dto/user/create-user.dto";
import {UpdateUserDto} from "../../../types/dto/user/update-user.dto";
import {UserResponseDto} from "../../../types/dto/user/user-response.dto";
import { plainToInstance } from "class-transformer";

/**
 * Controller handling HTTP requests for users.
 * Validates input, calls service layer, and transforms responses to DTOs.
 */
export class UserController {
    async getAll(req: Request, res: Response) {
        const users = await userService.getAll();
        const response = plainToInstance(UserResponseDto, users.map(u => ({
            id: u._id.toString(),
            keycloakId: u.keycloakId,
            email: u.email,
            username: u.username,
            firstName: u.firstName,
            lastName: u.lastName,
            name: u.name,
            createdAt: u.createdAt,
            updatedAt: u.updatedAt
        })), { excludeExtraneousValues: true });
        res.status(200).send(response);
    }

    async getById(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const user = await userService.getById(id);

        if (user === null) {
            res.status(404).send();
            return;
        }
        
        const response = plainToInstance(UserResponseDto, {
            id: user._id.toString(),
            keycloakId: user.keycloakId,
            email: user.email,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            name: user.name,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        }, { excludeExtraneousValues: true });
        res.status(200).send(response);
    }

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
        
        const response = plainToInstance(UserResponseDto, {
            id: user._id.toString(),
            keycloakId: user.keycloakId,
            email: user.email,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            name: user.name,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        }, { excludeExtraneousValues: true });
        res.status(200).send(response);
    }

    async create(req: Request, res: Response) {
        const dto = await validateBody(req, CreateUserDto);
        const user = await userService.create(dto);
        const response = plainToInstance(UserResponseDto, {
            id: user._id.toString(),
            keycloakId: user.keycloakId,
            email: user.email,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            name: user.name,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        }, { excludeExtraneousValues: true });
        res.status(201).send(response);
    }

    async update(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const dto = await validateBody(req, UpdateUserDto);
        const existingUser = await userService.getById(id);

        if (existingUser === null) {
            res.status(404).send();
            return;
        }

        const user = await userService.update(id, dto);
        const response = plainToInstance(UserResponseDto, {
            id: user!._id.toString(),
            keycloakId: user!.keycloakId,
            email: user!.email,
            username: user!.username,
            firstName: user!.firstName,
            lastName: user!.lastName,
            name: user!.name,
            createdAt: user!.createdAt,
            updatedAt: user!.updatedAt
        }, { excludeExtraneousValues: true });
        res.status(202).send(response);
    }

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

        // Return user info from database if available, otherwise from Keycloak token
        if (user.dbUser) {
            const response = plainToInstance(UserResponseDto, {
                id: user.dbUser._id.toString(),
                keycloakId: user.dbUser.keycloakId,
                email: user.dbUser.email,
                username: user.dbUser.username,
                firstName: user.dbUser.firstName,
                lastName: user.dbUser.lastName,
                name: user.dbUser.name,
                createdAt: user.dbUser.createdAt,
                updatedAt: user.dbUser.updatedAt
            }, { excludeExtraneousValues: true });
            res.status(200).send(response);
        } else {
            // Fallback to Keycloak info if DB user not available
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

        const response = plainToInstance(UserResponseDto, {
            id: syncedUser._id.toString(),
            keycloakId: syncedUser.keycloakId,
            email: syncedUser.email,
            username: syncedUser.username,
            firstName: syncedUser.firstName,
            lastName: syncedUser.lastName,
            name: syncedUser.name,
            createdAt: syncedUser.createdAt,
            updatedAt: syncedUser.updatedAt
        }, { excludeExtraneousValues: true });
        res.status(200).send(response);
    }
}

