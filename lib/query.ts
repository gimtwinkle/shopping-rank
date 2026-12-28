const INITIALS = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const VOWELS = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const FINALS = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
// A consonant, a vowel, then a final consonant unless it starts the next syllable.
const SPLIT = /([ㄱ-ㅎ])\s?([ㅏ-ㅣ])(?:([ㄱ-ㅎ])(?!\s?[ㅏ-ㅣ]))?/g;

function join(split: string, initial: string, vowel: string, final = '') {
  const i = INITIALS.indexOf(initial);
  const f = FINALS.indexOf(final);
  return i < 0 || f < 0 ? split : String.fromCharCode(0xac00 + (i * 21 + VOWELS.indexOf(vowel)) * 28 + f);
}

/** Repairs Hangul that arrives split into letters: shops return unrelated products for it. */
export function cleanQuery(input: string) {
  return input
    .normalize('NFC') // Some devices send 섀 as separate letters that look identical on screen.
    .replace(SPLIT, join)
    .replace(/[쉐셰쇄새]도우/g, '섀도우') // Naver counts each spelling separately.
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 50);
}
