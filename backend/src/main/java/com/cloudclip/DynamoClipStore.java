package com.cloudclip;

import java.util.Map;
import java.util.Optional;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.AttributeValue;
import software.amazon.awssdk.services.dynamodb.model.ConditionalCheckFailedException;
import software.amazon.awssdk.services.dynamodb.model.ReturnValue;
import software.amazon.awssdk.services.dynamodb.model.ReturnValuesOnConditionCheckFailure;

/** The table has partition key {@code pin} and TTL on {@code expires_at}. */
class DynamoClipStore implements ClipStore {
    private final DynamoDbClient db;
    private final String table;

    DynamoClipStore(DynamoDbClient db, String table) {
        this.db = db;
        this.table = table;
    }

    @Override
    public boolean putIfFree(Clip c, long now) {
        try {
            db.putItem(r -> r.tableName(table)
                    .item(Map.of(
                            "pin", AttributeValue.fromS(c.pin()),
                            "content", AttributeValue.fromS(c.content()),
                            "created_at", number(c.createdAt()),
                            "expires_at", number(c.expiresAt()),
                            "burn_after_read", AttributeValue.fromBool(c.burnAfterRead())))
                    .conditionExpression("attribute_not_exists(pin) OR expires_at <= :now")
                    .expressionAttributeValues(Map.of(":now", number(now))));
            return true;
        } catch (ConditionalCheckFailedException collision) {
            return false;
        } catch (SdkException e) {
            throw unavailable(e);
        }
    }

    @Override
    public Optional<Clip> peek(String pin, long now) {
        try {
            var response = db.getItem(r -> r.tableName(table).key(key(pin)).consistentRead(true));
            return response.hasItem() ? live(response.item(), now) : Optional.empty();
        } catch (SdkException e) {
            throw unavailable(e);
        }
    }

    /**
     * One conditional delete covers every case. It succeeds for a live burn-after-read clip, so exactly one
     * reader gets it. Otherwise nothing is deleted, and the refusal carries whatever clip is there.
     * DynamoDB bills a refused delete as a write, so opening a clip that allows many reads costs more than a get.
     */
    @Override
    public Optional<Clip> take(String pin, long now) {
        try {
            var deleted = db.deleteItem(r -> r.tableName(table)
                    .key(key(pin))
                    .conditionExpression("burn_after_read = :yes AND expires_at > :now")
                    .expressionAttributeValues(Map.of(":yes", AttributeValue.fromBool(true), ":now", number(now)))
                    .returnValues(ReturnValue.ALL_OLD)
                    .returnValuesOnConditionCheckFailure(ReturnValuesOnConditionCheckFailure.ALL_OLD));
            return Optional.of(read(deleted.attributes()));
        } catch (ConditionalCheckFailedException kept) {
            return kept.hasItem() ? live(kept.item(), now) : Optional.empty();
        } catch (SdkException e) {
            throw unavailable(e);
        }
    }

    /** DynamoDB can take days to remove expired items, so check the time here too. */
    private static Optional<Clip> live(Map<String, AttributeValue> item, long now) {
        return Optional.of(read(item)).filter(c -> c.isLive(now));
    }

    private static UnavailableException unavailable(SdkException cause) {
        return new UnavailableException("Storage is unavailable. Try again.", cause);
    }

    private static Map<String, AttributeValue> key(String pin) {
        return Map.of("pin", AttributeValue.fromS(pin));
    }

    private static AttributeValue number(long n) {
        return AttributeValue.fromN(Long.toString(n));
    }

    private static Clip read(Map<String, AttributeValue> i) {
        return new Clip(
                i.get("pin").s(),
                i.get("content").s(),
                Long.parseLong(i.get("created_at").n()),
                Long.parseLong(i.get("expires_at").n()),
                Boolean.TRUE.equals(i.get("burn_after_read").bool()));
    }
}
