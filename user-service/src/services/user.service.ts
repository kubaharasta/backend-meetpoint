import {CreateUserDto} from "../types/dto/user/create-user.dto";
import {UpdateUserDto} from "../types/dto/user/update-user.dto";
import type { UserModel } from "../database/models/user.model";
import mongo from "../database/mongo";
import { ObjectId, Collection, WithId, DeleteResult } from "mongodb";

/**
 * Service layer for user operations.
 * Handles all database interactions for users.
 */
export const userService = {
    get collection(): Collection<UserModel> {
        if (!mongo.db) throw new Error("Mongo DB is not initialized");
        return mongo.db.collection<UserModel>("users");
    },

    /**
     * Creates a new user with the provided data.
     * Automatically sets creation and update timestamps.
     */
    async create(data: CreateUserDto): Promise<WithId<UserModel>> {
        const doc: Partial<UserModel> = {
            _id: new ObjectId(),
            keycloakId: data.keycloakId,
            email: data.email,
            username: data.username,
            firstName: data.firstName,
            lastName: data.lastName,
            name: data.name,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        await this.collection.insertOne(doc as any);
        return doc as WithId<UserModel>;
    },

    /**
     * Retrieves all users, sorted by creation date (newest first).
     */
    async getAll(): Promise<WithId<UserModel>[]> {
        return this.collection.find().sort({ createdAt: -1 }).toArray();
    },

    /**
     * Retrieves a single user by MongoDB ID.
     * Returns null if ID is invalid or user not found.
     */
    async getById(id: string): Promise<WithId<UserModel> | null> {
        if (!ObjectId.isValid(id)) return null;
        return this.collection.findOne({_id: new ObjectId(id)});
    },

    /**
     * Retrieves a user by Keycloak ID (UUID).
     * Used to find users based on their Keycloak identity.
     */
    async getByKeycloakId(keycloakId: string): Promise<WithId<UserModel> | null> {
        return this.collection.findOne({keycloakId});
    },

    /**
     * Updates an existing user with partial data.
     * Only updates fields that are provided in the DTO.
     */
    async update(id: string, data: UpdateUserDto): Promise<WithId<UserModel> | null> {
        if (!ObjectId.isValid(id)) return null;

        const existingUser = await this.collection.findOne({_id: new ObjectId(id)});
        if (!existingUser) return null;

        const set: any = {};
        if (data.email !== undefined) set.email = data.email;
        if (data.username !== undefined) set.username = data.username;
        if (data.firstName !== undefined) set.firstName = data.firstName;
        if (data.lastName !== undefined) set.lastName = data.lastName;
        if (data.name !== undefined) set.name = data.name;
        set.updatedAt = new Date();

        await this.collection.updateOne(
            { _id: new ObjectId(id) },
            { $set: set }
        );
        return await this.collection.findOne({ _id: new ObjectId(id) });
    },

    /**
     * Updates a user by Keycloak ID.
     * Used for synchronizing user data from Keycloak.
     */
    async updateByKeycloakId(keycloakId: string, data: UpdateUserDto): Promise<WithId<UserModel> | null> {
        const existingUser = await this.collection.findOne({keycloakId});
        if (!existingUser) return null;

        const set: any = {};
        if (data.email !== undefined) set.email = data.email;
        if (data.username !== undefined) set.username = data.username;
        if (data.firstName !== undefined) set.firstName = data.firstName;
        if (data.lastName !== undefined) set.lastName = data.lastName;
        if (data.name !== undefined) set.name = data.name;
        set.updatedAt = new Date();

        await this.collection.updateOne(
            { keycloakId },
            { $set: set }
        );
        return await this.collection.findOne({ keycloakId });
    },

    /**
     * Deletes a user by ID.
     * Returns deletion result or { deletedCount: 0 } for invalid IDs.
     */
    async delete(id: string): Promise<DeleteResult | { deletedCount: 0 }> {
        if (!ObjectId.isValid(id)) return { deletedCount: 0 };
        return this.collection.deleteOne({_id: new ObjectId(id)});
    },

    /**
     * Creates or updates a user based on Keycloak ID.
     * If user exists, updates their information; otherwise creates a new user.
     * Used for automatic user synchronization from Keycloak.
     */
    async createOrUpdateByKeycloakId(keycloakId: string, data: CreateUserDto): Promise<WithId<UserModel>> {
        const existing = await this.getByKeycloakId(keycloakId);
        
        if (existing) {
            const updated = await this.updateByKeycloakId(keycloakId, {
                email: data.email,
                username: data.username,
                firstName: data.firstName,
                lastName: data.lastName,
                name: data.name
            });
            if (!updated) {
                return existing;
            }
            return updated;
        } else {
            return this.create(data);
        }
    },
};

