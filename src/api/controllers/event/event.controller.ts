import "reflect-metadata";
import {Request, Response} from "express";
import {eventService} from "../../../services/event.service";
import {validateBody, validateParams,} from "../../../middleware/validation.middleware";
import {IdParam} from "../../../types/base.dto";
import {EventDto} from "../../../types/dto/event.dto";

export class EventController {
    async getAll(req: Request, res: Response) {
        const event = await eventService.getAll();
        res.status(200).send(event);
    }

    async getById(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const event = await eventService.getById(id);

        if (event === null) {
            res.status(404).send();
            return;
        }

        res.status(200).send(event);
    }

    async create(req: Request, res: Response) {
        const dto = await validateBody(req, EventDto);
        const event = await eventService.create(dto);
        res.status(201).send(event);
    }

    async update(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const dto = await validateBody(req, EventDto);
        const existingEvent = await eventService.getById(id);

        if (existingEvent === null) {
            res.status(404).send();
            return;
        }

        const event = await eventService.update(id, dto);
        res.status(202).send(event);
    }

    async delete(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        await eventService.delete(id);
        res.status(204).send();
    }
}
