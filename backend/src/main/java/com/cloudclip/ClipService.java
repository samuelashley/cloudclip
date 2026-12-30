package com.cloudclip;

import java.security.SecureRandom;
import java.time.Clock;
import java.util.Optional;
import org.springframework.stereotype.Service;

/** Gives new clips a PIN and an expiry, and finds them again. */
@Service
class ClipService {
    private static final int PIN_ATTEMPTS = 5;

    private final SecureRandom random = new SecureRandom();
    private final ClipStore store;
    private final Clock clock;

    ClipService(ClipStore store, Clock clock) {
        this.store = store;
        this.clock = clock;
    }

    Clip create(CreateClipRequest wanted) {
        long now = now();
        for (int i = 0; i < PIN_ATTEMPTS; i++) {
            String pin = String.format("%06d", random.nextInt(1_000_000));
            var clip = new Clip(pin, wanted.content(), now, now + wanted.ttlSeconds(), wanted.burnAfterRead());
            if (store.putIfFree(clip, now)) return clip;
        }
        throw new ApiException(503, "Couldn't find a free PIN. Try again.");
    }

    Optional<Clip> peek(String pin) {
        return store.peek(pin, now());
    }

    Optional<Clip> take(String pin) {
        return store.take(pin, now());
    }

    long secondsLeft(Clip clip) {
        return Math.max(0, clip.expiresAt() - now());
    }

    private long now() {
        return clock.instant().getEpochSecond();
    }
}
