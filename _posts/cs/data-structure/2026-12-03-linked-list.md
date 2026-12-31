---
title: "[자료구조] 연결 리스트(Linked List)"
date: 2026-12-03
categories: [CS, 자료구조]
tags: [자료구조, Linked List, Python]
---

## 1. 기본 개념

- 노드(Node)가 서로 연결된 선형 자료구조
- 각 노드는 데이터(Data)와 다음 노드의 참조(Next)로 구성
- Head: 첫 번째 노드를 가리키는 참조
- 배열과 달리 요소 이동 없이 노드 간 참조 변경으로 삽입 및 삭제 가능

### 연결 리스트의 종류

#### 단일 연결 리스트 (Singly Linked List)

- 다음 노드를 가리키는 Next 포인터
- 단방향 탐색
- 마지막 노드의 Next는 NULL

```text
Head → [A | next] → [B | next] → [C | NULL]
```

```c
struct node {
    int data;
    struct node *next;
};

/* Initialize nodes */
struct node *head;
struct node *one = NULL;
struct node *two = NULL;
struct node *three = NULL;

/* Allocate memory */
one = malloc(sizeof(struct node));
two = malloc(sizeof(struct node));
three = malloc(sizeof(struct node));

/* Assign data values */
one->data = 1;
two->data = 2;
three->data = 3;

/* Connect nodes */
one->next = two;
two->next = three;
three->next = NULL;

/* Save address of first node in head */
head = one;
```

#### 이중 연결 리스트 (Doubly Linked List)

- 이전 노드를 가리키는 Prev 포인터 추가
- 양방향 탐색
- Prev 포인터 저장을 위한 추가 메모리 필요

```text
         Head
           ↓
NULL ← [A] ⇄ [B] ⇄ [C] → NULL
```

```c
struct node {
    int data;
    struct node *next;
    struct node *prev;
};

/* Initialize nodes */
struct node *head;
struct node *one = NULL;
struct node *two = NULL;
struct node *three = NULL;

/* Allocate memory */
one = malloc(sizeof(struct node));
two = malloc(sizeof(struct node));
three = malloc(sizeof(struct node));

/* Assign data values */
one->data = 1;
two->data = 2;
three->data = 3;

/* Connect nodes */
one->next = two;
one->prev = NULL;

two->next = three;
two->prev = one;

three->next = NULL;
three->prev = two;

/* Save address of first node in head */
head = one;
```

#### 순환 연결 리스트 (Circular Linked List)

- 마지막 노드가 첫 번째 노드를 가리키는 구조
- 단일 및 이중 연결 리스트 형태로 구현 가능

**단일 순환 연결 리스트**

```text
Head → [A] → [B] → [C]
        ↑           │
        └───────────┘
```

```c
/* Initialize nodes */
struct node *head;
struct node *one = NULL;
struct node *two = NULL;
struct node *three = NULL;

/* Allocate memory */
one = malloc(sizeof(struct node));
two = malloc(sizeof(struct node));
three = malloc(sizeof(struct node));

/* Assign data values */
one->data = 1;
two->data = 2;
three->data = 3;

/* Connect nodes */
one->next = two;
two->next = three;
three->next = one;

/* Save address of first node in head */
head = one;
```

**이중 순환 연결 리스트**

```text
Head → [A] ⇄ [B] ⇄ [C]
        ↑           │
        └───────────┘  next
        │           ↑
        └───────────┘  prev
```

- 마지막 노드의 Next는 첫 번째 노드를 가리킴
- 첫 번째 노드의 Prev는 마지막 노드를 가리킴

### 종류별 비교

| 구분 | 포인터 | 탐색 방향 | 마지막 노드의 Next |
| --- | --- | --- | --- |
| Singly | Next | 단방향 | NULL |
| Doubly | Prev, Next | 양방향 | NULL |
| Circular | Next 또는 Prev, Next | 단방향 또는 양방향 | 첫 번째 노드 |

## 2. 주요 연산

| 연산 | 설명 | 시간 복잡도 |
| --- | --- | --- |
| Traversal | 전체 노드 순회 | O(n) |
| Insertion | 새로운 노드 삽입 | O(1) |
| Deletion | 기존 노드 삭제 | O(1) |
| Search | 특정 데이터 검색 | O(n) |
| Sort | 데이터 정렬 | 정렬 방식에 따라 다름 |

- 삽입 및 삭제는 필요한 노드의 참조를 확보한 상태에서 O(1)
- 삽입 및 삭제 위치를 탐색하는 경우 O(n)
- 공간 복잡도: O(n)

## 3. 동작 과정

단일 연결 리스트 기준.

C 코드는 노드의 연결 및 참조 변경을 설명하기 위한 예제로, 메모리 해제 및 일부 예외 처리는 생략.

### 3.1 순회 (Traversal)

- Head부터 순차적으로 노드 방문
- Next를 따라 다음 노드로 이동
- NULL에 도달하면 종료

```text
Head → [1] → [2] → [3] → NULL

Step 1: temp → [1]
Step 2: temp → [2]
Step 3: temp → [3]
Step 4: temp → NULL

Output: 1 → 2 → 3
```

```c
struct node *temp = head;
printf("\n\nList elements are - \n");
while(temp != NULL) {
  printf("%d --->",temp->data);
  temp = temp->next;
}
```

### 3.2 삽입 (Insertion)

#### Beginning

- 새 노드의 Next를 기존 Head로 설정
- Head를 새 노드로 변경

```text
Before:
Head → [1] → [2] → [3] → NULL

New Node:
[4]

After:
Head → [4] → [1] → [2] → [3] → NULL
        ↑
       New
```

```c
struct node *newNode;
newNode = malloc(sizeof(struct node));
newNode->data = 4;
newNode->next = head;
head = newNode;
```

#### End

- 새로운 노드 생성
- 새 노드의 Next를 NULL로 설정
- 마지막 노드까지 이동
- 마지막 노드의 Next를 새 노드로 변경

```text
Before:
Head → [1] → [2] → [3] → NULL

New Node:
[4]

After:
Head → [1] → [2] → [3] → [4] → NULL
                          ↑
                         New
```

```c
struct node *newNode;
newNode = malloc(sizeof(struct node));
newNode->data = 4;
newNode->next = NULL;

struct node *temp = head;
while(temp->next != NULL){
  temp = temp->next;
}

temp->next = newNode;
```

#### Middle

- 새로운 노드 생성
- 삽입할 위치의 이전 노드까지 이동
- 새 노드의 Next를 이전 노드의 Next로 설정
- 이전 노드의 Next를 새 노드로 변경

```text
Before:
Head → [1] → [2] → [3] → NULL

New Node:
[4]

After:
Head → [1] → [4] → [2] → [3] → NULL
              ↑
             New
```

```c
struct node *newNode;
newNode = malloc(sizeof(struct node));
newNode->data = 4;

struct node *temp = head;

for(int i=2; i < position; i++) {
  if(temp->next != NULL) {
    temp = temp->next;
  }
}
newNode->next = temp->next;
temp->next = newNode;
```

### 3.3 삭제 (Deletion)

#### Beginning

- Head를 두 번째 노드로 변경

```text
Before:
Head → [1] → [2] → [3] → NULL
        ↑
      Delete

After:
Head → [2] → [3] → NULL
```

```c
head = head->next;
```

#### End

- 마지막 노드의 이전 노드까지 이동
- 이전 노드의 Next를 NULL로 변경

```text
Before:
Head → [1] → [2] → [3] → NULL
                    ↑
                  Delete

After:
Head → [1] → [2] → NULL
```

```c
struct node* temp = head;
while(temp->next->next!=NULL){
  temp = temp->next;
}
temp->next = NULL;
```

#### Middle

- 삭제 대상의 이전 노드까지 이동
- 이전 노드의 Next를 삭제 대상의 다음 노드로 변경

```text
Before:
Head → [1] → [2] → [3] → NULL
              ↑
            Delete

After:
Head → [1] ──────→ [3] → NULL
```

```c
for(int i=2; i< position; i++) {
  if(temp->next!=NULL) {
    temp = temp->next;
  }
}

temp->next = temp->next->next;
```

### 3.4 검색 (Search)

- Head부터 순차적으로 탐색
- 검색 대상과 일치하면 True 반환
- NULL에 도달할 때까지 일치하지 않으면 False 반환

```text
Head → [1] → [2] → [3] → NULL

Search(2)

Step 1: [1] != 2 → Next
Step 2: [2] == 2 → Found

Return True
```

```c
// Search a node
bool searchNode(struct Node** head_ref, int key) {
  struct Node* current = *head_ref;

  while (current != NULL) {
    if (current->data == key) return true;
      current = current->next;
  }
  return false;
}
```

### 3.5 정렬 (Sort)

- 현재 노드와 이후 노드의 데이터 비교
- 현재 노드의 값이 더 크면 데이터 교환
- 전체 노드를 순회하며 반복

```text
Before:
Head → [3] → [1] → [2] → NULL

Step 1:
Head → [1] → [3] → [2] → NULL

Step 2:
Head → [1] → [2] → [3] → NULL

After:
Head → [1] → [2] → [3] → NULL
```

## 4. Python 구현

### 기본 구현

- Node: 데이터와 Next 참조 저장
- LinkedList: Head 관리
- 노드 생성 및 연결
- 전체 노드 순회

```python
# Linked list implementation in Python

class Node:
    # Creating a node
    def __init__(self, item):
        self.item = item
        self.next = None


class LinkedList:

    def __init__(self):
        self.head = None


if __name__ == '__main__':

    linked_list = LinkedList()

    # Assign item values
    linked_list.head = Node(1)
    second = Node(2)
    third = Node(3)

    # Connect nodes
    linked_list.head.next = second
    second.next = third

    # Print the linked list item
    while linked_list.head != None:
        print(linked_list.head.item, end=" ")
        linked_list.head = linked_list.head.next

```

```text
Output:
1 2 3
```

순회 과정에서 Head를 직접 변경하므로 순회 완료 후 Head는 None이 됨.

### 주요 연산 구현

| 메서드 | 설명 |
| --- | --- |
| insertAtBeginning() | 처음 삽입 |
| insertAtEnd() | 끝 삽입 |
| insertAfter() | 특정 노드 뒤에 삽입 |
| deleteNode() | 지정된 위치의 노드 삭제 |
| search() | 데이터 검색 |
| sortLinkedList() | 데이터 정렬 |
| printList() | 전체 노드 출력 |

```python
# Linked list operations in Python


# Create a node
class Node:
    def __init__(self, data):
        self.data = data
        self.next = None


class LinkedList:

    def __init__(self):
        self.head = None

    # Insert at the beginning
    def insertAtBeginning(self, new_data):
        new_node = Node(new_data)

        new_node.next = self.head
        self.head = new_node

    # Insert after a node
    def insertAfter(self, prev_node, new_data):

        if prev_node is None:
            print("The given previous node must inLinkedList.")
            return

        new_node = Node(new_data)
        new_node.next = prev_node.next
        prev_node.next = new_node

    # Insert at the end
    def insertAtEnd(self, new_data):
        new_node = Node(new_data)

        if self.head is None:
            self.head = new_node
            return

        last = self.head
        while (last.next):
            last = last.next

        last.next = new_node

    # Deleting a node
    def deleteNode(self, position):

        if self.head is None:
            return

        temp = self.head

        if position == 0:
            self.head = temp.next
            temp = None
            return

        # Find the key to be deleted
        for i in range(position - 1):
            temp = temp.next
            if temp is None:
                break

        # If the key is not present
        if temp is None:
            return

        if temp.next is None:
            return

        next = temp.next.next

        temp.next = None

        temp.next = next

    # Search an element
    def search(self, key):

        current = self.head

        while current is not None:
            if current.data == key:
                return True

            current = current.next

        return False

    # Sort the linked list
    def sortLinkedList(self, head):
        current = head
        index = Node(None)

        if head is None:
            return
        else:
            while current is not None:
                # index points to the node next to current
                index = current.next

                while index is not None:
                    if current.data > index.data:
                        current.data, index.data = index.data, current.data

                    index = index.next
                current = current.next

    # Print the linked list
    def printList(self):
        temp = self.head
        while (temp):
            print(str(temp.data) + " ", end="")
            temp = temp.next


if __name__ == '__main__':

    llist = LinkedList()
    llist.insertAtEnd(1)
    llist.insertAtBeginning(2)
    llist.insertAtBeginning(3)
    llist.insertAtEnd(4)
    llist.insertAfter(llist.head.next, 5)

    print('linked list:')
    llist.printList()

    print("\nAfter deleting an element:")
    llist.deleteNode(3)
    llist.printList()

    print()
    item_to_find = 3
    if llist.search(item_to_find):
        print(str(item_to_find) + " is found")
    else:
        print(str(item_to_find) + " is not found")

    llist.sortLinkedList(llist.head)
    print("Sorted List: ")
    llist.printList()
```

```text
linked list:
3 2 5 1 4
After deleting an element:
3 2 5 4
3 is found
Sorted List:
2 3 4 5
```

- deleteNode(): 0부터 시작하는 위치를 기준으로 삭제
- search(): 데이터 일치 여부 반환
- sortLinkedList(): 노드의 연결 변경 없이 데이터 교환을 통해 정렬

## 5. 활용

- 동적 메모리 할당
- 스택 및 큐 구현
- 실행 취소(Undo)
- 해시 테이블
- 그래프

## References

- [Programiz - Linked List](https://www.programiz.com/dsa/linked-list)
- [Programiz - Linked List Operations](https://www.programiz.com/dsa/linked-list-operations)
- [Programiz - Types of Linked List](https://www.programiz.com/dsa/linked-list-types)