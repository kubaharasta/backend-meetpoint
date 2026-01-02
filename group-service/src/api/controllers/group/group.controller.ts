import "reflect-metadata";
import {Request, Response} from "express";
import {groupService} from "../../../services/group.service";
import {validateBody, validateParams, transformResponse} from "../../../middleware/validation.middleware";
import {IdParam} from "../../../types/base.dto";
import {CreateGroupDto} from "../../../types/dto/group/create-group.dto";
import {UpdateGroupDto} from "../../../types/dto/group/update-group.dto";
import {GroupResponseDto} from "../../../types/dto/group/group-response.dto";

/**
 * Controller handling HTTP requests for groups.
 * Validates input, calls service layer, and transforms responses to DTOs.
 */
export class GroupController {
    /**
     * Retrieves all groups.
     */
    async getAll(req: Request, res: Response) {
        const groups = await groupService.getAll();
        const response = await transformResponse(groups, GroupResponseDto);
        res.status(200).send(response);
    }

    /**
     * Retrieves a single group by ID.
     */
    async getById(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const group = await groupService.getById(id);

        if (group === null) {
            res.status(404).send();
            return;
        }
        
        const response = await transformResponse(group, GroupResponseDto);
        res.status(200).send(response);
    }

    /**
     * Creates a new group.
     * User ID (creatorId) is extracted from the authenticated JWT token.
     */
    async create(req: Request, res: Response) {
        const dto = await validateBody(req, CreateGroupDto);
        const userId = (res.locals.oauth?.token?.user?.id as string) || null;
        if (!userId) {
            res.status(401).json({ message: "Unauthorized: User ID not found in token." });
            return;
        }
        dto.creatorId = userId; // Set creatorId from token
        const group = await groupService.create(dto);
        const response = await transformResponse(group, GroupResponseDto);
        res.status(201).send(response);
    }

    /**
     * Updates an existing group by ID.
     */
    async update(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const dto = await validateBody(req, UpdateGroupDto);
        const group = await groupService.update(id, dto);

        if (group === null) {
            res.status(404).send();
            return;
        }

        const response = await transformResponse(group, GroupResponseDto);
        res.status(202).send(response);
    }

    /**
     * Deletes a group by ID.
     */
    async delete(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const existingGroup = await groupService.getById(id);

        if (existingGroup === null) {
            res.status(404).send();
            return;
        }
        
        await groupService.delete(id);
        res.status(204).send();
    }
}
