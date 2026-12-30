package com.cloudclip;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.head;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.scheduling.config.ScheduledTaskHolder;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@ExtendWith(OutputCaptureExtension.class)
@AutoConfigureMockMvc
class ClipApiTest {
    static final String CIPHER = "cc1." + "Ab3/".repeat(20);

    @TestConfiguration
    static class Config {
        @Bean @Primary TestClock testClock() { return new TestClock(); }
    }

    @Autowired MockMvc mvc;
    @Autowired TestClock clock;
    @Autowired ObjectMapper json;

    @BeforeEach
    void freshRateLimitWindow() {
        clock.advance(60);
    }

    String create(String extra) throws Exception {
        String res = mvc.perform(post("/api/clip").content("{\"content\":\"" + CIPHER + "\"" + extra + "}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String pin = json.readTree(res).get("pin").stringValue();
        assertThat(pin).matches("[0-9]{6}");
        return pin;
    }

    @Test
    void keepsAnOrdinaryClipAfterReading() throws Exception {
        String pin = create(",\"ttl_seconds\":3600");
        for (int i = 0; i < 2; i++) {
            mvc.perform(get("/api/clip/" + pin)).andExpect(status().isOk())
                    .andExpect(jsonPath("$.content").value(CIPHER))
                    .andExpect(jsonPath("$.burned").value(false))
                    .andExpect(jsonPath("$.remaining_seconds").value(3600));
        }
    }

    @Test
    void burnsOnFirstReadButNotOnPeekOrHead() throws Exception {
        String pin = create(",\"burn_after_read\":true");
        mvc.perform(get("/api/clip/" + pin + "?peek=1")).andExpect(status().isOk()).andExpect(jsonPath("$.content").value(""));
        mvc.perform(get("/api/clip/" + pin + "?peek=yes")).andExpect(status().isOk()).andExpect(jsonPath("$.burned").value(false));
        mvc.perform(head("/api/clip/" + pin)).andExpect(status().isOk());
        mvc.perform(get("/api/clip/" + pin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value(CIPHER)).andExpect(jsonPath("$.burned").value(true));
        mvc.perform(get("/api/clip/" + pin)).andExpect(status().isNotFound());
    }

    @Test
    void expiresOnTime() throws Exception {
        String pin = create("");
        clock.advance(599);
        mvc.perform(get("/api/clip/" + pin)).andExpect(status().isOk());
        clock.advance(1);
        mvc.perform(get("/api/clip/" + pin)).andExpect(status().isNotFound());
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "", "not json", "[]", "null", "{}", "{\"content\":\"\"}", "{\"content\":5}",
        "{\"content\":\"DB_PASSWORD=hunter2\"}", "{\"content\":\"cc1.short\"}",
        "{\"content\":\"@A\"}", "{\"content\":\"@\",\"ttl_seconds\":0}", "{\"content\":\"@\",\"ttl_seconds\":600.5}", "{\"content\":\"@\",\"ttl_seconds\":\"600\"}",
        "{\"content\":\"@\",\"burn_after_read\":\"true\"}", "{\"content\":\"@\",\"ttl_seconds\":86401}",
        "{\"content\":\"@\",\"ttl_seconds\":\"soon\"}", "{\"content\":\"@\",\"burn_after_read\":\"yes\"}"})
    void rejectsBadBodies(String body) throws Exception {
        mvc.perform(post("/api/clip").content(body.replace("@", CIPHER))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").isNotEmpty());
    }

    @Test
    void acceptsAFull256KbClipAndRefusesMore() throws Exception {
        // 256 KB + salt, iv and tag, then base64
        int bytes = 256 * 1024 + 44;
        String full = "cc1." + java.util.Base64.getEncoder().encodeToString(new byte[bytes]);
        assertThat(full.length()).isLessThanOrEqualTo(CreateClipRequest.MAX_CONTENT);
        mvc.perform(post("/api/clip").content("{\"content\":\"" + full + "\"}")).andExpect(status().isCreated());
        mvc.perform(post("/api/clip").content("{\"content\":\"cc1." + "A".repeat(CreateClipRequest.MAX_CONTENT) + "\"}"))
                .andExpect(status().isContentTooLarge());
        mvc.perform(post("/api/clip").content("x".repeat(1_000_000))).andExpect(status().isContentTooLarge());
    }

    @Test
    void acceptsAOneCharacterClip() throws Exception {
        String smallest = "cc1." + java.util.Base64.getEncoder().encodeToString(new byte[1 + 44]);
        mvc.perform(post("/api/clip").content("{\"content\":\"" + smallest + "\"}")).andExpect(status().isCreated());
    }

    @Test
    void rejectsMalformedPins() throws Exception {
        for (String pin : new String[] {"12345", "1234567", "abcdef", "١٢٣٤٥٦"}) {
            mvc.perform(get("/api/clip/{pin}", pin)).andExpect(status().isBadRequest());
        }
    }

    @Test
    void stopsPinGuessingThenRecovers() throws Exception {
        String pin = create(",\"burn_after_read\":true");
        String wrong = pin.equals("000000") ? "000001" : "000000";
        for (int i = 0; i < 20; i++) mvc.perform(get("/api/clip/" + wrong)).andExpect(status().isNotFound());
        mvc.perform(get("/api/clip/" + pin)).andExpect(status().isTooManyRequests());
        clock.advance(60);
        mvc.perform(get("/api/clip/" + pin)).andExpect(status().isOk());
    }

    @Test
    void neverLimitsPollingALiveClip() throws Exception {
        String pin = create(",\"burn_after_read\":true");
        for (int i = 0; i < 200; i++) mvc.perform(get("/api/clip/" + pin + "?peek=1")).andExpect(status().isOk());
    }

    @Test
    void neverLogsContent(CapturedOutput output) throws Exception {
        mvc.perform(get("/api/clip/" + create("")));
        mvc.perform(post("/api/clip").content("{\"content\":\"DB_PASSWORD=hunter2\"}"));
        mvc.perform(post("/api/clip").content("DB_PASSWORD=hunter2"));
        assertThat(output.getAll()).doesNotContain(CIPHER, "hunter2");
    }

    @Test
    void schedulesTheRemovalOfExpiredClips(@Autowired ScheduledTaskHolder tasks) {
        assertThat(tasks.getScheduledTasks()).anyMatch(t -> t.toString().contains("MemoryClipStore.purgeExpired"));
    }

    @Test
    void limitsCreates() throws Exception {
        for (int i = 0; i < 30; i++) create("");
        mvc.perform(post("/api/clip").content("{\"content\":\"" + CIPHER + "\"}")).andExpect(status().isTooManyRequests());
    }
}
