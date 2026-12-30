package com.cloudclip;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.util.Optional;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import tools.jackson.databind.ObjectMapper;

class StorageFailureTest {
    static final String BODY = "{\"content\":\"" + ClipApiTest.CIPHER + "\"}";

    static ClipStore.UnavailableException down() {
        return new ClipStore.UnavailableException("down", null);
    }

    static MockMvc server(Supplier<Boolean> put) {
        ClipStore store = new ClipStore() {
            @Override public boolean putIfFree(Clip clip, long now) { return put.get(); }
            @Override public Optional<Clip> peek(String pin, long now) { throw down(); }
            @Override public Optional<Clip> take(String pin, long now) { throw down(); }
        };
        return MockMvcBuilders.standaloneSetup(new ClipController(new ClipService(store, Clock.systemUTC()), new ObjectMapper(), Clock.systemUTC(), 3, 30)).build();
    }

    @Test
    void answers503WhenStorageIsDownWithoutCountingItAsAGuess() throws Exception {
        var mvc = server(() -> { throw down(); });
        mvc.perform(post("/api/clip").content(BODY)).andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.error").isNotEmpty());
        for (int i = 0; i < 10; i++) mvc.perform(get("/api/clip/123456")).andExpect(status().isServiceUnavailable());
    }

    @Test
    void answers503WhenFullOrOutOfPins() throws Exception {
        server(() -> { throw new ClipStore.UnavailableException("CloudClip is full.", null); }).perform(post("/api/clip").content(BODY))
                .andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.error").isNotEmpty());
        server(() -> false).perform(post("/api/clip").content(BODY))
                .andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.error").isNotEmpty());
    }
}
