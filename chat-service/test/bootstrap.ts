import { afterAll, beforeAll } from 'vitest';

process.env.NODE_ENV = 'test';

import mongo from "../src/database/mongo";

beforeAll(async () => {
    await mongo.connect();
    if (mongo.db) {
        await mongo.db.collection('messages').deleteMany({});
    }
}, 30000);

afterAll(async () => {
    if (mongo.db) {
        await mongo.db.collection('messages').deleteMany({});
    }
    await mongo.disconnect();
}, 30000);

