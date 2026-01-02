import "reflect-metadata";
import {Request, Response} from "express";
import {messageService} from "../../../services/message.service";
import {validateParams, validateBody, transformResponse} from "../../../middleware/validation.middleware";
import {IdParam} from "../../../types/base.dto";
import {UpdateMessageDto} from "../../../types/dto/message/update-message.dto";
import {MessageResponseDto} from "../../../types/dto/message/message-response.dto";
import {socketServer} from "../../../socket/socket.server";

/**
 * Controller handling HTTP requests for messages.
 * Validates input, calls service layer, and transforms responses to DTOs.
 */
export class MessageController {
    /**
     * Get messages for a specific group.
     */
    async getByGroupId(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const limit = parseInt(req.query.limit as string) || 100;
        const messages = await messageService.getByGroupId(id, limit);
        const response = await transformResponse(messages, MessageResponseDto);
        res.status(200).send(response);
    }

    /**
     * Get messages for a specific event.
     */
    async getByEventId(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const limit = parseInt(req.query.limit as string) || 100;
        const messages = await messageService.getByEventId(id, limit);
        const response = await transformResponse(messages, MessageResponseDto);
        res.status(200).send(response);
    }

    /**
     * Get a single message by ID.
     */
    async getById(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const message = await messageService.getById(id);

        if (message === null) {
            res.status(404).send();
            return;
        }

        const response = await transformResponse(message, MessageResponseDto);
        res.status(200).send(response);
    }

    /**
     * Update a message by ID.
     */
    async update(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        const {content} = await validateBody(req, UpdateMessageDto);
        const message = await messageService.update(id, content);

        if (message === null) {
            res.status(404).send();
            return;
        }

        const response = await transformResponse(message, MessageResponseDto);
        const plainMessage = response as any;

        if (message.groupId) {
            socketServer.broadcastToGroup(message.groupId.toString(), 'messageUpdated', plainMessage);
        }

        if (message.eventId) {
            socketServer.broadcastToEvent(message.eventId.toString(), 'messageUpdated', plainMessage);
        }

        res.status(200).send(response);
    }

    /**
     * Delete a message by ID (soft delete).
     */
    async delete(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        
        const existingMessage = await messageService.getById(id);
        if (!existingMessage) {
            res.status(404).send();
            return;
        }

        const deletedMessage = await messageService.delete(id);

        if (!deletedMessage) {
            res.status(404).send();
            return;
        }

        const response = await transformResponse(deletedMessage, MessageResponseDto);
        const plainMessage = response as any;

        if (deletedMessage.groupId) {
            socketServer.broadcastToGroup(deletedMessage.groupId.toString(), 'messageDeleted', plainMessage);
        }

        if (deletedMessage.eventId) {
            socketServer.broadcastToEvent(deletedMessage.eventId.toString(), 'messageDeleted', plainMessage);
        }

        res.status(200).send(response);
    }
}

