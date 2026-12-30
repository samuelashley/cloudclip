package com.cloudclip;

import java.time.Clock;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicReference;
import org.springframework.scheduling.annotation.Scheduled;

/** For local use. Clips are lost on restart and are not shared between instances. */
class MemoryClipStore implements ClipStore {
    static final int MAX_CLIPS = 1000;
    private final ConcurrentHashMap<String, Clip> clips = new ConcurrentHashMap<>();
    private final Clock clock;

    MemoryClipStore(Clock clock) {
        this.clock = clock;
    }

    @Override
    public boolean putIfFree(Clip clip, long now) {
        if (clips.size() >= MAX_CLIPS) {
            purge(now);
            if (clips.size() >= MAX_CLIPS) throw new UnavailableException("CloudClip is full. Try again later.", null);
        }
        return clips.compute(clip.pin(), (pin, old) -> old != null && old.isLive(now) ? old : clip) == clip;
    }

    @Override
    public Optional<Clip> peek(String pin, long now) {
        return Optional.ofNullable(clips.get(pin)).filter(c -> c.isLive(now));
    }

    @Override
    public Optional<Clip> take(String pin, long now) {
        var taken = new AtomicReference<Clip>();
        clips.computeIfPresent(pin, (p, clip) -> {
            if (!clip.isLive(now)) return null;
            taken.set(clip);
            return clip.burnAfterRead() ? null : clip;
        });
        return Optional.ofNullable(taken.get());
    }

    /** Reads already ignore expired clips. This removes them from memory. */
    @Scheduled(fixedDelay = 30_000)
    void purgeExpired() {
        purge(clock.instant().getEpochSecond());
    }

    int size() {
        return clips.size();
    }

    private void purge(long now) {
        clips.values().removeIf(c -> !c.isLive(now));
    }
}
