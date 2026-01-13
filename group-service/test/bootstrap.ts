import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'

// Set NODE_ENV to 'test' for mock token handling in auth.middleware
process.env.NODE_ENV = 'test';

import mongo from "../src/database/mongo";
import { MeetPointSeeder } from "../src/database/seeder";

const seeder = new MeetPointSeeder();

beforeAll(async () => {
    await mongo.connect()
    await seeder.clearCollections();
    await seeder.seedGroups();
});

afterAll(async () => {
    // await seeder.clearCollections();
    await mongo.disconnect();
});