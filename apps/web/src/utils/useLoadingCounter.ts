import { useCallback, useMemo, useRef, useState } from 'react';

type AsyncFn<T> = () => Promise<T>;

/**
 * Loading state that is safe for overlapping async calls.
 *
 * Why: a single boolean `isLoading` can flicker or be set false too early
 * when multiple async tasks run concurrently (e.g. fetch then updateStatus).
 */
export function useLoadingCounter() {
    const [count, setCount] = useState(0);
    const countRef = useRef(0);

    const set = useCallback((next: number) => {
        const clamped = Math.max(0, next);
        countRef.current = clamped;
        setCount(clamped);
    }, []);

    const start = useCallback(() => {
        set(countRef.current + 1);
    }, [set]);

    const stop = useCallback(() => {
        set(countRef.current - 1);
    }, [set]);

    const run = useCallback(async <T,>(fn: AsyncFn<T>): Promise<T> => {
        start();
        try {
            return await fn();
        } finally {
            stop();
        }
    }, [start, stop]);

    return useMemo(
        () => ({
            isLoading: count > 0,
            count,
            start,
            stop,
            run
        }),
        [count, start, stop, run]
    );
}
