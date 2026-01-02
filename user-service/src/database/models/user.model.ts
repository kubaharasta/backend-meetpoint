import { ObjectId } from "mongodb";

/**
 * User model stored in MongoDB.
 * Does not contain password - authentication is handled by Keycloak.
 * keycloakId is the UUID from Keycloak (sub claim in JWT token).
 */
export interface UserModel {
    _id: ObjectId;
    keycloakId: string;
    email?: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    name?: string;
    createdAt?: Date;
    updatedAt?: Date;
}

