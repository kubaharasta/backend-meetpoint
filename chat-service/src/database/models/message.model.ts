import { ObjectId } from "mongodb";

export interface MessageModel {
    _id: ObjectId;
    content: string;
    userId: string;
    userName?: string;
    groupId?: ObjectId;
    eventId?: ObjectId;
    createdAt: Date;
    updatedAt?: Date;
    deletedAt?: Date;
}

