package com.cloudclip;

import java.io.IOException;
import java.io.InputStream;
import java.util.regex.Pattern;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.PropertyNamingStrategies.SnakeCaseStrategy;
import tools.jackson.databind.annotation.JsonNaming;

/** The body of POST /api/clip. {@link #read} only returns valid ones. */
@JsonNaming(SnakeCaseStrategy.class)
record CreateClipRequest(String content, Integer ttlSeconds, Boolean burnAfterRead) {
    /** 256 KB of text once encrypted and base64 encoded. DynamoDB items stop at 400 KB. */
    static final int MAX_CONTENT = 350_000;
    private static final int MAX_BODY = MAX_CONTENT + 2_000;
    private static final int MAX_TTL = 86_400;
    /** What the frontend's encrypt() produces. Refusing anything else keeps plaintext out of storage. */
    private static final Pattern ENCRYPTED = Pattern.compile("cc1\\.[A-Za-z0-9+/]{60,}={0,2}");

    CreateClipRequest {
        if (ttlSeconds == null) ttlSeconds = 600;
        if (burnAfterRead == null) burnAfterRead = false;
    }

    static CreateClipRequest read(InputStream in, ObjectMapper json) throws IOException {
        byte[] raw = in.readNBytes(MAX_BODY + 1);
        if (raw.length > MAX_BODY) throw tooLarge();
        CreateClipRequest request;
        try {
            request = json.readValue(raw, CreateClipRequest.class);
        } catch (JacksonException e) {
            throw new ApiException(400, "Invalid request body.");
        }
        if (request == null) throw new ApiException(400, "Invalid request body.");
        request.validate();
        return request;
    }

    private void validate() {
        if (content == null) throw new ApiException(400, "Field 'content' is required.");
        if (content.length() > MAX_CONTENT) throw tooLarge();
        // The prefix is 4 characters and base64 comes in groups of 4, so the total is a multiple of 4 too.
        if (content.length() % 4 != 0 || !ENCRYPTED.matcher(content).matches()) {
            throw new ApiException(400, "Content must be encrypted by the CloudClip client.");
        }
        if (ttlSeconds < 1 || ttlSeconds > MAX_TTL) {
            throw new ApiException(400, "Field 'ttl_seconds' must be between 1 and " + MAX_TTL + ".");
        }
    }

    private static ApiException tooLarge() {
        return new ApiException(413, "Clip is larger than 256 KB.");
    }
}
