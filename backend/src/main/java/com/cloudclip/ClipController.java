package com.cloudclip;

import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.time.Clock;
import java.util.Map;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.PropertyNamingStrategies.SnakeCaseStrategy;
import tools.jackson.databind.annotation.JsonNaming;

@RestController
@RequestMapping("/api/clip")
class ClipController {
    @JsonNaming(SnakeCaseStrategy.class)
    record Created(boolean success, String pin, long expiresAt, int ttlSeconds, boolean burnAfterRead, int sizeBytes) {}

    @JsonNaming(SnakeCaseStrategy.class)
    record Found(boolean success, String pin, String content, long createdAt, long expiresAt, long remainingSeconds,
            boolean burnAfterRead, boolean burned, int sizeBytes) {}

    private static final Pattern PIN = Pattern.compile("[0-9]{6}");
    private static final Logger log = LoggerFactory.getLogger(ClipController.class);

    private final ClipService clips;
    private final ObjectMapper json;
    private final RateLimiter misses;
    private final RateLimiter creates;

    ClipController(ClipService clips, ObjectMapper json, Clock clock,
            @Value("${cloudclip.limits.misses}") int missLimit,
            @Value("${cloudclip.limits.creates}") int createLimit) {
        this.clips = clips;
        this.json = json;
        this.misses = new RateLimiter(missLimit, clock);
        this.creates = new RateLimiter(createLimit, clock);
    }

    @PostMapping
    ResponseEntity<Created> create(HttpServletRequest request) throws IOException {
        creates.acquire(ClientAddress.of(request));
        var wanted = CreateClipRequest.read(request.getInputStream(), json);
        var clip = clips.create(wanted);
        return respond(201, new Created(true, clip.pin(), clip.expiresAt(), wanted.ttlSeconds(),
                clip.burnAfterRead(), clip.content().length()));
    }

    /** Spring also sends HEAD requests here. They must never consume a clip, so they count as a peek. */
    @GetMapping("/{pin}")
    ResponseEntity<Found> get(@PathVariable String pin, @RequestParam(required = false) String peek, HttpServletRequest request) {
        if (!PIN.matcher(pin).matches()) throw new ApiException(400, "PIN must be 6 digits.");
        // Any other value of peek counts as a peek, because the mistake in that direction loses nothing.
        boolean peeking = request.getMethod().equals("HEAD")
                || (peek != null && !peek.equals("0") && !peek.equals("false"));

        // Only misses count, so a sender can poll a live clip freely.
        var clip = misses.countMisses(ClientAddress.of(request), () -> peeking ? clips.peek(pin) : clips.take(pin))
                .orElseThrow(() -> new ApiException(404, "Clip not found or expired."));
        return respond(200, new Found(true, clip.pin(), peeking ? "" : clip.content(), clip.createdAt(), clip.expiresAt(),
                clips.secondsLeft(clip), clip.burnAfterRead(), clip.burnAfterRead() && !peeking, clip.content().length()));
    }

    @ExceptionHandler
    ResponseEntity<Map<String, String>> refused(ApiException e) {
        return respond(e.status, Map.of("error", e.getMessage()));
    }

    @ExceptionHandler
    ResponseEntity<Map<String, String>> storageUnavailable(ClipStore.UnavailableException e) {
        log.error("Storage request failed", e);
        return respond(503, Map.of("error", e.getMessage()));
    }

    private static <T> ResponseEntity<T> respond(int status, T body) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).body(body);
    }
}
