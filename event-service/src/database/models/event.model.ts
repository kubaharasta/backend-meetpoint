import { ObjectId } from "mongodb";

export interface Vote {
    userId: ObjectId | string; // Can be ObjectId (legacy) or string (UUID from Keycloak)
    votedAt?: Date;
}

export interface Option {
    date: Date;
    votes: Vote[];
}

export interface VotingClosed {
    isClosed?: boolean;
    closedBy?: ObjectId;
    closedAt?: Date;
}

export interface EventModel {
    _id: ObjectId;
    title: string;
    description?: string;
    creatorId: string; // Keycloak user ID (UUID), not MongoDB ObjectId
    groupId: ObjectId;
    deadline?: Date;
    finalDate?: Date;
    votingClosed?: VotingClosed;
    options: Option[];
    createdAt?: Date;
    updatedAt?: Date;
}
