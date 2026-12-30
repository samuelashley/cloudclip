package com.cloudclip;

import java.util.Optional;

/** Every method throws {@link UnavailableException} when the store cannot do its job. */
public interface ClipStore {
    /** Stores the clip unless a live clip already has its PIN. Returns false on a collision. */
    boolean putIfFree(Clip clip, long now);

    /** Looks without consuming. */
    Optional<Clip> peek(String pin, long now);

    /** Reads the clip. A burn-after-read clip is deleted in the same atomic step, so only one caller gets it. */
    Optional<Clip> take(String pin, long now);

    /** The message is shown to the user. */
    class UnavailableException extends RuntimeException {
        UnavailableException(String message, Throwable cause) {
            super(message, cause);
        }
    }
}
