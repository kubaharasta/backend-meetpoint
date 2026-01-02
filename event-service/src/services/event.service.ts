import {CreateEventDto} from "../types/dto/event/create-event.dto";
import {UpdateEventDto} from "../types/dto/event/update-event.dto";
import type { EventModel } from "../database/models/event.model";
import mongo from "../database/mongo";
import { ObjectId, Collection, WithId, DeleteResult } from "mongodb";

/**
 * Service layer for event operations.
 * Handles all database interactions for events.
 */
export const eventService = {
    get collection(): Collection<EventModel> {
        if (!mongo.db) throw new Error("Mongo DB is not initialized");
        return mongo.db.collection<EventModel>("events");
    },

    /**
     * Creates a new event with the provided data.
     * Converts date strings to Date objects and initializes voting options.
     */
    async create(data: CreateEventDto): Promise<WithId<EventModel>> {
        const doc: Partial<EventModel> = {
            _id: new ObjectId(),
            title: data.title,
            description: data.description,
            creatorId: data.creatorId, // Store as string (Keycloak UUID)
            groupId: new ObjectId(data.groupId),
            deadline: data.deadline ? new Date(data.deadline) : undefined,
            options: (data.dates || []).map(d => ({ date: new Date(d), votes: [] })),
            createdAt: new Date(),
            updatedAt: new Date()
        };

        await this.collection.insertOne(doc as any);
        return doc as WithId<EventModel>;
    },

    /**
     * Retrieves all events, sorted by creation date (newest first).
     */
    async getAll(): Promise<WithId<EventModel>[]> {
        return this.collection.find().sort({ createdAt: -1 }).toArray();
    },

    /**
     * Retrieves a single event by ID.
     * Returns null if ID is invalid or event not found.
     */
    async getById(id: string): Promise<WithId<EventModel> | null> {
        if (!ObjectId.isValid(id)) return null;
        return this.collection.findOne({_id: new ObjectId(id)});
    },

    /**
     * Updates an existing event with partial data.
     * Only updates fields that are provided in the DTO.
     * When updating dates, preserves existing votes for dates that remain.
     */
    async update(id: string, data: UpdateEventDto): Promise<WithId<EventModel> | null> {
        if (!ObjectId.isValid(id)) return null;

        const existingEvent = await this.collection.findOne({_id: new ObjectId(id)});
        if (!existingEvent) return null;

        const set: any = {};
        if (data.title !== undefined) set.title = data.title;
        if (data.description !== undefined) set.description = data.description;
        if (data.deadline !== undefined) set.deadline = new Date(data.deadline);
        if (data.creatorId !== undefined) set.creatorId = data.creatorId;
        if (data.groupId !== undefined) set.groupId = new ObjectId(data.groupId);
        set.updatedAt = new Date();

        // If dates are being updated, preserve votes for existing dates
        if (data.dates !== undefined && Array.isArray(data.dates) && data.dates.length > 0) {
            const updatedOptions = data.dates.map(newDate => {
                const newDateMs = new Date(newDate).getTime();
                
                // Find existing option with the same date (normalize to minutes for comparison)
                // This handles small differences in seconds/milliseconds
                const newDateMinutes = Math.floor(newDateMs / 60000);
                
                const existingOption = existingEvent.options.find((opt: any) => {
                    const optDateMs = new Date(opt.date).getTime();
                    const optDateMinutes = Math.floor(optDateMs / 60000);
                    return optDateMinutes === newDateMinutes;
                });

                // If option exists, preserve its votes; otherwise create new option with empty votes
                if (existingOption) {
                    return {
                        date: new Date(newDate),
                        votes: existingOption.votes || []
                    };
                } else {
                    return {
                        date: new Date(newDate),
                        votes: []
                    };
                }
            });

            set.options = updatedOptions;
        }

        await this.collection.updateOne(
            { _id: new ObjectId(id) },
            { $set: set }
        );
        return await this.collection.findOne({ _id: new ObjectId(id) });    
    },

    /**
     * Deletes an event by ID.
     * Returns deletion result or { deletedCount: 0 } for invalid IDs.
     */
    async delete(id: string): Promise<DeleteResult | { deletedCount: 0 }> {
        if (!ObjectId.isValid(id)) return { deletedCount: 0 };
        return this.collection.deleteOne({_id: new ObjectId(id)});
    },

    /**
     * Adds a vote to a specific event option.
     * Prevents duplicate votes from the same user for the same option.
     * Returns the updated event or null if event/option not found.
     */
    async voteForOption(eventId: string, optionIndex: number, userId: string): Promise<WithId<EventModel> | null> {
        if (!ObjectId.isValid(eventId)) return null;
        if (!userId || typeof userId !== 'string') return null;
        
        const event = await this.collection.findOne({_id: new ObjectId(eventId)});
        if (!event || !event.options || !event.options[optionIndex]) return null;

        const option = event.options[optionIndex];
        // userId is stored as string (can be ObjectId string or UUID), so we compare as strings
        const hasVoted = option.votes.some(v => {
            const voteUserId = v.userId instanceof ObjectId ? v.userId.toString() : v.userId;
            return voteUserId === userId;
        });
        if (hasVoted) {
            return event;
        }

        option.votes.push({
            userId: userId, // Store as string (UUID or ObjectId string)
            votedAt: new Date()
        });

        const result = await this.collection.findOneAndUpdate(
            { _id: new ObjectId(eventId) },
            { 
                $set: { 
                    [`options.${optionIndex}.votes`]: option.votes,
                    updatedAt: new Date()
                }
            },
            { returnDocument: "after" }
        );
        return result.value ?? event;
    },

    /**
     * Removes a vote from a specific event option.
     * Returns the updated event or null if event/option not found.
     */
    async unvoteFromOption(eventId: string, optionIndex: number, userId: string): Promise<WithId<EventModel> | null> {
        if (!ObjectId.isValid(eventId)) return null;
        if (!userId || typeof userId !== 'string') return null;
        
        const event = await this.collection.findOne({_id: new ObjectId(eventId)});
        if (!event || !event.options[optionIndex]) return null;

        const option = event.options[optionIndex];
        // userId is stored as string (can be ObjectId string or UUID), so we compare as strings
        option.votes = option.votes.filter(v => {
            const voteUserId = v.userId instanceof ObjectId ? v.userId.toString() : (v.userId?.toString() || v.userId);
            const compareUserId = userId?.toString() || userId;
            return voteUserId !== compareUserId;
        });

        const result = await this.collection.findOneAndUpdate(
            { _id: new ObjectId(eventId) },
            { 
                $set: { 
                    [`options.${optionIndex}.votes`]: option.votes,
                    updatedAt: new Date()
                }
            },
            { returnDocument: "after" }
        );
        return result.value ?? event;
    },
};
