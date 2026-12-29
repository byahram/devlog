---
title: "[빅데이터분석기사] 작업형 2 Cheat Sheet — 공통 전처리·분류·회귀"
date: 2026-10-31 09:00:00 +0900
categories: [ETC, 빅데이터분석기사]
tags: [빅데이터분석기사, 실기, 작업형2, Python, pandas, scikit-learn, 분류, 회귀, 치트시트]
toc: true
---

작업형 2는 **데이터 확인 → 검증 분리 → 전처리 → 모델 학습 → 평가 → 전체 재학습 → 예측 파일 저장**의 흐름으로 정리한다.

분류와 회귀는 앞부분이 많이 겹친다. 공통 준비를 먼저 묶고, 모델·평가지표·예측 방법이 달라지는 부분을 따로 정리했다. 코드는 공개 라이브러리의 공식 문서를 참고해 작성한 연습용 템플릿이다. 시험의 파일명·타깃·양성 클래스·평가지표·제출 형식은 문제 지시를 우선한다.

## 1. 가장 먼저 구분할 것

| 구분 | 분류 | 회귀 |
|---|---|---|
| 예측 대상 | 이탈 여부, 등급 등 범주 | 가격, 소요 시간 등 수치 |
| 기본 모델 예시 | `RandomForestClassifier` | `RandomForestRegressor` |
| 라벨 또는 수치 예측 | `predict()` → 클래스 라벨 | `predict()` → 연속형 수치 |
| 클래스별 확률 | `predict_proba()` | 일반적인 회귀 모델에서는 사용하지 않음 |
| 지표 예시 | Accuracy, F1, ROC AUC, Log Loss | MAE, MSE, RMSE, RMSLE, R² |
| 제출값 | 문제에 따라 라벨 또는 확률 | 예측한 수치 |

타깃이 숫자라고 무조건 회귀는 아니다. `0/1`로 표시된 가입 여부는 분류이고, 숫자로 코딩한 등급도 분류일 수 있다. 데이터 타입보다 **그 값의 의미와 문제의 요구사항**으로 판단한다.

### 문제를 읽으며 적어 둘 항목

| 확인할 것 | 메모 예시 |
|---|---|
| 입력 파일 | `train.csv`, `test.csv` 또는 X·y 분리 파일 |
| 타깃 컬럼 | `target` |
| ID 컬럼 | `record_id` — 제출용으로 보존할지 확인 |
| 평가 기준 | ROC AUC / F1 / RMSE 등 |
| 양성 클래스 | `1`, `'Yes'` 등 문제에서 정한 값 |
| 출력 형태 | 클래스 라벨 / 특정 클래스 확률 / 예측 수치 |
| 저장 규칙 | 파일 경로·파일명·컬럼명·ID 포함 여부 |

아래 코드의 `target`, `record_id`, `pred`, `result.csv`는 설명을 위한 예시다. 정해진 시험 규칙을 뜻하지 않는다.

## 2. 공통: 데이터와 타깃 분리

### 기본 입력 구조

다음은 **train에는 타깃이 있고 test에는 없는 경우**다. 이 절의 코드를 실행한 뒤 공통 전처리 함수를 정의하고, 분류 또는 회귀 중 한 경로를 선택한다.

```python
import numpy as np
import pandas as pd
import sklearn

print('pandas:', pd.__version__)
print('scikit-learn:', sklearn.__version__)

TARGET = 'target'
ID_COL = 'record_id'        # ID가 없으면 None
OUTPUT_COL = 'pred'
OUTPUT_PATH = 'result.csv'
INCLUDE_ID = False         # 제출 지시에서 ID를 요구할 때만 True

train = pd.read_csv('train.csv')
test = pd.read_csv('test.csv')

print(train.shape, test.shape)
print(train.head())
train.info()
print(train.isna().sum())
print(train[TARGET].describe())

assert TARGET in train.columns
assert TARGET not in test.columns
assert train[TARGET].notna().all(), '타깃 결측치는 원인을 확인한다.'

y = train[TARGET].copy()    # 1차원 Series

# ID는 원본 test 순서 그대로 보존한다.
test_ids = test[ID_COL].copy() if ID_COL is not None else None

drop_cols = [TARGET]
if ID_COL is not None:
    drop_cols.append(ID_COL)

X = train.drop(columns=drop_cols).copy()
X_test = test.drop(columns=[ID_COL] if ID_COL is not None else []).copy()

assert X.columns.is_unique and X_test.columns.is_unique
assert len(X.columns) > 0
assert set(X.columns) == set(X_test.columns), '입력 컬럼 차이를 먼저 확인한다.'
X_test = X_test.loc[:, X.columns]
```

ID의 앞자리 0이 의미 있으면 처음 읽을 때부터 `pd.read_csv('test.csv', dtype={ID_COL: str})`처럼 문자열 타입을 지정한다. 같은 규칙이 필요한 train·별도 y 파일에도 적용한다.

ID는 행을 식별하는 용도로 보존하고 기본 학습 입력에서는 제외한다. 다만 날짜·지역 등을 담은 의미 있는 코드인지 판단한 뒤 결정한다. 단순한 일련번호를 설명 변수처럼 넣지 않도록 한다.

`test`는 제출할 데이터라 정답이 없고, `X_valid`는 train에서 떼어 낸 검증 데이터라 정답이 있다. 두 역할을 구분한다. test 행을 정렬하거나 결측치 때문에 삭제하면 제출 순서와 개수가 달라질 수 있다.

### X와 y가 별도 파일이면

위의 입력·타깃 분리 부분을 파일 구조에 맞게 바꾼다. 예를 들어 `train_x`, `train_y` 모두에 고유 ID가 있다면 y의 행 순서를 ID로 맞춘다.

```python
train_x = pd.read_csv('train_x.csv')
train_y = pd.read_csv('train_y.csv')

assert train_x[ID_COL].is_unique
assert train_y[ID_COL].is_unique
assert set(train_x[ID_COL]) == set(train_y[ID_COL])

y = (
    train_y.set_index(ID_COL)
           .loc[train_x[ID_COL], TARGET]
           .reset_index(drop=True)
)
X = train_x.drop(columns=ID_COL).reset_index(drop=True)
```

이 블록은 별도 입력 구조의 예시이므로 기본 템플릿에 추가로 이어 붙이지 않는다. ID가 없다면 파일의 행 대응 규칙을 확인하고, test도 같은 컬럼 구성으로 준비한다.

### 입력 타입 정리

숫자형은 수치 파이프라인, 그 외에는 범주형 파이프라인으로 보낸다. 다음은 범주형 값을 문자열로 통일하고, 결측치는 `np.nan`으로 유지하는 고정 변환이다.

```python
num_cols = X.select_dtypes(include='number').columns.tolist()
cat_cols = [col for col in X.columns if col not in num_cols]

for frame in (X, X_test):
    frame[num_cols] = frame[num_cols].replace([np.inf, -np.inf], np.nan)
    for col in cat_cols:
        frame[col] = frame[col].map(
            lambda value: np.nan if pd.isna(value) else str(value)
        ).astype(object)
```

자료형을 확인하고 의미에 맞게 컬럼을 조정한다. 숫자로 저장된 지역 코드는 범주형으로 바꾸는 편이 적절할 수 있고, 날짜·긴 자유 텍스트·고유값이 매우 많은 문자열은 그대로 원핫 인코딩하기보다 별도 처리가 필요하다.

## 3. 공통: 전처리와 모델을 한 파이프라인으로 묶기

### 먼저 나누고, 그다음 학습한다

검증 전에 전체 데이터의 평균·중앙값·표준편차를 계산하면 검증 정보가 학습에 들어간다. **통계를 배우는 전처리는 학습 부분에서만 fit**하고 검증·test에는 같은 변환을 적용한다. Pipeline은 전처리와 모델을 함께 학습하도록 묶는 도구다. [scikit-learn: 데이터 누수와 전처리](https://scikit-learn.org/stable/common_pitfalls.html)

| 작업 | 학습 부분 | 검증·test |
|---|---|---|
| 결측치 대체 기준 | 학습 부분의 통계 계산 | 이미 구한 기준 적용 |
| 범주 인코딩 | 학습 부분의 범주 학습 | 같은 인코더 사용 |
| 스케일링 | 학습 부분의 평균·분산 등 학습 | 같은 스케일러 사용 |
| 모델 | `fit()` | `predict()` / `predict_proba()` |

`pd.concat([train, test])`로 합쳐 통계량을 구하거나 검증 분리 전에 `fit_transform(X)`를 끝내는 습관을 피한다. 앞 절처럼 고정된 규칙으로 문자열을 바꾸는 작업과 데이터에서 통계를 추정하는 작업은 구분한다.

### 공통 함수

아래 함수는 분류·회귀에서 함께 사용한다. 수치형은 중앙값으로 채우고, 범주형은 빈칸을 하나의 범주로 채운 뒤 원핫 인코딩한다.

```python
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder


def make_pipeline(estimator):
    numeric = Pipeline([
        ('imputer', SimpleImputer(strategy='median')),
    ])

    categorical = Pipeline([
        ('imputer', SimpleImputer(
            strategy='constant', fill_value='__MISSING__'
        )),
        ('onehot', OneHotEncoder(handle_unknown='ignore')),
    ])

    preprocess = ColumnTransformer([
        ('num', numeric, num_cols),
        ('cat', categorical, cat_cols),
    ])

    return Pipeline([
        ('preprocess', preprocess),
        ('model', estimator),
    ])
```

`ColumnTransformer`는 컬럼 묶음마다 다른 변환을 적용한다. `handle_unknown='ignore'`는 학습에 없던 범주를 만났을 때 그 컬럼 묶음을 0으로 표현한다. [ColumnTransformer](https://scikit-learn.org/stable/modules/generated/sklearn.compose.ColumnTransformer.html), [OneHotEncoder](https://scikit-learn.org/stable/modules/generated/sklearn.preprocessing.OneHotEncoder.html)

`SimpleImputer(strategy='median')`는 수치형 결측치를 학습 데이터의 중앙값으로 대체한다. 학습 부분에서 전부 결측치인 컬럼은 처리 결과에서 빠질 수 있으므로, 컬럼 상태도 확인한다. 위 함수는 수치형·범주형 입력이 모두 없는 데이터까지 자동 해결하는 함수는 아니다. [SimpleImputer](https://scikit-learn.org/stable/modules/generated/sklearn.impute.SimpleImputer.html)

### 스케일링과 인코딩 선택 메모

| 선택 | 적용할 때 기억할 것 |
|---|---|
| 랜덤포레스트 | 이 템플릿에서는 별도 스케일링을 생략 |
| 로지스틱 회귀·Ridge·KNN·SVM | 수치형 스케일링을 검토하고 같은 검증셋에서 비교 |
| `LabelEncoder` | 타깃 y를 정수 코드로 바꾸는 도구 |
| 원핫 인코딩 | 순서 없는 입력 범주를 컬럼으로 펼침 |
| `pd.get_dummies()` | 별도로 변환한 데이터 간 컬럼 불일치에 주의 |

`LabelEncoder`를 입력 컬럼에 무조건 반복 적용하지 않는다. 타깃을 변환했다면 라벨 제출 시 원래 값으로 되돌려야 한다. sklearn 분류기는 문자열 타깃을 그대로 받을 수 있는 경우가 많아 이 글에서는 y를 따로 인코딩하지 않는다. [LabelEncoder 공식 문서](https://scikit-learn.org/stable/modules/generated/sklearn.preprocessing.LabelEncoder.html)

수치형 파이프라인에 스케일러를 넣고 싶다면 다음처럼 바꾼다.

```python
from sklearn.preprocessing import StandardScaler

numeric = Pipeline([
    ('imputer', SimpleImputer(strategy='median')),
    ('scaler', StandardScaler()),
])
```

이 블록은 `make_pipeline()` 내부의 `numeric` 정의를 교체하는 예다. 외부에서 같은 이름의 변수를 만드는 것만으로 함수 내부가 바뀌지는 않는다.

## 4. 분류: 라벨인지 확률인지부터 결정

### 분류 평가지표

| 지표 | 평가 입력 | 좋은 방향 | 확인할 점 |
|---|---|---|---|
| Accuracy | 라벨 | 클수록 좋음 | 다수 클래스 비율이 높으면 해석 주의 |
| Precision | 라벨 | 클수록 좋음 | 양성으로 예측한 것 중 실제 양성 비율 |
| Recall | 라벨 | 클수록 좋음 | 실제 양성 중 양성으로 찾은 비율 |
| F1 | 라벨 | 클수록 좋음 | Precision·Recall의 조화평균, 양성 클래스·평균 방식 확인 |
| ROC AUC | 확률 또는 결정 점수 | 클수록 좋음 | 이진·다중 분류와 클래스 순서 구분 |
| Log Loss | 확률 | 작을수록 좋음 | 확률 열 순서와 클래스 대응 확인 |

지표는 문제에서 지정한 것을 기준으로 비교한다. F1이 기준이면 AUC만 보고 모델을 고르지 않는다. [분류 지표 개요](https://scikit-learn.org/stable/modules/model_evaluation.html#classification-metrics)

### 분류 학습·검증 코드

**2절의 기본 입력 코드·타입 정리와 3절의 공통 함수를 실행한 뒤**, 다음 블록을 실행한다. 기본 예시는 이진 분류이며, 클래스는 `0/1`, 양성은 `1`이라고 가정한다.

```python
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score, f1_score, precision_score, recall_score,
    roc_auc_score, log_loss,
)
from sklearn.model_selection import train_test_split

POSITIVE_LABEL = 1       # 실제 문제의 양성 라벨로 변경
OUTPUT_KIND = 'proba'    # 라벨 제출이면 'label'

print(y.value_counts())
print(y.value_counts(normalize=True))
assert y.nunique() == 2, '이 블록은 이진 분류 예시다.'
assert POSITIVE_LABEL in y.unique()

X_train, X_valid, y_train, y_valid = train_test_split(
    X, y,
    test_size=0.2,
    random_state=42,
    stratify=y,
)

clf = make_pipeline(RandomForestClassifier(
    n_estimators=200,
    min_samples_leaf=2,
    random_state=42,
    n_jobs=1,
))
clf.fit(X_train, y_train)

valid_label = clf.predict(X_valid)
valid_proba_all = clf.predict_proba(X_valid)
classes = clf.named_steps['model'].classes_
positive_index = list(classes).index(POSITIVE_LABEL)
valid_proba = valid_proba_all[:, positive_index]

# 양성 클래스가 숫자 1이 아니어도 같은 뜻으로 평가하기 위해 변환
valid_binary = (y_valid == POSITIVE_LABEL).astype(int)

print('Accuracy:', accuracy_score(y_valid, valid_label))
print('Precision:', precision_score(
    y_valid, valid_label, pos_label=POSITIVE_LABEL, zero_division=0
))
print('Recall:', recall_score(
    y_valid, valid_label, pos_label=POSITIVE_LABEL, zero_division=0
))
print('F1:', f1_score(
    y_valid, valid_label, pos_label=POSITIVE_LABEL, zero_division=0
))
print('ROC AUC:', roc_auc_score(valid_binary, valid_proba))
print('Log Loss:', log_loss(y_valid, valid_proba_all, labels=classes))
```

`stratify=y`는 클래스 비율을 고려한 분할이다. 각 클래스의 표본이 너무 적거나 분할 크기가 클래스 수보다 작으면 실패할 수 있다. 이런 경우 클래스 수·표본 수·분할 크기를 확인한다. 시간 순서나 동일 고객 묶음이 중요한 데이터는 무작위 분할보다 시간·그룹 단위 검증이 맞을 수 있다. [train_test_split](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.train_test_split.html)

### `predict_proba()[:, 1]`의 1은 라벨이 아니다

```python
print(classes)  # 예: ['No', 'Yes'] 또는 [0, 1]
```

확률 배열의 열 순서는 `classes_`와 대응한다. `[:, 1]`은 두 번째 클래스의 확률이다. 요구한 양성 클래스가 첫 번째에 있으면 `[:, 0]`을 선택해야 한다.

이진 AUC를 계산할 때도 같은 방향을 맞춘다. 위 코드처럼 정답을 “요구한 양성 클래스이면 1”로 바꾸고 해당 클래스의 확률을 넣으면 대응 관계가 명확하다. AUC에 `predict()` 결과를 넣으면 확률·점수의 순위 정보를 활용하지 못한다. [ROC AUC 공식 문서](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.roc_auc_score.html)

### F1과 임계값

F1의 기본 `pos_label`은 1이다. 문자열 라벨이나 양성 클래스가 다른 경우 명시한다. `macro`는 클래스별 점수를 같은 비중으로, `weighted`는 표본 수 비중으로 평균한다. 지정된 평가 방식을 따른다. [F1 공식 문서](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html)

```python
# 선택 예시: 검증셋에서 정한 임계값을 라벨 예측에 적용
THRESHOLD = 0.4
negative_label = next(label for label in classes if label != POSITIVE_LABEL)
threshold_label = np.where(
    valid_proba >= THRESHOLD, POSITIVE_LABEL, negative_label
)
print(f1_score(
    y_valid, threshold_label, pos_label=POSITIVE_LABEL, zero_division=0
))
```

`0.4`가 좋은 값이라는 뜻은 아니다. 임계값은 검증셋에서 비교하고, 선택했다면 최종 test 라벨 생성에도 같은 기준을 적용한다. 확률 제출 문제에는 임계값으로 자른 라벨을 저장하지 않는다. 검증셋에 지나치게 맞춘 임계값도 과적합될 수 있다.

### 다중 분류로 바뀌면

`RandomForestClassifier`는 여러 클래스도 다룰 수 있다. 이진 분류 블록의 `y.nunique() == 2` 가정과 양성 클래스 처리 부분을 제거하고, 라벨 지표는 아래처럼 계산한다.

```python
# 다중 분류 모델을 학습한 뒤
valid_label = clf.predict(X_valid)
valid_proba_all = clf.predict_proba(X_valid)
classes = clf.named_steps['model'].classes_

print('Accuracy:', accuracy_score(y_valid, valid_label))
print('Macro F1:', f1_score(
    y_valid, valid_label, average='macro', zero_division=0
))
print('Weighted F1:', f1_score(
    y_valid, valid_label, average='weighted', zero_division=0
))
print('Log Loss:', log_loss(y_valid, valid_proba_all, labels=classes))
print('ROC AUC OvR:', roc_auc_score(
    y_valid, valid_proba_all,
    labels=classes, multi_class='ovr', average='macro',
))
```

다중 분류 AUC는 `ovr`/`ovo`, 평균 방식, 클래스와 확률 열의 순서를 맞춰야 한다. 이 예시는 모든 클래스가 검증셋에도 존재한다는 전제다. 확률 제출이라면 문제에 맞게 클래스별 컬럼을 구성하며, 이진 분류의 한 열짜리 제출 코드를 그대로 사용하지 않는다.

## 5. 회귀: 평가지표와 예측값의 범위 확인

### 회귀 평가지표

| 지표 | 핵심 의미 | 좋은 방향 | 주의점 |
|---|---|---|---|
| MAE | 절대오차의 평균 | 작을수록 좋음 | 타깃과 같은 단위 |
| MSE | 제곱오차의 평균 | 작을수록 좋음 | 큰 오차를 더 크게 반영 |
| RMSE | MSE의 제곱근 | 작을수록 좋음 | 타깃과 같은 단위 |
| RMSLE | `log(1+y)` 공간의 RMSE | 작을수록 좋음 | 이 글에서는 음수가 없는 타깃·예측값에 적용 |
| MAPE | 실제값 대비 절대오차의 비율 | 작을수록 좋음 | 실제값이 0 근처면 매우 커질 수 있음 |
| R² | 평균 예측 기준 대비 설명력 | 클수록 좋음 | 음수도 가능 |

MSE에 제곱근을 취하면 RMSE가 된다. 이 글에서는 버전별 `squared` 인자 차이를 피하려고 `np.sqrt(mean_squared_error(...))`를 사용한다. 지원 환경에서는 `root_mean_squared_error()`도 사용할 수 있다. [MSE](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.mean_squared_error.html), [RMSE](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.root_mean_squared_error.html)

### 회귀 학습·검증 코드

**분류 블록 대신** 다음을 실행한다. 2절의 기본 입력·타입 정리와 3절의 공통 함수까지는 동일하다.

```python
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

assert pd.api.types.is_numeric_dtype(y), '회귀 타깃의 수치형 여부를 확인한다.'
assert np.isfinite(y.to_numpy(dtype=float)).all()

X_train, X_valid, y_train, y_valid = train_test_split(
    X, y,
    test_size=0.2,
    random_state=42,
)

reg = make_pipeline(RandomForestRegressor(
    n_estimators=200,
    min_samples_leaf=2,
    random_state=42,
    n_jobs=1,
))
reg.fit(X_train, y_train)
valid_pred = reg.predict(X_valid)

print('MAE:', mean_absolute_error(y_valid, valid_pred))
print('MSE:', mean_squared_error(y_valid, valid_pred))
print('RMSE:', np.sqrt(mean_squared_error(y_valid, valid_pred)))
print('R2:', r2_score(y_valid, valid_pred))
```

회귀의 연속형 타깃을 그대로 `stratify=y`에 넣지 않는다. 일반적인 회귀 분할에서는 생략한다. R²는 1에 가까울수록 좋고 음수일 수도 있다. 타깃이 상수인 경우 등에는 별도 처리가 있으므로 무조건 0~1 범위라고 외우지 않는다. [R² 공식 문서](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.r2_score.html)

### RMSLE·MAPE를 사용하는 경우

```python
from sklearn.metrics import (
    mean_squared_log_error, mean_absolute_percentage_error,
)

# 음수가 없는 타깃과 예측값에 적용하는 예
assert (y_valid >= 0).all()
assert (valid_pred >= 0).all()
rmsle = np.sqrt(mean_squared_log_error(y_valid, valid_pred))
print('RMSLE:', rmsle)

mape = mean_absolute_percentage_error(y_valid, valid_pred)
print('MAPE ratio:', mape)
print('MAPE percent:', mape * 100)
```

RMSLE는 값의 범위를 확인한다. 음수 예측을 0으로 보정하려면 타깃이 음수가 될 수 없다는 의미와 평가 조건에 맞는지 검토하고, 검증 결과를 확인한다. [MSLE](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.mean_squared_log_error.html)

scikit-learn의 MAPE는 예를 들어 `0.2`가 20%에 해당한다. 실제값이 0이거나 0에 가까우면 값이 매우 커질 수 있으므로 해석에 주의한다. [MAPE](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.mean_absolute_percentage_error.html)

### 로그 변환했다면 원래 척도로 되돌리기

```python
# 타깃이 비음수이고 로그 변환을 비교하려는 경우의 별도 모델
assert (y_train >= 0).all()

log_reg = make_pipeline(RandomForestRegressor(
    n_estimators=200,
    min_samples_leaf=2,
    random_state=42,
    n_jobs=1,
))
log_reg.fit(X_train, np.log1p(y_train))
valid_pred_original_scale = np.expm1(log_reg.predict(X_valid))

print('RMSE:', np.sqrt(mean_squared_error(
    y_valid, valid_pred_original_scale
)))
```

로그 변환이 항상 점수를 개선하는 것은 아니다. 원래 척도로 되돌린 뒤 지정 지표로 비교한다. 이 모델을 최종 선택했다면 전체 재학습에도 `log1p(y)`를 사용하고, 제출 예측도 `expm1()`으로 되돌린다.

## 6. 공통: 같은 검증 조건으로 모델 비교

먼저 기준 모델을 하나 실행한 다음 변경 사항을 하나씩 비교한다. 아래는 파라미터를 조정할 때 볼 관점이며 고정된 정답 설정이 아니다.

| 파라미터 | 비교할 관점 |
|---|---|
| `n_estimators` | 나무 개수와 실행 시간의 균형 |
| `max_depth` | 나무 깊이를 제한했을 때 과적합이 줄어드는지 |
| `min_samples_leaf` | 리프의 최소 표본 수를 늘리면 검증 성능이 달라지는지 |
| `max_features` | 분기마다 사용할 특징 수를 바꿨을 때의 성능 |
| `class_weight` | 분류의 클래스 불균형에서 가중치가 도움이 되는지 |
| `random_state` | 분할·학습의 재현성 고정 |
| `n_jobs` | 병렬 작업 수. 예시는 1로 설정 |

분류의 `class_weight='balanced'`는 비교 후보이며 항상 개선되는 설정은 아니다. 회귀에는 같은 `class_weight`를 넣지 않는다. 모델을 바꿀 때는 `make_pipeline(새로운모델)`부터 다시 만든다. [RandomForestClassifier](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.RandomForestClassifier.html), [RandomForestRegressor](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.RandomForestRegressor.html)

비교할 때는 같은 학습·검증 분할을 사용한다. 시간이 있다면 분류는 층화 분할, 회귀는 KFold 등의 교차검증도 검토한다.

```python
from sklearn.model_selection import cross_val_score, StratifiedKFold, KFold

# 이진 분류: classes_[1]을 양성으로 보는 표준 AUC 평가 예시
classification_cv = StratifiedKFold(
    n_splits=3, shuffle=True, random_state=42
)
auc_scores = cross_val_score(
    clf, X, y, cv=classification_cv, scoring='roc_auc'
)
print('Mean AUC:', auc_scores.mean())

# 회귀 경로에서는 아래 부분 사용
regression_cv = KFold(n_splits=3, shuffle=True, random_state=42)
negative_mse = cross_val_score(
    reg, X, y, cv=regression_cv, scoring='neg_mean_squared_error'
)
print('Mean fold RMSE:', np.sqrt(-negative_mse).mean())
```

이 블록은 분류·회귀 중 준비한 모델에 해당하는 부분만 실행한다. 각 fold에 충분한 표본이 필요하다. 손실 지표의 `scoring`은 클수록 좋은 형식으로 맞추기 위해 부호가 반전된다. 음수 MSE의 부호를 되돌린 뒤 제곱근을 구한다. Pipeline 전체를 교차검증하면 전처리도 각 fold의 학습 부분에서만 fit된다. [cross_val_score](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.cross_val_score.html)

## 7. 공통: 전체 재학습과 제출 파일 저장

검증에서 모델과 설정을 결정했다면 **전처리를 포함한 전체 Pipeline을 X, y 전체로 다시 fit**한다. 검증용 모델로 점수를 구한 뒤, 최종 학습용 데이터를 다시 늘리는 단계다.

### 분류 최종 예측

```python
# 선택한 clf 설정을 전체 학습 데이터로 다시 학습
clf.fit(X, y)

if OUTPUT_KIND == 'label':
    test_pred = clf.predict(X_test)
elif OUTPUT_KIND == 'proba':
    classes = clf.named_steps['model'].classes_
    positive_index = list(classes).index(POSITIVE_LABEL)
    test_pred = clf.predict_proba(X_test)[:, positive_index]
else:
    raise ValueError('OUTPUT_KIND는 label 또는 proba로 지정한다.')
```

이 코드는 기본 이진 분류 예시에 대응한다. 임계값을 별도로 선택한 라벨 모델이라면 `predict()` 대신 선택한 임계값을 적용한다. 다중 분류의 라벨 제출에는 `predict()`를 쓰고, 클래스별 확률 제출은 아래처럼 별도로 구성한다. 이 표는 다음 절의 한 컬럼 저장 코드 대신, 문제에서 지정한 컬럼명과 ID 구성을 맞춰 직접 저장한다.

```python
# 다중 분류 확률표를 만드는 예: 최종 컬럼명·순서는 지시대로 변경
classes = clf.named_steps['model'].classes_
probability_table = pd.DataFrame(
    clf.predict_proba(X_test),
    columns=classes,
)
```

### 회귀 최종 예측

```python
# 기본 회귀 모델을 선택한 경우
reg.fit(X, y)
test_pred = reg.predict(X_test)
```

회귀는 `predict_proba()`가 아니라 `predict()`를 사용한다. 임의로 정수 변환·반올림·음수 제거를 추가하지 않고 문제 요구와 검증 결과에 맞춘다.

### 저장 및 다시 읽어 확인

다음은 **예측값이 한 컬럼인 경우**의 공통 저장 코드다. 분류·회귀에서 만든 `test_pred`를 사용한다.

```python
assert len(test_pred) == len(test)
assert not pd.isna(test_pred).any()

submission = pd.DataFrame({OUTPUT_COL: np.asarray(test_pred)})

if INCLUDE_ID:
    assert ID_COL is not None
    submission.insert(0, ID_COL, test_ids.to_numpy())

submission.to_csv(OUTPUT_PATH, index=False)

# 파일 내용을 다시 확인한다. ID는 문자열로 읽어 앞자리 0을 보존한다.
saved = pd.read_csv(
    OUTPUT_PATH,
    dtype={ID_COL: str} if INCLUDE_ID else None,
)
print(saved.head())
print(saved.shape)
print(saved.columns.tolist())

assert len(saved) == len(test)
assert saved.columns.tolist() == submission.columns.tolist()
assert not saved.isna().any().any()
```

`to_csv()`는 기본적으로 인덱스도 저장하므로 별도 인덱스 컬럼이 필요 없다면 `index=False`를 지정한다. `sample_submission`이 주어졌다면 컬럼명·순서·ID 대응을 그 형식에 맞춰 확인한다. 파일이 존재한다는 확인만으로 끝내지 않고 실제 저장 내용을 읽어 본다. [pandas: to_csv](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.to_csv.html)

## 8. 자주 막히는 지점

| 증상 | 먼저 확인할 것 |
|---|---|
| `could not convert string to float` | 문자열·날짜·범주형 컬럼이 인코딩 없이 들어갔는지 |
| `Input X contains NaN` | 결측 처리 단계가 실제 모델 Pipeline에 들어 있는지 |
| 처음 보는 범주 오류 | 학습한 인코더를 재사용했는지, `handle_unknown` 설정 |
| 학습·test 컬럼 수가 다름 | 따로 더미화했거나 한쪽에 타깃·ID가 남았는지 |
| 분류인데 연속형 타깃 오류 | 분류/회귀 모델을 잘못 골랐는지 |
| F1의 `pos_label` 오류 | 양성 라벨 타입과 실제 값, 다중 분류의 `average` |
| AUC 계산 불가 | 검증셋 클래스 누락, 확률 열 개수·클래스 순서 |
| stratify 분할 오류 | 최소 클래스 표본 수와 학습·검증셋 크기 |
| RMSE 함수의 인자 오류 | 버전 확인 후 `sqrt(mean_squared_error(...))` 사용 |
| 제출 행 수 부족 | test에서 `dropna()` 또는 필터링을 했는지 |
| `Unnamed: 0` 컬럼 생성 | CSV 저장 시 `index=False` 누락 |
| 점수가 비정상적으로 좋음 | 타깃·사후 정보 유출, 중복·동일 개체의 분할 혼입 |
| 결과는 나오지만 성능이 낮음 | 지정 지표·양성 방향·ID 처리·특징 의미·분할 방식 |

## 9. 제출 직전 한 번 더

- 분류/회귀와 평가지표를 문제에 맞게 선택했는가?
- 타깃과 불필요한 ID가 설명 변수에서 빠졌는가?
- 통계 기반 전처리는 학습 부분에만 fit했는가?
- 분류는 라벨·확률·양성 클래스·다중 분류 평균 방식을 구분했는가?
- 회귀는 타깃 변환을 되돌리고 원래 척도에서 평가했는가?
- 선택한 설정으로 전처리와 모델 전체를 재학습했는가?
- test의 행 개수와 순서를 유지했는가?
- 파일 경로·이름·컬럼·ID 포함 여부가 지시와 같은가?
- 저장한 CSV를 다시 읽어 결측치·불필요한 인덱스 컬럼을 확인했는가?

기본 템플릿의 실행 순서는 **2절 기본 입력·타입 정리 → 3절 공통 함수 → 4절 분류 또는 5절 회귀 기본 코드 → 7절 해당 경로의 최종 예측·공통 저장**이다. 그 외 코드는 데이터와 문제 조건에 따라 교체하거나 추가하는 예시다.

공식 문서는 시험 환경의 라이브러리 버전과 다를 수 있다. 허용 패키지·파일 경로·제출 규칙 등 시험 운영 사항은 [데이터자격검정](https://www.dataq.or.kr/)의 공지와 실제 문제 화면에서 확인한다.
