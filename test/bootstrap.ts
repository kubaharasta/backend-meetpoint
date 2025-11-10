import mongo from "../src/database/mongo";
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { MeetPointSeeder } from "../src/database/seeder";

const seeder = new MeetPointSeeder();

beforeAll(async () => {
    await mongo.connect()
    await seeder.clearCollections();
});

beforeEach(async () => {
    await seeder.clearCollections();
    await seeder.seedEvents();
});

afterEach(async () => {
  await seeder.clearCollections();
});

afterAll(async () => {
    await seeder.clearCollections();
    await mongo.disconnect()
});