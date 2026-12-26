import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { REST_API } from '../../libs/contract/api/routes.ts';
import { GetObservatoryCommand } from '../../libs/contract/commands/stats/get-observatory.command.ts';

describe('GetObservatoryCommand contract', () => {
    it('exposes GET /node/stats/get-observatory', () => {
        assert.equal(GetObservatoryCommand.url, '/node/stats/get-observatory');
        assert.equal(REST_API.STATS.GET_OBSERVATORY, '/node/stats/get-observatory');
    });

    it('accepts the observatory snapshot payload', () => {
        const parsed = GetObservatoryCommand.ResponseSchema.parse({
            response: {
                collectedAt: '2026-12-26T07:16:00Z',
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
                    {
                        tag: 'pending',
                        alive: false,
                        delayMs: 0,
                        lastSeenTime: 0,
                        lastTryTime: 0,
                        healthPing: null,
                    },
                ],
            },
        });

        assert.equal(parsed.response.outbounds.length, 2);
    });
});
