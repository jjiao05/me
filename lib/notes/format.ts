// Notes are written in Chinese, whichever language the page around them is in.
export const NOTE_LANG = "zh-CN";

const DIGITS = "零一二三四五六七八九";
const PLACES = ["", "十", "百", "千"];

// 24 is 二十四 and 101 一百零一; ten to nineteen drop the leading 一, as they're said: 十二, not 一十二.
const chineseNumber = (n: number): string => {
  if (n < 20) {
    return n < 10 ? DIGITS[n] : `十${n % 10 ? DIGITS[n % 10] : ""}`;
  }
  const digits = [...String(n)].map(Number);
  let out = "";
  let gap = false;
  for (const [i, digit] of digits.entries()) {
    if (digit === 0) {
      gap = true;
    } else {
      out += `${gap ? "零" : ""}${DIGITS[digit]}${PLACES[digits.length - 1 - i]}`;
      gap = false;
    }
  }
  return out;
};

// A session's number as the page's language says it: 二十四 in 第二十四次, 24 in English.
export const sessionNumber = (n: number, locale: string) =>
  locale === "zh" && n < 10_000 ? chineseNumber(n) : String(n);

// 2026-12-16 as the notes write a day in either language: 2026.12.16.
export const dotted = (date: string) => date.replaceAll("-", ".");
