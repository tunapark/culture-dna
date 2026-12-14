// 조건부 해석 문구 라이브러리 생성기 → src/packs/culture-2026/phrases.json
// 실행: npx tsx scripts/build-phrases.ts
// 문구는 여기서 손으로 쓰고, 분야별 반복 구조만 코드로 펼친다.
// 규칙: 비하 금지 · 실제 수치/응답에 근거 · 같은 group 은 결과지에 1개만.
import { writeFileSync } from 'node:fs'
import type { Phrase, ItemPhrase, PhraseLibrary } from '../src/engine/interpret.ts'

const P: Phrase[] = []
const I: ItemPhrase[] = []
const add = (p: Phrase) => P.push(p)

// ── headline: 결과지 맨 위 한 줄 (1개) ─────────────────────────────
add({ id: 'h_lowdata', section: 'headline', priority: 100, group: 'headline', when: { m: 'trendCount', op: '<', v: 10 }, text: '응답이 아직 적어서 이번 해석은 ‘예고편’ 버전이에요. 더 답하면 본편이 열려요.' })
add({ id: 'h_allround', section: 'headline', priority: 60, group: 'headline', when: { all: [{ m: 'awareness', op: '>=', v: 0.7 }, { m: 'experienceAll', op: '>=', v: 0.45 }] }, text: '올해 화제의 {pct:awareness}를 알고, 그중 상당수를 직접 겪었어요. 2026년을 꽤 빽빽하게 살았네요.' })
add({ id: 'h_knowall', section: 'headline', priority: 55, group: 'headline', when: { all: [{ m: 'awareness', op: '>=', v: 0.7 }, { m: 'experienceAll', op: '<', v: 0.25 }] }, text: '올해 화제의 {pct:awareness}를 알고 있지만 직접 해 본 건 {pct:experienceAll}. 2026년을 가장 넓은 시야로 관람한 사람이에요.' })
add({ id: 'h_selective', section: 'headline', priority: 50, group: 'headline', when: { all: [{ m: 'domainSpread', op: '>=', v: 0.45 }] }, text: '관심의 온도 차가 뚜렷해요. {label:topDomain}에서는 한여름, {label:lowDomain}에서는 한겨울.' })
add({ id: 'h_quiet', section: 'headline', priority: 45, group: 'headline', when: { m: 'awareness', op: '<', v: 0.35 }, text: '세상이 시끄러웠던 2026년, 당신은 꽤 고요한 자기만의 연도를 보냈어요. 이것도 하나의 문화생활 방식이에요.' })
add({ id: 'h_curious', section: 'headline', priority: 44, group: 'headline', when: { all: [{ m: 'curiosityRate', op: '>=', v: 0.6 }, { m: 'awareness', op: '<', v: 0.55 }] }, text: '모르는 게 나와도 ‘궁금하다’를 고른 비율이 {pct:curiosityRate}. 2027년이 기대되는 사람이에요.' })
add({ id: 'h_warm', section: 'headline', priority: 40, group: 'headline', when: { m: 'likeRate', op: '>=', v: 0.6 }, text: '아는 것 중 {pct:likeRate}를 좋아한다고 답했어요. 올해 유행들이 당신을 만나서 꽤 행복했을 거예요.' })
add({ id: 'h_strict', section: 'headline', priority: 40, group: 'headline', when: { all: [{ m: 'likeRate', op: '<=', v: 0.25 }, { m: 'trendCount', op: '>=', v: 10 }] }, text: '아는 것 중 좋아한다고 한 건 {pct:likeRate}. 당신의 ‘좋아요’는 올해도 귀한 몸이었어요.' })
add({ id: 'h_default', section: 'headline', priority: 1, group: 'headline', when: {}, text: '같은 2026년을 살았지만, 당신의 2026년은 이런 모양이었어요.' })

// ── summary: 전체 문화생활 요약 (2개) ──────────────────────────────
add({ id: 's_aw_hi', section: 'summary', priority: 50, group: 's_aw', when: { m: 'awareness', op: '>=', v: 0.75 }, text: '문화 레이더 수신율 {pct:awareness}. 단톡방에서 “그게 뭔데?”를 들을 일보다 할 일이 적은 사람이에요.' })
add({ id: 's_aw_mid', section: 'summary', priority: 30, group: 's_aw', when: { all: [{ m: 'awareness', op: '>=', v: 0.45 }, { m: 'awareness', op: '<', v: 0.75 }] }, text: '문화 레이더 수신율 {pct:awareness}. 필요한 뉴스는 다 받고, 나머지는 적당히 흘려보내는 균형 감각.' })
add({ id: 's_aw_lo', section: 'summary', priority: 30, group: 's_aw', when: { m: 'awareness', op: '<', v: 0.45 }, text: '문화 레이더 수신율 {pct:awareness}. 유행의 소음을 꽤 잘 차단했어요. 그만큼 내 시간이 남았다는 뜻이기도 해요.' })
add({ id: 's_ex_hi', section: 'summary', priority: 48, group: 's_ex', when: { m: 'experience', op: '>=', v: 0.65 }, text: '아는 것 중 {pct:experience}를 직접 해 봤어요. ‘들어 봤다’에서 멈추지 않는 실행력.' })
add({ id: 's_ex_lo', section: 'summary', priority: 46, group: 's_ex', when: { all: [{ m: 'experience', op: '<=', v: 0.2 }, { m: 'awareness', op: '>=', v: 0.4 }] }, text: '아는 것 중 직접 해 본 건 {pct:experience}. 직접 뛰어들기보다 관람석에서 전체 판을 보는 쪽이에요.' })
add({ id: 's_cur_hi', section: 'summary', priority: 44, group: 's_cur', when: { m: 'curiosityRate', op: '>=', v: 0.65 }, text: '처음 본 항목 중 {pct:curiosityRate}에 ‘궁금하다’를 눌렀어요. 모르는 걸 기회로 보는 타입.' })
add({ id: 's_cur_lo', section: 'summary', priority: 35, group: 's_cur', when: { all: [{ m: 'curiosityRate', op: '<=', v: 0.2 }, { m: 'hl.skipped_mainstream', op: '>=', v: 3 }] }, text: '모르는 건 모르는 대로 둬도 괜찮은 사람. 유행에 쫓기지 않는 평온함이 있어요.' })
add({ id: 's_early', section: 'summary', priority: 47, group: 's_early', when: { m: 'earlyRate', op: '>=', v: 0.5 }, text: '유행 시기를 물은 항목 중 {pct:earlyRate}는 ‘유행 전부터’ 알았다고 했어요. 조기 경보 시스템 보유.' })
add({ id: 's_why', section: 'summary', priority: 42, group: 's_why', when: { m: 'whyRate', op: '>=', v: 0.6 }, text: '‘왜 유행했는지 모르겠다’를 {pct:whyRate}의 확률로 골랐어요. 유행에도 설명 책임을 묻는 사람.' })
add({ id: 's_worthy', section: 'summary', priority: 38, group: 's_why', when: { m: 'whyRate', op: '<=', v: 0.15 }, text: '유행에 대한 의견을 물을 때마다 대체로 ‘유행할 만하다’고 답했어요. 세상의 흐름에 너그러운 편.' })
add({ id: 's_even', section: 'summary', priority: 36, group: 's_shape', when: { m: 'evenness', op: '>=', v: 0.97 }, text: '일곱 분야 관심도가 거의 고르게 퍼져 있어요. 문화 뷔페에서 접시를 골고루 채우는 사람.' })
add({ id: 's_spiky', section: 'summary', priority: 36, group: 's_shape', when: { m: 'evenness', op: '<=', v: 0.85 }, text: '관심 그래프가 뾰족한 산 모양이에요. 넓게 아는 대신 깊게 들어가는 쪽.' })
add({ id: 's_niche', section: 'summary', priority: 41, group: 's_niche', when: { m: 'nicheShare', op: '>=', v: 0.55 }, text: '좋아하거나 해 본 것 중 마니아·세대 한정 항목 비중이 {pct:nicheShare}. 취향 지도에 골목길이 많아요.' })
add({ id: 's_mainstream', section: 'summary', priority: 34, group: 's_niche', when: { all: [{ m: 'nicheShare', op: '<=', v: 0.15 }, { m: 'hl.loved', op: '>=', v: 2 }] }, text: '좋아한 것들이 대부분 전국구 화제작이에요. 다 같이 아는 즐거움을 제대로 누린 한 해.' })

// ── domain: 분야별 (2개) ─────────────────────────────────────────
type DomCopy = { hi: string; doer: string; gap: string; lo: string; cold: string; pref: string }
const DOM: Record<string, DomCopy> = {
  screen: {
    hi: '영화·OTT·예능 관심도 {pct:dom.screen.eng}. 올해 화제작 대화에서 스포일러를 조심해야 하는 쪽은 상대방이에요.',
    doer: '영상 분야에서 아는 작품의 {pct:dom.screen.exk}를 실제로 봤어요. 시청 기록이 곧 2026 연표.',
    gap: '화제작은 거의 다 아는데(인지 {pct:dom.screen.aw}) 실제로 본 건 {pct:dom.screen.ex}. 줄거리 요약 쇼츠의 VIP 고객이에요.',
    lo: '올해 영상 화제작과는 거리를 둔 편. 스포일러로부터 가장 안전한 사람이에요.',
    cold: '영상 화제작은 꽤 알지만 마음이 쉽게 움직이진 않았어요. 별점이 짠 관객.',
    pref: '영상 분야에서 아는 작품 대부분을 좋게 봤어요. 엔딩 크레딧에서 박수 치는 관객.',
  },
  music: {
    hi: '음악·아이돌·공연 관심도 {pct:dom.music.eng}. 올해 플레이리스트가 곧 당신의 일기장.',
    doer: '음악 분야에서 아는 것의 {pct:dom.music.exk}를 직접 듣고 챙겼어요. 귀가 바빴던 한 해.',
    gap: '올해 노래들, 제목은 다 아는데(인지 {pct:dom.music.aw}) 끝까지 들어 본 건 {pct:dom.music.ex}. 후렴 8초 전문가예요.',
    lo: '올해 음악 화제와는 조용한 거리두기. 아마 이어폰 속엔 오래된 단골곡이 돌고 있었을 거예요.',
    cold: '음악 화제는 알지만 쉽게 꽂히진 않았어요. 귀 심사위원이 깐깐한 편.',
    pref: '아는 노래 대부분이 마음에 들었다고 했어요. 어느 노래방에 데려가도 행복할 사람.',
  },
  style: {
    hi: '패션·뷰티 관심도 {pct:dom.style.eng}. 올해 유행 아이템이 당신의 장바구니를 거쳐 갔어요.',
    doer: '패션·뷰티에서 아는 아이템의 {pct:dom.style.exk}를 직접 써 보거나 입어 봤어요. 거울이 바빴던 한 해.',
    gap: '스타일 유행은 꿰고 있는데(인지 {pct:dom.style.aw}) 실제로 들인 건 {pct:dom.style.ex}. 장바구니에만 사는 아이템이 꽤 있을 거예요.',
    lo: '올해 패션·뷰티 유행은 당신을 비켜 갔어요. 유행 대신 내 스타일을 입은 사람.',
    cold: '스타일 유행을 알지만 대부분 ‘내 스타일은 아님’. 옷장의 문지기가 엄격해요.',
    pref: '스타일 유행 대부분에 호의적이에요. 새 아이템과의 첫 만남이 늘 설레는 사람.',
  },
  food: {
    hi: '음식·디저트 관심도 {pct:dom.food.eng}. 올해 디저트 계보를 혀로 기억하는 사람이에요.',
    doer: '음식 분야에서 아는 것의 {pct:dom.food.exk}를 실제로 먹어 봤어요. 위장이 곧 트렌드 아카이브.',
    gap: '화제의 음식은 다 아는데(인지 {pct:dom.food.aw}) 먹어 본 건 {pct:dom.food.ex}. 먹방으로 배부른 타입.',
    lo: '올해 디저트 유행 열차엔 탑승하지 않았어요. 늘 먹던 것이 늘 맛있는 사람.',
    cold: '화제의 음식들을 알지만 입맛은 쉽게 설득되지 않았어요. 미식 심사위원 자격 보유.',
    pref: '화제의 음식 대부분을 좋아한다고 했어요. 맛집 메이트로 최고의 동행.',
  },
  net: {
    hi: 'SNS·밈 관심도 {pct:dom.net.eng}. 유행어를 자막 없이 알아듣는 사람이에요.',
    doer: '아는 밈·유행어의 {pct:dom.net.exk}를 직접 써 봤어요. 단톡방 공식 밈 공급원.',
    gap: '밈은 다 알아보는데(인지 {pct:dom.net.aw}) 직접 쓴 건 {pct:dom.net.ex}. 알아듣지만 따라 하진 않는 품위.',
    lo: '올해 밈과는 거리가 있었어요. 단톡방 유행어에 번역기가 필요했을지도. 그 대신 인터넷 피로도는 최저.',
    cold: '밈은 알지만 웃음 버튼이 쉽게 눌리진 않았어요. 개그 심사가 엄격한 편.',
    pref: '아는 밈 대부분이 재밌었다고 했어요. 웃음 장벽이 낮다는 건 큰 재능이에요.',
  },
  issue: {
    hi: '스포츠·테크·이슈 관심도 {pct:dom.issue.eng}. 올해 뉴스 속보를 가장 먼저 받은 사람.',
    doer: '스포츠·테크에서 아는 것의 {pct:dom.issue.exk}를 직접 보고 써 봤어요. 경기장과 신기술 체험관을 오간 한 해.',
    gap: '스포츠·테크 이슈는 다 아는데(인지 {pct:dom.issue.aw}) 직접 참여한 건 {pct:dom.issue.ex}. 하이라이트 영상으로 시즌을 완주.',
    lo: '올해 스포츠·테크 소식과는 평화로운 거리. 경기 결과에 마음 졸일 일이 없었던 사람.',
    cold: '이슈는 다 알지만 감흥은 크지 않았어요. 차분한 관전평 담당.',
    pref: '스포츠·테크 화제 대부분에 호의적이에요. 같이 응원하면 즐거운 사람.',
  },
  life: {
    hi: '여행·취미·라이프 관심도 {pct:dom.life.eng}. 올해 생활 반경이 넓었던 사람이에요.',
    doer: '라이프 분야에서 아는 것의 {pct:dom.life.exk}를 직접 해 봤어요. 주말이 쉬지 않았던 한 해.',
    gap: '요즘 취미·여행 트렌드는 아는데(인지 {pct:dom.life.aw}) 해 본 건 {pct:dom.life.ex}. ‘언젠가 해 볼 목록’이 풍성해요.',
    lo: '새로운 취미·여행 유행보다는 익숙한 생활 리듬을 지킨 한 해. 루틴 수호자.',
    cold: '라이프 트렌드는 알지만 대부분 ‘굳이?’. 생활 방식이 이미 완성형.',
    pref: '새로운 취미·여행 유행에 대부분 호의적. 같이 놀러 가면 리액션 담당.',
  },
}
for (const [d, c] of Object.entries(DOM)) {
  const k = (s: string) => `dom.${d}.${s}`
  add({ id: `d_${d}_hi`, section: 'domain', priority: 40, group: `dom_${d}`, when: { m: k('eng'), op: '>=', v: 0.62 }, text: c.hi })
  add({ id: `d_${d}_doer`, section: 'domain', priority: 37, group: `dom_${d}`, when: { all: [{ m: k('exk'), op: '>=', v: 0.75 }, { m: k('aw'), op: '>=', v: 0.4 }] }, text: c.doer })
  add({ id: `d_${d}_gap`, section: 'domain', priority: 39, group: `dom_${d}`, when: { all: [{ m: k('aw'), op: '>=', v: 0.6 }, { m: k('ex'), op: '<=', v: 0.2 }] }, text: c.gap })
  add({ id: `d_${d}_lo`, section: 'domain', priority: 28, group: `dom_${d}`, when: { m: k('aw'), op: '<=', v: 0.2 }, text: c.lo })
  add({ id: `d_${d}_cold`, section: 'domain', priority: 33, group: `dom_${d}`, when: { all: [{ m: k('pref'), op: '<=', v: -0.35 }, { m: k('aw'), op: '>=', v: 0.4 }] }, text: c.cold })
  add({ id: `d_${d}_pref`, section: 'domain', priority: 30, group: `dom_${d}`, when: { all: [{ m: k('pref'), op: '>=', v: 0.6 }, { m: k('aw'), op: '>=', v: 0.4 }] }, text: c.pref })
}

// ── gap: 분야 간 대비 · 인지-경험-선호 차이 (2개) ─────────────────
const pair = (a: string, b: string, text: string) => add({
  id: `g_${a}_${b}`, section: 'gap', priority: 45, group: 'g_pair',
  when: { all: [{ m: 'awTopDomain', op: '==', v: a }, { m: 'awLowDomain', op: '==', v: b }, { m: 'awTopMinusLow', op: '>=', v: 0.4 }] }, text,
})
pair('music', 'food', '노래 가사는 줄줄 외우는데 디저트 이름 앞에선 갑자기 외국어를 듣는 표정. 귀는 2026, 입맛은 클래식.')
pair('food', 'music', '올해 디저트 계보는 줄줄 꿰는데 음원 차트는 미지의 세계. 혀는 최신판, 귀는 스테디셀러.')
pair('net', 'issue', '밈은 실시간으로 아는데 경기 결과는 다음 날 밈으로 알게 되는 타입.')
pair('issue', 'net', '경기 결과와 AI 뉴스는 빠삭한데 유행어는 한 박자 늦게 도착. 뉴스는 속보, 밈은 재방송.')
pair('screen', 'life', '화면 속 세상은 훤한데 화면 밖 유행(취미·여행)은 아직 탐험 전. 정주행이 곧 여행이에요.')
pair('life', 'screen', '주말마다 어딘가에서 뭔가를 하느라 화제작 볼 시간이 없었던 사람. 극장보다 현장.')
pair('style', 'issue', '올겨울 패딩 기장은 아는데 월드컵 스코어는 가물가물. 관심의 우선순위가 확실해요.')
pair('issue', 'style', '경기 일정은 외우는데 올겨울 유행 패딩은 처음 듣는 이야기. 유니폼이 곧 패션.')
pair('music', 'issue', '콘서트 일정은 알아도 경기 일정은 모르는 사람. 응원봉은 있어도 응원 도구는 없다.')
pair('net', 'life', '인터넷 속 세상은 전부 아는데 오프라인 취미 유행은 낯설어요. 활동 반경: 화면 전체.')
add({ id: 'g_generic', section: 'gap', priority: 30, group: 'g_pair', when: { m: 'awTopMinusLow', op: '>=', v: 0.45 }, text: '{label:awTopDomain} 인지도는 높은데 {label:awLowDomain}은 거의 미지의 영역. 한 사람 안에 두 개의 시간대가 흐르고 있어요.' })
add({ id: 'g_aw_ex', section: 'gap', priority: 44, group: 'g_awex', when: { m: 'gapAwareTried', op: '>=', v: 0.45 }, text: '아는 것과 해 본 것 사이의 거리가 {pct:gapAwareTried}p. 지식은 풍부하고, 경험은 아껴 둔 상태예요.' })
add({ id: 'g_aw_ex_small', section: 'gap', priority: 32, group: 'g_awex', when: { all: [{ m: 'gapAwareTried', op: '<=', v: 0.15 }, { m: 'awareness', op: '>=', v: 0.4 }] }, text: '아는 것과 해 본 것의 차이가 거의 없어요. 알게 되면 바로 해 보는, 정보와 행동이 일치하는 사람.' })
add({ id: 'g_know_dislike', section: 'gap', priority: 43, group: 'g_pref', when: { m: 'hl.known_disliked', op: '>=', v: 4 }, text: '잘 알면서도 ‘취향 아님’을 고른 항목이 {hl.known_disliked}개. 모르는 게 아니라 알고서 고른 거예요. 확고한 취향의 증거.' })
add({ id: 'g_unknown_curious', section: 'gap', priority: 40, group: 'g_pref', when: { m: 'hl.unknown_curious', op: '>=', v: 4 }, text: '처음 본 항목 {hl.unknown_curious}개에 ‘궁금하다’를 눌렀어요. 이 결과지를 덮고 검색창을 열 확률 높음.' })
add({ id: 'g_known_not_tried', section: 'gap', priority: 36, group: 'g_pref', when: { m: 'hl.known_not_tried', op: '>=', v: 5 }, text: '‘잘 안다’고 답했지만 해 보진 않은 항목이 {hl.known_not_tried}개. 직접 안 해 봐도 잘 아는 것, 그것도 능력이에요.' })
add({ id: 'g_skip_main', section: 'gap', priority: 35, group: 'g_main', when: { m: 'hl.skipped_mainstream', op: '>=', v: 5 }, text: '전국구 화제 중 {hl.skipped_mainstream}개를 조용히 스쳐 보냈어요. 대세에 휩쓸리지 않는 단단한 일정표.' })
add({ id: 'g_early_many', section: 'gap', priority: 41, group: 'g_main', when: { m: 'hl.early_adopter', op: '>=', v: 3 }, text: '유행 전부터 알았던 항목이 {hl.early_adopter}개. 친구들이 알게 됐을 때 당신은 이미 다음 걸 보고 있었어요.' })

// ── axis: 축 해석 (2개) ──────────────────────────────────────────
const axisCopy: [string, string, string, string, string][] = [
  // id, 강한 양수 문구, 강한 음수 문구, 경계 문구, 경계 group
  ['act', 'D 직접파 지수 {axis.act}점. 알게 된 순간 이미 몸이 현관에 가 있어요.', 'W 관전파 지수가 꽤 높아요. 가장 좋은 자리는 늘 관람석이라는 걸 아는 사람.', '직접파와 관전파 사이에서 정확히 반반. 기분 따라 줄도 서고 리뷰도 봐요.', 'ax_act'],
  ['vibe', 'Y 호감파 지수 {axis.vibe}점. 세상의 새로운 것들에게 기본 별점 4점을 주고 시작해요.', 'Q 검수파 성향이 뚜렷해요. 당신의 ‘좋다’는 검수 완료 도장이라 믿을 만해요.', '호감과 검수의 경계선. 좋은 건 좋다고, 아닌 건 아니라고 그때그때 말해요.', 'ax_vibe'],
  ['range', 'O 뷔페파 지수 {axis.range}점. 관심 분야를 고르라면 “전부요”라고 답할 사람.', 'M 한우물파 성향이 뚜렷해요. 넓이보다 깊이, 관심의 우물이 깊어요.', '뷔페와 한 우물 사이. 넓게 보다가도 꽂히면 깊게 들어가요.', 'ax_range'],
  ['path', 'L 광장파 지수 {axis.path}점. 다 같이 아는 그 맛, 다 같이 부르는 그 노래가 좋아요.', 'A 골목파 성향이 뚜렷해요. 남들 모르는 쪽으로 자꾸 발길이 향해요.', '광장과 골목 사이. 대세도 즐기고 숨은 것도 찾아요.', 'ax_path'],
]
for (const [id, pos, neg, border, group] of axisCopy) {
  add({ id: `a_${id}_pos`, section: 'axis', priority: 30, group, when: { m: `axis.${id}`, op: '>=', v: 78 }, text: pos })
  add({ id: `a_${id}_neg`, section: 'axis', priority: 30, group, when: { m: `axis.${id}`, op: '<=', v: 22 }, text: neg })
  add({ id: `a_${id}_border`, section: 'axis', priority: 35, group, when: { m: `axis.${id}.border`, op: '==', v: 1 }, text: border })
}
add({ id: 'a_combo_DQ', section: 'axis', priority: 33, group: 'ax_combo', when: { all: [{ m: 'axis.act', op: '>=', v: 65 }, { m: 'axis.vibe', op: '<=', v: 35 }] }, text: '직접 해 보고 냉정하게 판단하는 조합. 당신의 후기는 친구들 사이에서 공신력이 있어요.' })
add({ id: 'a_combo_WY', section: 'axis', priority: 33, group: 'ax_combo', when: { all: [{ m: 'axis.act', op: '<=', v: 35 }, { m: 'axis.vibe', op: '>=', v: 65 }] }, text: '직접 안 해도 즐거운 조합. 남의 오픈런 영상에도 진심으로 기뻐해 줄 수 있는 사람.' })
add({ id: 'a_combo_MA', section: 'axis', priority: 32, group: 'ax_combo', when: { all: [{ m: 'axis.range', op: '<=', v: 35 }, { m: 'axis.path', op: '<=', v: 35 }] }, text: '한 우물 + 골목길 조합. 당신의 취향은 지도에 잘 안 나오는 곳에 깊게 자리 잡고 있어요.' })
add({ id: 'a_combo_OL', section: 'axis', priority: 32, group: 'ax_combo', when: { all: [{ m: 'axis.range', op: '>=', v: 65 }, { m: 'axis.path', op: '>=', v: 65 }] }, text: '넓게 + 다 같이 조합. 어떤 모임에서도 대화 주제가 떨어지지 않는 사람.' })

// ── room: 방 안 비교 (방 통계가 있을 때만, 2개) ───────────────────
add({ id: 'r_unique_type', section: 'room', priority: 50, group: 'r_type', when: { all: [{ m: 'room.sameType', op: '==', v: 1 }, { m: 'room.n', op: '>=', v: 5 }] }, text: '이 방에서 당신과 같은 유형은 당신 하나뿐이에요. 방 안의 유일한 종.' })
add({ id: 'r_common_type', section: 'room', priority: 45, group: 'r_type', when: { all: [{ m: 'room.sameTypeShare', op: '>=', v: 0.3 }, { m: 'room.n', op: '>=', v: 5 }] }, text: '이 방의 {pct:room.sameTypeShare}가 당신과 같은 유형. 오늘 점심 메뉴 정할 때 다수결은 당신 편이에요.' })
add({ id: 'r_rare_like', section: 'room', priority: 48, group: 'r_rare', when: { m: 'room.rareLikes', op: '>=', v: 2 }, text: '이 방에서 혼자만 좋아한 항목이 {room.rareLikes}개. 방 안의 희귀 취향 보유자예요.' })
add({ id: 'r_rare_like1', section: 'room', priority: 40, group: 'r_rare', when: { m: 'room.rareLikes', op: '==', v: 1 }, text: '이 방에서 당신 혼자 좋아한 게 하나 있어요. 오늘 그 얘기를 꺼내 보면 의외의 동지를 만날지도.' })
add({ id: 'r_aw_top', section: 'room', priority: 44, group: 'r_aw', when: { all: [{ m: 'room.awRankPct', op: '<=', v: 0.2 }, { m: 'room.n', op: '>=', v: 5 }] }, text: '이 방에서 문화 레이더 수신율 상위권. 오늘 대화의 각주 담당이에요.' })
add({ id: 'r_aw_low', section: 'room', priority: 38, group: 'r_aw', when: { all: [{ m: 'room.awRankPct', op: '>=', v: 0.8 }, { m: 'room.n', op: '>=', v: 5 }] }, text: '이 방에서 유행 소음 차단율 상위권. 다른 사람들 얘기를 신선하게 들을 수 있는 특권이 있어요.' })
add({ id: 'r_ex_top', section: 'room', priority: 43, group: 'r_ex', when: { all: [{ m: 'room.exRankPct', op: '<=', v: 0.2 }, { m: 'room.n', op: '>=', v: 5 }] }, text: '이 방에서 직접 경험률 상위권. 오늘 “그거 해 봤어?”의 대답은 대부분 당신이 갖고 있어요.' })
add({ id: 'r_twin', section: 'room', priority: 42, group: 'r_twin', when: { m: 'room.twinSim', op: '>=', v: 0.6 }, text: '이 방에 당신과 취향 결이 아주 비슷한 사람이 있어요(유사도 {pct:room.twinSim}). 방 결과에서 확인해 보세요.' })
add({ id: 'r_far', section: 'room', priority: 30, group: 'r_twin', when: { all: [{ m: 'room.twinSim', op: '<', v: 0.3 }, { m: 'room.n', op: '>=', v: 5 }] }, text: '이 방에서 당신과 비슷한 사람을 찾기 어려워요. 같은 방, 다른 행성.' })
add({ id: 'r_polar_side', section: 'room', priority: 36, group: 'r_polar', when: { m: 'room.minoritySides', op: '>=', v: 2 }, text: '방에서 호불호가 갈린 항목들에서 소수파 쪽에 {room.minoritySides}번 섰어요. 오늘 토론의 키플레이어.' })

// ── items: 실제 응답 하이라이트 ──────────────────────────────────
const gi = (id: string, tag: ItemPhrase['tag'], text: string, priority = 10) => I.push({ id, tag, priority, text })
gi('i_kd', 'known_disliked', '{title}, 잘 알지만 취향은 아니라고 했어요. 모르는 게 아니라 알고서 거른 거예요.')
gi('i_uc', 'unknown_curious', '{title}은(는) 처음 봤지만 궁금하다고 했어요. 결과지 보고 바로 검색해 볼 것.')
gi('i_kn', 'known_not_tried', '{title}, 잘 안다고 했지만 직접 해 본 적은 없어요. 이론만으로 박사 학위.')
gi('i_ea', 'early_adopter', '{title}, 유행 전부터 알았다고 했어요. 이 방의 조기 경보 시스템.')
gi('i_ln', 'loved_niche', '{title}을(를) 좋아한다고 했어요. 아는 사람만 아는 걸 좋아하는 안목.')
gi('i_sm', 'skipped_mainstream', '전국구 화제였던 {title}을(를) 조용히 지나쳤어요. 대세보다 내 일정.')
gi('i_lv', 'loved', '{title}, 직접 해 보고 좋아했어요. 올해 당신의 확실한 행복 하나.')
gi('i_wt', 'why_trend', '{title}이(가) 왜 유행했는지 모르겠다고 했어요. 유행 품질 검수 기록 1건.')

const si = (qid: string, tag: ItemPhrase['tag'], text: string) => I.push({ id: `i_${qid}_${tag}`, tag, qid, priority: 20, text })
si('t_dujjonku', 'known_disliked', '두쫀쿠 대란을 잘 알면서도 취향이 아니라고 했어요. 1만 원짜리 쿠키 앞에서 지갑을 지킨 사람.')
si('t_dujjonku', 'loved', '두쫀쿠를 먹어 보고 좋아했어요. 2026년 1월의 오픈런 줄 어딘가에 당신이 있었을지도.')
si('t_dujjonku', 'why_trend', '두쫀쿠가 왜 유행했는지 모르겠다고 했어요. 쫀득함의 대가로는 너무 비쌌던 걸로.')
si('t_wangsa', 'skipped_mainstream', '1,690만 명이 본 〈왕과 사는 남자〉를 안 봤어요. 대한민국 상위 소수 그룹 입성.')
si('t_wangsa', 'known_not_tried', '〈왕과 사는 남자〉를 잘 알지만 아직 안 봤어요. 결말은 알아도 직접 보면 또 다를 거예요.')
si('t_chamgyo', 'known_disliked', '〈참교육〉을 알지만 취향은 아니라고 했어요. 통쾌함보다 불편함이 먼저 보인 쪽.')
si('t_chamgyo', 'loved', '〈참교육〉을 보고 좋아했어요. 올해의 사이다 한 잔은 확실히 마신 사람.')
si('t_bts', 'loved', 'BTS 컴백을 챙겨 보고 좋아했어요. 3월의 광화문은 당신에게도 축제였어요.')
si('t_lovattack', 'early_adopter', '리센느 ‘LOVE ATTACK’을 역주행 전부터 알았다고 했어요. 진짜 원조 팬의 증거.')
si('t_cortis', 'unknown_curious', 'CORTIS ‘REDRED’는 처음 봤지만 궁금하다고 했어요. 팔랑귀 춤 영상부터 추천.')
si('t_hanroro', 'loved_niche', '한로로를 좋아한다고 했어요. 플레이리스트 한쪽에 조용한 밤이 들어 있는 사람.')
si('t_neukgu', 'loved', '늑구 영상을 찾아보고 좋아했어요. 4월의 9일은 당신에게도 손에 땀을 쥔 추격전.')
si('t_ddalkkak', 'loved', '‘딸깍’을 직접 써 봤고 좋아했어요. 오늘 이 결과도 딸깍 한 번에 나왔어요.')
si('t_sixseven', 'why_trend', '67(식스세븐)이 왜 유행했는지 모르겠다고 했어요. 괜찮아요, 그 질문은 전 세계 어른들이 함께 했어요.')
si('t_gemini', 'loved', '제미나이를 써 보고 좋아했어요. 올해 검색창보다 대화창을 더 많이 연 사람.')
si('t_vibecoding', 'early_adopter', '바이브코딩을 유행 전부터 알았다고 했어요. ‘딸깍 개발’의 1세대.')
si('t_kbo', 'loved', '야구장에 직관 가서 좋아했어요. 1,236만 관중 중 한 명이 바로 당신.')
si('t_worldcup', 'skipped_mainstream', '월드컵 평일 아침 응원을 조용히 지나쳤어요. 그 시간에 출근 루틴을 지킨 진정한 프로.')
si('t_hyrox', 'loved_niche', '하이록스를 좋아한다고 했어요. 러닝으로는 부족했던 체력의 소유자.')
si('t_shanghai', 'loved', '반차 쓰고 상하이를 다녀와서 좋아했어요. 금요일 밤 출국 게이트의 주인공.')
si('t_wakppu', 'why_trend', '왁뿌볼이 왜 유행했는지 모르겠다고 했어요. 깨지는 소리의 행복은 사람마다 다르니까요.')
si('t_minumsa', 'loved_niche', '민음사빵을 좋아한다고 했어요. 빵 사러 갔다가 세계문학 책갈피를 수집하게 된 사람.')
si('t_pdrn', 'loved_niche', 'PDRN·EGF 스킨케어를 좋아한다고 했어요. 성분표부터 읽는 피부 연구원.')
si('t_chiikawa', 'early_adopter', '극장판 치이카와가 뜨기 전부터 알았다고 했어요. 작고 귀여운 것의 조기 발견자.')

const lib: PhraseLibrary = {
  version: 1,
  limits: { headline: 1, summary: 2, domain: 2, gap: 2, axis: 2, room: 2, item: 4 },
  phrases: P,
  items: I,
}
// 무결성 검사: id 중복 금지
const ids = new Set<string>()
for (const x of [...P, ...I]) { if (ids.has(x.id)) throw new Error('중복 id ' + x.id); ids.add(x.id) }
writeFileSync(new URL('../src/packs/culture-2026/phrases.json', import.meta.url), JSON.stringify(lib, null, 1))
console.log(`phrases: ${P.length} 조건부 + ${I.length} 응답 하이라이트 = ${P.length + I.length}`)
