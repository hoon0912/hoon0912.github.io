---
title: 버퍼 메모리 대기 스레드
question: 프로듀서는 버퍼 메모리를 기다리는 스레드를 어떻게 셀까?
project: Kafka
version: "4.4.0"
date: 2026-12-29
tags: [producer, memory]
lang: ko
example: true
---

## 답

`BufferPool`이 관리하는 대기 목록의 길이를 센다.

## 근거

### 대기 스레드 수는 `waiters` 목록의 크기다

잠금을 잡은 상태에서 목록의 크기를 그대로 돌려준다.

```java src="https://github.com/apache/kafka/blob/1156b2752aaa28eafc0b4c4d387e63356793268d/clients/src/main/java/org/apache/kafka/clients/producer/internals/BufferPool.java#L532-L542" {538}
    /**
     * The number of threads blocked waiting on memory
     */
    public int queued() {
        lock.lock();
        try {
            return this.waiters.size();
        } finally {
            lock.unlock();
        }
    }
```

## 아직 모르는 것

1. 대기 스레드가 여러 개일 때 메모리는 어떤 순서로 나눠 줄까?
