import { ObjectId } from "mongodb";

export interface GroupModel {
    _id: ObjectId;
    creatorId: string; // Keycloak user ID (UUID), not MongoDB ObjectId
    name: string;
    description?: string;
    members: ObjectId[];
    createdAt?: Date;
    updatedAt?: Date;
}