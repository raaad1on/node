import { IObservatorySnapshot, mapObservatorySnapshot } from './observatory-snapshot';

export async function fetchObservatorySnapshot(
    url: string,
    options: {
        timeoutMs?: number;
        now?: () => Date;
    } = {},
): Promise<IObservatorySnapshot> {
    const timeoutMs = options.timeoutMs ?? 5000;
    const now = options.now ?? (() => new Date());

    let response: Response;
    try {
        response = await fetch(url, {
            method: 'GET',
            signal: AbortSignal.timeout(timeoutMs),
        });
    } catch {
        throw new Error('Xray metrics are unavailable');
    }

    if (!response.ok) {
        throw new Error('Xray metrics are unavailable');
    }

    let payload: unknown;
    try {
        payload = await response.json();
    } catch {
        throw new Error('Xray metrics are unavailable');
    }

    return mapObservatorySnapshot(payload, now().toISOString());
}
