---
title: 배치 전송 조건
question: 프로듀서는 꽉 차지 않은 배치를 언제 보낼까?
project: Kafka
version: "4.4.0"
date: 2026-12-29
tags: [producer, batching]
lang: ko
---

## 답

기다린 시간이 `linger.ms`에 도달하면 전송 대상이 된다. 같은 파티션에 배치가 둘 이상 쌓였거나, 버퍼 메모리를 기다리는 스레드가 있거나, flush, 종료, 트랜잭션 완료가 진행 중이면 더 일찍 대상이 된다. 재시도 대기 중이면 조건에 맞아도 제외된다.

## 근거

### 시간이 다 되지 않아도 메모리 대기, 종료, flush, 트랜잭션 완료 중 하나면 전송 대상이 된다

`sendable`은 여섯 조건 중 하나만 참이면 참이다. `expired`가 `linger.ms`만큼 기다렸다는 뜻이다. 이미 전송 대상인 브로커와 순서를 지키려고 잠시 막아 둔 파티션은 656행에서 먼저 빠진다.

```java src="https://github.com/apache/kafka/blob/1156b2752aaa28eafc0b4c4d387e63356793268d/clients/src/main/java/org/apache/kafka/clients/producer/internals/RecordAccumulator.java#L653-L665" {658,660-665}
    private long batchReady(boolean exhausted, TopicPartition part, Node leader,
                            long waitedTimeMs, boolean backingOff, int backoffAttempts,
                            boolean full, long nextReadyCheckDelayMs, Set<Node> readyNodes) {
        if (!readyNodes.contains(leader) && !isMuted(part)) {
            long timeToWaitMs = backingOff ? retryBackoff.backoff(backoffAttempts > 0 ? backoffAttempts - 1 : 0) : lingerMs;
            boolean expired = waitedTimeMs >= timeToWaitMs;
            boolean transactionCompleting = transactionManager != null && transactionManager.isCompleting();
            boolean sendable = full
                    || expired
                    || exhausted
                    || closed
                    || flushInProgress()
                    || transactionCompleting;
```

`exhausted`는 버퍼 메모리를 기다리는 스레드가 하나라도 있으면 참이다.

```java src="https://github.com/apache/kafka/blob/1156b2752aaa28eafc0b4c4d387e63356793268d/clients/src/main/java/org/apache/kafka/clients/producer/internals/RecordAccumulator.java#L713" {713}
        boolean exhausted = this.free.queued() > 0;
```

### 같은 파티션에 배치가 둘 이상이면 맨 앞 배치는 덜 찼어도 꽉 찬 것으로 본다

`full`은 배치가 찼는지와 함께 대기열의 길이도 본다.

```java src="https://github.com/apache/kafka/blob/1156b2752aaa28eafc0b4c4d387e63356793268d/clients/src/main/java/org/apache/kafka/clients/producer/internals/RecordAccumulator.java#L754-L760" {759}
                waitedTimeMs = batch.waitedTimeMs(nowMs);
                batch.maybeUpdateLeaderEpoch(leaderEpoch);
                backingOff = shouldBackoff(batch.hasLeaderChangedForTheOngoingRetry(), batch, waitedTimeMs);
                backoffAttempts = batch.attempts();
                dequeSize = deque.size();
                full = dequeSize > 1 || batch.isFull();
            }
```

### 재시도 대기 중인 배치는 조건에 맞아도 제외된다

`sendable`이 참이어도 `backingOff`가 참이면 브로커를 전송 대상에 넣지 않고, 남은 시간만 계산한다.

```java src="https://github.com/apache/kafka/blob/1156b2752aaa28eafc0b4c4d387e63356793268d/clients/src/main/java/org/apache/kafka/clients/producer/internals/RecordAccumulator.java#L666-L677" {666-667}
            if (sendable && !backingOff) {
                readyNodes.add(leader);
            } else {
                long timeLeftMs = Math.max(timeToWaitMs - waitedTimeMs, 0);
                // Note that this results in a conservative estimate since an un-sendable partition may have
                // a leader that will later be found to have sendable data. However, this is good enough
                // since we'll just wake up and then sleep again for the remaining time.
                nextReadyCheckDelayMs = Math.min(timeLeftMs, nextReadyCheckDelayMs);
            }
        }
        return nextReadyCheckDelayMs;
    }
```

## 아직 모르는 것

1. 버퍼 메모리를 기다리는 스레드가 있는지는 어떻게 셀까?
2. 재시도 대기 중인 배치는 언제 다시 전송 대상이 될까?
3. 한 파티션이 준비되면 같은 브로커의 다른 파티션도 함께 나갈까?
4. 전송 대상이 된 배치가 실제로 나가기까지 무엇을 더 거칠까?
