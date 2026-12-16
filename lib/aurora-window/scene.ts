export type SceneSize = { width: number; height: number; dpr: number };

export function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("The browser gave no 2D context for the aurora's canvas");
  }
  return context;
}

// Park and Miller's generator, so the stars are the same on every visit. Its products stay below 2^53, so doubles
// hold them exactly.
const seeded = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };
};

// The name as large as the screen allows, narrowed if it would run off the sides.
const fitName = (
  x: CanvasRenderingContext2D,
  name: string,
  font: string,
  { width, height }: SceneSize
) => {
  let size = Math.min(width * 0.3, height * 0.44);
  x.font = `italic 600 ${size}px ${font}`;
  const measured = x.measureText(name).width;
  if (measured > width * 0.88) {
    size *= (width * 0.88) / measured;
    x.font = `italic 600 ${size}px ${font}`;
  }
  return size;
};

// The sky beyond the glass, its stars and the glowing name. The aurora and the hill are drawn by the shader.
export function drawScene(
  sheet: HTMLCanvasElement,
  size: SceneSize,
  name: string,
  font: string
) {
  const { width, height, dpr } = size;
  sheet.width = Math.round(width * dpr);
  sheet.height = Math.round(height * dpr);
  const x = context2d(sheet);
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sky = x.createLinearGradient(0, 0, 0, height);
  // A night a little bluer than the palette's teal, so the aurora's colours stand out against it.
  sky.addColorStop(0, "#030818");
  sky.addColorStop(0.6, "#061A2A");
  sky.addColorStop(1, "#0B2C35");
  x.fillStyle = sky;
  x.fillRect(0, 0, width, height);
  const random = seeded(48_271_009);
  const unit = Math.max(0.8, Math.min(width, height) / 800);
  x.fillStyle = "#CEF8F7";
  for (let i = 0; i < 180; i++) {
    const s = (random() < 0.88 ? 1 : 1.7) * unit;
    x.globalAlpha = 0.15 + random() ** 2 * 0.7;
    x.fillRect(random() * width, random() * height * 0.82, s, s);
  }
  x.globalAlpha = 1;
  // The name burns in the sky like a neon sign: a wide mint glow, then a pale core.
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  const fontSize = fitName(x, name, font, size);
  const baseline = height * 0.5 + fontSize * 0.24;
  x.shadowColor = "rgba(141,238,233,0.75)";
  x.shadowBlur = fontSize * 0.16 * dpr;
  x.fillStyle = "#B2F9EB";
  x.fillText(name, width / 2, baseline);
  x.shadowColor = "rgba(206,248,247,0.9)";
  x.shadowBlur = fontSize * 0.05 * dpr;
  x.fillStyle = "#E4FFFA";
  x.fillText(name, width / 2, baseline);
  x.shadowBlur = 0;
}

// Halving again and again is a cheap, smooth blur once the shader samples it with a few taps. The canvases are kept and
// reused when the scene is drawn again at another size.
export function createShrink() {
  const chains = new Map<number, HTMLCanvasElement[]>();
  return (source: HTMLCanvasElement, maxWidth: number) => {
    let chain = chains.get(maxWidth);
    if (!chain) {
      chain = [];
      chains.set(maxWidth, chain);
    }
    let current = source;
    let width = source.width;
    let height = source.height;
    for (let step = 0; width > maxWidth; step++) {
      width = Math.max(1, Math.floor(width / 2));
      height = Math.max(1, Math.floor(height / 2));
      let next = chain[step];
      if (!next) {
        next = document.createElement("canvas");
        chain.push(next);
      }
      if (next.width !== width || next.height !== height) {
        next.width = width;
        next.height = height;
      }
      const x = context2d(next);
      x.imageSmoothingQuality = "high";
      x.drawImage(current, 0, 0, width, height);
      current = next;
    }
    return current;
  };
}

// Without WebGL the glass stays clear and still: the sky and the name, a band in the aurora's colours, and the hill.
export function drawFlat(
  canvas: HTMLCanvasElement,
  x: CanvasRenderingContext2D,
  sheet: HTMLCanvasElement,
  { width, height, dpr }: SceneSize
) {
  canvas.width = sheet.width;
  canvas.height = sheet.height;
  x.drawImage(sheet, 0, 0);
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const band = x.createLinearGradient(0, height * 0.05, 0, height * 0.48);
  band.addColorStop(0, "rgba(143,77,255,0)");
  band.addColorStop(0.5, "rgba(143,77,255,0.16)");
  band.addColorStop(0.82, "rgba(51,255,128,0.3)");
  band.addColorStop(0.95, "rgba(255,77,158,0.22)");
  band.addColorStop(1, "rgba(255,77,158,0)");
  x.globalCompositeOperation = "lighter";
  x.fillStyle = band;
  x.fillRect(0, height * 0.05, width, height * 0.43);
  x.globalCompositeOperation = "source-over";
  x.fillStyle = "#02090B";
  x.beginPath();
  x.moveTo(0, height);
  for (let px = 0; px <= width; px += 6) {
    const u = px / height;
    x.lineTo(
      px,
      height *
        (0.86 -
          0.03 * Math.sin(u * 1.7 + 0.6) -
          0.018 * Math.sin(u * 4.3 + 1.3))
    );
  }
  x.lineTo(width, height);
  x.fill();
}
