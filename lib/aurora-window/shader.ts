export const VERTEX_SHADER =
  "attribute vec2 aPos;varying vec2 vUv;void main(){vUv=aPos*0.5+0.5;gl_Position=vec4(aPos,0.0,1.0);}";

// uTime wraps after this many seconds, so its float keeps its precision on a page left open all day. The shader's
// speeds are picked so that everything it moves is back where it started when it wraps, and the wrap doesn't show.
export const TIME_CYCLE = 600;

// The glass and the night beyond it. uSheet is the sky with its stars and the name, drawn in 2D, and uBlur and uHalo
// are it blurred twice; uClr is the mask of wiped mist and uWat the beads of water. The aurora and the hill are drawn
// here, so that the aurora can move. Phones without high precision in fragment shaders still compile it.
export const FRAGMENT_SHADER = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform sampler2D uSheet;
uniform sampler2D uBlur;
uniform sampler2D uHalo;
uniform sampler2D uClr;
uniform sampler2D uWat;
uniform vec2 uRes;
uniform vec2 uBlurPx;
uniform vec2 uHaloPx;
uniform float uTime;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hash1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
// Smooth noise that repeats every 288. The rays drift through it at 0.96 and 1.44 a second: 576 and 864 in a cycle of
// uTime, whole repeats.
float noise1(float x){ float i = floor(x), f = fract(x); return mix(hash1(mod(i, 288.0)), hash1(mod(i + 1.0, 288.0)), f * f * (3.0 - 2.0 * f)); }
// A whole turn over a cycle of uTime: sin(t * n * CYCLE) is back where it started when uTime wraps.
const float CYCLE = 6.2831853 / ${TIME_CYCLE.toFixed(1)};
vec3 tap5(sampler2D t, vec2 st, vec2 o){
  return (texture2D(t, st).rgb * 2.0 + texture2D(t, st + o).rgb + texture2D(t, st - o).rgb
    + texture2D(t, st + vec2(o.x, -o.y)).rgb + texture2D(t, st + vec2(-o.x, o.y)).rgb) / 6.0;
}
// Mist at night is lit twice: faintly by the room behind the viewer, and by every light outside, which it spreads into a halo.
vec3 mistLight(vec2 st){ return tap5(uBlur, st, uBlurPx * 0.8) * 0.45 + tap5(uHalo, st, uHaloPx * 1.2) * 0.85 + vec3(0.03, 0.068, 0.064); }
// The colours the aurora glows in, each from a gas at its own height: green from oxygen low down, red from oxygen higher
// up, and the pinks, violets and blues of nitrogen, along lower edges and in sunlit tops.
const vec3 GREEN = vec3(0.2, 1.0, 0.5);
const vec3 TEAL = vec3(0.14, 0.92, 0.75);
const vec3 PINK = vec3(1.0, 0.28, 0.6);
const vec3 VIOLET = vec3(0.64, 0.24, 1.0);
const vec3 RED = vec3(1.0, 0.12, 0.3);
const vec3 BLUE = vec3(0.28, 0.5, 1.0);
// One curtain of aurora in its own frame: x runs along it and d is the height above its lower edge. Brightest along that
// edge and fading upward over h in fine rays that drift along it. Its colour follows height: low in a fringe fr high along
// the edge, mid through the body, and top in a crown that reaches higher, so the curtain fades up into it; the crown is
// more diffuse than the body, so the rays mark it less. A top brighter than 1 makes a stronger crown. soft blurs the
// edge and evens out the rays, as the mist does.
vec3 curtain(float x, float d, float h, float t, float soft, float seed, vec3 low, vec3 mid, vec3 top, float fr){
  float rays = mix(noise1(x * 60.0 + t * 0.6 + seed) * 0.6 + noise1(x * 160.0 - t * 0.9 + seed * 3.0) * 0.4, 0.5, clamp(soft * 25.0, 0.0, 1.0));
  float up = max(d, 0.0), hr = h * (0.5 + rays);
  float body = exp(-up / hr), crown = exp(-up / (hr * 2.2)) * (1.0 - body);
  vec3 c = mix(low, mid, smoothstep(0.0, fr + soft * 0.4, up)) * body * (0.3 + 0.8 * rays) + top * crown * (0.5 + 0.6 * rays) * 1.5;
  return c * smoothstep(-0.006 - soft, 0.004 + soft * 0.5, d);
}
// The forest on the hill below the sky: a low ridge with pines along it. Through the mist the pines melt into the hill,
// so the soft version only raises the ridge by about their average height.
float hillTop(float x, float soft){
  float h = 0.14 + 0.03 * sin(x * 1.7 + 0.6) + 0.018 * sin(x * 4.3 + 1.3) + 0.006 * sin(x * 11.0);
  if (soft > 0.0) return h + 0.02;
  // A pine is no wider than a cell and a half, so each pixel need only look at its own cell and the two beside it.
  float sp = 0.022, cell = floor(x / sp), t = 0.0;
  for (int k = -1; k <= 1; k++) {
    float id = cell + float(k), r = hash1(id + 7.0);
    float th = step(0.2, r) * (0.025 + 0.05 * fract(r * 7.13));
    t = max(t, th - abs(x - (id + 0.5 + (fract(r * 3.7) - 0.5) * 0.6) * sp) * 4.0);
  }
  return h + t;
}
// A night when the aurora fills the sky: five curtains spread across any shape of screen, their lower edges running at
// angles of their own so that they cross. The rays stay upright, as they do in the sky, along the field lines. Each
// curtain has colours of its own: green, teal, violet, green and pink bodies under red, violet and blue crowns.
vec3 aurora(vec2 q, float t, float soft){
  vec3 col = vec3(0.0);
  float aspect = uRes.x / uRes.y;
  for (int i = 0; i < 5; i++) {
    float f = float(i), r = hash1(f * 5.3 + 1.0);
    float dx = q.x - aspect * (0.1 + f * 0.2);
    float e = 0.26 + 0.42 * fract(r * 7.0) + (r - 0.5) * 0.9 * dx
      + 0.05 * sin(q.x * 2.3 + t * 11.0 * CYCLE + f * 2.0) + 0.02 * sin(q.x * 6.1 - t * 19.0 * CYCLE + f)
      + 0.008 * sin(q.x * 15.0 + t * 48.0 * CYCLE);
    float flow = 0.45 + 0.55 * sin(q.x * 2.8 - t * (38.0 + f * 10.0) * CYCLE + f * 1.9);
    vec3 low = PINK, mid = GREEN, top = VIOLET * 1.2;
    if (i == 1) { low = GREEN; mid = TEAL; top = RED * 1.4; }
    if (i == 2) { mid = VIOLET; top = BLUE * 1.2; }
    if (i == 3) { top = RED * 1.4; }
    if (i == 4) { low = GREEN; mid = PINK; }
    col += curtain(q.x + f * 4.0, q.y - e, 0.12 + 0.12 * fract(r * 11.0), t * 1.6, soft, f * 13.0, low, mid, top, 0.012) * flow * (1.0 - smoothstep(0.45, 0.8, abs(dx))) * 0.55;
  }
  return col;
}
vec3 sharpAt(vec2 st, vec2 q){
  vec3 col = texture2D(uSheet, st).rgb + aurora(q, uTime, 0.0);
  float h = hillTop(q.x, 0.0);
  return mix(col, vec3(0.008, 0.035, 0.045), 1.0 - smoothstep(h - 1.0 / uRes.y, h + 1.0 / uRes.y, q.y));
}
vec3 fogAt(vec2 st, vec2 q){
  // The dark hill takes away the sky's light at the foot of the pane, so the mist there is dimmer too.
  float top = hillTop(q.x, 1.0), hill = 1.0 - smoothstep(top - 0.05, top + 0.05, q.y);
  return mistLight(st) * (1.0 - 0.55 * hill) + aurora(q, uTime, 0.06) * 0.7 * (1.0 - 0.8 * hill);
}
void main(){
  vec2 st = vec2(vUv.x, 1.0 - vUv.y);
  // The same place in screen heights, up from the bottom, for what the shader draws itself.
  vec2 q = vec2(vUv.x * uRes.x / uRes.y, vUv.y);
  float c = smoothstep(0.1, 0.72, texture2D(uClr, st).r);
  float g = hash(floor(gl_FragCoord.xy / 1.5)) - 0.5;
  vec3 col = mix(fogAt(st, q) + g * 0.03, sharpAt(st, q), c);
  vec3 w = texture2D(uWat, st).rgb;
  if (w.b > 0.02) {
    vec2 n = (w.rg - 0.5) * 2.0;
    float l = clamp(length(n), 0.0, 1.0);
    vec2 bend = n * vec2(uRes.y / uRes.x, 1.0) * 0.05;
    vec3 N = normalize(vec3(n, sqrt(max(0.0, 1.0 - l * l)) + 0.001));
    float spec = pow(max(dot(N, normalize(vec3(-0.4, -0.55, 0.75))), 0.0), 30.0);
    // A bead is a tiny lens: it shows the scene behind it sharp, upside down and shrunk.
    vec3 thru = sharpAt(st - bend, q - vec2(bend.x * uRes.x / uRes.y, -bend.y)) * 1.25 + vec3(0.02, 0.05, 0.045);
    thru *= 1.0 - 0.35 * smoothstep(0.6, 1.0, l);
    col = mix(col, thru + spec * vec3(0.75, 1.0, 0.95) * 0.85, w.b);
  }
  gl_FragColor = vec4(min(col, 1.0), 1.0);
}`;
