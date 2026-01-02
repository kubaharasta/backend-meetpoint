import { afterAll, beforeAll } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGO_DB_NAME = 'user-service';

import mongo from "../src/database/mongo";

beforeAll(async () => {
    await mongo.connect();
    if (mongo.db) {
        await mongo.db.collection('users').deleteMany({});
    }
});

afterAll(async () => {
    if (mongo.db) {
        await mongo.db.collection('users').deleteMany({});
    }
    await mongo.disconnect();
});
