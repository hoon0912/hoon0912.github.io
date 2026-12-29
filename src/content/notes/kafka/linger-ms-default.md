---
title: linger.ms 기본값
question: linger.ms를 설정하지 않으면 프로듀서는 얼마나 기다릴까?
project: Kafka
version: "4.4.0"
date: 2026-12-29
tags: [producer, config]
lang: ko
next:
  1: kafka/batch-send-conditions
---

## 답

덜 찬 배치에 레코드를 더 모으려고 최대 5ms를 기다린다. 이 기본값은 Kafka 4.0부터 0에서 5로 바뀌었다.

## 근거

### `linger.ms`의 기본값은 5다

`define`의 세 번째 인자가 기본값이고, 단위는 밀리초다.

```java src="https://github.com/apache/kafka/blob/1156b2752aaa28eafc0b4c4d387e63356793268d/clients/src/main/java/org/apache/kafka/clients/producer/ProducerConfig.java#L445" {445}
                                .define(LINGER_MS_CONFIG, Type.LONG, 5, atLeast(0), Importance.MEDIUM, LINGER_MS_DOC)
```

### 5ms는 레코드를 모으는 시간의 상한이다

설정 설명은 이 값을 상한(upper bound)이라고 적는다. 그 전에 `batch.size`만큼 쌓이면 기다리지 않고 보낸다.

```java src="https://github.com/apache/kafka/blob/1156b2752aaa28eafc0b4c4d387e63356793268d/clients/src/main/java/org/apache/kafka/clients/producer/ProducerConfig.java#L159-L162" {159-160}
                                                + "of as analogous to Nagle's algorithm in TCP. This setting gives the upper bound on the delay for batching: once "
                                                + "we get <code>" + BATCH_SIZE_CONFIG + "</code> worth of records for a partition it will be sent immediately regardless of this "
                                                + "setting, however if we have fewer than this many bytes accumulated for this partition we will 'linger' for the "
                                                + "specified time waiting for more records to show up. This setting defaults to 5 (i.e. 5ms delay). Increasing <code>" + LINGER_MS_CONFIG + "=50</code>, "
```

### 기본값은 4.0부터 0에서 5로 바뀌었다

배치가 커져 얻는 효율 덕분에, 더 기다려도 지연 시간은 대체로 비슷하거나 줄어든다는 이유도 함께 적혀 있다.

```java src="https://github.com/apache/kafka/blob/1156b2752aaa28eafc0b4c4d387e63356793268d/clients/src/main/java/org/apache/kafka/clients/producer/ProducerConfig.java#L164-L165" {164}
                                                + "The default changed from 0 to 5 in Apache Kafka 4.0 as the efficiency gains from larger batches typically result in "
                                                + "similar or lower producer latency despite the increased linger.";
```

## 아직 모르는 것

1. 5ms가 지나기 전에 덜 찬 배치를 보내는 경우도 있을까?
