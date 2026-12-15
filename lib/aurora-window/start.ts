import { createGlass } from "@/lib/aurora-window/glass";
import {
  createShrink,
  drawFlat,
  drawScene,
  type SceneSize,
} from "@/lib/aurora-window/scene";
import {
  FRAGMENT_SHADER,
  TIME_CYCLE,
  VERTEX_SHADER,
} from "@/lib/aurora-window/shader";

type Options = {
  name: string;
  // The CSS font-family of the name's typeface, as next/font names it.
  font: string;
};

// The texture units, in order: the sharp scene, its two blurs, the mask of wiped mist and the water beads.
const SAMPLERS = ["uSheet", "uBlur", "uHalo", "uClr", "uWat"] as const;
const SHEET = 0;
const BLUR = 1;
const HALO = 2;
const CLEAR = 3;
const WATER = 4;
// The most pixels the glass is drawn with, on the screen and in the scene behind it: a big, dense screen is drawn at a
// lower resolution instead, which the mist hides.
const PIXEL_BUDGET = 3_200_000;
// The time the shader shows when the visitor prefers less motion: a moment when the curtains spread well.
const STILL_TIME = 40;

type Gpu = {
  textures: WebGLTexture[];
  res: WebGLUniformLocation | null;
  blurPx: WebGLUniformLocation | null;
  haloPx: WebGLUniformLocation | null;
  time: WebGLUniformLocation | null;
  release: () => void;
};

const compile = (gl: WebGLRenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    return shader;
  }
  console.error(
    "The aurora's shader did not compile:",
    gl.getShaderInfoLog(shader)
  );
  gl.deleteShader(shader);
  return null;
};

// The program that draws the glass, over one quad filling the canvas, and a texture for each canvas it reads. Null if
// the GPU refuses any of it: the page then keeps its plain dark background.
const setUpGpu = (gl: WebGLRenderingContext): Gpu | null => {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  const quad = gl.createBuffer();
  if (!(vertex && fragment && program && quad)) {
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(
      "The aurora's shader did not link:",
      gl.getProgramInfoLog(program)
    );
    return null;
  }
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL's useProgram, not a React hook.
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );
  const position = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const textures: WebGLTexture[] = [];
  for (const [unit, sampler] of SAMPLERS.entries()) {
    const texture = gl.createTexture();
    if (!texture) {
      return null;
    }
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    // The canvases are any size, which WebGL 1 only samples without mipmaps and clamped at the edges.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program, sampler), unit);
    textures.push(texture);
  }
  const at = (uniform: string) => gl.getUniformLocation(program, uniform);
  return {
    textures,
    res: at("uRes"),
    blurPx: at("uBlurPx"),
    haloPx: at("uHaloPx"),
    time: at("uTime"),
    release: () => {
      for (const texture of textures) {
        gl.deleteTexture(texture);
      }
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    },
  };
};

// Starts the misted window on a canvas that fills the screen, and returns what stops it. Moving the pointer over the
// glass wipes it, a click or a tap breathes fresh mist on it, and the mist creeps back by itself.
export function startAuroraWindow(
  canvas: HTMLCanvasElement,
  { name, font }: Options
): () => void {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const listening = new AbortController();
  const on = { signal: listening.signal };
  let disposed = false;
  let frame = 0;
  let resizeTimer = 0;
  let demoTimer = 0;
  let gpu: Gpu | null = null;
  const stop = () => {
    disposed = true;
    listening.abort();
    cancelAnimationFrame(frame);
    window.clearTimeout(resizeTimer);
    window.clearTimeout(demoTimer);
    gpu?.release();
  };

  // The name waits for its typeface, but a slow font mustn't keep the sky dark for long: after 2.5 seconds the name is
  // drawn in the fallback face, and drawn again when its own arrives.
  const fontLoaded = document.fonts
    .load(`italic 600 200px ${font}`)
    .catch(() => []);
  const fontReady = Promise.race([
    fontLoaded,
    new Promise((resolve) => window.setTimeout(resolve, 2500)),
  ]);
  const sheet = document.createElement("canvas");
  // dpr here is how many of the canvas's pixels make a CSS pixel, within the budget.
  const size: SceneSize = { width: 0, height: 0, dpr: 1 };
  const measure = () => {
    size.width = canvas.clientWidth;
    size.height = canvas.clientHeight;
    size.dpr = Math.min(
      window.devicePixelRatio || 1,
      2,
      Math.sqrt(PIXEL_BUDGET / (size.width * size.height))
    );
    return size.width > 0 && size.height > 0;
  };
  const onResize = (redraw: () => void) =>
    window.addEventListener(
      "resize",
      () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(redraw, 150);
      },
      on
    );

  const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) {
    const flat = canvas.getContext("2d");
    let drawn = false;
    const drawStill = () => {
      if (disposed || !flat || !measure()) {
        return;
      }
      drawScene(sheet, size, name, font);
      drawFlat(canvas, flat, sheet, size);
      drawn = true;
    };
    fontReady.then(drawStill);
    // Runs before drawStill when the font comes in time, so only a late font draws twice.
    fontLoaded.then(() => {
      if (drawn) {
        drawStill();
      }
    });
    onResize(drawStill);
    return stop;
  }

  gpu = setUpGpu(gl);
  const glass = createGlass();
  const shrink = createShrink();
  let scene: { blur: HTMLCanvasElement; halo: HTMLCanvasElement } | null = null;

  const upload = (unit: number, source: HTMLCanvasElement) => {
    const texture = gpu?.textures[unit];
    if (!texture) {
      return;
    }
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  };
  const sendScene = () => {
    if (!scene) {
      return;
    }
    upload(SHEET, sheet);
    upload(BLUR, scene.blur);
    upload(HALO, scene.halo);
  };
  const render = () => {
    if (!(gpu && scene)) {
      return;
    }
    glass.drawWater();
    upload(CLEAR, glass.clear);
    upload(WATER, glass.water);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(gpu.res, size.width, size.height);
    gl.uniform2f(gpu.blurPx, 1 / scene.blur.width, 1 / scene.blur.height);
    gl.uniform2f(gpu.haloPx, 1 / scene.halo.width, 1 / scene.halo.height);
    gl.uniform1f(
      gpu.time,
      reduce ? STILL_TIME : (performance.now() / 1000) % TIME_CYCLE
    );
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const paint = () => {
    if (disposed) {
      return;
    }
    drawScene(sheet, size, name, font);
    const blur = shrink(sheet, 170);
    scene = { blur, halo: shrink(blur, 48) };
    sendScene();
    render();
  };
  const resize = () => {
    if (!measure()) {
      return;
    }
    canvas.width = Math.round(size.width * size.dpr);
    canvas.height = Math.round(size.height * size.dpr);
    glass.resize(size.width, size.height);
    fontReady.then(paint);
  };
  // Runs before the first paint when the font comes in time, so only a late font paints twice.
  fontLoaded.then(() => {
    if (scene) {
      paint();
    }
  });

  // A wipe the page makes by itself, across the name, to show what the glass does.
  let demo: { t0: number; last: { x: number; y: number } | null } | null = null;
  let breath: { x: number; y: number; t0: number } | null = null;
  let touched = false;
  const runDemo = (now: number) => {
    if (!demo) {
      return;
    }
    const e = (now - demo.t0) / 1300;
    if (e > 1) {
      demo = null;
      return;
    }
    const x = size.width * (0.16 + 0.68 * e);
    const y = size.height * (0.47 + 0.06 * Math.sin(e * Math.PI * 2.2));
    if (demo.last) {
      glass.wipe(demo.last.x, demo.last.y, x, y, glass.wipeRadius() * 1.3);
    }
    demo.last = { x, y };
  };
  const runBreath = (now: number, dt: number) => {
    if (!breath) {
      return;
    }
    const e = (now - breath.t0) / 650;
    if (e > 1) {
      breath = null;
      return;
    }
    glass.breathe(breath.x, breath.y, e, dt);
  };

  let last = 0;
  let creepIn = 0;
  const tick = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    if (scene) {
      runDemo(now);
      runBreath(now, dt);
      glass.update(dt);
      creepIn += dt;
      // Mist creeps back: about seven seconds for a wiped patch to fade by half.
      if (creepIn > 0.4) {
        creepIn = 0;
        glass.creep();
      }
      render();
    }
    frame = requestAnimationFrame(tick);
  };

  // Only the first finger on the glass counts: with two, each would draw a stroke to wherever the other last was.
  let point: { x: number; y: number } | null = null;
  let down: { x: number; y: number; t: number } | null = null;
  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (!event.isPrimary) {
        return;
      }
      touched = true;
      demo = null;
      const x = event.offsetX;
      const y = event.offsetY;
      if (point) {
        glass.wipe(point.x, point.y, x, y, glass.wipeRadius());
      }
      point = { x, y };
      if (reduce) {
        render();
      }
    },
    on
  );
  canvas.addEventListener(
    "pointerleave",
    (event) => {
      if (event.isPrimary) {
        point = null;
      }
    },
    on
  );
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (!event.isPrimary) {
        return;
      }
      touched = true;
      demo = null;
      down = { x: event.offsetX, y: event.offsetY, t: performance.now() };
      point = { x: event.offsetX, y: event.offsetY };
    },
    on
  );
  canvas.addEventListener(
    "pointerup",
    (event) => {
      if (!event.isPrimary) {
        return;
      }
      const x = event.offsetX;
      const y = event.offsetY;
      // A short press that barely moves breathes on the glass instead of wiping it.
      if (
        down &&
        performance.now() - down.t < 300 &&
        Math.hypot(x - down.x, y - down.y) < 8
      ) {
        if (reduce) {
          glass.breatheAtOnce(x, y);
          render();
        } else {
          breath = { x, y, t0: performance.now() };
        }
      }
      down = null;
      // A lifted finger has left the glass; a mouse is still over it.
      if (event.pointerType !== "mouse") {
        point = null;
      }
    },
    on
  );
  // The browser took the pointer for a gesture of its own: the stroke ends, and it was no tap.
  canvas.addEventListener(
    "pointercancel",
    (event) => {
      if (event.isPrimary) {
        down = null;
        point = null;
      }
    },
    on
  );
  // Phones take the GPU away from pages in the background. Asking for it back keeps the canvas usable, but everything
  // the GPU held has to be made again.
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      gpu = null;
    },
    on
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      gpu = setUpGpu(gl);
      sendScene();
      render();
    },
    on
  );

  onResize(resize);
  resize();
  if (!reduce) {
    frame = requestAnimationFrame(tick);
    fontReady.then(() => {
      if (disposed) {
        return;
      }
      demoTimer = window.setTimeout(() => {
        if (!touched) {
          demo = { t0: performance.now(), last: null };
        }
      }, 900);
    });
  }
  return stop;
}
