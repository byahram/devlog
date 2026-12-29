---
title: "[CS] 트랜잭션과 ACID"
date: 2026-08-26 00:00:00 +0900
categories: ["CS", "데이터베이스"]
tags: ["트랜잭션", "ACID", "SQL"]
toc: true
---

계좌 이체에서 출금만 반영되고 입금이 빠지면 개별 SQL이 실행되었어도 업무는 실패한 것이다. 트랜잭션은 함께 성공하거나 취소되어야 하는 연산들을 하나의 논리적 작업으로 묶는다.

## 1. ACID

**🔥 기술 면접 필수**: 네 성질이 보호하는 대상을 구분한다.

| 성질 | 의미 | 이체 예시 |
|---|---|---|
| 원자성 | 전체 반영 또는 전체 취소 | 출금과 입금을 함께 확정 |
| 일관성 | 정의한 제약과 규칙 유지 | 허용하지 않는 잔액 상태 방지 |
| 격리성 | 동시 작업 사이의 간섭 제어 | 중간 변경이 다른 거래에 미치는 영향 제어 |
| 지속성 | 확정한 변경의 보존 | 커밋한 거래를 장애 후에도 복구 |

원자성은 여러 SQL이 같은 순간에 실행된다는 뜻이 아니다. 지속성도 모든 데이터 페이지가 커밋 순간에 즉시 디스크에 쓰인다는 뜻은 아니다. DBMS는 복구 메커니즘을 통해 확정한 결과를 보존한다.

## 2. 커밋과 롤백

다음은 트랜잭션을 지원하는 테이블에서 출금과 입금을 묶는 MySQL 문법 예시다. 잔액 검증과 동시성 처리는 별도로 충족되었다고 가정한다.

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 5000 WHERE account_id = 1;
UPDATE accounts SET balance = balance + 5000 WHERE account_id = 2;
COMMIT;
```

중간 오류를 확인해 작업을 취소하려면 COMMIT 대신 ROLLBACK을 실행한다. 모든 종류의 SQL 오류가 자동으로 전체 트랜잭션을 취소하는 것은 아니므로 애플리케이션의 실패 처리도 필요하다.

**⭐ 중요**: 자동 커밋에서는 개별 문장이 독립적으로 확정될 수 있다. START TRANSACTION은 여러 문장을 명시적인 트랜잭션으로 묶는다.

## 3. SAVEPOINT

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance + 100 WHERE account_id = 1;
SAVEPOINT after_bonus;
UPDATE accounts SET balance = balance + 200 WHERE account_id = 2;
ROLLBACK TO SAVEPOINT after_bonus;
COMMIT;
```

이 흐름에서는 첫 변경은 남고 두 번째 변경은 취소된다. SAVEPOINT는 트랜잭션 안의 복귀 지점이며, 그 자체가 별도 커밋은 아니다.

## 4. 일관성과 격리성을 구별하기

일관성은 어떤 상태가 유효한지에 대한 규칙이다. 격리성은 동시에 실행되는 작업들이 서로를 어떻게 관찰하는지에 대한 성질이다. 트랜잭션으로 묶었다는 사실만으로 모든 업무 규칙과 모든 동시성 문제가 해결되지는 않는다.

**📌 참고**: 실제 격리 수준에 따라 관찰 가능한 현상이 달라진다. 여기서는 제공 자료의 ACID 개념과 트랜잭션 제어 구문을 중심으로 정리한다. TPS는 초당 처리한 트랜잭션 수를 나타내는 지표다.

## 기술 면접에서 알아둘 점

### 예상 질문

**Q. ROLLBACK TO SAVEPOINT와 ROLLBACK은 무엇이 다른가?**

답변에 포함해야 할 핵심 내용:
`트랜잭션 시작 → 중간 복귀 지점 → 이후 변경만 취소 / 전체 변경 취소 → 커밋 전 제어`

## 핵심 정리

- 트랜잭션은 업무적으로 함께 처리할 연산의 묶음이다.
- COMMIT은 확정, ROLLBACK은 미확정 변경 취소다.
- SAVEPOINT는 트랜잭션 내부의 부분 복귀 지점이다.

함께 보기: [동기화와 교착 상태]({% post_url cs/operating-system/2026-08-09-synchronization-deadlock %}) · [SQL: 테이블·데이터 조작부터 JOIN·서브쿼리·뷰까지]({% post_url cs/database/2026-08-27-sql-basics %}) · [CS 학습 지도]({% post_url cs/2026-05-01-cs %})
