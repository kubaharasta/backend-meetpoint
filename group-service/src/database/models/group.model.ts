import { ObjectId } from "mongodb";

export interface GroupModel {
    _id: ObjectId;
    creatorId: ObjectId;
    name: string;
    description?: string;
    members: ObjectId[];
    createdAt?: Date;
    updatedAt?: Date;
}