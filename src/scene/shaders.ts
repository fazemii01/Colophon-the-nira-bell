export const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SKY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform float uScroll;
  uniform float uStorm;
  uniform float uUnderwater;
  uniform float uDawn;
  uniform float uLightning;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(17.2, 9.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;

    // Archival paper grain
    float fiber = noise(uv * vec2(260.0, 140.0)) * 0.045 + noise(uv * vec2(620.0, 620.0)) * 0.025;

    // Slow drifting sumi-e ink clouds
    vec2 cloudUv = vec2(uv.x * 2.6 + uTime * 0.018, uv.y * 1.9);
    float wash = fbm(cloudUv + vec2(fbm(cloudUv * 1.5 - uTime * 0.01) * 0.6));

    // Dusk ink-wash palette (warm archival bone to charcoal)
    vec3 duskTop = vec3(0.085, 0.085, 0.078);
    vec3 duskHorizon = vec3(0.26, 0.245, 0.22);

    // Storm charcoal palette
    vec3 stormTop = vec3(0.045, 0.047, 0.045);
    vec3 stormHorizon = vec3(0.15, 0.152, 0.142);

    // Underwater abyssal sumi palette
    vec3 abyssTop = vec3(0.055, 0.062, 0.060);
    vec3 abyssBottom = vec3(0.028, 0.032, 0.032);

    // Dawn parchment & muted sepia wash
    vec3 dawnTop = vec3(0.28, 0.26, 0.23);
    vec3 dawnHorizon = vec3(0.76, 0.71, 0.63);

    vec3 topCol = mix(duskTop, stormTop, uStorm);
    vec3 horCol = mix(duskHorizon, stormHorizon, uStorm);

    topCol = mix(topCol, abyssTop, uUnderwater);
    horCol = mix(horCol, abyssBottom, uUnderwater);

    topCol = mix(topCol, dawnTop, uDawn);
    horCol = mix(horCol, dawnHorizon, uDawn);

    float horizonCurve = smoothstep(0.12, 0.88, uv.y);
    vec3 col = mix(horCol, topCol, horizonCurve);

    // Paint subtle ink cloud streaks
    float cloudMask = smoothstep(0.32, 0.78, wash) * (1.0 - uUnderwater * 0.6);
    col = mix(col, col * 0.62, cloudMask * (0.45 + uStorm * 0.35));

    // Fine copperplate sky hatching in upper darkness
    float hatch = sin((uv.x * 180.0 + uv.y * 95.0) * 3.14159) * 0.5 + 0.5;
    float hatchMask = smoothstep(0.45, 0.95, uv.y) * (1.0 - uDawn * 0.5);
    col -= hatch * hatchMask * 0.025;

    // Underwater sun-shaft shimmer from surface above
    if (uUnderwater > 0.01) {
      float shaft = pow(max(0.0, sin(uv.x * 9.0 + wash * 3.0 + uTime * 0.25) * 0.5 + 0.5), 4.0);
      float shaftFade = smoothstep(0.25, 0.98, uv.y) * uUnderwater;
      col += vec3(0.22, 0.21, 0.18) * shaft * shaftFade * 0.35;
    }

    // Subtle vermilion glow near horizon at dawn
    float dawnBand = exp(-pow((uv.y - 0.34) * 5.2, 2.0)) * uDawn;
    col += vec3(0.22, 0.09, 0.05) * dawnBand * 0.55;

    // Storm lightning illumination flash
    col += vec3(0.72, 0.70, 0.64) * uLightning * (0.45 + cloudMask * 0.55);

    col += fiber - 0.03;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  uniform float uCalm;
  uniform float uRippleTime;
  uniform vec2 uRippleCenter;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vElevation;
  varying float vRippleWave;

  // Smooth multi-directional ocean displacement (zero facets)
  float calcHeight(vec2 p, float t, float amp) {
    float h = 0.0;
    h += sin(p.x * 0.42 + t * 1.15 + p.y * 0.18) * 0.52;
    h += sin(p.x * 0.88 - t * 1.48 + p.y * 0.54) * 0.28;
    h += cos(p.y * 0.65 + t * 0.92 - p.x * 0.31) * 0.34;
    h += sin((p.x + p.y) * 1.45 + t * 2.1) * 0.11;
    h += cos((p.x * 2.3 - p.y * 1.9) - t * 2.6) * 0.055;
    return h * amp;
  }

  void main() {
    vUv = uv;
    vec3 pos = position;
    float t = uTime * mix(1.0, 0.18, uCalm);
    float amp = uWaveAmp * mix(1.0, 0.32, uCalm);

    float h = calcHeight(pos.xz, t, amp);

    // Interactive bronze bell shockwave ring
    float rippleWave = 0.0;
    if (uRippleTime > 0.0 && uRippleTime < 6.0) {
      float dist = length(pos.xz - uRippleCenter);
      float radius = uRippleTime * 5.2;
      float band = exp(-pow((dist - radius) * 0.85, 2.0));
      float decay = exp(-uRippleTime * 0.55);
      rippleWave = sin((dist - radius) * 5.2) * band * decay;
      h += rippleWave * 0.48;
    }

    pos.y += h;
    vElevation = h;
    vRippleWave = rippleWave;

    // Analytical finite-difference normal for silky curved lighting
    float eps = 0.14;
    float hx = calcHeight(pos.xz + vec2(eps, 0.0), t, amp);
    float hz = calcHeight(pos.xz + vec2(0.0, eps), t, amp);
    vec3 tangentX = normalize(vec3(eps, hx - h, 0.0));
    vec3 tangentZ = normalize(vec3(0.0, hz - h, eps));
    vNormal = normalize(cross(tangentZ, tangentX));

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vElevation;
  varying float vRippleWave;

  uniform float uTime;
  uniform float uStorm;
  uniform float uUnderwater;
  uniform float uDawn;
  uniform float uLightning;
  uniform float uBellGlow;
  uniform vec3 uCameraPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  // Procedural copperplate cross-hatching lines warped by surface flow
  float hatchLayer(vec2 coord, float angle, float density, float threshold) {
    float c = cos(angle);
    float s = sin(angle);
    vec2 rot = mat2(c, -s, s, c) * coord;
    float wobble = noise(rot * vec2(0.6, 4.0)) * 0.45;
    float line = sin((rot.y + wobble) * density);
    return smoothstep(threshold - 0.18, threshold + 0.18, line);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 L = normalize(vec3(-0.35, 0.72, -0.58));

    float ndotl = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

    // Surface coordinate for hand-etched ink lines
    vec2 inkCoord = vWorldPos.xz * 0.55 + vec2(0.0, uTime * 0.06);
    float grain = noise(vWorldPos.xz * 3.8);

    // 3-tier copperplate cross-hatching responding to luminance
    float lightVal = clamp(ndotl * 0.78 + fresnel * 0.42 + vElevation * 0.22, 0.0, 1.0);
    float h1 = hatchLayer(inkCoord, 0.48, 22.0, -0.15);
    float h2 = hatchLayer(inkCoord, -0.62, 28.0, 0.15);
    float h3 = hatchLayer(inkCoord, 0.08, 16.0, 0.35);

    float inkDensity = 1.0;
    inkDensity = mix(inkDensity, h1, smoothstep(0.72, 0.45, lightVal));
    inkDensity = mix(inkDensity, h1 * h2, smoothstep(0.48, 0.24, lightVal));
    inkDensity = mix(inkDensity, h1 * h2 * h3, smoothstep(0.28, 0.10, lightVal));

    // Crest dry-brush bone-paper foam
    float foam = smoothstep(0.45, 1.15, vElevation + grain * 0.35) * (0.45 + uStorm * 0.55);

    // Archival ink-to-paper color ramp
    vec3 deepInk = vec3(0.052, 0.052, 0.048);
    vec3 midWash = mix(vec3(0.19, 0.185, 0.17), vec3(0.56, 0.52, 0.46), uDawn * 0.85);
    vec3 paperLight = mix(vec3(0.84, 0.81, 0.75), vec3(0.93, 0.90, 0.84), uDawn);

    vec3 col = mix(deepInk, midWash, clamp(inkDensity * 0.82 + fresnel * 0.25, 0.0, 1.0));
    col = mix(col, paperLight, clamp(foam * 0.85 + fresnel * (0.28 + uDawn * 0.38), 0.0, 1.0));

    // Warm vermilion lantern & bell resonance gleam
    float rippleHighlight = smoothstep(0.08, 0.42, abs(vRippleWave));
    vec3 vermilion = vec3(0.84, 0.34, 0.22);
    col = mix(col, mix(paperLight, vermilion, 0.72), rippleHighlight * 0.85);

    float lanternPool = exp(-length(vWorldPos.xz - vec2(0.0, -4.5)) * 0.16) * uBellGlow;
    col += vec3(0.72, 0.27, 0.16) * lanternPool * (0.35 + fresnel * 0.65);

    // Storm lightning rim inversion flash
    col = mix(col, paperLight, uLightning * (0.35 + fresnel * 0.55));

    // Distance sumi mist fade into sky horizon
    float dist = length(vWorldPos - uCameraPos);
    float fog = smoothstep(9.0, 36.0, dist);
    vec3 fogColor = mix(vec3(0.14, 0.135, 0.122), vec3(0.045, 0.05, 0.048), uUnderwater);
    fogColor = mix(fogColor, vec3(0.66, 0.61, 0.54), uDawn);
    fogColor += vec3(0.55, 0.54, 0.49) * uLightning * 0.5;
    col = mix(col, fogColor, fog);

    // Underwater veil softens surface when camera dives beneath
    float alpha = mix(0.98, 0.52, uUnderwater);
    gl_FragColor = vec4(col, alpha);
  }
`;

export const DIORAMA_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSway;
  uniform float uCalm;

  varying vec2 vUv;
  varying float vDepth;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float t = uTime * mix(1.0, 0.15, uCalm);
    float swayAmp = uSway * mix(1.0, 0.12, uCalm);

    // Subtle organic sumi-brush wind/current flex along upper/outer edges
    pos.x += sin(pos.y * 0.65 + t * 1.2) * swayAmp * uv.y;
    pos.z += cos(pos.x * 0.45 + t * 0.9) * swayAmp * 0.5;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const DIORAMA_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uLightning;
  uniform float uDawn;
  uniform float uTintWarmth;
  uniform float uPulse;

  varying vec2 vUv;
  varying float vDepth;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    if (tex.a * uOpacity < 0.01) discard;

    vec3 col = tex.rgb;

    // Gentle archival tint shift toward warm sepia at dawn
    vec3 warmPaper = vec3(0.94, 0.90, 0.82);
    col = mix(col, col * warmPaper, uDawn * 0.45);

    // Subtle bell strike highlight pulse on focal bell layer
    col += vec3(0.88, 0.42, 0.25) * uPulse * tex.a * 0.45;

    // Storm lightning edge flash
    col += vec3(0.65, 0.63, 0.58) * uLightning * 0.35;

    // Atmospheric sumi distance mist
    float mist = smoothstep(22.0, 44.0, vDepth);
    vec3 mistCol = mix(vec3(0.11, 0.11, 0.10), vec3(0.62, 0.58, 0.52), uDawn);
    col = mix(col, mistCol, mist * 0.55);

    // Soft warm glow hint when flagged
    col += vec3(0.18, 0.08, 0.04) * uTintWarmth * 0.25;

    gl_FragColor = vec4(col, tex.a * uOpacity);
  }
`;

export const WEATHER_VERTEX_SHADER = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;

  uniform float uTime;
  uniform float uStorm;
  uniform float uUnderwater;
  uniform float uCalm;

  varying float vAlpha;
  varying float vStretch;
  varying float vUnderwater;

  void main() {
    vec3 pos = position;
    float speed = mix(0.35, 1.0, uStorm) * mix(1.0, 0.18, uCalm);
    float t = uTime * speed;

    if (uUnderwater > 0.5) {
      // Drifting underwater sediment motes
      pos.y = mod(pos.y + t * 0.45 + aPhase * 8.0, 16.0) - 8.0;
      pos.x += sin(t * 0.6 + aPhase * 6.28) * 0.85;
    } else {
      // Slanted monsoon rain & drifting ash
      float fallSpeed = mix(1.4, 15.5, uStorm);
      pos.y = mod(pos.y - t * fallSpeed - aPhase * 20.0, 18.0) - 6.0;
      pos.x = mod(pos.x - t * fallSpeed * (0.28 * uStorm + 0.06) + aPhase * 12.0, 26.0) - 13.0;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float baseSize = aScale * mix(22.0, 38.0, uStorm);
    gl_PointSize = clamp(baseSize / max(1.0, -mvPos.z), 2.0, 28.0);
    vAlpha = smoothstep(26.0, 4.0, -mvPos.z) * (0.32 + uStorm * 0.48 + uUnderwater * 0.25);
    vStretch = uStorm * (1.0 - uUnderwater);
    vUnderwater = uUnderwater;
  }
`;

export const WEATHER_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying float vAlpha;
  varying float vStretch;
  varying float vUnderwater;

  void main() {
    vec2 p = gl_PointCoord - 0.5;

    // Morph smoothly between slanted rain strokes and soft ink/sediment motes
    float angle = 0.28;
    float c = cos(angle);
    float s = sin(angle);
    vec2 rp = mat2(c, -s, s, c) * p;

    float streak = smoothstep(0.11, 0.02, abs(rp.x)) * smoothstep(0.49, 0.1, abs(rp.y));
    float mote = smoothstep(0.42, 0.06, length(p));
    float shape = mix(mote, streak, vStretch);

    if (shape < 0.02) discard;

    vec3 rainCol = vec3(0.84, 0.81, 0.75);
    vec3 underwaterCol = vec3(0.76, 0.64, 0.50);
    vec3 col = mix(rainCol, underwaterCol, vUnderwater);

    gl_FragColor = vec4(col, shape * vAlpha);
  }
`;
