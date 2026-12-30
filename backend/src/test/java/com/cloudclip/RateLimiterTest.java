package com.cloudclip;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Optional;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class RateLimiterTest {
    private final TestClock clock = new TestClock();
    private final RateLimiter limiter = new RateLimiter(20, clock);

    private boolean allowed(String key) {
        try {
            limiter.acquire(key);
            return true;
        } catch (ApiException e) {
            assertThat(e.status).isEqualTo(429);
            return false;
        }
    }

    @Test
    void parallelRequestsCannotExceedTheLimit() throws Exception {
        try (var pool = Executors.newFixedThreadPool(32)) {
            var start = new CountDownLatch(1);
            var results = IntStream.range(0, 500).mapToObj(i -> pool.submit((Callable<Boolean>) () -> {
                start.await();
                return allowed("a");
            })).toList();
            start.countDown();
            int count = 0;
            for (var r : results) if (r.get()) count++;
            assertThat(count).isEqualTo(20);
        }
        assertThat(allowed("b")).isTrue();
        clock.advance(60);
        assertThat(allowed("a")).isTrue();
    }

    @Test
    void countsMissesButNotHitsOrFailures() {
        for (int i = 0; i < 100; i++) {
            assertThat(limiter.countMisses("a", () -> Optional.of("hit"))).contains("hit");
            assertThatThrownBy(() -> limiter.countMisses("a", () -> { throw new IllegalStateException(); }))
                    .isInstanceOf(IllegalStateException.class);
        }
        for (int i = 0; i < 20; i++) assertThat(limiter.countMisses("a", Optional::empty)).isEmpty();
        assertThatThrownBy(() -> limiter.countMisses("a", () -> Optional.of("hit"))).isInstanceOf(ApiException.class);
    }

    @Test
    void countsAnIpv6NetworkAsOneClient() {
        assertThat(client("2001:db8:1:2::1")).isEqualTo(client("2001:db8:1:2:ffff::9")).isNotEqualTo(client("2001:db8:1:3::1"));
        assertThat(client("203.0.113.7")).isEqualTo("203.0.113.7");
    }

    private static String client(String address) {
        var request = new MockHttpServletRequest();
        request.setRemoteAddr(address);
        return ClientAddress.of(request);
    }
}
