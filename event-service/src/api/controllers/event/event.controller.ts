import "reflect-metadata";
import {Request, Response} from "express";
import {eventService} from "../../../services/event.service";
import {validateBody, validateParams,} from "../../../middleware/validation.middleware";
import {IdParam} from "../../../types/base.dto";
import {CreateEventDto} from "../../../types/dto/event/create-event.dto";
import {UpdateEventDto} from "../../../types/dto/event/update-event.dto";
import {EventResponseDto} from "../../../types/dto/event/event-response.dto";
import { plainToInstance } from "class-transformer";

/**
 * Controller handling HTTP requests for events.
 * Validates input, calls service layer, and transforms responses to DTOs.
 */
export class EventController {
    async getAll(req: Request, res: Response) {
        const events = await eventService.getAll();
        const response = plainToInstance(EventResponseDto, events, { excludeExtraneousValues: true });
        res.status(200).send(response);
    }

    async getById(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const event = await eventService.getById(id);

        if (event === null) {
            res.status(404).send();
            return;
        }
        
        const response = plainToInstance(EventResponseDto, event, { excludeExtraneousValues: true });
        res.status(200).send(response);
    }

    async create(req: Request, res: Response) {
        const dto = await validateBody(req, CreateEventDto);
        const event = await eventService.create(dto);
        const response = plainToInstance(EventResponseDto, event, { excludeExtraneousValues: true });
        res.status(201).send(response);
    }

    async update(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const dto = await validateBody(req, UpdateEventDto);
        const existingEvent = await eventService.getById(id);

        if (existingEvent === null) {
            res.status(404).send();
            return;
        }

        const event = await eventService.update(id, dto);
        const response = plainToInstance(EventResponseDto, event, { excludeExtraneousValues: true });
        res.status(202).send(response);
    }

    async delete(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const existingEvent = await eventService.getById(id);

        if (existingEvent === null) {
            res.status(404).send();
            return;
        }
        
        await eventService.delete(id);
        res.status(204).send();
    }

    async voteForOption(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const {optionIndex, userId} = req.body;

        if (typeof optionIndex !== 'number' || typeof userId !== 'string') {
            res.status(400).send({ message: 'Invalid optionIndex or userId' });
            return;
        }

        const event = await eventService.voteForOption(id, optionIndex, userId);
        if (event === null) {
            res.status(404).send();
            return;
        }

        const response = plainToInstance(EventResponseDto, event, { excludeExtraneousValues: true });
        res.status(200).send(response);
    }

    async unvoteFromOption(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const {optionIndex, userId} = req.body;

        if (typeof optionIndex !== 'number' || typeof userId !== 'string') {
            res.status(400).send({ message: 'Invalid optionIndex or userId' });
            return;
        }

        const event = await eventService.unvoteFromOption(id, optionIndex, userId);
        if (event === null) {
            res.status(404).send();
            return;
        }

        const response = plainToInstance(EventResponseDto, event, { excludeExtraneousValues: true });
        res.status(200).send(response);
    }
}
