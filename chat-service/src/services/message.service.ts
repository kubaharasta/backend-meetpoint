import {CreateMessageDto} from "../types/dto/message/create-message.dto";
import type { MessageModel } from "../database/models/message.model";
import mongo from "../database/mongo";
import { ObjectId, Collection, WithId } from "mongodb";

/**
 * Service layer for message operations.
 * Handles all database interactions for messages.
 */
export const messageService = {
    get collection(): Collection<MessageModel> {
        if (!mongo.db) throw new Error("Mongo DB is not initialized");
        return mongo.db.collection<MessageModel>("messages");
    },

    /**
     * Creates a new message with the provided data.
     */
    async create(data: CreateMessageDto): Promise<WithId<MessageModel>> {
        const doc: Partial<MessageModel> = {
            _id: new ObjectId(),
            content: data.content,
            userId: data.userId,
            userName: data.userName,
            groupId: data.groupId ? new ObjectId(data.groupId) : undefined,
            eventId: data.eventId ? new ObjectId(data.eventId) : undefined,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        await this.collection.insertOne(doc as any);
        return doc as WithId<MessageModel>;
    },

    /**
     * Retrieves messages for a specific group, sorted by creation date (oldest first).
     * Includes deleted messages (they will be marked as deleted).
     */
    async getByGroupId(groupId: string, limit: number = 100): Promise<WithId<MessageModel>[]> {
        if (!ObjectId.isValid(groupId)) return [];
        return this.collection
            .find({ groupId: new ObjectId(groupId) })
            .sort({ createdAt: 1 })
            .limit(limit)
            .toArray();
    },

    /**
     * Retrieves messages for a specific event, sorted by creation date (oldest first).
     */
    async getByEventId(eventId: string, limit: number = 100): Promise<WithId<MessageModel>[]> {
        if (!ObjectId.isValid(eventId)) return [];
        return this.collection
            .find({ eventId: new ObjectId(eventId) })
            .sort({ createdAt: 1 })
            .limit(limit)
            .toArray();
    },

    /**
     * Retrieves a single message by ID.
     * Returns null if ID is invalid or message not found.
     */
    async getById(id: string): Promise<WithId<MessageModel> | null> {
        if (!ObjectId.isValid(id)) return null;
        return this.collection.findOne({ _id: new ObjectId(id) });
    },

    /**
     * Updates a message by ID.
     * Returns the updated message or null if not found.
     */
    async update(id: string, content: string): Promise<WithId<MessageModel> | null> {
        if (!ObjectId.isValid(id)) return null;

        const existingMessage = await this.collection.findOne({ _id: new ObjectId(id) });
        if (!existingMessage) return null;

        await this.collection.updateOne(
            { _id: new ObjectId(id) },
            { 
                $set: { 
                    content,
                    updatedAt: new Date()
                } 
            }
        );
        return await this.collection.findOne({ _id: new ObjectId(id) });
    },

    /**
     * Soft deletes a message by ID (sets deletedAt timestamp).
     * Returns the updated message or null if not found.
     */
    async delete(id: string): Promise<WithId<MessageModel> | null> {
        if (!ObjectId.isValid(id)) return null;

        const existingMessage = await this.collection.findOne({ 
            _id: new ObjectId(id), 
            deletedAt: { $exists: false } 
        });
        if (!existingMessage) return null;

        await this.collection.updateOne(
            { _id: new ObjectId(id) },
            { 
                $set: { 
                    deletedAt: new Date()
                } 
            }
        );
        return await this.collection.findOne({ _id: new ObjectId(id) });
    },
};

