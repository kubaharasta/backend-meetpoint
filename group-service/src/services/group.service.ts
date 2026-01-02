import {CreateGroupDto} from "../types/dto/group/create-group.dto";
import {UpdateGroupDto} from "../types/dto/group/update-group.dto";
import type { GroupModel } from "../database/models/group.model";
import mongo from "../database/mongo";
import { ObjectId, Collection, WithId, DeleteResult } from "mongodb";

/**
 * Service layer for group operations.
 * Handles all database interactions for groups.
 */
export const groupService = {
    get collection(): Collection<GroupModel> {
        if (!mongo.db) throw new Error("Mongo DB is not initialized");
        return mongo.db.collection<GroupModel>("groups");
    },

    /**
     * Creates a new group with the provided data.
     * Converts member IDs to ObjectIds.
     * creatorId must be provided (set by controller from JWT token).
     */
    async create(data: CreateGroupDto): Promise<WithId<GroupModel>> {
        if (!data.creatorId) {
            throw new Error('creatorId is required');
        }
        const doc: Partial<GroupModel> = {
            _id: new ObjectId(),
            name: data.name,
            description: data.description,
            creatorId: data.creatorId, // Store as string (Keycloak UUID)
            members: (data.members || []).map(id => new ObjectId(id)),
            createdAt: new Date(),
            updatedAt: new Date()
        };

        await this.collection.insertOne(doc as any);
        return doc as WithId<GroupModel>;
    },

    /**
     * Retrieves all groups, sorted by creation date (newest first).
     */
    async getAll(): Promise<WithId<GroupModel>[]> {
        return this.collection.find().sort({ createdAt: -1 }).toArray();
    },

    /**
     * Retrieves a single group by ID.
     * Returns null if ID is invalid or group not found.
     */
    async getById(id: string): Promise<WithId<GroupModel> | null> {
        if (!ObjectId.isValid(id)) return null;
        return this.collection.findOne({_id: new ObjectId(id)});
    },

    /**
     * Updates an existing group with partial data.
     * Only updates fields that are provided in the DTO.
     */
    async update(id: string, data: UpdateGroupDto): Promise<WithId<GroupModel> | null> {
        if (!ObjectId.isValid(id)) return null;

        const existingGroup = await this.collection.findOne({_id: new ObjectId(id)});
        if (!existingGroup) return null;

        const set: any = {};
        if (data.name !== undefined) set.name = data.name;
        if (data.description !== undefined) set.description = data.description;
        if (data.members !== undefined) set.members = data.members.map(id => new ObjectId(id));
        if (data.creatorId !== undefined) set.creatorId = data.creatorId;
        set.updatedAt = new Date();

        await this.collection.updateOne(
            { _id: new ObjectId(id) },
            { $set: set }
        );
        return await this.collection.findOne({ _id: new ObjectId(id) });
    },

    /**
     * Deletes a group by ID.
     * Returns deletion result or { deletedCount: 0 } for invalid IDs.
     */
    async delete(id: string): Promise<DeleteResult | { deletedCount: 0 }> {
        if (!ObjectId.isValid(id)) return { deletedCount: 0 };
        return this.collection.deleteOne({_id: new ObjectId(id)});
    },
};
