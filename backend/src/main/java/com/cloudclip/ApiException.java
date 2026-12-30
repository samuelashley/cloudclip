package com.cloudclip;

/** Ends a request with this status and message. The message is shown to the user. */
class ApiException extends RuntimeException {
    final int status;

    ApiException(int status, String message) {
        super(message);
        this.status = status;
    }
}
