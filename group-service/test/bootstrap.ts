import mongo from "../src/database/mongo";
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { MeetPointSeeder } from "../src/database/seeder";

const seeder = new MeetPointSeeder();

beforeAll(async () => {
    await mongo.connect()
    await seeder.clearCollections();
    await seeder.seedGroups();
});

afterAll(async () => {
    await mongo.disconnect();
});