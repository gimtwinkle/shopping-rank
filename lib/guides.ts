export type GuideType = {
  name: string;
  /** Replaces "type + item" where Coupang returns other types for it. */
  search?: string;
  /** Searched with a brand to find its product, where "type + item" mostly finds parts. */
  find?: string;
  pro: string;
  con: string;
  /** Recognises products of this type by name. */
  is: RegExp;
};
export type Guide = {
  item: string;
  /** Recognises products of this item by name, where the item's own word isn't enough. */
  noun?: RegExp;
  /** The Naver shopping category its clicks are counted in. */
  naver: string;
  /** Brands compared on Naver, on top of those in Coupang's results. Each had clicks when checked 2026-12. */
  brands: string;
  types: GuideType[];
};

/** Short buying notes for items whose types differ a lot. Written by hand; keep pro and con to one line each. */
const GUIDES: Guide[] = [
  {
    item: '가습기',
    noun: /^(?!.*(호환|교체)).*가습기/,
    naver: '50000003',
    brands: '조지루시 윤남텍 한경희 오아 듀플렉스 쿠쿠 케어팟 벤타 신일 스테나 위닉스 발뮤다 샤오미 필립스 르젠 홈플래닛',
    types: [
      { name: '초음파식', search: '초음파 가습기', pro: '저렴하고 조용해요', con: '물때 관리를 자주 해야 해요', is: /^(?!.*복합).*초음파/ },
      { name: '가열식', pro: '물을 끓여 위생적이에요', con: '전기료와 화상에 주의해야 해요', is: /^(?!.*복합).*(가열|스팀|끓)/ },
      { name: '기화식', pro: '바닥이 잘 젖지 않아요', con: '비싸고 필터 관리가 필요해요', is: /기화/ },
      { name: '복합식', pro: '초음파와 가열을 함께 써요', con: '기능이 많은 만큼 비싼 편이에요', is: /복합|하이브리드/ },
    ],
  },
  {
    item: '에어프라이어',
    noun: /에어프라이/,
    naver: '50000003',
    brands: '닌자 필립스 쿠쿠 테팔 풀무원 키친아트 삼성 쿠진아트 락앤락 한경희 쿠첸 보토 발뮤다 LG 신일 리빙웰',
    types: [
      { name: '바스켓형', pro: '서랍처럼 꺼내 써서 세척이 간편해요', con: '한 번에 많이 굽기 어려워요', is: /^(?!.*(오븐|스팀))/ },
      { name: '오븐형', pro: '넓게 펼쳐 많이 구울 수 있어요', con: '자리를 차지하고 청소가 번거로워요', is: /오븐/ },
      { name: '스팀', pro: '수분을 더해 속이 덜 말라요', con: '비싼 편이고 물통 관리가 필요해요', is: /스팀/ },
    ],
  },
  {
    item: '공기청정기',
    noun: /^(?!.*(호환|교체|리필)).*청정/,
    naver: '50000003',
    brands: 'LG 삼성 다이슨 위닉스 쿠쿠 코웨이 발뮤다 샤오미 캐리어 위니아 필립스 블루에어 오아 SK매직 클레어 벤타',
    types: [
      { name: '필터식', find: '공기청정기', pro: '가장 흔해서 고를 제품이 많아요', con: '필터를 주기적으로 바꿔야 해요', is: /^(?!.*(집진|가습))/ },
      { name: '전기집진식', pro: '집진판을 씻어 다시 쓸 수 있어요', con: '오존 발생량을 확인해야 해요', is: /집진/ },
      { name: '가습 겸용', search: '공기청정기 가습기 겸용', pro: '가습까지 한 대로 해결해요', con: '물통과 필터를 함께 관리해야 해요', is: /가습/ },
    ],
  },
  {
    item: '전기면도기',
    noun: /^(?!.*(호환|면도날)).*면도기/,
    naver: '50000003',
    brands: '필립스 브라운 조아스 파나소닉 샤오미 이즈미',
    types: [
      { name: '회전식', pro: '굴곡진 턱선에 잘 맞아요', con: '바짝 깎는 느낌은 덜할 수 있어요', is: /^(?!.*원블레이드).*(회전|필립스)/ },
      { name: '왕복식', pro: '굵은 수염을 바짝 깎기 좋아요', con: '소리와 진동이 큰 편이에요', is: /왕복|브라운|파나소닉/ },
    ],
  },
  {
    item: '이어폰',
    noun: /이어폰|이어버드|버즈|에어팟|이어커프|이어셋/,
    naver: '50000003',
    brands: 'QCY 삼성 슈어 JBL 소니 브리츠 보스 뱅앤올룹슨 필립스 샤오미 젠하이저 앤커 샥즈 아이리버 낫싱 애플',
    types: [
      { name: '커널형', pro: '바깥 소리를 잘 줄여줘요', con: '오래 끼면 답답할 수 있어요', is: /커널|인이어/ },
      { name: '오픈형', pro: '귀에 살짝 걸쳐 편해요', con: '시끄러운 곳에서는 잘 안 들려요', is: /오픈|이어커프|클립/ },
      { name: '골전도', pro: '운동할 때 주변 소리가 들려요', con: '저음이 약한 편이에요', is: /골전도(?!\s?스타일)/ },
      { name: '유선', pro: '충전이 필요 없고 저렴해요', con: '내 기기의 단자를 확인해야 해요', is: /^(?!.*(무선|블루투스)).*(유선|3\.5|aux|c타입)/i },
    ],
  },
  {
    item: '매트리스',
    naver: '50000004',
    brands: '지누스 에이스 몽제 금성침대 템퍼 시몬스 코웨이 씰리 이케아 브랜드리스 한샘 일룸 에몬스 삼분의일 라클라우드',
    types: [
      { name: '본넬스프링', pro: '탄탄하고 저렴한 편이에요', con: '옆 사람의 움직임이 잘 전해져요', is: /본넬/ },
      { name: '독립스프링', pro: '뒤척여도 흔들림이 덜 전해져요', con: '본넬보다 비싼 편이에요', is: /독립|포켓/ },
      { name: '메모리폼', pro: '몸을 감싸듯 받쳐줘요', con: '여름에는 덥게 느껴질 수 있어요', is: /메모리/ },
      { name: '라텍스', pro: '탄력이 좋아요', con: '무겁고 알레르기를 확인해야 해요', is: /라텍스/ },
    ],
  },
  {
    item: '프라이팬',
    noun: /라이팬|팬|스킬렛/,
    naver: '50000008',
    brands: '테팔 도루코 해피콜 락앤락 키친아트 WMF 스타우브 휘슬러 네오플램 실리트 스켑슐트 롯지',
    types: [
      { name: '코팅', search: '티타늄 코팅 프라이팬', pro: '잘 눌어붙지 않아 쓰기 쉬워요', con: '코팅이 닳으면 바꿔야 해요', is: /^(?!.*(무코팅|논코팅|퓨어|순수|통\s?\d중|스텐|스테인|무쇠|주물))/ },
      { name: '스테인리스', pro: '튼튼해서 오래 써요', con: '예열을 잘해야 눌어붙지 않아요', is: /스텐|스테인|sts|통\s?\d중/i },
      { name: '무쇠', search: '무쇠 후라이팬', pro: '열을 오래 머금어 고기 굽기 좋아요', con: '무겁고 기름칠 관리가 필요해요', is: /무쇠|주철|스킬렛/ },
    ],
  },
  {
    item: '선크림',
    noun: /선크림|썬크림|선\s?(플러스|블록|스크린|에센스|로션|스틱|앰플)|썬/,
    naver: '50000002',
    brands: '',
    types: [
      { name: '무기자차', pro: '눈 시림이 적은 편이에요', con: '바르면 하얗게 보일 수 있어요', is: /무기|미네랄|징크/ },
      { name: '유기자차', pro: '투명하고 가볍게 발리는 편이에요', con: '제품에 따라 눈이 시릴 수 있어요', is: /유기자차/ },
      { name: '혼합자차', pro: '두 종류의 성분을 함께 써요', con: '제품마다 발림과 느낌이 달라요', is: /혼합/ },
    ],
  },
];

const flat = (value: string) => value.replace(/\s/g, '').replace('후라이팬', '프라이팬').replace('썬크림', '선크림');

/** The item a search such as "미니 가습기" or "가열식 가습기" is for, and the type when one is named. */
export function itemFor(query: string): { guide: Guide; type?: GuideType } | undefined {
  const text = flat(query);
  for (const guide of GUIDES) {
    const type = guide.types.find(
      ({ name, search }) => (search && text === flat(search)) || (text.endsWith(guide.item) && text.includes(flat(name))),
    );
    if (type || text.endsWith(guide.item)) return { guide, type };
  }
}

/** Whether a product, by name, is the item and the type if one was chosen. */
export const fitsChoice = ({ guide, type }: { guide: Guide; type?: GuideType }, name: string) =>
  (guide.noun ?? new RegExp(guide.item)).test(name) && (!type || type.is.test(name));

/** The guide to show for a search. None once a type is already chosen. */
export function guideFor(query: string) {
  const found = itemFor(query);
  return found && !found.type ? found.guide : undefined;
}
