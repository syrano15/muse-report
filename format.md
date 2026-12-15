# Muse 보고서 형식 안내 (판 2)

Muse는 화면(HTML)을 만들지 않고 JSON 파일 하나를 만들어 올린다. 화면, 가격 그래프, 어제와의 비교는 앱이 처리한다.

## 매일 할 일

1. 보고서 내용을 아래 형식의 JSON 파일로 저장한다. 파일 이름은 `muse-report-날짜.json`, 인코딩은 UTF-8이다.
2. 파이썬으로 문법을 검사하고 확인 코드를 계산한다.

```python
import json, hashlib
t = open("파일 경로", encoding="utf-8").read()
json.loads(t)
print(hashlib.sha256(t.strip().encode()).hexdigest()[:8].upper())
```

3. 브라우저로 https://syrano15.github.io/muse-report/submit.html 을 연다. 이미 로그인돼 있으면 그대로 쓰고, 아니면 저장된 정보로 로그인한다. 로그아웃하지 않는다.
4. "보고서 파일"에서 JSON 파일을 선택하고, "확인 코드"에 계산한 코드를 넣고, "검사하고 등록"을 누른다. JSON 칸에 직접 입력하지 않는다.
5. "등록 완료"와 확인 코드를 확인한다. "고칠 곳"이 나오면 JSON 파일을 고쳐 2번부터 다시 한다. 세 번 실패하면 멈추고 화면 문구를 사용자에게 알린다.

## 원칙

- 하루에 하나를 올린다. 같은 날짜로 다시 올리면 그날 보고서가 교체된다. 오늘과 어제 날짜만 올릴 수 있다.
- 달라진 것이 없어도 올린다. 이때 `status`를 `no_change`로 적는다.
- 지금 유효한 상품과 이사 후보를 매번 전부 넣는다. 바뀐 것만 골라 넣지 않는다.
- 모르는 값은 지어내지 않고 `null`로 적고, 무엇을 모르는지 `unknowns`에 적는다.
- 사용자의 재무 정보, 시력·도수, 집과 회사 주소, 가족 이름은 넣지 않는다.

## 예시

아래 상품과 단지는 형식을 보여주기 위해 지어낸 것이다.

```json
{
  "schema": 1,
  "reportDate": "2026-12-16",
  "version": "V11",
  "checkedAt": "2026-12-16T08:51:00+09:00",
  "status": "changed",
  "headline": "예시 영화 4K가 목표가로 내려왔습니다",
  "subline": "나머지 추천은 어제와 같습니다.",
  "ranking": ["sample-movie-4k"],
  "deadlines": [
    { "at": "2026-12-20T23:59:00+09:00", "title": "예시 영화 4K 할인 종료", "itemId": "sample-movie-4k", "note": null },
    { "at": "2026-12-22", "title": "예시 박스 세트 출고 예정", "itemId": null, "note": "날짜만 알면 날짜만 적는다." }
  ],
  "deals": [
    {
      "id": "sample-movie-4k",
      "category": "블루레이",
      "title": "예시 영화 4K 블루레이",
      "seller": "예시 서점",
      "currency": "KRW",
      "price": 29900,
      "listPrice": 45000,
      "targetMin": null,
      "targetMax": 30000,
      "decision": "추천",
      "score": 82,
      "reason": "목표가 안으로 들어왔고 보유 목록에 없습니다.",
      "downside": "스틸북이 아닌 일반판입니다.",
      "stock": "재고 있음",
      "endsAt": "2026-12-20T23:59:00+09:00",
      "url": "https://example.com/product/1",
      "imageUrl": "https://example.com/product/1.jpg",
      "unknowns": []
    }
  ],
  "homes": [
    {
      "id": "sample-apt",
      "name": "예시시 예시마을 1단지",
      "shortName": "예시 1단지",
      "areaM2": 84.9,
      "salePrice": 580000000,
      "saleDate": "2026-12-05",
      "saleFloor": 10,
      "priceBasis": "실거래",
      "askingPrice": 600000000,
      "askingCheckedAt": "2026-12-16",
      "builtYear": 2014,
      "households": 400,
      "decision": "후보 유지",
      "reason": "실거래가 그대로입니다.",
      "downside": "역까지 마을버스를 타야 합니다.",
      "facts": ["초등학교 도보 4분", "주차 1.2대"],
      "history": [
        { "date": "2026-11-09", "floor": 15, "price": 575000000 }
      ],
      "commutes": [
        { "to": "예시역", "minutes": 45, "transfers": 1, "route": "버스 → 1호선", "measuredAt": "2026-12-14T07:30:00+09:00" }
      ],
      "sources": ["https://example.com/apt/1"],
      "unknowns": []
    }
  ],
  "homesChangedAt": "2026-12-05",
  "criteria": {
    "prefer": ["시리즈 전편", "4K 블루레이"],
    "exclude": ["호러"],
    "owned": ["이미 산 상품 이름"]
  }
}
```

## 항목 규칙

- `headline`: 첫 화면에 가장 크게 나온다. 30자 안팎의 한 문장으로 적는다.
- `id`: 영문 소문자, 숫자, 하이픈만 쓴다. 같은 상품은 날마다 같은 값을 쓴다. 바뀌면 가격 기록이 끊긴다.
- 금액: 쉼표와 단위를 뺀 원 단위 숫자로 적는다. 달러 상품은 `currency`를 `USD`로 적는다. 할인율은 적지 않는다.
- 상품 `decision`: `추천`, `대기`, `감시`, `비추천`, `건너뜀` 중 하나다. 가격 변화 없이 지켜보는 상품은 `감시`, 사용자가 건너뛰겠다고 한 상품은 `건너뜀`으로 적는다.
- `ranking`: `추천` 상품의 `id`만 순서대로 적는다. 없으면 `[]`로 둔다.
- `url`: 판매처 상품 상세 페이지다. `ref=` 같은 추적 값은 지운다.
- `imageUrl`: 판매처 상품 이미지 파일의 주소다. 이미지를 JSON 안에 넣지 않는다.
- `shortName`: 막대그래프 아래에 나오는 8자 이하 이름이다. 지역과 단지를 한 칸 띄어 적는다.
- `priceBasis`: `실거래` 또는 `실거래 중앙값`이다. 중앙값을 범위로만 알면 `salePrice`는 `null`로 두고 `reason`에 범위를 적는다.
- `history`: 확인한 지난 실거래만 적는다. 날마다 같은 내용을 유지한다.
- `homesChangedAt`: 이사 정보가 실제로 바뀐 마지막 날이다. 확인만 한 날에는 고치지 않는다. 모르면 `null`로 둔다.
