package com.cloudclip;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

/** The contract every store has to meet. */
abstract class ClipStoreContract {
    abstract ClipStore store();

    static Clip clip(String pin, long expiresAt, boolean burn) {
        return new Clip(pin, "cc1.data", 0, expiresAt, burn);
    }

    @Test
    void refusesALivePinButReusesAnExpiredOne() {
        var s = store();
        assertThat(s.putIfFree(clip("100001", 100, false), 0)).isTrue();
        assertThat(s.putIfFree(clip("100001", 200, false), 99)).isFalse();
        assertThat(s.putIfFree(clip("100001", 300, false), 100)).isTrue();
        assertThat(s.peek("100001", 250)).get().extracting(Clip::expiresAt).isEqualTo(300L);
    }

    @Test
    void neverReturnsAnExpiredClip() {
        var s = store();
        s.putIfFree(clip("100002", 100, false), 0);
        s.putIfFree(clip("100003", 100, true), 0);
        assertThat(s.peek("100002", 100)).isEmpty();
        assertThat(s.take("100002", 100)).isEmpty();
        assertThat(s.take("100003", 100)).isEmpty();
    }

    @Test
    void keepsAnOrdinaryClipAfterItIsTaken() {
        var s = store();
        var clip = clip("100004", 100, false);
        s.putIfFree(clip, 0);
        assertThat(s.take("100004", 1)).contains(clip);
        assertThat(s.take("100004", 2)).contains(clip);
        assertThat(s.take("999998", 2)).isEmpty();
    }

    @Test
    void givesABurnClipToExactlyOneOfManyReaders() throws Exception {
        var s = store();
        try (var pool = Executors.newFixedThreadPool(32)) {
            for (int round = 0; round < 20; round++) {
                String pin = String.format("2%05d", round);
                assertThat(s.putIfFree(clip(pin, 100, true), 0)).isTrue();
                var start = new CountDownLatch(1);
                var reads = IntStream.range(0, 32).mapToObj(i -> pool.submit((Callable<Boolean>) () -> {
                    start.await();
                    return s.take(pin, 1).isPresent();
                })).toList();
                start.countDown();
                int winners = 0;
                for (var r : reads) if (r.get()) winners++;
                assertThat(winners).isEqualTo(1);
            }
        }
    }
}
