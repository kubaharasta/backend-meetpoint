import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'

// Set NODE_ENV to test for mock token support
process.env.NODE_ENV = 'test';

import mongo from "../src/database/mongo";
import { MeetPointSeeder } from "../src/database/seeder";

const seeder = new MeetPointSeeder();

beforeAll(async () => {
    await mongo.connect()
    await seeder.clearCollections();
    await seeder.seedEvents();
});

afterAll(async () => {
    // await seeder.clearCollections();
    await mongo.disconnect();
});