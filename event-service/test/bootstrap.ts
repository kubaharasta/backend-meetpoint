import mongo from "../src/database/mongo";
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { MeetPointSeeder } from "../src/database/seeder";

// Set NODE_ENV to test for mock token support
if (!process.env.NODE_ENV) {
    process.env.NODE_ENV = 'test';
}

const seeder = new MeetPointSeeder();

beforeAll(async () => {
    await mongo.connect()
    await seeder.clearCollections();
    await seeder.seedEvents();
});

afterAll(async () => {
    await mongo.disconnect();
});