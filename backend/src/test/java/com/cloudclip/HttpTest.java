package com.cloudclip;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

/** Runs against a real Tomcat, which MockMvc skips: error pages, forwarded addresses and static files. */
class HttpTest {
    static HttpResponse<String> send(int port, String method, String path, String body, String... headers) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        if (headers.length > 0) request.headers(headers);
        return HttpClient.newHttpClient().send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    @Nested
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "cloudclip.site=classpath:/site/")
    class Site {
        @LocalServerPort int port;

        HttpResponse<String> get(String path) throws Exception {
            return send(port, "GET", path, null);
        }

        @Test
        void servesPagesWithRevalidation() throws Exception {
            for (String[] page : new String[][] {{"/", "home page"}, {"/open/", "open page"}, {"/open", "open page"}, {"/open/__next._tree.txt", "tree"}}) {
                var res = get(page[0]);
                assertThat(res.statusCode()).as(page[0]).isEqualTo(200);
                assertThat(res.body()).contains(page[1]);
                assertThat(res.headers().firstValue("Cache-Control")).as(page[0]).hasValue("no-cache");
            }
        }

        @Test
        void cachesHashedFilesForAYear() throws Exception {
            var res = get("/_next/static/chunks/a1b2.js");
            assertThat(res.statusCode()).isEqualTo(200);
            assertThat(res.headers().firstValue("Cache-Control").orElseThrow()).contains("max-age=31536000", "immutable");
        }

        @Test
        void answersUnknownPagesWithTheExported404() throws Exception {
            for (String path : new String[] {"/nope", "/nope/", "/nope.txt", "/_next/static/chunks/gone.js", "/error"}) {
                var res = get(path);
                assertThat(res.statusCode()).as(path).isEqualTo(404);
                assertThat(res.body()).contains("exported 404");
                assertThat(res.headers().firstValue("Content-Type").orElseThrow()).startsWith("text/html");
                assertThat(res.headers().firstValue("Cache-Control")).hasValue("no-store");
            }
        }

        @Test
        void doesNotServeFilesOutsideTheSite() throws Exception {
            for (String path : new String[] {"/../application.properties", "/%2e%2e/application.properties", "/..%2fapplication.properties", "/application.properties"}) {
                var res = get(path);
                assertThat(res.statusCode()).as(path).isBetween(400, 404);
                assertThat(res.body()).doesNotContain("cloudclip.store");
            }
        }

        @Test
        void answersApiErrorsWithJson() throws Exception {
            for (String[] c : new String[][] {{"GET", "/api/nope", "404"}, {"DELETE", "/api/clip/123456", "405"}}) {
                var res = send(port, c[0], c[1], null);
                assertThat(c[2]).as(c[1]).contains(String.valueOf(res.statusCode()));
                assertThat(res.body()).startsWith("{\"error\":");
            }
            var large = send(port, "POST", "/api/clip", "x".repeat(1_000_000));
            assertThat(large.statusCode()).isEqualTo(413);
            assertThat(large.body()).startsWith("{\"error\":");
        }

        @Test
        void sendsSecurityHeadersEverywhere() throws Exception {
            for (String path : new String[] {"/", "/nope", "/api/clip/12", "/_next/static/chunks/a1b2.js"}) {
                var headers = get(path).headers();
                assertThat(headers.firstValue("Content-Security-Policy").orElseThrow()).contains("connect-src 'self'", "frame-ancestors 'none'");
                assertThat(headers.firstValue("Referrer-Policy")).hasValue("no-referrer");
                assertThat(headers.firstValue("X-Content-Type-Options")).hasValue("nosniff");
            }
        }

        @Test
        void ignoresAForgedForwardedAddress() throws Exception {
            assertThat(guessesUntilBlocked(port, i -> "203.0.113." + i)).isEqualTo(20);
        }
    }

    @Nested
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
            properties = {"cloudclip.site=classpath:/site/", "server.tomcat.remoteip.internal-proxies=127.0.0.0/8, ::1/128"})
    class BehindATrustedProxy {
        @LocalServerPort int port;

        @Test
        void limitsEachForwardedAddressSeparately() throws Exception {
            // The proxy appends the real address last. Anything before it came from the client and can be forged.
            assertThat(guessesUntilBlocked(port, i -> "198.51.100." + i + ", 203.0.113.1")).isEqualTo(20);
            assertThat(send(port, "GET", "/api/clip/000000", null, "X-Forwarded-For", "203.0.113.2").statusCode()).isEqualTo(404);
        }
    }

    static int guessesUntilBlocked(int port, java.util.function.IntFunction<String> forwardedFor) throws Exception {
        // The limit uses fixed one-minute windows, so do not start right before one ends.
        long left = 60_000 - System.currentTimeMillis() % 60_000;
        if (left < 5_000) Thread.sleep(left + 50);
        for (int i = 0; i < 40; i++) {
            if (send(port, "GET", "/api/clip/000000", null, "X-Forwarded-For", forwardedFor.apply(i)).statusCode() == 429) return i;
        }
        return -1;
    }
}
