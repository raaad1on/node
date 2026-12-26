export interface IObservatoryHealthPing {
    all: number;
    fail: number;
    averageNs: number;
    deviationNs: number;
    minNs: number;
    maxNs: number;
}

export interface IObservatoryOutbound {
    tag: string;
    alive: boolean;
    delayMs: number;
    lastSeenTime: number;
    lastTryTime: number;
    healthPing: IObservatoryHealthPing | null;
}

export interface IObservatorySnapshot {
    collectedAt: string;
    outbounds: IObservatoryOutbound[];
}

export function resolveMetricsDebugVarsUrl(config: Record<string, unknown> | null): string {
    if (!config || Object.keys(config).length === 0) {
        throw new Error('Xray is not running');
    }

    const metrics = config.metrics;
    if (!metrics || typeof metrics !== 'object' || Array.isArray(metrics)) {
        throw new Error('Xray metrics listen address is not configured');
    }

    const listen = (metrics as { listen?: unknown }).listen;
    if (typeof listen !== 'string' || listen.trim() === '') {
        throw new Error('Xray metrics listen address is not configured');
    }

    const { host, port } = splitListenAddress(listen.trim());
    const connectHost = isUnspecifiedHost(host) ? '127.0.0.1' : host;
    const authority = connectHost.includes(':') ? `[${connectHost}]` : connectHost;

    return `http://${authority}:${port}/debug/vars`;
}

export function mapObservatorySnapshot(
    payload: unknown,
    collectedAt: string,
): IObservatorySnapshot {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new Error('Observatory snapshot is unavailable');
    }

    const observatory = (payload as { observatory?: unknown }).observatory;
    if (!observatory || typeof observatory !== 'object' || Array.isArray(observatory)) {
        throw new Error('Observatory snapshot is unavailable');
    }

    const outbounds = Object.entries(observatory as Record<string, unknown>)
        .map(([key, value]) => mapOutbound(key, value))
        .filter((item): item is IObservatoryOutbound => item !== null)
        .sort((left, right) => left.tag.localeCompare(right.tag));

    return {
        collectedAt,
        outbounds,
    };
}

function mapOutbound(key: string, value: unknown): IObservatoryOutbound | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return null;
    }

    const status = value as Record<string, unknown>;
    const outboundTag = typeof status.outbound_tag === 'string' ? status.outbound_tag.trim() : '';

    return {
        tag: outboundTag || key,
        alive: status.alive === true,
        delayMs: toInteger(status.delay),
        lastSeenTime: toInteger(status.last_seen_time),
        lastTryTime: toInteger(status.last_try_time),
        healthPing: mapHealthPing(status.health_ping),
    };
}

function mapHealthPing(value: unknown): IObservatoryHealthPing | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return null;
    }

    const ping = value as Record<string, unknown>;
    return {
        all: toInteger(ping.all),
        fail: toInteger(ping.fail),
        averageNs: toInteger(ping.average),
        deviationNs: toInteger(ping.deviation),
        minNs: toInteger(ping.min),
        maxNs: toInteger(ping.max),
    };
}

function toInteger(value: unknown): number {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return Math.trunc(value);
    }

    if (typeof value === 'string' && value.trim() !== '') {
        const parsed = Number(value);
        if (Number.isFinite(parsed)) {
            return Math.trunc(parsed);
        }
    }

    return 0;
}

function splitListenAddress(listen: string): { host: string; port: string } {
    if (listen.startsWith('[')) {
        const end = listen.indexOf(']');
        if (end === -1 || listen[end + 1] !== ':') {
            throw new Error('Xray metrics listen address is not configured');
        }

        return {
            host: listen.slice(1, end),
            port: listen.slice(end + 2),
        };
    }

    const separator = listen.lastIndexOf(':');
    if (separator === -1) {
        throw new Error('Xray metrics listen address is not configured');
    }

    return {
        host: listen.slice(0, separator),
        port: listen.slice(separator + 1),
    };
}

function isUnspecifiedHost(host: string): boolean {
    return host === '' || host === '0.0.0.0' || host === '::' || host === '[::]';
}
