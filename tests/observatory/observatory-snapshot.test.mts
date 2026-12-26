import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    mapObservatorySnapshot,
    resolveMetricsDebugVarsUrl,
} from '../../src/common/utils/observatory/observatory-snapshot.ts';

describe('resolveMetricsDebugVarsUrl', () => {
    it('uses the metrics listen address from the running Xray config', () => {
        assert.equal(
            resolveMetricsDebugVarsUrl({ metrics: { listen: '127.0.0.1:11111' } }),
            'http://127.0.0.1:11111/debug/vars',
        );
    });

    it('reads loopback when metrics listen on all interfaces', () => {
        assert.equal(
            resolveMetricsDebugVarsUrl({ metrics: { listen: '0.0.0.0:11111' } }),
            'http://127.0.0.1:11111/debug/vars',
        );
        assert.equal(
            resolveMetricsDebugVarsUrl({ metrics: { listen: ':11111' } }),
            'http://127.0.0.1:11111/debug/vars',
        );
    });

    it('fails when Xray is not running', () => {
        assert.throws(() => resolveMetricsDebugVarsUrl(null), /Xray is not running/);
    });

    it('fails when metrics listen is missing', () => {
        assert.throws(
            () => resolveMetricsDebugVarsUrl({ stats: {} }),
            /metrics listen address is not configured/,
        );
    });
});

describe('mapObservatorySnapshot', () => {
    const collectedAt = '2026-12-26T07:16:00.000Z';

    it('maps observatory fields from /debug/vars', () => {
        const snapshot = mapObservatorySnapshot(
            {
                observatory: {
                    'de07-raw': {
                        outbound_tag: 'de07-raw',
                        alive: true,
                        delay: 84,
                        last_seen_time: 1798270000,
                        last_try_time: 1798270000,
                        health_ping: {
                            all: 10,
                            fail: 0,
                            average: 84000000,
                            deviation: 12000000,
                            min: 70000000,
                            max: 110000000,
                        },
                    },
                },
                stats: { user: { 'user-uuid': { uplink: 1 } } },
            },
            collectedAt,
        );

        assert.deepEqual(snapshot, {
            collectedAt,
            outbounds: [
                {
                    tag: 'de07-raw',
                    alive: true,
                    delayMs: 84,
                    lastSeenTime: 1798270000,
                    lastTryTime: 1798270000,
                    healthPing: {
                        all: 10,
                        fail: 0,
                        averageNs: 84000000,
                        deviationNs: 12000000,
                        minNs: 70000000,
                        maxNs: 110000000,
                    },
                },
            ],
        });
    });

    it('uses the object key when outbound_tag is empty and keeps healthPing null', () => {
        const snapshot = mapObservatorySnapshot(
            {
                observatory: {
                    fallback: {
                        alive: false,
                        delay: 0,
                        last_seen_time: 1,
                        last_try_time: 2,
                    },
                },
            },
            collectedAt,
        );

        assert.equal(snapshot.outbounds[0]?.tag, 'fallback');
        assert.equal(snapshot.outbounds[0]?.healthPing, null);
        assert.equal(snapshot.outbounds[0]?.alive, false);
        assert.equal(snapshot.outbounds[0]?.delayMs, 0);
    });

    it('fails when observatory is missing instead of returning an empty list', () => {
        assert.throws(
            () => mapObservatorySnapshot({ stats: {} }, collectedAt),
            /Observatory snapshot is unavailable/,
        );
        assert.throws(
            () => mapObservatorySnapshot({ observatory: null }, collectedAt),
            /Observatory snapshot is unavailable/,
        );
    });

    it('does not copy users, UUIDs or client IPs into the snapshot', () => {
        const snapshot = mapObservatorySnapshot(
            {
                observatory: {
                    out: {
                        outbound_tag: 'out',
                        alive: true,
                        delay: 10,
                        last_error_reason: 'dial 203.0.113.10:443',
                        user: '11111111-1111-1111-1111-111111111111',
                        ip: '203.0.113.10',
                    },
                },
            },
            collectedAt,
        );

        const serialized = JSON.stringify(snapshot);
        assert.equal(serialized.includes('11111111-1111-1111-1111-111111111111'), false);
        assert.equal(serialized.includes('203.0.113.10'), false);
        assert.equal(serialized.includes('last_error_reason'), false);
        assert.deepEqual(Object.keys(snapshot.outbounds[0] ?? {}).sort(), [
            'alive',
            'delayMs',
            'healthPing',
            'lastSeenTime',
            'lastTryTime',
            'tag',
        ]);
    });
});
