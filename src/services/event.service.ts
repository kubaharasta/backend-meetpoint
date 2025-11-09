import {CreateEventDto} from "../types/dto/event/create-event.dto";
import {UpdateEventDto} from "../types/dto/event/update-event.dto";
import mongo from "../database/mongo";
import {ObjectId} from "mongodb";
import EventModel from "../database/models/event.model";

export const eventService = {
    event_collection: mongo.db.collection("events"),

    async create(data: CreateEventDto) {
        const doc: any = {
            title: data.title,
            description: data.description,
            creatorId: new ObjectId(data.creatorId),
            groupId: new ObjectId(data.groupId),
            deadline: data.deadline ? new Date(data.deadline) : undefined,
            options: (data.dates || []).map(d => ({ date: new Date(d), votes: [] })),
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const result = await this.collection.insertOne(doc);
        return this.collection.findOne({ _id: result.insertedId });
    },

    async getAll() {
        return this.event_collection.find().toArray();
    },

    async getById(id: string) {
        if (!ObjectId.isValid(id)) return null;
        return this.event_collection.findOne({_id: new ObjectId(id)});
    },

    async update(id: string, data: UpdateEventDto) {
        if (!ObjectId.isValid(id)) return null;
        const result = await this.event_collection.findOneAndUpdate(
            { _id: new ObjectId(id) },
            {
                $set: {
                    ...(data.title !== undefined ? { title: data.title } : {}),
                    ...(data.description !== undefined ? { description: data.description } : {}),
                    ...(data.deadline !== undefined ? { deadline: new Date(data.deadline) } : {}),
                    ...(data.dates !== undefined ? { options: data.dates.map(d => ({ date: new Date(d), votes: [] })) } : {}),
                    ...(data.groupId !== undefined ? { groupId: new ObjectId(data.groupId) } : {}),
                    updatedAt: new Date()
                }
            },
            { returnDocument: "after" }
        );
        return result.value;    
    },

    async delete(id: string) {
        if (!ObjectId.isValid(id)) return { deletedCount: 0 };
        return this.event_collection.deleteOne({_id: new ObjectId(id)});
    },
};
