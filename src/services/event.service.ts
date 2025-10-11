import {EventDto} from "../types/dto/event.dto";
import mongo from "../database/mongo";
import {ObjectId} from "mongodb";
import Event from "../database/models/event.model";

export const eventService = {
    event_collection: mongo.db.collection("events"),

    async create(data: EventDto) {
        const event = new Event(data.title, data.description, data.dates, data.deadline);
        await this.event_collection.insertOne(event);
        return event;
    },

    async getAll() {
        return this.event_collection.find().toArray();
    },

    async getById(id: string) {
        return this.event_collection.findOne({_id: new ObjectId(id)});
    },

    async update(id: string, data: EventDto) {
        return this.event_collection.findOneAndUpdate({_id: new ObjectId(id)}, {$set: data}, {returnDocument: "after"});
    },

    async delete(id: string) {
        return this.event_collection.deleteOne({_id: new ObjectId(id)});
    },
};
