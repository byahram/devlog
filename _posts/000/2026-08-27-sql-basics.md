---
title: "[CS] SQL: 테이블·데이터 조작부터 JOIN·서브쿼리·뷰까지"
date: 2026-08-27 00:00:00 +0900
categories: ["CS", "데이터베이스"]
tags: ["SQL", "DDL", "DML", "조인", "서브쿼리", "뷰"]
toc: true
---

SQL은 테이블을 정의하고 데이터를 넣는 데서 출발해, 여러 테이블의 데이터를 결합하고 조회를 재사용하는 데까지 이어진다. 회원과 게시글 테이블을 예로 DDL·DML, JOIN, 서브쿼리, 뷰를 함께 정리한다.

## 1. DDL·DML·TCL

| 분류 | 대상 | 대표 명령 |
|---|---|---|
| DDL | 테이블 등 객체 구조 | CREATE, ALTER, DROP, TRUNCATE |
| DML | 행 조회·삽입·수정·삭제 | SELECT, INSERT, UPDATE, DELETE |
| TCL | 트랜잭션 제어 | COMMIT, ROLLBACK, SAVEPOINT |

SELECT를 DQL로 별도 분류하기도 한다. 여기서는 자료의 DML 분류를 따른다.

## 2. 테이블 만들기

다음 예시는 MySQL 문법이다.

```sql
CREATE TABLE users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL,
    email VARCHAR(255) UNIQUE
);

CREATE TABLE posts (
    post_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);
```

기본키는 중복과 NULL을 허용하지 않는다. 외래키는 게시글이 참조하는 회원이 존재하도록 연결한다. AUTO_INCREMENT는 식별자 생성을 돕지만 삭제·실패 등을 거쳐도 빈 번호 없이 연속된 순서를 보장하는 기능은 아니다.

## 3. 행 추가·조회·수정·삭제

**⭐ 중요**: 조건이 선택하는 행의 범위를 함께 읽는다.

```sql
INSERT INTO users (username, email)
VALUES ('Kim', 'kim@example.com');

SELECT user_id, username FROM users WHERE username = 'Kim';

UPDATE users
SET email = 'updated@example.com'
WHERE user_id = 1;

DELETE FROM posts WHERE post_id = 1;
```

UPDATE와 DELETE에서 WHERE를 생략하면 대상 테이블의 모든 행이 범위에 들어간다. 다만 제약 조건이나 권한 등에 의해 실행이 실패할 수도 있다.

## 4. 구조 변경과 비우기

```sql
ALTER TABLE users ADD COLUMN age INT;
```

| 명령 | 행 | 테이블 구조 |
|---|---|---|
| DELETE FROM posts WHERE ... | 조건에 맞는 행 삭제 | 유지 |
| TRUNCATE TABLE posts | 전체 행 비우기 | 유지 |
| DROP TABLE posts | 테이블 삭제와 함께 제거 | 제거 |

**🔥 기술 면접 필수**: DROP과 TRUNCATE는 구조를 남기는지가 다르다. 롤백 가능 여부와 암묵적 커밋은 DBMS와 명령에 따라 달라지므로 모든 SQL을 같은 방식으로 되돌릴 수 있다고 가정하지 않는다.

**📌 참고**: 생성·변경된 테이블을 확인하고 조건부 SELECT로 수정 대상을 먼저 이해하는 습관이 중요하다. 트랜잭션 제어는 [트랜잭션과 ACID]({% post_url cs/database/2026-08-26-transactions-acid %})에서 다룬다.

테이블과 행을 만들었다면 여러 테이블의 관계를 이용해 데이터를 조회할 수 있다. 조인은 행을 결합하고, 서브쿼리는 다른 질의의 결과를 사용하며, 뷰는 조회에 이름을 붙인다.

## 5. 조인 결과로 비교하기

회원은 A·B, 게시글은 A가 작성한 글 두 개가 있다고 가정한다.

| users.user_id | username |
|---|---|
| 1 | A |
| 2 | B |

| posts.post_id | user_id | title |
|---|---|---|
| 10 | 1 | CPU |
| 11 | 1 | 캐시 |

```sql
SELECT u.username, p.title
FROM users AS u
LEFT JOIN posts AS p ON p.user_id = u.user_id;
```

| username | title |
|---|---|
| A | CPU |
| A | 캐시 |
| B | NULL |

**🔥 기술 면접 필수**: 한 회원에 글이 여러 개면 결과 행도 여러 개가 된다. 조인을 단순한 집합 교집합 그림으로만 이해하면 이 중복을 놓치기 쉽다.

## 6. 어떤 행을 남기는가

| 조인 | 결과에 포함하는 행 |
|---|---|
| INNER | 조건에 맞는 조합 |
| LEFT | 왼쪽의 모든 행과 일치하는 오른쪽 행 |
| RIGHT | 오른쪽의 모든 행과 일치하는 왼쪽 행 |
| FULL OUTER | 양쪽의 일치·불일치 행 모두 |

외부 조인에서 짝이 없는 쪽의 열은 NULL로 채워진다. MySQL에서 FULL OUTER JOIN이 필요한 경우에는 지원 구문 범위를 확인하고 양쪽 외부 조인을 조합하는 방식을 사용한다. UNION은 중복을 제거하므로 원하는 행의 중복 의미도 함께 판단해야 한다.

## 7. 서브쿼리

```sql
SELECT u.username,
       (SELECT COUNT(*) FROM posts AS p
        WHERE p.user_id = u.user_id) AS post_count
FROM users AS u;
```

결과는 A가 2, B가 0이다. 안쪽 쿼리가 바깥쪽 회원을 참조하는 상관 서브쿼리다. 서브쿼리는 조건절이나 값이 필요한 위치 등에 사용할 수 있다.

**⭐ 중요**: SQL 문장을 읽는 논리적 구조와 엔진의 물리 실행 순서는 다를 수 있다. 안쪽 쿼리가 언제나 먼저 한 번 실행된다거나 조인이 언제나 더 빠르다고 단정하지 않는다.

## 8. 뷰

```sql
CREATE VIEW public_users AS
SELECT user_id, username FROM users;
```

뷰는 조회 정의를 이름으로 재사용하게 한다. 복잡한 SQL을 단순화하고 필요한 열만 노출하는 데 유용하며, 권한 설정과 함께 사용해야 한다.

일반 뷰가 조회 결과를 별도 저장하거나 자동으로 성능을 높여 주는 것은 아니다. 또한 뷰가 전부 읽기 전용인 것도 아니다. MySQL은 조건을 충족하는 뷰의 갱신을 허용한다. [갱신 가능한 뷰](https://dev.mysql.com/doc/refman/8.4/en/view-updatability.html)

**📌 참고**: DROP VIEW는 뷰 정의를 삭제하며 기반 테이블 자체를 지우는 명령은 아니다.

## 기술 면접에서 알아둘 점

### 예상 질문

**Q. DROP·TRUNCATE·DELETE를 어떻게 구별하는가?**

답변에 포함해야 할 핵심 내용:
`객체 제거 → DROP / 구조 유지·전체 비우기 → TRUNCATE / 조건부 행 삭제 → DELETE`

**Q. LEFT JOIN과 INNER JOIN의 결과 차이는 무엇인가?**

답변에 포함해야 할 핵심 내용:
`ON 조건으로 조합 → INNER는 일치만 → LEFT는 왼쪽 불일치도 보존 → 오른쪽 열 NULL`

**Q. 서브쿼리와 뷰는 무엇이 다른가?**

답변에 포함해야 할 핵심 내용:
`질의 안에 포함한 질의 → 서브쿼리 / 조회 정의에 이름 부여 → 뷰 → 재사용과 노출 범위 관리`

## 핵심 정리

- DDL은 구조, DML은 행, TCL은 트랜잭션을 다룬다.
- JOIN은 조건에 맞는 행을 결합하며 외부 조인은 불일치 행도 남긴다.
- 서브쿼리는 질의 안에서 결과를 활용하고 뷰는 조회 정의를 재사용한다.
- 실제 실행 순서와 뷰 갱신 가능 여부는 실행 계획·정의·DBMS에 따라 확인한다.

함께 보기: [관계형 데이터 모델과 키]({% post_url cs/database/2026-08-25-relational-model-keys %}) · [트랜잭션과 ACID]({% post_url cs/database/2026-08-26-transactions-acid %}) · [B+ 트리와 데이터베이스 인덱스]({% post_url cs/database/2026-08-28-bplus-tree-indexes %}) · [CS 학습 지도]({% post_url cs/2026-05-01-cs %})
