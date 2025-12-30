import {describe, expect, it} from "vitest";
import request from "../request";

describe('status', () => {
    it('returns 200 on /', async () => {
        const res = await request.get('/')
        expect(res.status).toBe(200);
    })

    it('returns 200 on /status', async () => {
        const res = await request.get('/status')
        expect(res.status).toBe(200);
        expect(res.body).toEqual({status: "OK"});
    })
})

