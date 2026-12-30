package com.cloudclip;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class MemoryClipStoreTest extends ClipStoreContract {
    private final TestClock clock = new TestClock();
    private final MemoryClipStore store = new MemoryClipStore(clock);
    @Override ClipStore store() { return store; }

    @Test
    void stopsAtItsLimitUntilClipsExpire() {
        for (int i = 0; i < MemoryClipStore.MAX_CLIPS; i++) store.putIfFree(clip(String.format("%06d", i), 100, false), 0);
        assertThatThrownBy(() -> store.putIfFree(clip("999999", 100, false), 0)).isInstanceOf(ClipStore.UnavailableException.class);
        assertThat(store.putIfFree(clip("999999", 200, false), 100)).isTrue();
    }

    @Test
    void removesExpiredClipsFromMemory() {
        long now = clock.instant().getEpochSecond();
        store.putIfFree(clip("100005", now + 60, false), now);
        store.purgeExpired();
        assertThat(store.size()).isEqualTo(1);
        clock.advance(60);
        store.purgeExpired();
        assertThat(store.size()).isZero();
    }
}
