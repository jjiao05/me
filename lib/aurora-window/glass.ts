import { context2d } from "@/lib/aurora-window/scene";

// The mask of wiped mist, white where the glass is clear, is kept at a quarter of the screen's size: a wipe is soft
// anyway. The water map, at two thirds, is sharp enough for beads a few pixels across.
const CLEAR_SCALE = 4;
const WATER_SCALE = 1.5;

type Drop = {
  x: number;
  y: number;
  r: number;
  vy: number;
  slide: boolean;
  grow: boolean;
  wobble: number;
  dead: boolean;
};

// The strength for dt seconds of something tuned at a per-frame strength of a on a 60 Hz screen, so that a 120 Hz
// screen, which does it twice as often, ends up no stronger.
const perFrame = (a: number, dt: number) => 1 - (1 - a) ** (dt * 60);

const bead = (x: number, y: number, r: number): Drop => ({
  x,
  y,
  r,
  vy: 0,
  slide: false,
  grow: false,
  wobble: Math.random() * 6,
  dead: false,
});

// One bead as a tiny normal map, stamped into the water map for each bead: red and green hold its surface normal, blue
// how much of the pixel it covers.
const beadSprite = () => {
  const n = 64;
  const sprite = document.createElement("canvas");
  sprite.width = n;
  sprite.height = n;
  const x = context2d(sprite);
  const image = x.createImageData(n, n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / (n / 2) - 1;
      const v = (j + 0.5) / (n / 2) - 1;
      const k = (j * n + i) * 4;
      image.data[k] = 128 + u * 127;
      image.data[k + 1] = 128 + v * 127;
      image.data[k + 2] = 255;
      image.data[k + 3] =
        Math.max(0, Math.min(1, (1 - Math.hypot(u, v)) * 20)) * 255;
    }
  }
  x.putImageData(image, 0, 0);
  return sprite;
};

export type Glass = ReturnType<typeof createGlass>;

// The pane of glass in front of the night: the mist on it, where it has been wiped, and the beads of water that
// gather, swell and run down it. Positions are in CSS pixels.
export function createGlass() {
  const clear = document.createElement("canvas");
  const clearX = context2d(clear);
  const water = document.createElement("canvas");
  const waterX = context2d(water);
  const sprite = beadSprite();
  let width = 0;
  let height = 0;
  let drops: Drop[] = [];
  let growIn = 0;

  const maxDrops = () => (width < 700 ? 150 : 320);
  const spawn = (n: number) => {
    for (let i = 0; i < n; i++) {
      drops.push(
        bead(
          Math.random() * width,
          Math.random() * height,
          1.6 + Math.random() ** 2.2 * 3.2
        )
      );
    }
  };
  // a is how much of the mist one stroke takes off.
  const clearAt = (x: number, y: number, r: number, a: number) => {
    const cx = x / CLEAR_SCALE;
    const cy = y / CLEAR_SCALE;
    const rr = Math.max(1, r / CLEAR_SCALE);
    const g = clearX.createRadialGradient(cx, cy, 0, cx, cy, rr);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.55, `rgba(255,255,255,${a * 0.8})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    clearX.fillStyle = g;
    clearX.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  };
  // Mist laid back over a round patch, a thick at the centre and edge at seven tenths of the way out.
  const mistAt = (x: number, y: number, r: number, a: number, edge: number) => {
    const cx = x / CLEAR_SCALE;
    const cy = y / CLEAR_SCALE;
    const rr = Math.max(1, r / CLEAR_SCALE);
    const g = clearX.createRadialGradient(cx, cy, 0, cx, cy, rr);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(0.7, `rgba(0,0,0,${edge})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    clearX.fillStyle = g;
    clearX.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  };

  const resize = (w: number, h: number) => {
    width = w;
    height = h;
    clear.width = Math.ceil(w / CLEAR_SCALE);
    clear.height = Math.ceil(h / CLEAR_SCALE);
    water.width = Math.ceil(w / WATER_SCALE);
    water.height = Math.ceil(h / WATER_SCALE);
    // A new size starts with the pane misted over and freshly beaded.
    clearX.fillStyle = "#000";
    clearX.fillRect(0, 0, clear.width, clear.height);
    drops = [];
    spawn(Math.round(maxDrops() * 0.7));
  };

  const wipeRadius = () =>
    Math.max(26, Math.min(62, Math.min(width, height) * 0.065));

  // A stroke from one point to the next, in dabs close enough to blend. It takes the beads it passes with it.
  const wipe = (x0: number, y0: number, x1: number, y1: number, r: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * 0.3)));
    for (let i = 1; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      clearAt(x, y, r, 0.5);
      drops = drops.filter(
        (d) => (d.x - x) ** 2 + (d.y - y) ** 2 > (r * 0.85) ** 2
      );
    }
  };

  // A breath spreading over the glass, e from 0 to 1 as it grows; called on each frame, dt seconds apart, while it does.
  const breathe = (x: number, y: number, e: number, dt: number) =>
    mistAt(
      x,
      y,
      (0.2 + 0.8 * e) * Math.min(width, height) * 0.42,
      perFrame(0.3, dt),
      perFrame(0.22, dt)
    );
  // The same breath in one go, when the visitor prefers less motion.
  const breatheAtOnce = (x: number, y: number) =>
    mistAt(x, y, Math.min(width, height) * 0.42, 1, 0.85);

  // Mist creeps back over the whole pane, a little at each call.
  const creep = () => {
    clearX.fillStyle = "rgba(0,0,0,0.04)";
    clearX.fillRect(0, 0, clear.width, clear.height);
  };

  const update = (dt: number) => {
    if (drops.length < maxDrops()) {
      spawn(2);
    }
    growIn -= dt;
    if (growIn < 0) {
      // About one bead a second starts to swell until it runs on a laptop's screen: more on a bigger pane.
      growIn =
        (0.7 + Math.random() * 0.8) * Math.sqrt(1_024_000 / (width * height));
      const still = drops.filter((d) => !(d.slide || d.grow) && d.r > 2.4);
      const pick = still[Math.floor(Math.random() * still.length)];
      if (pick) {
        pick.grow = true;
      }
    }
    const born: Drop[] = [];
    for (const d of drops) {
      if (d.grow && !d.slide) {
        d.r += dt * 4.5;
        if (d.r > 5.4) {
          d.slide = true;
          d.grow = false;
        }
      }
      if (!d.slide) {
        continue;
      }
      // Running drops stall now and then, the way water snags on glass.
      d.vy =
        Math.random() < dt * 1.6
          ? d.vy * 0.15
          : Math.min(d.vy + 320 * dt, 50 + d.r * 24);
      d.y += d.vy * dt;
      d.x += Math.sin(d.y * 0.045 + d.wobble) * 15 * dt;
      d.r = Math.max(2.2, d.r - dt * 0.3);
      // A running drop clears a trail through the mist and leaves small beads behind.
      clearAt(d.x, d.y - d.r * 0.6, d.r * 1.25, perFrame(0.4, dt));
      if (Math.random() < dt * 4) {
        born.push(
          bead(
            d.x + (Math.random() - 0.5) * d.r,
            d.y - d.r * 2.2,
            1.4 + Math.random() * 0.9
          )
        );
      }
      // It swallows the still beads in its path, and grows.
      for (const o of drops) {
        if (o === d || o.dead || o.slide) {
          continue;
        }
        if ((o.x - d.x) ** 2 + (o.y - d.y) ** 2 < (o.r + d.r) ** 2) {
          o.dead = true;
          d.r = Math.min(11, Math.hypot(d.r, o.r));
        }
      }
      if (d.y - d.r > height) {
        d.dead = true;
      }
    }
    drops = drops.filter((d) => !d.dead).concat(born);
  };

  const drawWater = () => {
    // Bare glass: a normal straight out of the pane, and no water.
    waterX.setTransform(1, 0, 0, 1, 0, 0);
    waterX.fillStyle = "rgb(128,128,0)";
    waterX.fillRect(0, 0, water.width, water.height);
    waterX.setTransform(1 / WATER_SCALE, 0, 0, 1 / WATER_SCALE, 0, 0);
    for (const d of drops) {
      // A running drop is drawn out a little along its path.
      const ry = d.slide ? d.r * 1.2 : d.r;
      waterX.drawImage(sprite, d.x - d.r, d.y - ry, d.r * 2, ry * 2);
    }
  };

  return {
    clear,
    water,
    resize,
    wipeRadius,
    wipe,
    breathe,
    breatheAtOnce,
    creep,
    update,
    drawWater,
  };
}
