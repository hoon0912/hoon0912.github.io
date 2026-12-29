---
title: Kafka 프로듀서가 배치를 보내는 순간
description: linger.ms에서 시작해, 프로듀서가 배치를 언제 보내기로 하는지 노트 네 개로 따라갑니다.
date: 2026-12-29
lang: ko
example: true
notes:
  - kafka/linger-ms-default
  - kafka/batch-send-conditions
  - kafka/retry-backoff-wait
  - kafka/drain-same-broker
---

`linger.ms`는 배치가 덜 찼을 때 기다리는 시간입니다. [설정하지 않으면 5ms](/notes/kafka/linger-ms-default/)입니다. 하지만 실제로 보내는 순간은 이 값 하나로 정해지지 않습니다.

## 기다리지 않는 경우

프로듀서는 시간이 다 되지 않아도 배치를 보낼 수 있습니다. 버퍼 메모리를 기다리는 스레드가 있거나 flush, 종료, 트랜잭션 완료가 진행 중일 때입니다. [전송 조건을 정리한 노트](/notes/kafka/batch-send-conditions/)에서 코드를 볼 수 있습니다.

## 조건에 맞아도 미루는 경우

재시도 대기 중인 배치는 다른 조건에 맞아도 보내지 않습니다. 다만 [파티션 리더가 바뀌었다면](/notes/kafka/retry-backoff-wait/) 더 기다리지 않습니다.

## 함께 나가는 배치

보낼 브로커가 정해지면 [그 브로커의 다른 파티션 배치](/notes/kafka/drain-same-broker/)도 함께 나갈 수 있습니다. 이때는 `linger.ms`가 지났는지 다시 보지 않습니다.
