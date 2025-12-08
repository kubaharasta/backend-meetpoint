import 'reflect-metadata';
import { ObjectId } from 'mongodb';
import mongo from './mongo';
import { GroupModel } from './models/group.model';

// Mutex to prevent parallel seeding
let isSeeding = false;
let seedingPromise: Promise<void> | null = null;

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

            const collections = ['groups']; // add other collection names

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

    async seedGroups(): Promise<void> {
        // If already seeding, wait for the existing seeding to complete
        if (isSeeding && seedingPromise) {
            return seedingPromise;
        }

        // If already seeded, skip
        if (seedingPromise && !isSeeding) {
            return;
        }

        isSeeding = true;
        seedingPromise = this._doSeedGroups();
        
        try {
            await seedingPromise;
        } finally {
            isSeeding = false;
        }
    }

    private async _doSeedGroups(): Promise<void> {
        try {
            if (!mongo.db) {
                throw new Error('Database connection not initialized');
            }

            const groupsCollection = mongo.db.collection('groups');
            
            // Clear collection before seeding to avoid duplicates
            await groupsCollection.deleteMany({});

            const groups: GroupModel[] = [
                {
                    _id: new ObjectId("b00000000000000000000001"),
                    creatorId: new ObjectId("a00000000000000000000001"),
                    name: "Fitko",
                    description: "Naše pravidelné tréninky a srazy",
                    members: [
                        new ObjectId("a00000000000000000000001"), 
                    ],
                    createdAt: new Date("2025-09-27T10:15:00Z"),
                    updatedAt: new Date("2025-09-27T10:15:00Z")
                },
                {
                    _id: new ObjectId("b00000000000000000000002"),
                    creatorId: new ObjectId("a00000000000000000000001"),
                    name: "Pivo",
                    description: "Hospodské akce a srazy",
                    members: [
                        new ObjectId("a00000000000000000000001"), 
                        new ObjectId("a00000000000000000000002"), 
                        new ObjectId("a00000000000000000000003")
                    ],
                    createdAt: new Date("2025-11-27T15:15:00Z"),
                    updatedAt: new Date("2025-11-27T15:15:00Z")
                },
                {
                    _id: new ObjectId("b00000000000000000000003"),
                    creatorId: new ObjectId("a00000000000000000000002"),
                    name: "Nová skupina",
                    description: "Hospodské akce a srazy",
                    members: [],
                    createdAt: new Date(),
                    updatedAt: new Date()
                },
            
            ];

            const result = await groupsCollection.insertMany(groups);
            console.log(`✅ Seeded ${result.insertedCount} groups`);
        } catch (error) {
            console.error('❌ Error seeding groups:', error);
            throw error;
        }
    }
    
    async seed(clearExisting: boolean = true): Promise<void> {
        try {
            console.log('🚀 Starting database seeding...');

            await this.connect();

            if (clearExisting) {
                await this.clearCollections();
            }

            await this.seedGroups();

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