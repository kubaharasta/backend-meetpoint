import {CreateEventDto} from "../types/dto/event/create-event.dto";
import {UpdateEventDto} from "../types/dto/event/update-event.dto";
import type { EventModel } from "../database/models/event.model";
import mongo from "../database/mongo";
import { ObjectId, Collection, WithId, DeleteResult } from "mongodb";

export const eventService = {
    // avoid using mongo.db before connect()
    get collection(): Collection<EventModel> {
        if (!mongo.db) throw new Error("Mongo DB is not initialized");
        return mongo.db.collection<EventModel>("events");
    },

    async create(data: CreateEventDto): Promise<WithId<EventModel>> {
        const doc: Partial<EventModel> = {
            title: data.title,
            description: data.description,
            creatorId: new ObjectId(data.creatorId),
            groupId: new ObjectId(data.groupId),
            deadline: data.deadline ? new Date(data.deadline) : undefined,
            options: (data.dates || []).map(d => ({ date: new Date(d), votes: [] })),
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const result = await this.collection.insertOne(doc as any);
        const inserted = await this.collection.findOne({ _id: result.insertedId });
        if (!inserted) throw new Error("Failed to fetch inserted event");
        return inserted as WithId<EventModel>;
    },

    async getAll(): Promise<WithId<EventModel>[]> {
        return this.collection.find().sort({ createdAt: -1 }).toArray();
    },

    async getById(id: string): Promise<WithId<EventModel> | null> {
        if (!ObjectId.isValid(id)) return null;
        return this.collection.findOne({_id: new ObjectId(id)});
    },

    async update(id: string, data: UpdateEventDto): Promise<WithId<EventModel> | null> {
        if (!ObjectId.isValid(id)) return null;

        const set: any = {};
        if (data.title !== undefined) set.title = data.title;
        if (data.description !== undefined) set.description = data.description;
        if (data.deadline !== undefined) set.deadline = new Date(data.deadline);
        if (data.dates !== undefined) set.options = data.dates.map(d => ({ date: new Date(d), votes: [] }));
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
