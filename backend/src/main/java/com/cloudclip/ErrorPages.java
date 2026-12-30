package com.cloudclip;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;

/** Handles every error the clip API did not answer itself: JSON under /api, the exported 404 page elsewhere. */
@Controller
class ErrorPages implements ErrorController {
    private final Resource notFoundPage;

    ErrorPages(ResourceLoader loader, @Value("${cloudclip.site}") String site) {
        this.notFoundPage = loader.getResource(site + "404.html");
    }

    @RequestMapping("/error")
    ResponseEntity<?> error(HttpServletRequest request) {
        var code = (Integer) request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE);
        var status = code == null ? HttpStatus.NOT_FOUND : HttpStatus.valueOf(code);
        var uri = (String) request.getAttribute(RequestDispatcher.ERROR_REQUEST_URI);
        var response = ResponseEntity.status(status).cacheControl(CacheControl.noStore());
        if (uri != null && uri.startsWith("/api/")) {
            return response.contentType(MediaType.APPLICATION_JSON).body(Map.of("error", status.getReasonPhrase()));
        }
        if (status == HttpStatus.NOT_FOUND && notFoundPage.exists()) {
            return response.contentType(MediaType.TEXT_HTML).body(notFoundPage);
        }
        return response.contentType(MediaType.TEXT_PLAIN).body(status.getReasonPhrase());
    }
}
