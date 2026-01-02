import { ObjectId } from "mongodb";

export interface MessageModel {
    _id: ObjectId;
    content: string;
    userId: string; // Keycloak user ID (UUID), not MongoDB ObjectId
    userName?: string; // Optional: cached username for display
    groupId?: ObjectId; // For group chat messages
    eventId?: ObjectId; // For event chat messages
    createdAt: Date;
    updatedAt?: Date;
    deletedAt?: Date; // Soft delete - if set, message is deleted
}

