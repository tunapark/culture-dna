# PART 3 — 바이럴 유형 테스트의 분류 체계 분석

> 작성일: 2026-12-13 · 목적: "4개 이진 축 → 16 문화 캐릭터" 원본 체계를 설계하기 위한 레퍼런스.
> 범례: ✅ 공식 출처 확인 / ⚠️ 언론·3자 / 💭 분석자 해석 · 📚 일반적으로 알려진 내용(이번 세션에서 공식 페이지 재확인 못 함)

---

## 0. 사실 확인 정정

- 요청 메모의 "Spotify Listening Personality (2024 Wrapped)"는 **2022 Wrapped** 기능입니다. ✅ (Spotify Engineering, 2023-01 글)
- 축 이름도 일부 다름: **Familiarity vs Exploration** (Discovery 아님), **Loyalty vs Variety**, **Timelessness vs Newness**, **Commonality vs Uniqueness** — 4개 축 자체는 공식 블로그로 확인됨. ✅
- 16Personalities 사이트는 JS 렌더링이라 이번에 이론 페이지 본문을 직접 가져오지 못했음. 해당 절의 축 구조는 📚 표시.

---

## 1. 체계별 분석

### 1-1. Spotify Listening Personality (2022 Wrapped) — **가장 직접적인 레퍼런스**
| 항목 | 내용 |
|---|---|
| 축 설계 | 4개 이진 축, 각 축 글자 1개 → 4글자 코드 ✅<br>· **F/E** Familiarity/Exploration: 이미 좋아하는 아티스트 vs 모르는 아티스트 비중 (아티스트별 '친밀도' 역수의 합)<br>· **T/N** Timelessness/Newness: 신곡 vs 구곡 재생<br>· **L/V** Loyalty/Variety: 같은 곡 반복 vs 다양한 곡<br>· **C/U** Commonality/Uniqueness: 재생 당일 해당 곡의 인기도 기반 |
| 경계값 처리 | 각 축을 **전체 청취자 분포로 정규화**, 절반보다 더 기울면 그 글자. 축마다 따로 보정하고, 16조합은 자연 비율로 나오게 둠 ✅ → **고정 컷오프가 아니라 상대 기준(중앙값 분할)** |
| 이름 | 영어 명사 1단어: Adventurer, Early Adopter, Deep Diver, Devotee, Replayer, Connoisseur, Maverick, Fan Clubber, Top Charter, Enthusiast, Time Traveler, Musicologist, Nomad, Voyager, Jukeboxer, Specialist ⚠️(코드 매핑은 확인 못 함) |
| 우월감 방지 | 공식 문구: "It's not a contest. You can't lose." / "16 of the right ways" / "Both ways are fine" / 결과는 "최근에 어떻게 들어왔는지에 대한 묘사일 뿐" ✅ |
| 공유 | Wrapped 스토리 한 장(코드 + 이름 + 4축 설명). 💭 % 수치는 노출하지 않고 글자만 |
| 관계 | 유형 간 궁합은 없음. 대신 2025~26년엔 Clubs(6개 그룹 + 역할), Audio Twin(유사 청취자)으로 관계성을 별도 제공 ⚠️ |

**교훈:** ① 축을 **행동 데이터**로 정의하면 "좋다/나쁘다"가 아닌 "어떻게 했다"가 됨 ② 중앙값 분할이면 각 글자가 약 50%씩 나와 **희귀 유형 쏠림이 없음** ③ Commonality(대중성)와 Exploration(탐색)을 **별개 축**으로 분리 — "새 아티스트를 많이 찾아도 그게 인기곡일 수 있다"를 표현 가능. 이것이 바로 "인지도 높음 ≠ 트렌드 친화"를 분리하는 모델.

출처: [Spotify Engineering — What's a Listening Personality?](https://engineering.atspotify.com/2023/1/whats-a-listening-personality) · [Spotify Newsroom 2022 Wrapped](https://newsroom.spotify.com/2022-11-30/everything-you-need-to-know-about-2022-wrapped/) · [Yahoo: 16 types](https://www.yahoo.com/lifestyle/16-personality-types-spotify-wrapped-195652285.html) · [Elite Daily](https://elitedaily.com/lifestyle/spotify-wrapped-listening-personality-types-meaning-2022)

### 1-2. MBTI / 16Personalities
| 항목 | 내용 |
|---|---|
| 축 설계 | 📚 5개 척도: Mind(I/E), Energy(S/N), Nature(T/F), Tactics(J/P), **Identity(A/T)**. 앞 4개로 16유형, 5번째는 `INTJ-A`처럼 **접미사**로 붙어 유형 수는 16 그대로 유지하면서 변별력 추가. 내부적으로는 Big Five 계열 측정을 MBTI 라벨로 포장 ✅(16P 자체 문서) |
| Identity 축 | ✅ "자신의 능력과 결정에 대한 자신감" — Assertive: 자기확신·스트레스 내성 / Turbulent: 성공 지향·완벽주의·개선 욕구 |
| 경계값 처리 | 📚 각 척도를 **% 막대**(예: 내향 62%)로 표시 → 51:49여도 사용자가 "나는 반반"임을 스스로 앎. 공식 50% 해석 문구는 이번에 확인 못 함 |
| 이름 | 📚 유형마다 역할명(예: Architect, Mediator) + 고유 캐릭터 일러스트. 4개 **역할군**(Analysts·Diplomats·Sentinels·Explorers)으로 색상 구분 + A/T 조합 4개 **전략**(Confident Individualism, People Mastery, Constant Improvement, Social Engagement) ✅(전략명 페이지 존재 확인) |
| 우월감 방지 | 모든 설명이 긍정적·공감형(바넘 효과) ⚠️. 약점도 "강점의 이면"으로 서술 |
| 공유 | 유형 코드가 자기소개 약어가 됨, 캐릭터 아트가 팬덤 문화로 확산 ⚠️ |
| 관계 | 16P 자체는 궁합표를 전면에 두지 않음 💭. 한국에선 커뮤니티가 **MBTI 궁합표(찰떡/상극)** 를 2차 창작으로 유통 |

**교훈:** ① 이진 결과 + % 병기 = 단순함과 정확함 동시 확보 ② 5번째 축을 '접미사'로 쓰면 16유형 체계를 유지하며 뉘앙스 추가 ③ 16유형을 **4개 그룹(색)** 으로 묶으면 그룹 화면(방 분포)에 유용.

출처: [16P: MBTI vs 16Personalities](https://www.16personalities.com/articles/mbti-vs-16personalities-whats-the-difference) · [16P: Identity A vs T](https://www.16personalities.com/articles/identity-assertive-vs-turbulent) · [16P: Confident Individualism](https://www.16personalities.com/articles/strategies-confident-individualism) · [16P: Confidence to Be You](https://www.16personalities.com/articles/the-confidence-to-be-you)

### 1-3. Enneagram (에니어그램)
| 항목 | 내용 |
|---|---|
| 구조 | 축이 아니라 **9개 원형(type)** + 각 유형의 핵심 욕구/두려움. 양옆 유형 중 기우는 쪽 = **날개(wing)**, 예: 9w8, 9w1. 3개 **트라이어드**: 머리(5·6·7), 가슴(2·3·4), 장(8·9·1) ⚠️ |
| 경계값 | 날개 표기로 "주 유형 + 인접 성향"을 자연스럽게 표현 |
| 우월감 방지 | 각 유형을 "동기(왜)"로 설명 → 행동 우열 비교가 어려움 |
| 관계 | 성장/스트레스 방향 화살표(📚) |
| 과학성 | 9유형 구조는 과학적으로 미검증 ⚠️ |

**교훈:** 이진 축 대신 "주 유형 + 날개" 같은 **2차 라벨**로 경계값 사용자에게 서브 타이틀 부여 가능 (예: "갤러리 탐험가 · 집콕 날개").

출처: [Wikipedia Enneagram](https://en.wikipedia.org/wiki/Enneagram_of_Personality) · [mindbodygreen 9 types & wings](https://www.mindbodygreen.com/articles/enneagram-types) · [Trvst triads](https://www.trvst.world/mind-body/what-are-enneagram-triads/)

### 1-4. 에겐 / 테토
| 항목 | 내용 |
|---|---|
| 축 설계 | 사실상 **1개 축(테토↔에겐) × 성별** 이 핵심. 확산된 테스트(타입스×내쪼툰)는 12유형 ⚠️ |
| 이름 | **"수식어 + 축 + 성별"**: "장군의 기개 테토녀", "귀족의 피가 흐르는 에겐녀", "머슴 테토남", "유니콘 남사친 에겐남" ⚠️ — 신분/직업/동물 비유로 이미지가 즉시 그려짐 |
| 확산 | 2024 인스타툰 캐릭터화 → 2025 연예인 언급 → 언급량 200%+ ⚠️. 궁합 콘텐츠가 트위터·인스타툰·릴스에서 밈화 |
| 우월감 | ⚠️ "머슴" 같은 자조형 이름이 오히려 웃음 포인트. 다만 성별 고정관념 비판도 존재 💭 |
| 관계 | 테토녀×에겐남 등 **궁합 밈**이 확산의 핵심 엔진 |

**교훈:** ① 축 1개라도 **이름 짓기와 궁합 서사**만 잘하면 폭발 ② 자조형 수식어("머슴")는 웃기지만 위계 단어는 신중히 — 우리 앱은 성별 축은 쓰지 않는 것이 안전.

출처: [한국경제](https://www.hankyung.com/article/2025051909387) · [다음 트렌드+](https://v.daum.net/v/20250520054802033?f=p) · [뉴닉](https://newneek.co/@gosum_beat/article/32658) · [전북일보](https://jjan.kr/article/20250613580066)

### 1-5. 빵BTI / 음식 유형 테스트 (밥BTI 등)
| 항목 | 내용 |
|---|---|
| 구조 | 축을 드러내지 않고 **결과를 사물(빵·음식)로 치환**. 영어권 빵 테스트는 빵 9종 × 특성 3개 ⚠️, 밥BTI는 가족 유형을 된장찌개·비엔나소시지 등으로 ⚠️ |
| 이름 | 음식명 그 자체 = 귀엽고 비교 불가능(된장찌개가 소시지보다 "높은" 게 아님) |
| 우월감 방지 | **사물 메타포는 서열이 없다** 💭 — 가장 강력한 우월감 방지 장치 |
| 공유 | 음식 일러스트 카드 1장. "너는 무슨 빵이야?"가 대화 시작점 |

**교훈:** 16 캐릭터를 문화와 관련된 **사물/공간 메타포**(예: 팝콘, 플레이빌, 북마크, LP, 티켓 스텁)로 만들면 서열감이 사라짐.

출처: [Bustle bread test](https://www.bustle.com/articles/187032-the-bread-personality-test-has-taken-the-internet-by-storm-heres-why-everyone-is-so) · [위키트리 밥BTI](https://www.wikitree.co.kr/articles/642755)

### 1-6. 케이테스트·푸망류 (한국 심리테스트 플랫폼)
| 항목 | 내용 |
|---|---|
| 구조 | 💭 대부분 MBTI 4축을 변형하거나, 문항별 가중치로 8~16개 결과 중 최고점 매핑. 축 공개 안 함 |
| 이름 | 컬러·동물·캐릭터 + 수식어. 결과 카드에 **찰떡 유형 / 상극 유형** 표시가 정석 💭 |
| 공유 | 결과 이미지 저장 + 테스트 링크 공유 + 결과별 고유 URL. 케이테스트는 무료·로그인 없이 틱톡에서 해외 확산 ⚠️. 푸망은 결과 저장에 로그인 필요 ⚠️ |
| 우월감 방지 | 모든 결과 카드에 장점 위주 + 귀여운 단점 |

출처: [Sportskeeda ktestone](https://sportskeeda.com/pop-culture/news-what-ktestone-personality-character-test-how-play-viral-tiktok-game-revealed) · [브런치 푸망](https://brunch.co.kr/@bokjinara/280) · [위픽 레터](https://letter.wepick.kr/post/24527)

### 1-7. Duolingo Learner Styles
| 항목 | 내용 |
|---|---|
| 구조 | 앱 사용 습관(학습 시간, 수강 코스 수, 학습 시간대) 기반 **8가지 학습자 유형**(2021) ✅⚠️, 예: Night Owl, Early Bird, World Champion, Fiery Phoenix, Know-It-Owl |
| 우월감 방지 | 처음엔 XP 상위자만 공유 → "성적과 무관하게 모두가 즐겁게 공유"하도록 **습관 기반 유형** 도입, 공유율 크게 상승 ✅ |
| 공유 | 카드에 XP 백분위 + 유형, 2022엔 공유 시 유형 테마 배지 ✅ |

**교훈:** 양(量) 축과 질(質)/스타일 축을 분리하라. 양은 숫자 슬라이드로, 유형은 스타일로.

출처: [Duolingo blog](https://blog.duolingo.com/year-in-review-behind-the-scenes) · [SlashGear Duolingo 2023](https://www.slashgear.com/1467611/how-to-find-duolingo-year-in-review-2023)

### 1-8. Letterboxd / Pinterest 성격형 결과
- **Letterboxd**: 공식 "성격 유형" 체계는 확인 못 함. 연말 리뷰는 통계(편수·시간·감독·별점 분포) 중심 ⚠️.
- **Pinterest**: 성격 퀴즈/유형 체계 관련 공식 자료를 이번 검색에서 **찾지 못함**.
- 💭 시사점: 통계형(Letterboxd)과 유형형(Spotify 2022)은 보완 관계 — 숫자 슬라이드와 캐릭터 슬라이드를 함께.

---

## 2. 비교표

| 체계 | 축/구조 | 결과 수 | 경계값 처리 | 이름 방식 | 우월감 방지 장치 | 관계 표현 |
|---|---|---|---|---|---|---|
| Spotify 2022 | 4 이진 축(행동) | 16 | 모집단 중앙값 분할 | 영어 명사 | "You can't lose", 묘사일 뿐 | 없음(→ Clubs/Twin) |
| 16Personalities | 4 + A/T 접미사 | 16(×2) | % 막대 | 역할명 + 캐릭터 | 긍정형 서술 | 커뮤니티 궁합표 |
| Enneagram | 9 원형 | 9(+날개) | 날개 | 숫자 + 원형명 | 동기 기반 설명 | 성장/스트레스 화살표 |
| 에겐/테토 | 1축 × 성별 | 4~12 | 수식어로 강도 | 수식어+축+성별 | 자조 유머 | 궁합 밈 |
| 빵/음식 | 숨김 | 8~16 | 숨김 | 사물명 | 사물은 서열 없음 | "같은 빵끼리" |
| 케이테스트류 | 숨김(가중치) | 8~16 | 최고점 | 수식어+캐릭터 | 장점 위주 | 찰떡/상극 |
| Duolingo | 습관 지표 | 8 | 규칙 기반 | 별명 | 습관 기반(양 분리) | 백분위 |

---

## 3. 결론 — 4개 독립 축 설계를 위한 교훈

### 3-1. "독립 축" 원칙 (예: 높은 인지도 ≠ 트렌드 친화)
1. **한 축 = 한 질문, 한 차원.** Spotify가 Exploration(새로운 걸 찾나)과 Uniqueness(남들이 안 듣는 걸 듣나)를 분리했듯, 문화에서도 아래를 분리:
   - **인지/정보량**(트렌드를 *알고 있는가*) vs **실행/선호**(트렌드를 *따라가는가*) — 인지도가 높아도 "알지만 안 본다"(의도적 비주류)가 존재.
   - **양**(얼마나 많이) vs **스타일**(어떻게) — 양은 유형이 아닌 숫자 슬라이드로 뺀다(Duolingo 교훈). 축에 양이 섞이면 "많이 한 사람 = 좋은 유형" 서열이 생김.
2. **축 후보 예시 (💭, 서로 상관이 낮도록)**
   - **발견 방식**: 알고리즘·화제작 따라가기 ↔ 직접 파고들기 (*출처*)
   - **관람 장소**: 현장·오프라인 ↔ 집·스트리밍 (*공간*)
   - **소비 패턴**: 한 작품/장르 깊게 반복 ↔ 여러 장르 넓게 (*깊이/폭*, Spotify L/V 대응)
   - **동반 방식**: 혼자 몰입 ↔ 함께 수다 (*사회성*)
   - (대안) **시간성**: 신작 첫날 ↔ 고전·N년 지난 작품 (*Spotify T/N 대응*)
   - 각 축 문항은 **다른 축 개념을 섞지 않게** 작성. 예: "개봉 첫 주에 극장에서 친구와 봤다"는 시간성·장소·동반 3축이 섞인 나쁜 문항.
3. **파일럿으로 상관 확인.** 10~20명 시범 응답 후 축 점수 간 상관이 높으면(예: |r| > 0.5) 문항 수정. 그렇지 않으면 16유형 중 몇 개만 몰림.
4. **분할 기준:** 18명 소규모 방에선 모집단 중앙값 분할(Spotify식)이 불가 → **절대 기준(문항 점수 중간값)** 으로 분할하되, 경계 구간(예: 45~55%)은 "하이브리드" 문구 출력. 그룹 화면에서만 "우리 방 기준 상대 위치" 보조 표시.

### 3-2. 경계값 · % 표시
5. 축마다 **% 막대**(16P식) 표시. 60% 미만이면 "살짝 ○○", 80% 이상이면 "확실한 ○○" 같은 **강도 수식어**를 조건부 문구로.
6. 완전 50:50 동점 방지: 각 축 문항 수를 **홀수**로 하거나 타이브레이커 문항 지정.
7. (선택) 16P의 A/T처럼 5번째 지표를 **접미사/칭호**로만 붙여 유형 수는 16 유지 (예: "문화 활동량" 상/하 → "○○ · 풀가동 버전").

### 3-3. 이름 · 일러스트
8. **"수식어 + 명사"** (에겐/테토, 케이테스트). 명사는 문화 사물/공간 메타포(서열 없음 — 빵 테스트 교훈), 수식어로 축 조합의 뉘앙스.
9. 16개 이름은 **같은 문법·같은 길이·같은 톤**으로 통일 — 하나만 멋있거나 하나만 초라하면 서열이 생김.
10. 4축 중 2축으로 **4개 그룹(색)** 묶기(16P 역할군) → 그룹 화면에서 "우리 방은 ○○파 다수" 표현.

### 3-4. 우월감 방지
11. 공식 문구로 명시: "정답은 없어요. 16가지 모두 올해를 즐긴 방법이에요." (Spotify 2022 문구 차용)
12. 결과를 **"올해의 기록"** 으로 프레이밍(Spotify: "최근 어떻게 들어왔는지의 묘사"). 내년엔 바뀔 수 있음.
13. 모든 유형에 **강점 3 + 귀여운 약점 1** 동일 구조. 약점은 강점의 이면으로.

### 3-5. 관계(궁합·찰떡·상극)
14. 관계는 축 거리로 **규칙 생성**: 4축 모두 같음 = "문화 쌍둥이", 1개 다름 = "찰떡(공통점 많고 하나 보완)", 4개 모두 반대 = "정반대라 신기한 사이"(**'상극' 대신 긍정 프레이밍**). 2개 다름은 "같이 가면 새로운 걸 알려줄 사이".
15. 방 안에서는 실제 응답 벡터 거리로 **가장 가까운/먼 멤버**를 뽑아 표시(Spotify Audio Twin의 소규모 버전). 상극도 "같이 가면 서로 넓혀줄 사람"으로.

### 3-6. 공유
16. 결과 카드 = 캐릭터 일러스트 + 유형명 + 4축 % 막대 + 찰떡 유형 1개 + 짧은 한 줄. 결과 URL에는 **유형 코드만**(개인 응답 미포함) → 친구가 들어와 "나도 해보기".
