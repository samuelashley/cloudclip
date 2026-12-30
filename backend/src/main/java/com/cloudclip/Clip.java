package com.cloudclip;

/** Times are epoch seconds. {@code content} is always ciphertext. */
public record Clip(String pin, String content, long createdAt, long expiresAt, boolean burnAfterRead) {
    boolean isLive(long now) {
        return expiresAt > now;
    }
}
