"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { startAuroraWindow } from "@/lib/aurora-window/start";
import { fraunces } from "@/lib/fonts";

// The homepage's misted window, with the aurora and the name beyond it. A canvas with nothing in it, which screen
// readers pass over: the page gives the name as text too.
export function AuroraWindow() {
  const t = useTranslations("home");
  const name = t("name");
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvas.current) {
      return;
    }
    return startAuroraWindow(canvas.current, {
      name,
      font: fraunces.style.fontFamily,
    });
  }, [name]);

  return (
    <canvas
      className="absolute inset-0 block size-full cursor-crosshair touch-none"
      ref={canvas}
    />
  );
}
