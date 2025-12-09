import "reflect-metadata";
import {Request, Response} from "express";
import {groupService} from "../../../services/group.service";
import {validateBody, validateParams,} from "../../../middleware/validation.middleware";
import {IdParam} from "../../../types/base.dto";
import {CreateGroupDto} from "../../../types/dto/group/create-group.dto";
import {UpdateGroupDto} from "../../../types/dto/group/update-group.dto";
import {GroupResponseDto} from "../../../types/dto/group/group-response.dto";
import { plainToInstance } from "class-transformer";

/**
 * Controller handling HTTP requests for groups.
 * Validates input, calls service layer, and transforms responses to DTOs.
 */
export class GroupController {
    async getAll(req: Request, res: Response) {
        const groups = await groupService.getAll();
        const response = plainToInstance(GroupResponseDto, groups, { excludeExtraneousValues: true });
        res.status(200).send(response);
    }

    async getById(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const group = await groupService.getById(id);

        if (group === null) {
            res.status(404).send();
            return;
        }
        
        const response = plainToInstance(GroupResponseDto, group, { excludeExtraneousValues: true });
        res.status(200).send(response);
    }

    async create(req: Request, res: Response) {
        const dto = await validateBody(req, CreateGroupDto);
        const group = await groupService.create(dto);
        const response = plainToInstance(GroupResponseDto, group, { excludeExtraneousValues: true });
        res.status(201).send(response);
    }

    async update(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const dto = await validateBody(req, UpdateGroupDto);
        const existingGroup = await groupService.getById(id);

        if (existingGroup === null) {
            res.status(404).send();
            return;
        }

        const group = await groupService.update(id, dto);
        const response = plainToInstance(GroupResponseDto, group, { excludeExtraneousValues: true });
        res.status(202).send(response);
    }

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
