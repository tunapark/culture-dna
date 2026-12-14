# 트렌드 문항 대표 이미지 (2026-12-13 조사)

데이터: `item-images.json`. 이미지는 핫링크용 URL이며 파일은 저장하지 않았다. 모든 URL은 `curl -sI`로 HTTP 200과 image/* 응답을 확인했고, 외부 Referer(localhost)를 붙여도 200이 나왔다.

## 요약: 29개 확보, 1개 null

**Wikimedia Commons (22개, 자유 라이선스 또는 퍼블릭 도메인 로고)**
- 사람·작품 직접 사진: t_wangsa(제작보고회), t_chamgyo(제작발표회), t_heukbaek(최강록), t_bts(광화문 컴백 라이브, 문체부 사진), t_lovattack(리센느), t_cortis, t_hanroro, t_hyrox(선수 경기 사진)
- 로고(퍼블릭 도메인 단순 로고, 상표권은 권리자 소유): t_chiikawa(극장판 로고), t_worldcup(엠블럼), t_gemini(아이콘), t_gta6(로고)
- 대상 그 자체 사진: t_dujjonku, t_bomdong(봄동 배추), t_yangzhi(양즈깐루), t_skechers(2026 매장), t_kbo(잠실야구장), t_shanghai(와이탄 야경), t_sixseven('6-7' 호박등)
- **대체 이미지(유행 그 자체가 아님, 바꿀 후보)**: t_neukgu(서울대공원 늑대. 실제 늑구 사진 아님), t_pdrn(한국 스킨케어 제품 일반 사진), t_sauna(핀란드 사우나 벤치), t_vibecoding(Noun Project 아이콘이라 밋밋함)

**기사 이미지 (7개, 저작권은 언론사·브랜드 소유이며 비상업 파티용이라 출처 표기 후 핫링크)**
- t_daiso: 엘르 코리아의 줌 바이 정샘물 제품컷
- t_croppadding: 보그 코리아 기사 대표 이미지(모델 착용 숏패딩. 크롭 기장은 아님)
- t_butterddeok: 다음뉴스 기사 사진(버터떡 실물. 배경에 흐릿한 인물)
- t_minumsa: 뉴스1 진열대 사진(사람 없음)
- t_ddalkkak: 캐릿 '2026 밈 총정리' 그래픽(딸깍 33.5만 건)
- t_wakppu: JTBC 밀착카메라 왁뿌볼 클로즈업(사람 없음)
- daumcdn, vogue, elle, careet CDN은 curl 기준으로 Referer 검사가 없었다. 다만 언론사가 정책을 바꾸면 깨질 수 있으니 `onerror` 이모지 대체 화면을 두는 것을 권장한다.

## null
- **t_nanrizabeth**: 말장난 유행어라 대표할 사진이 없다. 출처 기사(jobplanet)에 og:image가 없고, Commons에도 맞는 자료가 없다. 이모지 👸로 표시할 것을 권장한다.

## 참고
- Commons 썸네일은 이제 정해진 너비만 허용한다(640px는 400 오류, 500px/960px는 정상). 그래서 960px 썸네일을 썼고, 원본이 960px 이하이면 원본 URL을 썼다. SVG 로고는 960px PNG로 렌더링된 버전이다.
- 확인했지만 쓰지 않은 이미지: 디지털데일리의 다이소 이미지(일반 그래픽), MTN 바이브코딩 이미지(사무실 화면과 자막), Commons의 두쫀쿠 CC0 이미지(포장 상태라 내용이 잘 안 보임).
- CC BY / BY-SA 이미지는 카드에 작가와 라이선스를 표시해야 한다. 데이터의 `credit` 필드를 그대로 쓰면 된다.
