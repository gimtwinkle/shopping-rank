/**
 * Brands added to beauty searches, on top of those in Coupang's results.
 * Picked because each had Naver clicks with typical items (checked 2026-12). First match wins.
 */
const GROUPS: [RegExp, string][] = [
  // 향수
  [/향수|퍼퓸|코롱/, '샤넬 디올 조말론 딥디크 바이레도 르라보 입생로랑 톰포드 크리드 이솝 탬버린즈 논픽션 구찌 불가리 랑방 존바바토스 클린 메르세데스벤츠 에르메스 끌로에 버버리 산타마리아노벨라'],
  // 헤어
  [/샴푸|린스|트리트먼트|헤어|두피|염색|컨디셔너/, '헤드앤숄더 아모스 케라스타즈 TS 라보에이치 닥터그루트 아베다 려 쿤달 닥터포헤어 케라시스 어노브 팬틴 밀본 엘라스틴 츠바키 실크테라피 로레알'],
  // 바디, 핸드, 립케어
  [/립밤|립케어|핸드|바디|풋크림|비누/, '록시땅 이솝 카밀 비욘드 탬버린즈 논픽션 아트릭스 디올 뉴트로지나 바세린 니베아 일리윤 세타필 아비노 유리아쥬 버츠비 해피바스 도브'],
  // 색조
  [/섀도우|립|틴트|쿠션|파운데이션|마스카라|라이너|블러셔|치크|팔레트|컨실러|브로우|파우더|메이크업|하이라이터|프라이머/, '샤넬 디올 입생로랑 헤라 정샘물 나스 바비브라운 에뛰드 클리오 롬앤 데이지크 바닐라코 미샤 페리페라 웨이크메이크 티르티르 어뮤즈 삐아'],
  // 스킨케어
  [/크림|토너|스킨|세럼|앰플|에센스|로션|클렌징|마스크팩|팩$|패드|미스트/, '닥터지 키엘 토리든 바이오더마 에스트라 달바 비오레 셀퓨전씨 조선미녀 라로슈포제 설화수 이니스프리 AHC 아누아 피지오겔 구달 라운드랩 메디힐'],
];

// Anything else in beauty gets the leading brands of every group.
const MIXED = [...new Set(GROUPS.flatMap(([, brands]) => brands.split(' ').slice(0, 8)))];

export const beautyBrands = (query: string) => GROUPS.find(([pattern]) => pattern.test(query))?.[1].split(' ') ?? MIXED;
