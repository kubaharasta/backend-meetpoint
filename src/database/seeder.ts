import 'reflect-metadata';
import { ObjectId } from 'mongodb';
import mongo from './mongo';
import type { EventModel } from './models/event.model';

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

    async clearCollections(): Promise<void> {
        try {
            if (!mongo.db) {
                throw new Error('Database connection not initialized');
            }

            const collections = ['events']; // add other collection names

            for (const collectionName of collections) {
                const collection = mongo.db.collection(collectionName);
                const result = await collection.deleteMany({});
                console.log(`🗑️  Cleared ${result.deletedCount} documents from ${collectionName}`);
            }
        } catch (error) {
            console.error('❌ Error clearing collections:', error);
            throw error;
        }
    }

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
                    creatorId: new ObjectId("a00000000000000000000001"),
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
                    creatorId: new ObjectId("a00000000000000000000002"),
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
    /*
    async seedUsers(): Promise<void> {
        try {
            if (!mongo.db) {
                throw new Error('Database connection not initialized');
            }

            const usersCollection = mongo.db.collection('users');

            const users = [
        
            ];

            const result = await usersCollection.insertMany(users);
            console.log(`✅ Seeded ${result.insertedCount} users`);
        } catch (error) {
            console.error('❌ Error seeding users:', error);
            throw error;
        }
    }
    async seedGroups(): Promise<void> {
        try {
            if (!mongo.db) {
                throw new Error('Database connection not initialized');
            }

            const groupsCollection = mongo.db.collection('groups');

            const groups = [
        
            ];

            const result = await groupsCollection.insertMany(groups);
            console.log(`✅ Seeded ${result.insertedCount} groups`);
        } catch (error) {
            console.error('❌ Error seeding groups:', error);
            throw error;
        }
    }
    */
    async seed(clearExisting: boolean = true): Promise<void> {
        try {
            console.log('🚀 Starting database seeding...');

            await this.connect();

            if (clearExisting) {
                await this.clearCollections();
            }

            await this.seedEvents();
            // await this.seedUsers();
            // await this.seedGroups();

            console.log('🎉 Database seeding completed successfully!');
        } catch (error) {
            console.error('❌ Database seeding failed:', error);
            throw error;
        } finally {
            await this.disconnect();
        }
    }
}

// CLI execution
async function main() {
    const seeder = new MeetPointSeeder();

    try {
        const shouldClear = process.argv.includes('--clear') || process.argv.includes('-c');
        const noClear = process.argv.includes('--no-clear') || process.argv.includes('-n');
        const clearOnly = process.argv.includes('--clear-only') || process.argv.includes('-C');

        // Default behavior: don't clear unless explicitly requested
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

// CLI execution - Run if this file is executed directly
// Check if this module is being run directly
if (typeof require !== "undefined" && require.main === module) {
    main().then(code => process.exit(code));
}

// Export for programmatic use
export { MeetPointSeeder, main };