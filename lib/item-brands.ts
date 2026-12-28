/**
 * Brands compared for any search, on top of those in Coupang's results. Naver only ranks words we
 * send, and wrong guesses get no clicks and drop out, so a list only has to cover its category.
 * Ordered roughly by clicks (checked 2026-12), as a search across two groups uses the front of each.
 * Beauty and the guide items keep their own lists.
 */
const GROUPS = {
  의류: '나이키 리바이스 게스 스투시 폴로 아디다스 버커루 메종키츠네 뉴발란스 지프 잠뱅이 캘빈클라인 커버낫 탑텐 칼하트 스파오 유니클로 지오다노 타미힐피거 언더아머 자라 라코스테 MLB 노스페이스 챔피온 에잇세컨즈 디키즈 무신사 헤지스 톰브라운 휠라 빈폴 닥스 디스커버리 내셔널지오그래픽 코오롱 K2 블랙야크 파타고니아 아크테릭스 네파',
  신발: '나이키 아디다스 뉴발란스 크록스 어그 버켄스탁 컨버스 반스 푸마 아식스 스케쳐스 닥터마틴 휠라 호카 온 살로몬 프로스펙스 미즈노 노스페이스 K2 캠퍼 슈펜 락포트 금강제화 탠디 핏플랍 킨 팀버랜드 헌터 르무통 데상트 써코니',
  잡화: '나이키 MLB 닥스 키플링 잔스포츠 만다리나덕 폴로 캉골 뉴에라 프라다 구찌 투미 롱샴 라코스테 아디다스 쌤소나이트 디스커버리 헤지스 코치 내셔널지오그래픽 루이비통 몽블랑 샤넬 뉴발란스 메트로시티 빈폴 토리버치 언더아머 칼하트 루이까또즈 디올 질스튜어트 타미힐피거 피엘라벤 카시오 스투시 MCM 마이클코어스 휠라 아크테릭스',
  가전: '삼성 LG 로지텍 다이슨 쿠쿠 애플 필립스 샤오미 레이저 커세어 로보락 드리미 테팔 신일 소니 마이크로소프트 레노버 일렉트로룩스 보쉬 HP ASUS 앱코 한성 델 MSI 한경희 파나소닉 브라운 쿠첸 밀레 위닉스 발뮤다 캐리어 유닉스 캐논 엡손 앤커 벨킨 유그린 샌디스크 닌텐도 가민 한일 카시오',
  스포츠: '나이키 아디다스 코베아 미즈노 요넥스 콜맨 헬리녹스 노스페이스 캘러웨이 타이틀리스트 멜킨 언더아머 혼마 다이와 카즈미 K2 블랙야크 코오롱 야마하 지프 핑 테일러메이드 젝시오 던롭 PXG 윌슨 스노우피크 네이처하이크 노스피크 버팔로 로티캠프 빅터 바볼랄 헤드 몰텐 낫소 이고진 삼천리 알톤 시마노 안다르 젝시믹스 아레나',
  출산: '더블하트 하기스 모윰 닥터브라운 헤겐 유미 킨도 팸퍼스 스펙트라 보솜이 유팡 마미포코 스토케 피죤 필립스아벤트 누크 그로미미 토미티피 베이비뵨 릿첼 다이치 조이 브라이택스 싸이벡스 부가부 에르고베이비 코니 매일유업 남양 압타밀 아이배냇 아토팜 궁중비책 베베숲 블랑101 콤비 치코 뽀로로 피셔프라이스 이케아',
  완구: '티니핑 뽀로로 헬로카봇 타요 콩순이 포켓몬 베베핀 레고 시크릿쥬쥬 디즈니 산리오 바비 피카츄 몬치치 브루더 이케아 짱구 또봇 핑크퐁 스누피 스파이더맨 쿠로미 마이멜로디 토미카 실바니안 옥스포드 헬로키티 젤리캣 카카오프렌즈 핫휠 플레이모빌 피셔프라이스 지브리 반다이 건담 맥포머스 플레이도 야마하 라부부 코코멜론',
  가구: '이케아 알레르망 한샘 모던하우스 일룸 데스커 박홍근 리바트 닥스 까사미아 레노마 자주 무인양품 이브자리 두닷 세사 시디즈 코스트코 삼익가구 에이스 시몬스 헬렌스타인 퍼시스 에몬스 소프시스 마켓비 쁘리엘르 동서가구 오늘의집 스피드랙 루나랩 템퍼 지누스 장인가구 듀오백 파로마 필립스 노르딕슬립 바운티풀 오리엔트 카시오',
  생활: '퍼실 프로쉬 액츠 다우니 리큐 비트 살림백서 넬리 크리넥스 유한킴벌리 깨끗한나라 코디 슈가버블 생활공작소 스너글 피죤 샤프란 물먹는하마 홈스타 유한락스 페브리즈 3M 스카치브라이트 코멧 암앤해머 무궁화 테크 아토세이프 잘풀리는집 아이깨끗해 에너자이저 듀라셀 지포 하크 따수미 좋은느낌 라엘 송월 이케아 무인양품',
  주방: '포트메리온 코렐 시라쿠스 에피큐리언 덴비 락앤락 이케아 빌레로이앤보흐 스타벅스 로얄코펜하겐 웨지우드 모던하우스 르크루제 테팔 스타우브 휘슬러 조셉조셉 한국도자기 WMF 행남자기 네오플램 헹켈 트루쿡 키친아트 글라스락 타파웨어 이딸라 광주요 써모스 스탠리 해피콜 실리트 도루코 빅토리녹스 무인양품 자주 옥소 킨토 하리오 보덤 비알레띠 엔젤쿡',
  식품: '맥심 스타벅스 삼양 농심 오뚜기 풀무원 노브랜드 CJ 비비고 동원 하림 G7 카누 일리 롯데 오리온 매일유업 서울우유 빙그레 해태 크라운 청정원 팔도 종가집 샘표 백설 햇반 켈로그 포스트 피코크 컬리 곰곰 조지아 맥스웰 이디야 네스카페 허쉬 페레로로쉐 린트 하겐다즈 동서 담터 코스트코 남양',
  건강: '종근당 락토핏 덴프스 고려은단 여에스더 드시모네 정관장 센트룸 커클랜드 암웨이 솔가 나우푸드 자로우 듀오락 얼라이브 유한양행 오쏘몰 세노비스 일동제약 대웅제약 뉴트리코어 GNC 쏜리서치 라이프익스텐션 뉴트리원 닥터스베스트 비비랩 블랙모어스 캘리포니아골드 스포츠리서치 동국제약 광동 안국건강 허벌라이프 마이프로틴 셀렉스 하이뮨 옵티멈 천호엔케어 한삼인',
  문구: '몽블랑 모나미 라미 제트스트림 양지사 파카 파버카스텔 무인양품 미도리 스테들러 까렌다쉬 워터맨 아이코닉 몰스킨 로이텀 프리즈마 산리오 모닝글로리 스타벅스 신한 제브라 파이롯트 톰보 펜텔 크로스 카웨코 동아 지구화학 짱구 스누피 호보니치 카카오프렌즈 3M 카시오 사쿠라 스타빌로 펜코 코쿠요 윈저앤뉴튼 디즈니 지브리',
  반려: 'ANF 로얄캐닌 힐스 가필드 탐사 퓨리나 이즈칸 웰츠 네츄럴코어 오리젠 아카나 하림펫푸드 건강백서 에버크린 프로플랜 시저 내추럴발란스 나우 페스룸 바잇미 지위픽 뉴트리나 챠오 쉬바 위스카스 그리니즈 템테이션 로우즈 닥터독 유니참 오더락 도기맨 블랙우드 인스팅트 프로베스트 아르르 이케아 샤오미',
  자동차: '불스원 보쉬 지크 현대모비스 쉘 발보린 모빌 모튤 킥스 캐스트롤 리퀴몰리 덴소 미쉐린 카렉스 3M 소낙스 맥과이어스 더클래스 아이나비 파인뷰 만도 한국타이어 금호타이어 레인OK PIAA',
};
type Group = keyof typeof GROUPS;

/** Items with brands of their own that a category list would miss. */
const ITEMS: Record<string, string> = {
  러닝화: '온 나이키 아디다스 뉴발란스 아식스 미즈노 푸마 써코니 호카 스케쳐스 언더아머 살로몬 프로스펙스',
  텀블러: '스타벅스 스탠리 써모스 락앤락 예티 오슬로 조지루시 킨토 미르 모슈 하이드로플라스크',
  노트북: '삼성 레노버 HP LG MSI 한성 에이수스 델 애플 베이직스 에이서',
  칫솔: '오랄비 켄트 왕타 큐라덴 2080 뷰센 메디안 쿤달 콜게이트 헤트라스 루치펠로 큐라프록스',
  우산: '송월 협립 닥스 메트로시티 크로커다일 스누피 블런트',
  뜨개실: '앵콜스 착하면 로완 바늘이야기 리빙퍼니 하마나카 쎄비 솜솜',
  코바늘: '튤립 크로바 하마나카 클로버 니트프로 아디',
  줄넘기: '김수열 아디다스 멜킨 나이키',
  퍼즐: '지브리 디즈니 라벤스부르거 산리오 퍼즐라이프 학산문화사 토이토',
};

// The word itself says more than Coupang's category, which files vitamins under food.
const BY_WORD: [RegExp, Group][] = [
  [/(화|신발|부츠|샌들|슬리퍼|스니커즈|로퍼|구두|크록스)$/, '신발'],
  [/비타민|유산균|오메가|루테인|콜라겐|홍삼|프로틴|단백질보충제|마그네슘|밀크씨슬|글루타치온|비오틴|철분|칼슘|아연$|영양제|프로폴리스/, '건강'],
];

// Coupang's category names, several of which share a department. First match wins.
const BY_CATEGORY: [RegExp, Group][] = [
  [/잡화/, '잡화'],
  [/출산|유아|아동/, '출산'],
  [/패션|의류/, '의류'],
  [/가전|디지털|컴퓨터/, '가전'],
  [/스포츠|레저/, '스포츠'],
  [/완구|취미/, '완구'],
  [/가구|인테리어/, '가구'],
  [/주방/, '주방'],
  [/헬스|건강/, '건강'],
  [/식품/, '식품'],
  [/문구|사무/, '문구'],
  [/반려|애완/, '반려'],
  [/자동차/, '자동차'],
  [/생활/, '생활'],
];

// Keeps a search to about ten Naver requests.
const MAX_BRANDS = 36;
// Below this many of Coupang's ten products, a second category is a stray.
const MIN_SECOND = 3;

const KNOWN = new Set([...Object.values(GROUPS), ...Object.values(ITEMS)].flatMap(list => list.split(' ')));

/** Brands to compare for a search, given the Coupang categories of its results. */
export function itemBrands(query: string, categories: (string | null)[]) {
  const word = query.replace(/\s/g, '');
  const item = Object.keys(ITEMS).find(name => word.endsWith(name));
  if (item) return ITEMS[item].split(' ');
  const byWord = BY_WORD.find(([pattern]) => pattern.test(word))?.[1];
  if (byWord) return GROUPS[byWord].split(' ').slice(0, MAX_BRANDS);

  const counts = new Map<Group, number>();
  for (const category of categories) {
    const group = category && BY_CATEGORY.find(([pattern]) => pattern.test(category))?.[1];
    if (group) counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
  if (!first) return [];
  if (!second || second[1] < MIN_SECOND) return GROUPS[first[0]].split(' ').slice(0, MAX_BRANDS);
  const half = (group: Group) => GROUPS[group].split(' ').slice(0, MAX_BRANDS / 2);
  return [...new Set([...half(first[0]), ...half(second[0])])];
}

const DESCRIPTION =
  /^(남성|여성|남자|여자|남녀|공용|남녀공용|학생|유아|아동|키즈|주니어|성인|아기|강아지|고양이|애견|대용량|대형|중형|소형|특대형|미니|무선|유선|전동|자동|수동|원목|크리스탈|유리|도자기|플라스틱|스텐|스테인리스|스텐레스|실리콘|가죽|천연|국산|국내산|정품|신상|고급|프리미엄|특가|무료|당일|KC인증|가성비|캠핑|버티컬|방수|겨울|여름|봄|가을|귀여운|예쁜|빅사이즈|오버핏|기모|클래식|모던|북유럽|수제|순면|유기농|무농약|햇|\d+(개|매|장|켤레|팩|세트|단|색|p)?)$/i;

/** Whether the first word of a product's name describes it, as in "남성 백팩" or "휴대용 의자". */
export const isDescription = (word: string) =>
  !KNOWN.has(word) && (DESCRIPTION.test(word) || /.(용|형|식)$|..한$/.test(word));

// Brands that are also everyday words, so clicks on the name alone say little.
const EVERYDAY = new Set('자주 코디 테크 비트 헤드 크로스 동아 신한 나우 에이스 포스트 카누 모빌 쉘 온 킨 핑'.split(' '));
/** Whether clicks on this word alone can be taken as clicks on a brand. */
export const isKnownBrand = (word: string) => KNOWN.has(word) && !EVERYDAY.has(word);
