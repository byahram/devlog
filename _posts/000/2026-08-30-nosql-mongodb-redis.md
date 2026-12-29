---
title: "[CS] NoSQL과 MongoDB·Redis"
date: 2026-08-30 00:00:00 +0900
categories: ["CS", "데이터베이스"]
tags: ["NoSQL", "MongoDB", "Redis"]
toc: true
---

NoSQL은 관계형 테이블 이외의 데이터 모델을 포함하는 넓은 분류다. 문서, 키-값, 그래프 등 접근하려는 데이터의 형태에 맞춰 저장과 조회를 구성한다.

## 1. 네 가지 데이터 모델

| 모델 | 표현 | 예 |
|---|---|---|
| 키-값 | 키로 값 조회 | Redis, Memcached |
| 도큐먼트 | 속성을 가진 문서 | MongoDB |
| 그래프 | 노드와 관계 | Neo4j |
| 컬럼 패밀리 | 행별로 묶인 열 집합 | Cassandra, HBase |

**🔥 기술 면접 필수**: NoSQL이라는 이름만으로 무제한 확장이나 무결성 포기를 뜻하지는 않는다. RDBMS도 분산 구성이 가능하고 NoSQL의 제약·트랜잭션 지원도 제품에 따라 다르다. 데이터 관계와 조회 단위가 선택의 출발점이다.

## 2. MongoDB의 도큐먼트

컬렉션은 문서들을 담고, 도큐먼트는 JSON과 유사한 형태로 다룬다. 저장 표현은 BSON이다. 문서별로 다른 필드를 가질 수 있지만 스키마 검증을 둘 수도 있다.

```javascript
db.members.insertOne({ name: 'Kim', age: 30 });
db.members.find({ age: { $gte: 20 } });
db.members.updateOne({ name: 'Kim' }, { $set: { status: 'active' } });
db.members.updateOne({ name: 'Kim' }, { $unset: { status: '' } });
db.members.deleteOne({ name: 'Kim' });
```

`$set`은 필드를 갱신하고 없으면 추가하며, `$unset`은 필드를 제거한다. 여러 문서에는 insertMany·updateMany·deleteMany를 사용할 수 있다. 비교 연산은 `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte` 등으로 표현한다.

**⭐ 중요**: `_id`는 문서 식별자다. 값을 지정하지 않을 때 일반적으로 생성되는 ObjectId에는 시간·난수·카운터 정보가 들어간다. 모든 문서의 `_id`가 반드시 자동 생성 ObjectId여야 하는 것은 아니다.

## 3. Redis의 인메모리 접근

Redis는 메모리에서 데이터를 다루는 저장소이며 캐시나 세션, 대기열 등의 용도로 활용할 수 있다. 네트워크 왕복과 명령 처리 비용은 존재하므로 지연 시간이 0인 것은 아니다. 메모리 저장 자체를 영속성 보장과 동일시하지 않는다.

```text
SET study:topic CS
GET study:topic
LPUSH study:queue computer
LPUSH study:queue this_was
RPUSH study:queue science
LRANGE study:queue 0 -1
LPOP study:queue
```

리스트 조회 결과는 `this_was, computer, science`이고 LPOP은 `this_was`를 꺼낸다. 어느 끝에서 넣고 빼는지에 따라 스택·큐처럼 활용할 수 있다.

## 4. SETNX가 보장하는 범위

SETNX는 키가 없을 때만 값을 저장한다. 성공하면 1, 이미 존재하면 0을 반환하므로 경쟁 중 하나만 기록하는 기본 연산으로 쓸 수 있다.

**📌 참고**: SETNX 한 번만으로 안전한 분산 락이 완성되지는 않는다. 소유자 식별, 만료, 자신의 락인지 확인한 해제 등을 함께 설계해야 한다. 여기서는 자료에서 다룬 조건부 저장의 의미까지만 다룬다. [Redis 분산 락 문서](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)

## 기술 면접에서 알아둘 점

### 예상 질문

**Q. NoSQL을 선택할 때 무엇을 먼저 확인해야 하는가?**

답변에 포함해야 할 핵심 내용:
`데이터 모델 → 조회·변경 단위 → 관계와 제약 → 일관성 요구 → 제품별 확장·트랜잭션 특성`

## 핵심 정리

- NoSQL은 하나의 동작 방식이 아니라 여러 데이터 모델의 분류다.
- MongoDB는 문서, Redis는 키와 다양한 자료형 중심으로 다룬다.
- 조건부 키 저장과 완성된 분산 락은 구분한다.

함께 보기: [관계형 데이터 모델과 키]({% post_url cs/database/2026-08-25-relational-model-keys %}) · [스택과 큐]({% post_url cs/data-structure/2026-08-14-stacks-queues %}) · [CS 학습 지도]({% post_url cs/2026-05-01-cs %})
