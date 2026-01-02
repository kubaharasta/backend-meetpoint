import {Server, Socket} from "socket.io";
import * as http from "node:http";
import {messageService} from "../services/message.service";
import {CreateMessageDto} from "../types/dto/message/create-message.dto";
import {plainToInstance} from "class-transformer";
import {MessageResponseDto} from "../types/dto/message/message-response.dto";

interface SocketInfo {
    socket: Socket;
    userId?: string;
    userName?: string;
}

let sockets: Record<string, SocketInfo> = {};
let io: Server | null = null;
let groupSubscriptions: Map<string, Array<string>> = new Map(); // groupId -> socketIds
let eventSubscriptions: Map<string, Array<string>> = new Map(); // eventId -> socketIds

export const socketServer = {
    init(httpServer: http.Server) {
        const corsOrigin = process.env.CORS_ORIGIN || '*';
        const corsOptions = {
            origin: corsOrigin.includes(',') ? corsOrigin.split(',').map(o => o.trim()) : corsOrigin,
            credentials: true
        };

        io = new Server(httpServer, {
            cors: corsOptions
        });

        io.on("connection", (socket: Socket) => {
            sockets[socket.id] = {
                socket: socket,
            };

            socket.on('authenticate', (data: { userId: string, userName?: string }) => {
                if (sockets[socket.id]) {
                    sockets[socket.id].userId = data.userId;
                    sockets[socket.id].userName = data.userName;
                }
            });

            socket.on('subscribeToGroup', (groupId: string) => {
                socketServer.subscribeToGroup(socket.id, groupId);
            });

            socket.on('unsubscribeFromGroup', (groupId: string) => {
                socketServer.unsubscribeFromGroup(socket.id, groupId);
            });

            socket.on('subscribeToEvent', (eventId: string) => {
                socketServer.subscribeToEvent(socket.id, eventId);
            });

            socket.on('unsubscribeFromEvent', (eventId: string) => {
                socketServer.unsubscribeFromEvent(socket.id, eventId);
            });

            socket.on('groupMessage', async (data: { groupId: string, content: string }) => {
                await socketServer.handleGroupMessage(socket.id, data.groupId, data.content);
            });

            socket.on('eventMessage', async (data: { eventId: string, content: string }) => {
                await socketServer.handleEventMessage(socket.id, data.eventId, data.content);
            });

            socket.on('disconnect', () => {
                socketServer.handleDisconnect(socket.id);
            });
        });
    },

    send(socketId: string, event: string, data: any) {
        if (sockets[socketId]?.socket) {
            sockets[socketId].socket.emit(event, data);
        }
    },

    /**
     * Subscribes a socket to group chat messages.
     * Sends message history and adds socket to group subscriptions.
     */
    async subscribeToGroup(socketId: string, groupId: string) {
        const socketInfo = sockets[socketId];
        if (!socketInfo) return;

        const messages = await messageService.getByGroupId(groupId, 50);
        const responseMessages = messages.map(msg => {
            const msgObj = {
                id: msg._id.toString(),
                content: msg.content,
                userId: msg.userId,
                userName: msg.userName,
                groupId: msg.groupId?.toString(),
                eventId: msg.eventId?.toString(),
                createdAt: msg.createdAt,
                updatedAt: msg.updatedAt,
                deletedAt: msg.deletedAt
            };
            const transformed = plainToInstance(MessageResponseDto, msgObj, { excludeExtraneousValues: true });
            return {
                id: transformed.id || msgObj.id,
                content: transformed.content || msgObj.content,
                userId: transformed.userId || msgObj.userId,
                userName: transformed.userName || msgObj.userName,
                groupId: transformed.groupId || msgObj.groupId,
                eventId: transformed.eventId || msgObj.eventId,
                createdAt: transformed.createdAt || msgObj.createdAt,
                updatedAt: transformed.updatedAt || msgObj.updatedAt,
                deletedAt: transformed.deletedAt || msgObj.deletedAt
            };
        });

        socketServer.send(socketId, 'groupHistory', responseMessages);

        if (!groupSubscriptions.has(groupId)) {
            groupSubscriptions.set(groupId, []);
        }
        if (!groupSubscriptions.get(groupId)!.includes(socketId)) {
            groupSubscriptions.get(groupId)!.push(socketId);
        }
    },

    /**
     * Unsubscribes a socket from group chat messages.
     */
    unsubscribeFromGroup(socketId: string, groupId: string) {
        const subscriptions = groupSubscriptions.get(groupId);
        if (subscriptions) {
            const index = subscriptions.indexOf(socketId);
            if (index > -1) {
                subscriptions.splice(index, 1);
            }
            if (subscriptions.length === 0) {
                groupSubscriptions.delete(groupId);
            }
        }
    },

    /**
     * Subscribes a socket to event chat messages.
     * Sends message history and adds socket to event subscriptions.
     */
    async subscribeToEvent(socketId: string, eventId: string) {
        const socketInfo = sockets[socketId];
        if (!socketInfo) return;

        const messages = await messageService.getByEventId(eventId, 50);
        const responseMessages = messages.map(msg => {
            const msgObj = {
                id: msg._id.toString(),
                content: msg.content,
                userId: msg.userId,
                userName: msg.userName,
                groupId: msg.groupId?.toString(),
                eventId: msg.eventId?.toString(),
                createdAt: msg.createdAt,
                updatedAt: msg.updatedAt,
                deletedAt: msg.deletedAt
            };
            const transformed = plainToInstance(MessageResponseDto, msgObj, { excludeExtraneousValues: true });
            return {
                id: transformed.id || msgObj.id,
                content: transformed.content || msgObj.content,
                userId: transformed.userId || msgObj.userId,
                userName: transformed.userName || msgObj.userName,
                groupId: transformed.groupId || msgObj.groupId,
                eventId: transformed.eventId || msgObj.eventId,
                createdAt: transformed.createdAt || msgObj.createdAt,
                updatedAt: transformed.updatedAt || msgObj.updatedAt,
                deletedAt: transformed.deletedAt || msgObj.deletedAt
            };
        });

        socketServer.send(socketId, 'eventHistory', responseMessages);

        if (!eventSubscriptions.has(eventId)) {
            eventSubscriptions.set(eventId, []);
        }
        if (!eventSubscriptions.get(eventId)!.includes(socketId)) {
            eventSubscriptions.get(eventId)!.push(socketId);
        }
    },

    /**
     * Unsubscribes a socket from event chat messages.
     */
    unsubscribeFromEvent(socketId: string, eventId: string) {
        const subscriptions = eventSubscriptions.get(eventId);
        if (subscriptions) {
            const index = subscriptions.indexOf(socketId);
            if (index > -1) {
                subscriptions.splice(index, 1);
            }
            if (subscriptions.length === 0) {
                eventSubscriptions.delete(eventId);
            }
        }
    },

    /**
     * Handles a new group chat message.
     * Creates message in database and broadcasts to all group subscribers.
     */
    async handleGroupMessage(socketId: string, groupId: string, content: string) {
        const socketInfo = sockets[socketId];
        if (!socketInfo || !socketInfo.userId) {
            return;
        }

        try {
            const messageData: CreateMessageDto = {
                content,
                userId: socketInfo.userId,
                userName: socketInfo.userName,
                groupId: groupId
            };

            const message = await messageService.create(messageData);
            const messageObj = {
                id: message._id.toString(),
                content: message.content,
                userId: message.userId,
                userName: message.userName,
                groupId: message.groupId?.toString(),
                eventId: message.eventId?.toString(),
                createdAt: message.createdAt,
                updatedAt: message.updatedAt
            };
            const responseMessage = plainToInstance(MessageResponseDto, messageObj, { excludeExtraneousValues: true });
            
            const plainMessage: any = {};
            if (responseMessage.id) plainMessage.id = responseMessage.id;
            if (responseMessage.content) plainMessage.content = responseMessage.content;
            if (responseMessage.userId) plainMessage.userId = responseMessage.userId;
            if (responseMessage.userName) plainMessage.userName = responseMessage.userName;
            if (responseMessage.groupId) plainMessage.groupId = responseMessage.groupId;
            if (responseMessage.eventId) plainMessage.eventId = responseMessage.eventId;
            if (responseMessage.createdAt) plainMessage.createdAt = responseMessage.createdAt;
            if (responseMessage.updatedAt) plainMessage.updatedAt = responseMessage.updatedAt;
            if (responseMessage.deletedAt) plainMessage.deletedAt = responseMessage.deletedAt;
            
            const finalMessage = Object.keys(plainMessage).length > 0 ? plainMessage : messageObj;
            
            socketServer.broadcastToGroup(groupId, 'groupMessage', finalMessage);
            socketServer.send(socketId, 'groupMessage', finalMessage);
        } catch (error) {
            console.error('Socket.io: Error handling group message:', error);
            socketServer.send(socketId, 'error', { message: 'Failed to send message' });
        }
    },

    /**
     * Handles a new event chat message.
     * Creates message in database and broadcasts to all event subscribers.
     */
    async handleEventMessage(socketId: string, eventId: string, content: string) {
        const socketInfo = sockets[socketId];
        if (!socketInfo || !socketInfo.userId) {
            return;
        }

        try {
            const messageData: CreateMessageDto = {
                content,
                userId: socketInfo.userId,
                userName: socketInfo.userName,
                eventId: eventId
            };

            const message = await messageService.create(messageData);
            const responseMessage = plainToInstance(MessageResponseDto, {
                id: message._id.toString(),
                content: message.content,
                userId: message.userId,
                userName: message.userName,
                groupId: message.groupId?.toString(),
                eventId: message.eventId?.toString(),
                createdAt: message.createdAt,
                updatedAt: message.updatedAt
            }, { excludeExtraneousValues: true });

            socketServer.broadcastToEvent(eventId, 'eventMessage', responseMessage);
            socketServer.send(socketId, 'eventMessage', responseMessage);
        } catch (error) {
            console.error('Socket.io: Error handling event message:', error);
            socketServer.send(socketId, 'error', { message: 'Failed to send message' });
        }
    },

    /**
     * Broadcasts a message to all sockets subscribed to a group.
     */
    broadcastToGroup(groupId: string, event: string, data: any) {
        const subscriptions = groupSubscriptions.get(groupId);
        if (subscriptions && subscriptions.length > 0) {
            subscriptions.forEach(socketId => {
                socketServer.send(socketId, event, data);
            });
        }
    },

    /**
     * Broadcasts a message to all sockets subscribed to an event.
     */
    broadcastToEvent(eventId: string, event: string, data: any) {
        const subscriptions = eventSubscriptions.get(eventId);
        if (subscriptions) {
            subscriptions.forEach(socketId => {
                socketServer.send(socketId, event, data);
            });
        }
    },

    /**
     * Handles socket disconnection.
     * Removes socket from all group and event subscriptions.
     */
    handleDisconnect(socketId: string) {
        groupSubscriptions.forEach((subscriptions, groupId) => {
            const index = subscriptions.indexOf(socketId);
            if (index > -1) {
                subscriptions.splice(index, 1);
            }
            if (subscriptions.length === 0) {
                groupSubscriptions.delete(groupId);
            }
        });

        eventSubscriptions.forEach((subscriptions, eventId) => {
            const index = subscriptions.indexOf(socketId);
            if (index > -1) {
                subscriptions.splice(index, 1);
            }
            if (subscriptions.length === 0) {
                eventSubscriptions.delete(eventId);
            }
        });

        delete sockets[socketId];
    },
};

