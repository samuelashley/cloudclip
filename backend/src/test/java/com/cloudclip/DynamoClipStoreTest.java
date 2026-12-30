package com.cloudclip;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import software.amazon.dynamodb.services.local.embedded.DynamoDBEmbedded;
import software.amazon.dynamodb.services.local.shared.access.AmazonDynamoDBLocal;
import java.util.Map;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.AttributeValue;
import software.amazon.awssdk.services.dynamodb.model.BillingMode;
import software.amazon.awssdk.services.dynamodb.model.KeyType;
import software.amazon.awssdk.services.dynamodb.model.ScalarAttributeType;

/** Runs the store contract against DynamoDB Local, inside this process and in memory. */
class DynamoClipStoreTest extends ClipStoreContract {
    static AmazonDynamoDBLocal local;
    static DynamoDbClient db;

    @BeforeAll
    static void createTable() {
        local = DynamoDBEmbedded.create(null, true);
        db = local.dynamoDbClient();
        db.createTable(r -> r.tableName("clips").billingMode(BillingMode.PAY_PER_REQUEST)
                .attributeDefinitions(a -> a.attributeName("pin").attributeType(ScalarAttributeType.S))
                .keySchema(k -> k.attributeName("pin").keyType(KeyType.HASH)));
    }

    @AfterAll
    static void stop() {
        local.shutdown();
    }

    @Override
    ClipStore store() {
        return new DynamoClipStore(db, "clips");
    }

    @Test
    void storesTheLargestClipAndReadsBackEveryField() {
        var clip = new Clip("300001", "x".repeat(CreateClipRequest.MAX_CONTENT), 5, 100, true);
        assertThat(store().putIfFree(clip, 5)).isTrue();
        assertThat(store().take("300001", 6)).contains(clip);
        assertThat(store().peek("300001", 6)).isEmpty();
    }

    @Test
    void ignoresAttributesItDoesNotKnow() {
        db.putItem(r -> r.tableName("clips").item(Map.of(
                "pin", AttributeValue.fromS("300002"), "content", AttributeValue.fromS("old"),
                "language", AttributeValue.fromS("python"), "created_at", AttributeValue.fromN("5"),
                "expires_at", AttributeValue.fromN("100"), "ttl_seconds", AttributeValue.fromN("95"),
                "burn_after_read", AttributeValue.fromBool(false), "size_bytes", AttributeValue.fromN("3"))));
        assertThat(store().take("300002", 6)).contains(new Clip("300002", "old", 5, 100, false));
    }

    @Test
    void reportsAwsFailuresAsUnavailable() {
        var broken = new DynamoClipStore(db, "no-such-table");
        assertThatThrownBy(() -> broken.putIfFree(clip("300003", 100, true), 0)).isInstanceOf(ClipStore.UnavailableException.class);
        assertThatThrownBy(() -> broken.peek("300003", 0)).isInstanceOf(ClipStore.UnavailableException.class);
        assertThatThrownBy(() -> broken.take("300003", 0)).isInstanceOf(ClipStore.UnavailableException.class);
    }
}
