import "reflect-metadata";
import {Request, Response} from "express";
import {messageService} from "../../../services/message.service";
import {validateParams, validateBody} from "../../../middleware/validation.middleware";
import {IdParam} from "../../../types/base.dto";
import {UpdateMessageDto} from "../../../types/dto/message/update-message.dto";
import {MessageResponseDto} from "../../../types/dto/message/message-response.dto";
import {plainToInstance} from "class-transformer";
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
        if (!id) {
            res.status(400).send();
            return;
        }
        const limit = parseInt(req.query.limit as string) || 100;
        const messages = await messageService.getByGroupId(id, limit);
        const response = messages.map(msg => 
            plainToInstance(MessageResponseDto, {
                id: msg._id.toString(),
                content: msg.content,
                userId: msg.userId,
                userName: msg.userName,
                groupId: msg.groupId?.toString(),
                eventId: msg.eventId?.toString(),
                createdAt: msg.createdAt,
                updatedAt: msg.updatedAt,
                deletedAt: msg.deletedAt
            }, { excludeExtraneousValues: true })
        );
        res.status(200).send(response);
    }

    /**
     * Get messages for a specific event.
     */
    async getByEventId(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        if (!id) {
            res.status(400).send();
            return;
        }
        const limit = parseInt(req.query.limit as string) || 100;
        const messages = await messageService.getByEventId(id, limit);
        const response = messages.map(msg => 
            plainToInstance(MessageResponseDto, {
                id: msg._id.toString(),
                content: msg.content,
                userId: msg.userId,
                userName: msg.userName,
                groupId: msg.groupId?.toString(),
                eventId: msg.eventId?.toString(),
                createdAt: msg.createdAt,
                updatedAt: msg.updatedAt,
                deletedAt: msg.deletedAt
            }, { excludeExtraneousValues: true })
        );
        res.status(200).send(response);
    }

    /**
     * Get a single message by ID.
     */
    async getById(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        if (!id) {
            res.status(400).send();
            return;
        }
        const message = await messageService.getById(id);

        if (message === null) {
            res.status(404).send();
            return;
        }

        const response = plainToInstance(MessageResponseDto, {
            id: message._id.toString(),
            content: message.content,
            userId: message.userId,
            userName: message.userName,
            groupId: message.groupId?.toString(),
            eventId: message.eventId?.toString(),
            createdAt: message.createdAt,
            updatedAt: message.updatedAt,
            deletedAt: message.deletedAt
        }, { excludeExtraneousValues: true });
        res.status(200).send(response);
    }

    /**
     * Update a message by ID.
     */
    async update(req: Request, res: Response) {
        const {id} = await validateParams(req, IdParam);
        if (!id) {
            res.status(400).send();
            return;
        }
        const {content} = await validateBody(req, UpdateMessageDto);
        const message = await messageService.update(id, content);

        if (message === null) {
            res.status(404).send();
            return;
        }

        const response = plainToInstance(MessageResponseDto, {
            id: message._id.toString(),
            content: message.content,
            userId: message.userId,
            userName: message.userName,
            groupId: message.groupId?.toString(),
            eventId: message.eventId?.toString(),
            createdAt: message.createdAt,
            updatedAt: message.updatedAt,
            deletedAt: message.deletedAt
        }, { excludeExtraneousValues: true });

        const plainMessage = {
            id: response.id || message._id.toString(),
            content: response.content || message.content,
            userId: response.userId || message.userId,
            userName: response.userName || message.userName,
            groupId: response.groupId || message.groupId?.toString(),
            eventId: response.eventId || message.eventId?.toString(),
            createdAt: response.createdAt || message.createdAt,
            updatedAt: response.updatedAt || message.updatedAt,
            deletedAt: response.deletedAt || message.deletedAt
        };

        // Broadcast update to all subscribers of the group
        if (message.groupId) {
            socketServer.broadcastToGroup(message.groupId.toString(), 'messageUpdated', plainMessage);
        }

        // Broadcast update to all subscribers of the event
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
        if (!id) {
            res.status(400).send();
            return;
        }
        
        // Get message before deleting to know which group to broadcast to
        const message = await messageService.getById(id);
        if (!message) {
            res.status(404).send();
            return;
        }

        const deletedMessage = await messageService.delete(id);

        if (!deletedMessage) {
            res.status(404).send();
            return;
        }

        // Transform to response DTO
        const response = plainToInstance(MessageResponseDto, {
            id: deletedMessage._id.toString(),
            content: deletedMessage.content,
            userId: deletedMessage.userId,
            userName: deletedMessage.userName,
            groupId: deletedMessage.groupId?.toString(),
            eventId: deletedMessage.eventId?.toString(),
            createdAt: deletedMessage.createdAt,
            updatedAt: deletedMessage.updatedAt,
            deletedAt: deletedMessage.deletedAt
        }, { excludeExtraneousValues: true });

        const plainMessage = {
            id: response.id || deletedMessage._id.toString(),
            content: response.content || deletedMessage.content,
            userId: response.userId || deletedMessage.userId,
            userName: response.userName || deletedMessage.userName,
            groupId: response.groupId || deletedMessage.groupId?.toString(),
            eventId: response.eventId || deletedMessage.eventId?.toString(),
            createdAt: response.createdAt || deletedMessage.createdAt,
            updatedAt: response.updatedAt || deletedMessage.updatedAt,
            deletedAt: response.deletedAt || deletedMessage.deletedAt
        };

        // Broadcast deletion to all subscribers of the group
        if (deletedMessage.groupId) {
            socketServer.broadcastToGroup(deletedMessage.groupId.toString(), 'messageDeleted', plainMessage);
        }

        // Broadcast deletion to all subscribers of the event
        if (deletedMessage.eventId) {
            socketServer.broadcastToEvent(deletedMessage.eventId.toString(), 'messageDeleted', plainMessage);
        }

        res.status(200).send(response);
    }
}

