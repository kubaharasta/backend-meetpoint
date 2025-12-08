import {CreateGroupDto} from "../types/dto/group/create-group.dto";
import {UpdateGroupDto} from "../types/dto/group/update-group.dto";
import type { GroupModel } from "../database/models/group.model";
import mongo from "../database/mongo";
import { ObjectId, Collection, WithId, DeleteResult } from "mongodb";

export const groupService = {
    // avoid using mongo.db before connect()
    get collection(): Collection<GroupModel> {
        if (!mongo.db) throw new Error("Mongo DB is not initialized");
        return mongo.db.collection<GroupModel>("groups");
    },

    async create(data: CreateGroupDto): Promise<WithId<GroupModel>> {
        const doc: Partial<GroupModel> = {
            name: data.name,
            description: data.description,
            creatorId: new ObjectId(data.creatorId),
            members: (data.members || []).map(id => new ObjectId(id)),
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const result = await this.collection.insertOne(doc as any);
        const inserted = await this.collection.findOne({ _id: result.insertedId });
        if (!inserted) throw new Error("Failed to fetch inserted group");
        return inserted as WithId<GroupModel>;
    },

    async getAll(): Promise<WithId<GroupModel>[]> {
        return this.collection.find().sort({ createdAt: -1 }).toArray();
    },

    async getById(id: string): Promise<WithId<GroupModel> | null> {
        if (!ObjectId.isValid(id)) return null;
        return this.collection.findOne({_id: new ObjectId(id)});
    },

    async update(id: string, data: UpdateGroupDto): Promise<WithId<GroupModel> | null> {
        if (!ObjectId.isValid(id)) return null;

        const set: any = {};
        if (data.name !== undefined) set.name = data.name;
        if (data.description !== undefined) set.description = data.description;
        if (data.members !== undefined) set.members = data.members.map(id => new ObjectId(id));
        set.updatedAt = new Date();

        const result = await this.collection.findOneAndUpdate(
            { _id: new ObjectId(id) },
            { $set: set },
            { returnDocument: "after" }
        );
        return result.value ?? null;    
    },

    async delete(id: string): Promise<DeleteResult | { deletedCount: 0 }> {
        if (!ObjectId.isValid(id)) return { deletedCount: 0 };
        return this.collection.deleteOne({_id: new ObjectId(id)});
    },
};
