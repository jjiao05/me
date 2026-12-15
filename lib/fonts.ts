import { Fraunces, Instrument_Sans } from "next/font/google";

// The homepage's type: Fraunces italic for the name, Instrument Sans for the rest. Fraunces keeps its optical-size axis,
// as the prototypes had it, so it changes its cut between the small name in the corner and the big one in the sky.
export const fraunces = Fraunces({
  subsets: ["latin"],
  style: "italic",
  axes: ["opsz"],
});

export const instrumentSans = Instrument_Sans({ subsets: ["latin"] });
