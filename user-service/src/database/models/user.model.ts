import { ObjectId } from "mongodb";

/**
 * User model stored in MongoDB.
 * Does not contain password - authentication is handled by Keycloak.
 * keycloakId is the UUID from Keycloak (sub claim in JWT token).
 */
export interface UserModel {
    _id: ObjectId;
    keycloakId: string; // Keycloak user ID (UUID from 'sub' claim)
    email?: string;
    username?: string; // preferred_username from Keycloak
    firstName?: string; // given_name from Keycloak
    lastName?: string; // family_name from Keycloak
    name?: string; // full name from Keycloak
    createdAt?: Date;
    updatedAt?: Date;
}

