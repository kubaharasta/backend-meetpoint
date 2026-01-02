import "reflect-metadata";
import {Request, Response} from "express";
import {eventService} from "../../../services/event.service";
import {validateBody, validateParams, transformResponse} from "../../../middleware/validation.middleware";
import {IdParam} from "../../../types/base.dto";
import {CreateEventDto} from "../../../types/dto/event/create-event.dto";
import {UpdateEventDto} from "../../../types/dto/event/update-event.dto";
import {VoteEventDto} from "../../../types/dto/event/vote-event.dto";
import {EventResponseDto} from "../../../types/dto/event/event-response.dto";

/**
 * Controller handling HTTP requests for events.
 * Validates input, calls service layer, and transforms responses to DTOs.
 */
export class EventController {
    /**
     * Retrieves all events.
     */
    async getAll(req: Request, res: Response) {
        const events = await eventService.getAll();
        const response = await transformResponse(events, EventResponseDto);
        res.status(200).send(response);
    }

    /**
     * Retrieves a single event by ID.
     */
    async getById(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const event = await eventService.getById(id);

        if (event === null) {
            res.status(404).send();
            return;
        }
        
        const response = await transformResponse(event, EventResponseDto);
        res.status(200).send(response);
    }

    /**
     * Creates a new event.
     */
    async create(req: Request, res: Response) {
        const dto = await validateBody(req, CreateEventDto);
        const event = await eventService.create(dto);
        const response = await transformResponse(event, EventResponseDto);
        res.status(201).send(response);
    }

    /**
     * Updates an existing event by ID.
     */
    async update(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const dto = await validateBody(req, UpdateEventDto);
        const event = await eventService.update(id, dto);

        if (event === null) {
            res.status(404).send();
            return;
        }

        const response = await transformResponse(event, EventResponseDto);
        res.status(202).send(response);
    }

    /**
     * Deletes an event by ID.
     */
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

    /**
     * Adds a vote to a specific event option.
     * User ID is extracted from the authenticated JWT token.
     */
    async voteForOption(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const {optionIndex} = await validateBody(req, VoteEventDto);
        
        const userId = (res.locals.oauth?.token?.user?.id as string) || null;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }

        const event = await eventService.voteForOption(id, optionIndex, userId);
        if (event === null) {
            res.status(404).json({ message: `Event with id ${id} not found` });
            return;
        }

        const response = await transformResponse(event, EventResponseDto);
        res.status(200).send(response);
    }

    /**
     * Removes a vote from a specific event option.
     * User ID is extracted from the authenticated JWT token.
     */
    async unvoteFromOption(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const {optionIndex} = await validateBody(req, VoteEventDto);
        
        const userId = (res.locals.oauth?.token?.user?.id as string) || null;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }

        const event = await eventService.unvoteFromOption(id, optionIndex, userId);
        if (event === null) {
            res.status(404).json({ message: `Event with id ${id} not found` });
            return;
        }

        const response = await transformResponse(event, EventResponseDto);
        res.status(200).send(response);
    }
}
