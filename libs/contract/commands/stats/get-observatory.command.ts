import { z } from 'zod';

import { REST_API } from '../../api';

const ObservatoryHealthPingSchema = z.object({
    all: z.number().int(),
    fail: z.number().int(),
    averageNs: z.number().int(),
    deviationNs: z.number().int(),
    minNs: z.number().int(),
    maxNs: z.number().int(),
});

const ObservatoryOutboundSchema = z.object({
    tag: z.string(),
    alive: z.boolean(),
    delayMs: z.number().int(),
    lastSeenTime: z.number().int(),
    lastTryTime: z.number().int(),
    healthPing: ObservatoryHealthPingSchema.nullable(),
});

export namespace GetObservatoryCommand {
    export const url = REST_API.STATS.GET_OBSERVATORY;

    export const ResponseSchema = z.object({
        response: z.object({
            collectedAt: z.iso.datetime(),
            outbounds: z.array(ObservatoryOutboundSchema),
        }),
    });

    export type Response = z.infer<typeof ResponseSchema>;
}
