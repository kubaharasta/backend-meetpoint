import 'reflect-metadata';
import { ObjectId } from 'mongodb';
import mongo from './mongo';
import type { EventModel } from './models/event.model';

/**
 * Database seeder for populating initial test data.
 * Can be run via CLI or programmatically.
 */
class MeetPointSeeder {
    async connect(){
        try {
            await mongo.connect();
            console.log('✅ Connected to MongoDB');
        } catch (error) {
            console.error('❌ Failed to connect to MongoDB:', error);
            throw error;
        }
    }

    async disconnect(): Promise<void> {
        await mongo.disconnect();
        console.log('👋 Disconnected from MongoDB');
    }

    /**
     * Clears all documents from specified collections.
     */
    async clearCollections(): Promise<void> {
        try {
            if (!mongo.db) {
                throw new Error('Database connection not initialized');
            }

            const collections = ['events'];

            for (const collectionName of collections) {
                const collection = mongo.db.collection(collectionName);
                const result = await collection.deleteMany({});
                console.log(`✅ Cleared ${result.deletedCount} documents from ${collectionName}`);
            }
        } catch (error) {
            console.error('❌ Error clearing collections:', error);
            throw error;
        }
    }

    /**
     * Seeds the events collection with initial test data.
     */
    async seedEvents(): Promise<void> {
        try {
            if (!mongo.db) {
                throw new Error('Database connection not initialized');
            }

            const eventsCollection = mongo.db.collection('events');

            const events: EventModel[] = [
                {
                    _id: new ObjectId(),
                    title: "Společná večeře",
                    description: "Jdeme do restaurace",
                    creatorId: "a0000000-0000-0000-0000-000000000001", // Keycloak UUID format
                    groupId: new ObjectId("b00000000000000000000001"),
                    deadline: new Date("2025-11-15T10:00:00Z"),
                    finalDate: new Date("2025-11-25T18:00:00Z"),
                    votingClosed: { 
                        isClosed: true, 
                        closedBy: new ObjectId("a00000000000000000000001"),
                        closedAt: new Date("2025-11-14T10:00:00Z")
                    },
                    options: [
                        {
                            date: new Date("2025-11-25T18:00:00Z"),
                            votes: [
                                { 
                                    userId: new ObjectId("a00000000000000000000001"),
                                    votedAt: new Date("2025-11-11T10:00:00Z") 
                                },
                                { 
                                    userId: new ObjectId("a00000000000000000000002"),
                                    votedAt: new Date("2025-11-11T10:05:00Z") 
                                }
                            ]
                        },
                        {
                            date: new Date("2025-11-24T18:00:00Z"),
                            votes: []
                        }
                    ]
                },
                {
                    _id: new ObjectId(),
                    title: "Pivo",
                    description: "Jdeme na pivo",
                    creatorId: "a0000000-0000-0000-0000-000000000002", // Keycloak UUID format
                    groupId: new ObjectId("b00000000000000000000001"),
                    deadline: new Date("2025-11-18T10:00:00Z"),
                    finalDate: undefined,
                    votingClosed: { 
                        isClosed: false, 
                        closedBy: undefined,
                        closedAt: undefined
                    },
                    options: [
                        {
                            date: new Date("2025-11-30T19:00:00Z"),
                            votes: [
                                { 
                                    userId: new ObjectId("a00000000000000000000001"),
                                    votedAt: new Date("2025-11-16T12:00:00Z") 
                                },
                            ]
                        },
                        {
                            date: new Date("2025-11-29T19:00:00Z"),
                            votes: [
                                { 
                                    userId: new ObjectId("a00000000000000000000002"),
                                    votedAt: new Date("2025-11-15T15:00:00Z") 
                                }
                            ]
                        }
                    ]
                },
            ];

            const result = await eventsCollection.insertMany(events);
            console.log(`✅ Seeded ${result.insertedCount} events`);
        } catch (error) {
            console.error('❌ Error seeding events:', error);
            throw error;
        }
    }
    
    /**
     * Main seeding method that orchestrates the seeding process.
     * @param clearExisting - Whether to clear collections before seeding
     */
    async seed(clearExisting: boolean = true): Promise<void> {
        try {
            console.log('🚀 Starting database seeding...');

            await this.connect();

            if (clearExisting) {
                await this.clearCollections();
            }

            await this.seedEvents();

            console.log('🎉 Database seeding completed successfully!');
        } catch (error) {
            console.error('❌ Database seeding failed:', error);
            throw error;
        } finally {
            await this.disconnect();
        }
    }
}

/**
 * CLI entry point for running the seeder.
 * Supports --clear, --no-clear, and --clear-only flags.
 */
async function main() {
    const seeder = new MeetPointSeeder();

    try {
        const shouldClear = process.argv.includes('--clear') || process.argv.includes('-c');
        const noClear = process.argv.includes('--no-clear') || process.argv.includes('-n');
        const clearOnly = process.argv.includes('--clear-only') || process.argv.includes('-C');

        const clearExisting = shouldClear && !noClear;

        if (clearOnly) {
            await seeder.connect();
            await seeder.clearCollections();
            await seeder.disconnect();
            console.log('✅ Cleared collections (clear-only)');
            return 0;
        }

        await seeder.seed(clearExisting);
        return 0;
    } catch (error) {
        console.error('Fatal error:', error);
        return 1;
    }
}

// Export for programmatic use
export { MeetPointSeeder, main };