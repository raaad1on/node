import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { describe, it } from 'node:test';

import { fetchObservatorySnapshot } from '../../src/common/utils/observatory/observatory-fetch.ts';

async function withServer(
    handler: (
        url: string,
    ) => { status: number; body: unknown } | Promise<{ status: number; body: unknown }>,
    run: (baseUrl: string) => Promise<void>,
): Promise<void> {
    const server = createServer(async (req, res) => {
        const result = await handler(req.url ?? '');
        res.statusCode = result.status;
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify(result.body));
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    if (!address || typeof address === 'string') {
        throw new Error('failed to bind test server');
    }

    try {
        await run(`http://127.0.0.1:${address.port}/debug/vars`);
    } finally {
        await new Promise<void>((resolve, reject) =>
            server.close((error) => (error ? reject(error) : resolve())),
        );
    }
}

describe('fetchObservatorySnapshot', () => {
    it('reads /debug/vars without resetting counters', async () => {
        const seen: string[] = [];

        await withServer(
            (url) => {
                seen.push(url);
                return {
                    status: 200,
                    body: {
                        observatory: {
                            out: { outbound_tag: 'out', alive: true, delay: 12 },
                        },
                    },
                };
            },
            async (url) => {
                const snapshot = await fetchObservatorySnapshot(url, {
                    timeoutMs: 5000,
                    now: () => new Date('2026-12-26T07:16:00.000Z'),
                });

                assert.equal(snapshot.outbounds[0]?.tag, 'out');
                assert.equal(snapshot.outbounds[0]?.delayMs, 12);
                assert.equal(snapshot.collectedAt, '2026-12-26T07:16:00.000Z');
            },
        );

        assert.deepEqual(seen, ['/debug/vars']);
    });

    it('fails when metrics endpoint is unavailable', async () => {
        await assert.rejects(
            () =>
                fetchObservatorySnapshot('http://127.0.0.1:1/debug/vars', {
                    timeoutMs: 500,
                }),
            /Xray metrics are unavailable/,
        );
    });

    it('fails when the metrics response has no observatory object', async () => {
        await withServer(
            () => ({ status: 200, body: { stats: {} } }),
            async (url) => {
                await assert.rejects(
                    () => fetchObservatorySnapshot(url, { timeoutMs: 1000 }),
                    /Observatory snapshot is unavailable/,
                );
            },
        );
    });
});
