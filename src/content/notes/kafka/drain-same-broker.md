---
title: 같은 브로커의 배치 묶기
question: 한 파티션이 준비되면 같은 브로커의 다른 파티션 배치도 함께 나갈까?
project: Kafka
version: "4.4.0"
date: 2026-12-29
tags: [producer, batching]
lang: ko
example: true
---

## 답

함께 나갈 수 있다. 전송할 브로커가 정해지면 그 브로커의 파티션을 돌며 맨 앞 배치를 꺼내고, 이때 `linger.ms`가 지났는지는 다시 보지 않는다.

## 근거

### 배치를 꺼낼 때는 `linger.ms`가 지났는지 확인하지 않는다

재시도 대기와 요청 크기는 확인하지만, 이 구간에 `linger.ms`나 배치가 찼는지를 묻는 조건은 없다.

```java src="https://github.com/apache/kafka/blob/1156b2752aaa28eafc0b4c4d387e63356793268d/clients/src/main/java/org/apache/kafka/clients/producer/internals/RecordAccumulator.java#L909-L946" {927,934,937,946}
        do {
            PartitionInfo part = parts.get(drainIndex);

            TopicPartition tp = new TopicPartition(part.topic(), part.partition());
            updateDrainIndex(node.idString(), drainIndex);
            drainIndex = (drainIndex + 1) % parts.size();
            // Only proceed if the partition has no in-flight batches.
            if (isMuted(tp))
                continue;
            Deque<ProducerBatch> deque = getDeque(tp);
            if (deque == null)
                continue;

            OptionalInt leaderEpoch = metadataSnapshot.leaderEpochFor(tp);

            final ProducerBatch batch;
            synchronized (deque) {
                // invariant: !isMuted(tp,now) && deque != null
                ProducerBatch first = deque.peekFirst();
                if (first == null)
                    continue;

                // first != null
                // Only drain the batch if it is not during backoff period.
                first.maybeUpdateLeaderEpoch(leaderEpoch);
                if (shouldBackoff(first.hasLeaderChangedForTheOngoingRetry(), first, first.waitedTimeMs(now)))
                    continue;

                if (size + first.estimatedSizeInBytes() > maxSize && !ready.isEmpty()) {
                    // there is a rare case that a single batch size is larger than the request size due to
                    // compression; in this case we will still eventually send this batch in a single request
                    break;
                } else {
                    if (shouldStopDrainBatchesForPartition(first, tp))
                        break;
                }

                batch = deque.pollFirst();
```

## 아직 모르는 것

1. 매번 어느 파티션부터 꺼내기 시작할까?
