package com.cloudclip;

import java.time.Clock;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.util.Assert;
import org.springframework.scheduling.annotation.EnableScheduling;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;

@SpringBootApplication
@EnableScheduling
public class CloudClipApplication {
    public static void main(String[] args) {
        SpringApplication.run(CloudClipApplication.class, args);
    }

    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }

    @Bean
    @ConditionalOnProperty(name = "cloudclip.store", havingValue = "memory", matchIfMissing = true)
    ClipStore memoryStore(Clock clock) {
        return new MemoryClipStore(clock);
    }

    @Bean
    @ConditionalOnProperty(name = "cloudclip.store", havingValue = "dynamodb")
    ClipStore dynamoStore(@Value("${cloudclip.table}") String table) {
        Assert.hasText(table, "Set CLIPS_TABLE_NAME to use CLIP_STORE=dynamodb.");
        return new DynamoClipStore(DynamoDbClient.create(), table);
    }
}
