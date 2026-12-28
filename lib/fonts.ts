import { Fraunces, Instrument_Sans, Noto_Serif_SC } from "next/font/google";
import type { Locale } from "next-intl";

// The site's type: Fraunces for the name, dates and numbers, Instrument Sans for the rest. Fraunces keeps its
// optical-size axis, as the prototypes had it, so it changes its cut between the small name in the corner and the big
// one in the sky. The italic's variable lets CSS reach it where a class can't, as in the numbers of a note's lists.
export const fraunces = Fraunces({
  subsets: ["latin"],
  style: "italic",
  axes: ["opsz"],
  variable: "--font-fraunces-italic",
});

export const frauncesUpright = Fraunces({ subsets: ["latin"], axes: ["opsz"] });

export const instrumentSans = Instrument_Sans({ subsets: ["latin"] });

// Chinese comes in about a hundred slices by Unicode range, of which a browser downloads only those its page's
// characters fall in, so nothing is preloaded.
export const notoSerifSC = Noto_Serif_SC({ preload: false });

// A note's title and its one-line answer, in a serif made for the note's language.
export const noteSerif = (locale: Locale) =>
  locale === "zh" ? notoSerifSC : frauncesUpright;
