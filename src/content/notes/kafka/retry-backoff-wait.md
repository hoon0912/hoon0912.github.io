---
title: 재시도 대기 판단
question: 재시도하는 배치는 언제까지 전송을 미룰까?
project: Kafka
version: "4.4.0"
date: 2026-12-29
tags: [producer, retry]
lang: ko
example: true
---

## 답

배치가 기다린 시간이 재시도 대기 시간에 도달할 때까지 미룬다. 단, 파티션 리더가 바뀌었다면 기다리지 않는다.

## 근거

### 대기 시간이 남아 있어도 리더가 바뀌면 미루지 않는다

`shouldWaitMore`가 참이어도 `hasLeaderChanged`가 참이면 `shouldBackoff`는 거짓이 된다.

```java src="https://github.com/apache/kafka/blob/1156b2752aaa28eafc0b4c4d387e63356793268d/clients/src/main/java/org/apache/kafka/clients/producer/internals/RecordAccumulator.java#L844-L861" {845-846}
    private boolean shouldBackoff(boolean hasLeaderChanged, final ProducerBatch batch, final long waitedTimeMs) {
        boolean shouldWaitMore = batch.attempts() > 0 && waitedTimeMs < retryBackoff.backoff(batch.attempts() - 1);
        boolean shouldBackoff = !hasLeaderChanged && shouldWaitMore;
        if (log.isTraceEnabled()) {
            if (shouldBackoff) {
                log.trace(
                    "For {}, will backoff", batch);
            } else {
                log.trace(
                    "For {}, will not backoff, shouldWaitMore {}, hasLeaderChanged {}", batch,
                    shouldWaitMore, hasLeaderChanged);
            }
        } else if (log.isDebugEnabled() && hasLeaderChanged) {
            // Add less-verbose log at DEBUG.
            log.debug("For {}, leader has changed, hence skipping backoff.", batch);
        }
        return shouldBackoff;
    }
```

## 아직 모르는 것

1. 리더가 바뀐 사실은 어느 시점에 배치에 반영될까?
