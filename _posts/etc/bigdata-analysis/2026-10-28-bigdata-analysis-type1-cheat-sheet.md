---
title: "[빅데이터분석기사] 작업형 1 Cheat Sheet"
date: 2026-10-28 16:20:00 +0900
categories: [ETC, 빅데이터분석기사]
tags: [빅데이터분석기사, 실기, 작업형1, Python, pandas, numpy, scikit-learn, 치트시트]
toc: true
---

작업형 1을 준비하면서 찾아보기 편하도록 pandas 문법을 작업 흐름에 맞춰 정리한다. 함수 이름을 외우는 것과 별개로, **지금 결과가 값인지, Series인지, DataFrame인지**를 확인하는 습관이 필요하다.

기본 흐름은 **구조 확인 → 조건 선택 → 전처리 → 집계 → 결과 출력**으로 잡는다. 아래 코드는 문법별 예시이므로, 각 블록에서 사용하는 컬럼은 실제 데이터에 맞게 바꾼다.

## 1. 시작할 때 확인할 것

```python
import pandas as pd
import numpy as np

df = pd.read_csv('practice.csv')

print(df.head())
print(df.tail(3))
print(df.sample(2))
print(df.shape)
print(df.columns)
df.info()
```

- `head()`와 `tail()`은 개수를 생략하면 5행을 보여 준다.
- `sample()`은 무작위 행을 뽑는다. `sample(2)`는 최소 2행이 있어야 한다.
- `shape`는 `(행 수, 열 수)`이고 괄호를 붙이지 않는다.
- `info()`의 Non-Null Count는 결측치가 아닌 값의 개수다.
- 특정 객체의 타입이 헷갈리면 `type(df)`처럼 확인한다.

```python
print(df.describe())
print(df.describe(include='O'))
print(df['분류'].value_counts())
print(df['분류'].nunique())
print(df['분류'].unique())
```

| 확인할 내용 | 기억할 점 |
|---|---|
| 수치형 요약 | `describe()`의 count, mean, std, min, 25%, 50%, 75%, max |
| 문자열 요약 | `include='O'`의 count, unique, top, freq |
| 값별 빈도 | `value_counts()`는 기본적으로 빈도 내림차순 |
| 서로 다른 값의 수 | `nunique()`는 기본적으로 결측치 제외 |
| 서로 다른 값 목록 | `unique()`는 배열 형태로 반환 |

옵션의 불리언은 첫 글자를 대문자로 쓴다. `True`, `False`가 맞고 `true`, `false`는 파이썬 불리언 표기가 아니다.

## 2. 컬럼 선택과 인덱싱

### 대괄호 하나와 두 개

```python
score = df['점수']                   # Series: 1차원
score_table = df[['점수']]           # DataFrame: 2차원
selected = df[['이름', '점수']]      # 지정한 순서대로 선택

measure_columns = df.columns[1:]     # 첫 컬럼을 제외한 Index 객체
selected = df[measure_columns]
transposed = df.T                    # 행과 열 교환
```

Series의 크기가 `(N,)`이라면 컬럼 하나짜리 DataFrame은 `(N, 1)`이다. Scaler처럼 2차원 입력을 요구하는 곳에서는 `df[['점수']]`를 사용한다.

### `loc`는 이름, `iloc`는 위치

```python
# 인덱스와 컬럼의 라벨로 선택
row = df.loc['A001']
value = df.loc['A001', '점수']
subset = df.loc['A001':'A010', '이름':'점수']

# 0부터 세는 위치로 선택
subset = df.iloc[0:4, 0:2]
last_row = df.iloc[-1]
remaining_columns = df.iloc[:, 2:]
```

`loc`의 라벨 범위는 끝을 포함하고, `iloc`의 위치 범위는 끝을 제외한다. 숫자로 된 인덱스도 `loc`에서는 라벨이다. `df.loc[2025]`가 2026번째 행을 뜻하는 것은 아니다.

```python
# 앞쪽 70% 행 선택: 데이터 순서를 유지한 분할
front = df.iloc[:int(len(df) * 0.7)]
```

## 3. 조건에 맞는 행 고르기

```python
cond = df['점수'] >= 80
passed = df[cond]

both = df[(df['점수'] >= 80) & (df['출석률'] >= 0.9)]
either = df[(df['점수'] < 40) | (df['출석률'] < 0.5)]
three = df[
    (df['점수'] >= 60)
    & (df['점수'] < 80)
    & (df['분류'] == '실습')
]
```

각 조건을 괄호로 감싼다. Series 조건을 합칠 때는 `and`, `or` 대신 `&`, `|`를 쓴다.

```python
count_a = len(df[cond])
count_b = cond.sum()
```

불리언을 합하면 `True`는 1, `False`는 0으로 계산하므로 조건을 만족하는 행 수를 구할 수 있다.

## 4. 정렬과 순위

```python
ordered = df.sort_values('점수', ascending=False)
by_index = df.sort_index()

best_three = df['점수'].nlargest(3)
worst_three = df['점수'].nsmallest(3)
best_rows = df.nlargest(3, '점수')

third_score = best_three.iloc[-1]  # 선택된 값이 3개인 경우 3위
```

정렬 후에는 **원래 인덱스가 유지**된다. 순서로 접근하려면 `iloc`를 사용한다. `sort_index()`는 값의 순위가 아니라 인덱스 순서로 정렬한다.

```python
# 원본을 직접 바꿀 때
df.sort_values('점수', ascending=False, inplace=True)
```

`inplace=True`일 때 반환값은 `None`이다. `df = df.sort_values(..., inplace=True)`처럼 재할당하지 않는다.

## 5. 결측치와 중복 처리

### 결측치 확인·제거

```python
missing_count = df.isnull().sum()
missing_mask = df['점수'].isna()
valid_mask = df['점수'].notnull()  # notna()도 같은 목적

complete_rows = df.dropna()
complete_columns = df.dropna(axis=1)
not_all_missing = df.dropna(how='all')
```

`dropna()`는 기본적으로 결측치가 하나라도 있는 행을 제거한다. 제거한 뒤 앞쪽 일부를 선택해야 하는 문제라면, 처리 순서를 바꾸지 않도록 주의한다.

### 값으로 채우기

```python
filled_zero = df['점수'].fillna(0)
median_score = df['점수'].median()
df['점수'] = df['점수'].fillna(median_score)

# 컬럼별로 다른 대체값 사용
filled = df.fillna({'점수': 0, '분류': '미분류'})
```

기본 호출은 원본을 바꾸지 않으므로 결과를 저장한다. 평균보다 극단값의 영향을 덜 받는 대표값이 필요하다면 중앙값을 고려한다.

### 중복 제거

```python
unique_rows = df.drop_duplicates()
unique_people = df.drop_duplicates(subset=['이름'], keep='last')

# 사람마다 가장 높은 점수 한 건을 남기는 예
highest_per_person = (
    df.sort_values('점수', ascending=False)
      .drop_duplicates(subset=['이름'], keep='first')
)
```

기본값은 첫 번째 행을 남기는 `keep='first'`다. 중복 기준에 어떤 컬럼이 들어가는지 먼저 정한다.

## 6. 타입·컬럼·값 바꾸기

```python
df['점수'] = df['점수'].astype(float)
df['횟수'] = df['횟수'].astype(int)
df['코드'] = df['코드'].astype(str)
df['분류'] = df['분류'].astype('category')

without_row = df.drop(index='A001', axis=0)
without_column = df.drop('메모', axis=1)
without_columns = df.drop(['메모', '임시값'], axis=1)
```

행 삭제에는 위치가 아니라 인덱스 라벨을 넣는다. 타입 변환도 결과를 재할당해야 반영된다.

### `replace`와 `map`

```python
replaced = df['등급'].replace('높음', '상')
replaced_many = df['등급'].replace({'높음': '상', '낮음': '하'})
mapped = df['등급'].map({'높음': 2, '낮음': 0})
```

`replace()`는 지정하지 않은 값을 유지하지만, 딕셔너리를 사용하는 `map()`은 매핑되지 않은 값을 결측치로 만든다.

### 조건부 할당

```python
cond = df['환불여부'] == True
df.loc[cond, '금액'] = df.loc[cond, '금액'] * -1

# 점수 내림차순 정렬 후 상위 5개의 점수를 그중 최솟값으로 바꾸기
ordered = df.sort_values('점수', ascending=False).copy()
replacement = ordered['점수'].iloc[:5].min()
ordered.loc[ordered.index[:5], '점수'] = replacement

# 위치로 값을 할당하는 문법
ordered.iloc[:5, -1] = replacement
```

마지막 예시는 마지막 컬럼이 수정 대상일 때 사용한다. `df[cond]['금액'] = ...`처럼 이어서 선택해 할당하면 원본 반영이 불명확해질 수 있으므로, `loc[조건, 컬럼]`으로 한 번에 지정한다.

### 파생변수

```python
df['총점'] = df['필기'] + df['실습']
df['주문금액'] = df['수량'] * df['단가']
df['BMI'] = df['체중'] / (df['키_cm'] / 100) ** 2
df['성장률'] = (df['최종값'] / df['최초값']) ** (1 / 5) - 1
```

파이썬의 거듭제곱은 `**`다. `^`는 XOR 연산자다. 제곱근은 `x ** 0.5`로 계산할 수 있다. 비율을 계산할 때는 분모가 0인지 확인하고, 성장률의 기간 수와 백분율 변환 여부도 문제 조건에 맞춘다.

## 7. 통계량과 최종 출력

```python
s = df['점수']

row_count = len(df)
column_count = len(df.columns)
total = s.sum()
average = s.mean()
highest = s.max()
lowest = s.min()
median = s.median()
standard_deviation = s.std()
variance = s.var()
mode = s.mode().iloc[0]  # 최빈값이 존재할 때
```

평균 등 일반적인 통계 메서드는 기본적으로 결측치를 제외한다. 최빈값이 여러 개면 `mode()`도 여러 값을 반환한다. 모두 결측치라면 결과가 비어 있을 수 있다.

### 계산 방향: `axis`

```python
column_totals = df[['필기', '실습']].sum(axis=0)
row_totals = df[['필기', '실습']].sum(axis=1)
row_maximum = df[['필기', '실습']].max(axis=1)
row_minimum = df[['필기', '실습']].min(axis=1)
numeric_totals = df.sum(numeric_only=True)
```

`axis=0`은 행을 따라 내려가며 컬럼별로 계산하고, `axis=1`은 컬럼을 가로질러 행별로 계산한다.

### 값과 위치 구분

```python
highest_label = df['점수'].idxmax()
lowest_label = df['점수'].idxmin()
winning_subject = df[['필기', '실습']].idxmax(axis=1)
labels_by_column = df[['필기', '실습']].idxmax()

highest_row = df.loc[highest_label]
most_common_class = df['분류'].value_counts().idxmax()
```

`max()`는 최댓값, `idxmax()`는 그 값이 있는 **인덱스 라벨**이다. 행 방향의 `idxmax(axis=1)`는 해당 행에서 가장 큰 값의 컬럼명을 반환한다.

### 표준편차의 기준

```python
pandas_sample = df['점수'].std(ddof=1)
numpy_sample = np.std(df['점수'].dropna().to_numpy(), ddof=1)
numpy_population = np.std(df['점수'].dropna().to_numpy(), ddof=0)
```

pandas의 기본 `std()`와 `var()`는 `ddof=1`, NumPy의 기본 `std()`는 `ddof=0`이다. 두 결과를 비교할 때는 자유도와 결측치 처리 조건을 맞춘다.

### 사분위수와 IQR

```python
q1 = df['점수'].quantile(0.25)
q2 = df['점수'].quantile(0.5)
q3 = df['점수'].quantile(0.75)
iqr = q3 - q1

lower = q1 - 1.5 * iqr
upper = q3 + 1.5 * iqr
outliers = df[(df['점수'] < lower) | (df['점수'] > upper)]
```

경계값을 포함하는지, 이상치의 개수인지 합계인지는 문제에서 구분한다.

### 절대값·반올림·정수 변환

```python
difference = abs(average - median)
absolute_values = df['점수'].abs()
rounded = round(difference, 2)
truncated = int(difference)

print(int(-2.9))  # -2
```

`int()`는 반올림이 아니라 **0 방향 절삭**이다. `round()`는 정확히 중간인 값에서 가까운 짝수를 선택하는 방식이며, 부동소수점 표현 때문에 예상과 다른 결과가 나올 수도 있다. 출력 자릿수와 정수 변환 조건을 구분한다.

## 8. 문자열 다루기

```python
clean_code = df['코드'].str.replace('-', '', regex=False)
contains_word = df['메모'].str.contains('완료', na=False)
starts_with = df['코드'].str.startswith('R', na=False)
ends_with = df['코드'].str.endswith('Z', na=False)

upper = df['이름'].str.upper()
lower = df['이름'].str.lower()
title = df['이름'].str.title()
capitalized = df['이름'].str.capitalize()
```

문자열 컬럼은 `.str` 액세서로 처리한다. `str.replace()`에 정규식을 사용할 때는 `regex=True`를 지정한다. `startswith()`와 `endswith()`는 접두·접미 문자열을 비교한다. `title()`은 단어별 첫 글자, `capitalize()`는 문자열의 첫 글자를 대문자로 바꾸고 나머지는 소문자로 만든다.

```python
text_length = df['메모'].str.len()
words = df['메모'].str.split()
word_count = words.str.len()
first_word = words.str[0]
year_text = df['날짜문자열'].str[:4]
```

`str.len()`은 문자열에서는 문자 수, 리스트에서는 원소 수를 계산한다. 결측치는 결과에도 남는다. `split()`의 구분자를 생략하면 공백 문자를 기준으로 나눈다.

```python
# 단어 사이 공백이 하나씩이고 앞뒤 공백·빈 문자열이 없다는 전제
count_from_spaces = df['메모'].str.count(' ') + 1
```

연속 공백이나 탭, 줄바꿈이 있으면 공백 수 + 1과 `split().str.len()`은 달라진다. 입력 형태를 모를 때는 두 방법을 같은 것으로 취급하지 않는다.

## 9. 그룹별 집계

```python
team_sum = df.groupby('팀')['점수'].sum()
team_mean = df.groupby('팀')['점수'].mean()
by_two_keys = df.groupby(['팀', '등급'])['점수'].agg('sum')
multiple_stats = df.groupby('팀')['점수'].agg(['sum', 'mean', 'count'])
numeric_mean = df.groupby('팀').mean(numeric_only=True)
```

컬럼 하나를 선택해 집계하면 보통 Series가 나온다. 그룹 키가 둘 이상이면 결과 인덱스도 여러 단계가 될 수 있다.

```python
as_columns = team_sum.reset_index()
reset_only = df.reset_index(drop=True)
```

`reset_index()`는 기존 인덱스를 컬럼으로 옮긴다. `drop=True`이면 기존 인덱스를 버리고 새 정수 인덱스를 붙인다.

### `agg`와 `transform`

```python
group_average = df.groupby(['팀', '등급'])['점수'].transform('mean')
df['점수'] = df['점수'].fillna(group_average)
```

`agg()`는 그룹별 요약 결과를 만들고, `transform()`은 원래 행에 대응하는 길이로 결과를 돌려준다. 그룹 평균으로 결측치를 채우거나 원본에 그룹 통계를 붙일 때는 `transform()`이 편하다. 그룹 전체가 결측치라면 평균도 결측치라 별도 대체 기준이 필요하다.

### 그룹별 최댓값 행 선택과 반복

```python
valid = df.dropna(subset=['점수'])
labels = valid.groupby('팀')['점수'].idxmax()
best_rows = valid.loc[labels]

for position, label in enumerate(labels):
    print(position, valid.loc[label, '점수'])
```

`enumerate()`는 0부터 세는 순번과 값을 함께 준다. 그 순번이 원래 인덱스 라벨과 같다고 가정하면 안 된다. 위처럼 라벨로 행을 선택할 때는 원본 인덱스가 고유한지도 확인한다.

## 10. 날짜와 시간 계산

```python
df['접수일시'] = pd.to_datetime(df['접수일시'])
df['처리일시'] = pd.to_datetime(df['처리일시'])

parsed = pd.to_datetime(df['날짜문자열'], format='%Y-%m-%d %H:%M:%S')
```

| 포맷 | 의미 |
|---|---|
| `%Y` | 네 자리 연도 |
| `%m`, `%d` | 월, 일 |
| `%H`, `%M`, `%S` | 시, 분, 초 |

```python
year = df['접수일시'].dt.year
month = df['접수일시'].dt.month
day = df['접수일시'].dt.day
hour = df['접수일시'].dt.hour
minute = df['접수일시'].dt.minute
second = df['접수일시'].dt.second
weekday = df['접수일시'].dt.dayofweek
weekday_name = df['접수일시'].dt.day_name()
```

`.dt`는 날짜·시간 타입으로 변환한 뒤 사용한다. 요일 번호는 월요일 0부터 일요일 6까지다.

```python
df['월'] = df['접수일시'].dt.to_period('M')
monthly_amount = df.groupby('월')['금액'].sum()

in_range = df[
    (df['접수일시'] >= '2025-03-01')
    & (df['접수일시'] < '2025-04-01')
]
```

기간 단위로 묶을 때는 `to_period()`를 사용한다. `'Y'`는 연, `'Q'`는 분기, `'M'`은 월, `'D'`는 일 단위다. datetime 컬럼은 날짜 문자열과 범위를 비교할 수도 있다.

```python
diff = df['처리일시'] - df['접수일시']
minutes = diff.dt.total_seconds() / 60
hours = diff.dt.total_seconds() / 3600
fractional_days = diff.dt.total_seconds() / 86400
whole_days = diff.dt.days

within_five_minutes = diff <= pd.Timedelta(minutes=5)
```

시간 차이의 타입은 Timedelta다. 숫자로 계산하려면 초 단위로 바꾼 뒤 나눈다. `.dt.days`는 정수 일수 성분이므로 하루 미만의 시간까지 반영한 일수와 구분한다.

## 11. 표의 형태 바꾸기

### 여러 컬럼을 세로로: `melt`

```python
long_table = pd.melt(
    df,
    id_vars=['지점'],
    value_vars=['상반기', '하반기'],
    var_name='기간',
    value_name='매출',
)
```

`id_vars`는 그대로 유지할 식별 컬럼, `value_vars`는 세로로 모을 컬럼이다. 기존 컬럼명은 `var_name`, 그 안의 값은 `value_name`에 지정한 컬럼으로 들어간다.

### 그룹 키를 컬럼으로: `unstack`

```python
wide_table = df.groupby(['지점', '기간'])['매출'].sum().unstack()
```

멀티인덱스의 한 단계를 컬럼 방향으로 펼친다. 이 예에서는 지점이 행 인덱스, 기간이 컬럼이 된다.

### 집계표 만들기: `pivot_table`

```python
pivot = df.pivot_table(
    index='지점',
    columns='기간',
    values='매출',
    aggfunc='sum',
    fill_value=0,
)

pivot_stats = df.pivot_table(
    index='지점',
    columns='기간',
    values='매출',
    aggfunc=['sum', 'mean'],
    fill_value=0,
)
```

`aggfunc`에 `sum`, `mean`, `count` 등을 지정한다. 여러 함수를 리스트로 전달하면 집계 종류가 컬럼의 추가 단계가 된다. `fill_value=0`은 결과표의 비어 있는 셀을 채운다.

## 12. 상관관계와 스케일링

### 절대값으로 상관의 강도 비교

```python
correlations = df.corr(numeric_only=True)
related = correlations['점수'].drop('점수')
strongest_label = related.abs().idxmax()
```

상관계수는 -1에서 1 사이이며, 부호는 방향을 나타낸다. 강도를 비교할 때는 절대값을 사용한다. 자기 자신과의 상관계수 1은 제외해야 다른 변수를 고를 수 있다.

### 표준화: `StandardScaler`

```python
from sklearn.preprocessing import StandardScaler

standard_scaler = StandardScaler()
standardized = standard_scaler.fit_transform(df[['측정값']])
df['표준화값'] = standardized.ravel()

largest_standardized = df['표준화값'].max()
```

입력은 2차원이고 반환값은 NumPy 배열이다. 일반적인 비상수 데이터에서 평균 0, 모집단 기준 표준편차 1이 되도록 변환한다. pandas의 기본 `.std()`는 `ddof=1`이라 결과가 정확히 1이 아닐 수 있다. 상수 컬럼의 변환값은 0이다.

### 정규화: `MinMaxScaler`

```python
from sklearn.preprocessing import MinMaxScaler

minmax_scaler = MinMaxScaler()
normalized = minmax_scaler.fit_transform(df[['측정A', '측정B']])
normalized = pd.DataFrame(normalized, columns=['A', 'B'], index=df.index)

std_gap = abs(normalized['A'].std() - normalized['B'].std())
```

기본 범위는 0~1이며, 컬럼마다 따로 최소·최대 기준을 계산한다. 상수 컬럼은 기본 범위에서 0으로 변환된다. 새 데이터에는 학습한 기준으로 `transform()`을 적용한다. 새 데이터가 학습 범위를 벗어나면 변환값도 0~1을 벗어날 수 있다.

## 13. 저장과 제출 전 점검

```python
# CSV 파일 저장이 필요한 경우
result_table.to_csv('result.csv', index=False)

# 단일 값을 출력하는 경우
print(round(answer, 2))
```

CSV 저장에서는 `index=False`를 생략하면 인덱스도 저장된다. 실제 제출 방식은 문제의 지시를 따른다.

마지막에는 다음을 확인한다.

- 정렬 후 행을 고를 때 라벨과 위치를 구분했는가?
- 결측치 제거·슬라이싱·통계 계산의 순서가 맞는가?
- `axis`, `ddof`, 비율의 분모와 기간 수가 조건에 맞는가?
- 계산 결과를 재할당해야 하는 곳에서 빠뜨리지 않았는가?
- 최종 답이 개수·합계·인덱스 중 무엇인지 확인했는가?
- 정수 변환과 반올림을 구분하고, 요구한 값만 출력했는가?
