type Props = {
  // In px: the glint's arms, the diamond at its heart, and the two glows around it.
  spike: number;
  dot: number;
  halo: number;
  glow: number;
};

// A note's star: a four-pointed glint around a diamond, which turns white when its button (a group) is hovered.
export function NoteStar({ spike, dot, halo, glow }: Props) {
  return (
    <>
      <span
        aria-hidden
        className="absolute top-1/2 left-1/2 w-[1.5px] -translate-1/2 bg-[linear-gradient(transparent,#E4FFFA,transparent)]"
        style={{ height: spike }}
      />
      <span
        aria-hidden
        className="absolute top-1/2 left-1/2 h-[1.5px] -translate-1/2 bg-[linear-gradient(90deg,transparent,#E4FFFA,transparent)]"
        style={{ width: spike }}
      />
      <span
        aria-hidden
        className="absolute top-1/2 left-1/2 -translate-1/2 rotate-45 bg-[#E4FFFA] group-hover:bg-white"
        style={{
          width: dot,
          height: dot,
          boxShadow: `0 0 ${halo}px #8DEEE9, 0 0 ${glow}px rgba(141, 238, 233, .55)`,
        }}
      />
    </>
  );
}
