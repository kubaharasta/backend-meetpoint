import { describe, it, expect } from 'vitest';
import request, { createMockToken, withAuth } from '../request';
import { ObjectId } from 'mongodb';

describe('Message API', () => {
    const testGroupId = new ObjectId().toString();
    const testEventId = new ObjectId().toString();
    const testUserId = 'test-user-1';
    let createdMessageId: string;

    describe('GET /messages/group/:id', () => {
        it('should return 200 with empty array for non-existent group', async () => {
            const res = await request.get(`/messages/group/${testGroupId}`);
            expect(res.status).toBe(200);
            expect(res.body).toEqual([]);
        });

        it('should return 400 for invalid group ID', async () => {
            const res = await request.get('/messages/group/invalid-id');
            expect(res.status).toBe(400);
        });
    });

    describe('GET /messages/event/:id', () => {
        it('should return 200 with empty array for non-existent event', async () => {
            const res = await request.get(`/messages/event/${testEventId}`);
            expect(res.status).toBe(200);
            expect(res.body).toEqual([]);
        });

        it('should return 400 for invalid event ID', async () => {
            const res = await request.get('/messages/event/invalid-id');
            expect(res.status).toBe(400);
        });
    });

    describe('GET /messages/:id', () => {
        it('should return 404 for non-existent message', async () => {
            const nonExistentId = new ObjectId().toString();
            const res = await request.get(`/messages/${nonExistentId}`);
            expect(res.status).toBe(404);
        });

        it('should return 400 for invalid message ID', async () => {
            const res = await request.get('/messages/invalid-id');
            expect(res.status).toBe(400);
        });
    });

    describe('PUT /messages/:id', () => {
        it('should return 401 without authentication', async () => {
            const res = await request.put(`/messages/${new ObjectId().toString()}`)
                .send({ content: 'Updated message' });
            expect(res.status).toBe(401);
        });

        it('should return 404 for non-existent message', async () => {
            const nonExistentId = new ObjectId().toString();
            const res = await withAuth(
                request.put(`/messages/${nonExistentId}`)
                    .send({ content: 'Updated message' }),
                testUserId
            );
            expect(res.status).toBe(404);
        });

        it('should return 400 for invalid message ID', async () => {
            const res = await withAuth(
                request.put('/messages/invalid-id')
                    .send({ content: 'Updated message' }),
                testUserId
            );
            expect(res.status).toBe(400);
        });

        it('should return 400 for missing content', async () => {
            const messageId = new ObjectId().toString();
            const res = await withAuth(
                request.put(`/messages/${messageId}`)
                    .send({}),
                testUserId
            );
            expect(res.status).toBe(400);
        });

        it('should return 400 for empty content', async () => {
            const messageId = new ObjectId().toString();
            const res = await withAuth(
                request.put(`/messages/${messageId}`)
                    .send({ content: '' }),
                testUserId
            );
            expect(res.status).toBe(400);
        });
    });

    describe('DELETE /messages/:id', () => {
        it('should return 401 without authentication', async () => {
            const res = await request.delete(`/messages/${new ObjectId().toString()}`);
            expect(res.status).toBe(401);
        });

        it('should return 404 for non-existent message', async () => {
            const nonExistentId = new ObjectId().toString();
            const res = await withAuth(
                request.delete(`/messages/${nonExistentId}`),
                testUserId
            );
            expect(res.status).toBe(404);
        });

        it('should return 400 for invalid message ID', async () => {
            const res = await withAuth(
                request.delete('/messages/invalid-id'),
                testUserId
            );
            expect(res.status).toBe(400);
        });
    });
});

