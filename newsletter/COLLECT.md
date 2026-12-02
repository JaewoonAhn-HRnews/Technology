# 일일 수집 절차 (자동 실행용)

매일 아침 예약 작업이 이 문서대로 전날(KST 00:00~24:00) 받은 뉴스레터를 정리해 `data/daily/YYYY-MM-DD.json` 한 개를 만들고 커밋합니다.

## 1. 대상 메일 (Gmail)

| 출처(`source`) | 발신자 | 수집 범위 | `digest` |
|---|---|---|---|
| `Aviation Week` | `news@enews.aviationweek.com` | 편집 기사 전부(Featured, Recent Headlines, AWIN, You May Also Like). 광고·Sponsored·Photo Contest·웨비나는 제외 | 메일 상단의 `Aerospace Digest`/`Space Digest`/`Defense Digest`/`MRO Digest` 등 |
| `미 전쟁부(war.gov)` | `govdelivery@subscriptions.war.gov` | 보도자료·뉴스 중 기술·획득·작전·동맹·정책 관련. `Contracts for …`는 항공·우주·국방기술 관련 계약만 1~5건 골라 기사로 | `보도자료`/`뉴스`/`계약` |
| `국방 AI 뉴스레터` | `noreply@yonsei.ac.kr` (제목에 `국방 AI(AI+IT) 뉴스레터`) | 호마다 기사 요약 전부 | `제N호` |

- 검색 예: `(from:news@enews.aviationweek.com OR from:govdelivery@subscriptions.war.gov OR from:noreply@yonsei.ac.kr) after:YYYY/MM/DD before:YYYY/MM/DD`
- 제외: `Featured Photos`, `Week in Photos`, `Today in DOW`(일정표), `Medal of Honor Monday`, `Face of Defense` 등 인물·사진·역사물, 판촉 메일(`aviationweek@`, `awst@` 발신).
- 새 국방·항공·우주 뉴스레터 구독이 생기면 이 표에 행을 추가하면 됩니다.

## 2. 기사 레코드

```json
{
  "id": "20261201-3",            // YYYYMMDD-순번
  "source": "Aviation Week",
  "digest": "Aerospace Digest",
  "sector": ["항공", "국방"],      // 국방/항공/우주 중 1~2개, 주 부문을 앞에
  "topic_kr": "훈련기",            // 짧은 한국어 주제(필터에 쓰임, 기존 주제명 재사용 권장)
  "title": "원제(영문 그대로)",
  "title_kr": "한국어 제목",
  "summary": "한국어 요약 2~3문장(600자 이하). 뉴스레터의 소개문을 바탕으로 자기 말로 쓰고, 한국 국방·항공·우주(KAI, KF-21, 우주항공청 사업 등)와 연결되는 시사점이 분명하면 한 문장 덧붙임.",
  "keywords": ["M-346", "고등훈련기", "레오나르도"],   // 3~6개, 한국어 위주 + 고유명사
  "url": "원문 주소",
  "brief": false                  // 소개문 없이 제목만으로 요약했으면 true (요약 끝에 "(헤드라인 기준)")
}
```

- **링크 규칙**: Aviation Week 메일의 링크는 구독자 추적값이 들어 있으므로 저장하지 않습니다. 대신 `https://www.google.com/search?q=site:aviationweek.com+"원제"`(URL 인코딩) 형식을 씁니다. war.gov는 메일의 `View Online [ … ]` 주소를 그대로 씁니다. `scripts/add_issue.py`가 추적 링크를 걸러냅니다.
- 원문 문장을 옮기지 말고 요약만 씁니다. 따옴표 인용은 기사당 15단어 미만 1회까지.
- 같은 날 같은 기사가 여러 다이제스트에 나오면 한 번만 넣습니다. 전날 이미 실린 기사(같은 원제)는 넣지 않습니다.

## 3. 일자 파일

```json
{
  "id": "2026-12-02", "date": "2026-12-02",
  "title": "국방·항공·우주 뉴스레터 2026.12.02",
  "headline": "그날을 대표하는 한 줄(20자 내외)",
  "key_theme": "그날 흐름 요약 1~2문장",
  "insights": [ { "sector": "우주", "title": "인사이트 제목", "body": "2~3문장" } ],   // 2~4개
  "sources": ["Aviation Week", "미 전쟁부(war.gov)"],
  "articles": [ … ]
}
```

## 4. 저장·검증·커밋

1. `newsletter/data/daily/YYYY-MM-DD.json` 저장
2. `python3 newsletter/scripts/add_issue.py newsletter/data/daily/YYYY-MM-DD.json` — 오류가 나오면 고친 뒤 다시 실행(이 스크립트가 `data/index.json`도 갱신)
3. 새 기술·사업·기관이 자주 나오면 `data/entities.json`에 개체를 추가(정규식 `rx`, `type`: sector/tech/program/org/region)
4. `git add newsletter && git commit -m "뉴스레터 YYYY-MM-DD 수집: N건"` 후 `main`에 push
5. 해당 날짜 메일이 하나도 없으면 파일을 만들지 않고 종료
