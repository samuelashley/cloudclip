package com.cloudclip;

import java.time.Clock;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.function.Supplier;

/** Allows a number of events per key in each minute. Held in memory, so each server instance counts separately. */
class RateLimiter {
    private final int limit;
    private final Clock clock;
    private final Map<String, Integer> used = new HashMap<>();
    private long minute;

    RateLimiter(int limit, Clock clock) {
        this.limit = limit;
        this.clock = clock;
    }

    /** Counts one event, or refuses it with a 429. */
    synchronized void acquire(String key) {
        startNewMinute();
        int count = used.getOrDefault(key, 0);
        if (count >= limit) throw new ApiException(429, "Too many requests. Wait a minute and try again.");
        used.put(key, count + 1);
    }

    /**
     * Runs a lookup and counts it only if it finds nothing. The event is counted before the lookup and given
     * back afterwards, so parallel guesses cannot exceed the limit.
     */
    <T> Optional<T> countMisses(String key, Supplier<Optional<T>> lookup) {
        acquire(key);
        boolean missed = false;
        try {
            var found = lookup.get();
            missed = found.isEmpty();
            return found;
        } finally {
            if (!missed) release(key);
        }
    }

    private synchronized void release(String key) {
        startNewMinute();
        used.computeIfPresent(key, (k, count) -> count > 1 ? count - 1 : null);
    }

    private void startNewMinute() {
        long now = clock.instant().getEpochSecond() / 60;
        if (now != minute) used.clear();
        minute = now;
    }
}
