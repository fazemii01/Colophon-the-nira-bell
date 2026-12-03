import * as THREE from 'three';

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable for sumi-e ink painter.');
  }
  return [canvas, ctx];
}

function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Multi-bristle organic dry-brush stroke helper
function drawInkBrushStroke(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  width: number,
  color: string,
  rand: () => number,
  bristles = 7,
): void {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;

  for (let b = 0; b < bristles; b++) {
    const spread = ((b / Math.max(1, bristles - 1)) - 0.5) * width;
    const bristleWidth = Math.max(0.7, (width / bristles) * (0.75 + rand() * 0.9));
    ctx.globalAlpha = 0.25 + rand() * 0.55;
    ctx.lineWidth = bristleWidth;
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const [px, py] = points[i];
      const jitterX = (rand() - 0.5) * (width * 0.14);
      const jitterY = spread + (rand() - 0.5) * (width * 0.14);
      if (i === 0) {
        ctx.moveTo(px + jitterX, py + jitterY);
      } else {
        const [prevX, prevY] = points[i - 1];
        const cx = (prevX + px) * 0.5 + jitterX;
        const cy = (prevY + py) * 0.5 + jitterY;
        ctx.quadraticCurveTo(prevX, prevY + spread, cx, cy);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawInkWashBlob(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rgbaInner: string,
  rgbaOuter: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / Math.max(1, rx));
  const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
  grad.addColorStop(0, rgbaInner);
  grad.addColorStop(0.65, rgbaOuter);
  grad.addColorStop(1, 'rgba(18, 18, 16, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrossHatching(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  angleDeg: number,
  spacing: number,
  color: string,
  alpha: number,
  rand: () => number,
): void {
  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.5);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  const diag = Math.hypot(w, h) * 0.55;
  for (let d = -diag; d <= diag; d += spacing) {
    ctx.lineWidth = 0.65 + rand() * 0.85;
    ctx.beginPath();
    ctx.moveTo(-diag, d + (rand() - 0.5) * 1.5);
    ctx.quadraticCurveTo(0, d + (rand() - 0.5) * 3.5, diag, d + (rand() - 0.5) * 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

export interface InkDioramaTextures {
  volcanicHorizon: THREE.CanvasTexture;
  stormClouds: THREE.CanvasTexture;
  woodenJetty: THREE.CanvasTexture;
  outriggerBoat: THREE.CanvasTexture;
  kelpForest: THREE.CanvasTexture;
  bronzeBell: THREE.CanvasTexture;
  dawnSeabirds: THREE.CanvasTexture;
  dispose: () => void;
}

function paintVolcanicHorizon(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1400, 620);
  const rand = createSeededRandom(197801);

  // Far misty Banda ridge
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 620);
  ctx.lineTo(0, 445);
  ctx.bezierCurveTo(180, 405, 310, 310, 455, 295);
  ctx.bezierCurveTo(560, 285, 650, 390, 770, 385);
  ctx.bezierCurveTo(910, 375, 1020, 140, 1110, 118);
  ctx.bezierCurveTo(1185, 105, 1265, 285, 1400, 360);
  ctx.lineTo(1400, 620);
  ctx.closePath();

  const farGrad = ctx.createLinearGradient(0, 120, 0, 560);
  farGrad.addColorStop(0, 'rgba(38, 36, 33, 0.88)');
  farGrad.addColorStop(0.6, 'rgba(24, 23, 21, 0.72)');
  farGrad.addColorStop(1, 'rgba(18, 18, 16, 0.0)');
  ctx.fillStyle = farGrad;
  ctx.fill();

  // Clip cross-hatching inside volcanic silhouette
  ctx.clip();
  drawCrossHatching(ctx, 200, 110, 1180, 450, -34, 9, '#d6cfc2', 0.14, rand);
  drawCrossHatching(ctx, 880, 100, 500, 380, 24, 11, '#0b0b09', 0.42, rand);
  ctx.restore();

  // Calligraphic ink ridge contour
  drawInkBrushStroke(
    ctx,
    [
      [40, 438],
      [250, 360],
      [455, 296],
      [640, 365],
      [840, 360],
      [1045, 170],
      [1110, 118],
      [1215, 225],
      [1380, 352],
    ],
    6,
    '#e8e1d4',
    rand,
    5,
  );

  // Near jagged reef headland on left
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 620);
  ctx.lineTo(0, 355);
  ctx.bezierCurveTo(120, 330, 210, 365, 315, 435);
  ctx.bezierCurveTo(420, 485, 515, 500, 595, 540);
  ctx.lineTo(595, 620);
  ctx.closePath();
  const nearGrad = ctx.createLinearGradient(0, 340, 0, 590);
  nearGrad.addColorStop(0, 'rgba(15, 15, 13, 0.96)');
  nearGrad.addColorStop(0.8, 'rgba(15, 15, 13, 0.78)');
  nearGrad.addColorStop(1, 'rgba(15, 15, 13, 0)');
  ctx.fillStyle = nearGrad;
  ctx.fill();
  ctx.restore();

  // Soft ink mist pooling at water base
  for (let i = 0; i < 9; i++) {
    drawInkWashBlob(
      ctx,
      120 + i * 155,
      490 + (rand() - 0.5) * 40,
      190 + rand() * 90,
      58 + rand() * 30,
      'rgba(232, 226, 214, 0.14)',
      'rgba(232, 226, 214, 0.04)',
    );
  }

  return toTexture(canvas);
}

function paintStormClouds(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1400, 680);
  const rand = createSeededRandom(197802);

  // Sweeping wet-on-wet sumi thunderheads
  for (let i = 0; i < 36; i++) {
    const x = 90 + rand() * 1220;
    const y = 110 + rand() * 340;
    const rx = 110 + rand() * 210;
    const ry = 42 + rand() * 92;
    const dark = rand() > 0.35;
    drawInkWashBlob(
      ctx,
      x,
      y,
      rx,
      ry,
      dark ? 'rgba(14, 14, 13, 0.52)' : 'rgba(218, 212, 200, 0.18)',
      dark ? 'rgba(22, 22, 20, 0.24)' : 'rgba(218, 212, 200, 0.06)',
    );
  }

  // Expressive dry-brush squall streaks sweeping right-to-left
  for (let s = 0; s < 22; s++) {
    const startX = 220 + rand() * 1120;
    const startY = 80 + rand() * 410;
    const len = 180 + rand() * 320;
    const drop = 28 + rand() * 75;
    drawInkBrushStroke(
      ctx,
      [
        [startX, startY],
        [startX - len * 0.45, startY + drop * 0.35],
        [startX - len, startY + drop],
      ],
      10 + rand() * 16,
      s % 4 === 0 ? 'rgba(224, 218, 206, 0.32)' : 'rgba(12, 12, 11, 0.55)',
      rand,
      8,
    );
  }

  return toTexture(canvas);
}

function paintWoodenJetty(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 720);
  const rand = createSeededRandom(197803);

  // Timber pier planks extending from right edge into harbor mist
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(1024, 415);
  ctx.lineTo(540, 442);
  ctx.lineTo(540, 466);
  ctx.lineTo(1024, 474);
  ctx.closePath();
  ctx.fillStyle = 'rgba(18, 17, 15, 0.94)';
  ctx.fill();
  ctx.restore();

  // Weathered timber pilings
  const posts = [
    { x: 562, top: 376, w: 20, h: 310 },
    { x: 678, top: 382, w: 22, h: 320 },
    { x: 804, top: 372, w: 24, h: 335 },
    { x: 938, top: 356, w: 26, h: 355 },
  ];

  for (const post of posts) {
    const grad = ctx.createLinearGradient(post.x, post.top, post.x + post.w, post.top);
    grad.addColorStop(0, '#10100e');
    grad.addColorStop(0.7, '#24221f');
    grad.addColorStop(1, '#58534a');
    ctx.fillStyle = grad;
    ctx.fillRect(post.x, post.top, post.w, post.h);

    // Fine vertical wood grain etchings
    for (let g = 0; g < 6; g++) {
      const gx = post.x + 2 + rand() * (post.w - 4);
      drawInkBrushStroke(
        ctx,
        [
          [gx, post.top + 8],
          [gx + (rand() - 0.5) * 3, post.top + post.h * 0.5],
          [gx, post.top + post.h - 10],
        ],
        1.8,
        '#d9d2c5',
        rand,
        2,
      );
    }
  }

  // Mooring rope catenary draped between pilings
  drawInkBrushStroke(
    ctx,
    [
      [572, 412],
      [630, 456],
      [688, 416],
      [748, 458],
      [816, 408],
      [882, 444],
      [948, 396],
    ],
    4.5,
    '#cfc7b8',
    rand,
    4,
  );

  // Tall lantern stanchion on outer piling
  drawInkBrushStroke(
    ctx,
    [
      [572, 405],
      [570, 290],
      [572, 212],
      [528, 224],
    ],
    6,
    '#141412',
    rand,
    5,
  );

  // Hanging kerosene lantern & soft vermilion-ochre halo
  drawInkWashBlob(
    ctx,
    528,
    252,
    130,
    130,
    'rgba(220, 118, 68, 0.42)',
    'rgba(184, 59, 40, 0.12)',
  );
  drawInkWashBlob(
    ctx,
    528,
    252,
    40,
    40,
    'rgba(255, 228, 178, 0.92)',
    'rgba(232, 134, 72, 0.35)',
  );

  // Lantern iron frame
  ctx.strokeStyle = '#121210';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(528, 224);
  ctx.lineTo(528, 238);
  ctx.stroke();

  ctx.fillStyle = '#181614';
  ctx.beginPath();
  ctx.moveTo(516, 238);
  ctx.lineTo(540, 238);
  ctx.lineTo(535, 232);
  ctx.lineTo(521, 232);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#181614';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(519, 239, 18, 26);
  ctx.fillRect(516, 265, 24, 5);

  return toTexture(canvas);
}

function paintOutriggerBoat(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1200, 820);
  const rand = createSeededRandom(197804);

  // Spray mist around bow
  for (let i = 0; i < 14; i++) {
    drawInkWashBlob(
      ctx,
      300 + rand() * 620,
      585 + rand() * 80,
      65 + rand() * 80,
      24 + rand() * 30,
      'rgba(235, 230, 220, 0.25)',
      'rgba(235, 230, 220, 0.04)',
    );
  }

  // Sweeping lateen bamboo mast & wind-bent yard
  drawInkBrushStroke(
    ctx,
    [
      [625, 575],
      [602, 410],
      [575, 230],
      [540, 125],
    ],
    9,
    '#141412',
    rand,
    6,
  );
  drawInkBrushStroke(
    ctx,
    [
      [330, 325],
      [485, 225],
      [655, 160],
      [818, 128],
    ],
    7.5,
    '#141412',
    rand,
    5,
  );

  // Billowing patched sail cloth painted in archival wash + ink folds
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(335, 325);
  ctx.bezierCurveTo(465, 230, 625, 165, 812, 134);
  ctx.bezierCurveTo(785, 265, 765, 395, 725, 488);
  ctx.bezierCurveTo(585, 452, 445, 412, 335, 325);
  ctx.closePath();

  const sailGrad = ctx.createLinearGradient(350, 150, 770, 480);
  sailGrad.addColorStop(0, 'rgba(232, 226, 214, 0.90)');
  sailGrad.addColorStop(0.55, 'rgba(182, 175, 162, 0.82)');
  sailGrad.addColorStop(1, 'rgba(52, 50, 46, 0.88)');
  ctx.fillStyle = sailGrad;
  ctx.fill();

  ctx.clip();
  drawCrossHatching(ctx, 320, 130, 520, 380, -22, 10, '#181816', 0.26, rand);
  // Sail stitch seams & wind tension folds
  drawInkBrushStroke(
    ctx,
    [
      [410, 290],
      [575, 275],
      [755, 295],
    ],
    3.5,
    '#23221f',
    rand,
    4,
  );
  drawInkBrushStroke(
    ctx,
    [
      [455, 372],
      [600, 365],
      [735, 392],
    ],
    3.5,
    '#23221f',
    rand,
    4,
  );
  ctx.restore();

  // Crisp calligraphic sail outline
  drawInkBrushStroke(
    ctx,
    [
      [335, 325],
      [560, 198],
      [812, 134],
      [760, 335],
      [725, 488],
      [515, 425],
      [335, 325],
    ],
    5,
    '#10100e',
    rand,
    4,
  );

  // Hooded figure (Sari) bracing near the stern tiller
  ctx.save();
  ctx.fillStyle = '#0d0d0c';
  ctx.beginPath();
  ctx.moveTo(695, 575);
  ctx.bezierCurveTo(695, 515, 712, 470, 738, 456);
  ctx.bezierCurveTo(758, 446, 774, 464, 770, 492);
  ctx.bezierCurveTo(778, 522, 786, 550, 788, 575);
  ctx.closePath();
  ctx.fill();
  // Pale rim highlight on rain cloak
  drawInkBrushStroke(
    ctx,
    [
      [708, 560],
      [718, 492],
      [740, 458],
    ],
    3.2,
    '#e4ddd0',
    rand,
    3,
  );
  ctx.restore();

  // Small bow lantern glowing warm vermilion-amber
  drawInkWashBlob(
    ctx,
    350,
    522,
    82,
    82,
    'rgba(228, 122, 68, 0.45)',
    'rgba(184, 59, 40, 0.12)',
  );
  drawInkWashBlob(
    ctx,
    350,
    522,
    22,
    22,
    'rgba(255, 232, 190, 0.96)',
    'rgba(225, 118, 58, 0.4)',
  );

  // Carved sweeping timber hull (Banda perahu profile)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(215, 498);
  ctx.bezierCurveTo(265, 565, 345, 588, 495, 595);
  ctx.bezierCurveTo(685, 602, 855, 594, 965, 535);
  ctx.bezierCurveTo(920, 622, 810, 654, 610, 658);
  ctx.bezierCurveTo(410, 662, 295, 628, 215, 498);
  ctx.closePath();

  const hullGrad = ctx.createLinearGradient(220, 510, 960, 655);
  hullGrad.addColorStop(0, '#141412');
  hullGrad.addColorStop(0.5, '#0b0b0a');
  hullGrad.addColorStop(1, '#1d1c19');
  ctx.fillStyle = hullGrad;
  ctx.fill();

  ctx.clip();
  drawCrossHatching(ctx, 210, 510, 770, 160, 8, 9, '#d6cfc2', 0.22, rand);
  ctx.restore();

  // Carved prow highlight & bamboo outrigger pole
  drawInkBrushStroke(
    ctx,
    [
      [215, 498],
      [295, 560],
      [485, 584],
      [755, 582],
      [965, 535],
    ],
    4.8,
    '#e8e1d4',
    rand,
    4,
  );

  // Sweeping foreground outrigger bamboo float (cadik)
  drawInkBrushStroke(
    ctx,
    [
      [340, 668],
      [575, 678],
      [825, 662],
    ],
    10,
    '#141412',
    rand,
    5,
  );
  drawInkBrushStroke(
    ctx,
    [
      [355, 664],
      [580, 673],
      [810, 658],
    ],
    2.6,
    '#dad3c5',
    rand,
    3,
  );

  // Expressive ink splatters around water line
  ctx.fillStyle = '#e8e2d6';
  for (let d = 0; d < 42; d++) {
    const sx = 225 + rand() * 720;
    const sy = 590 + rand() * 100;
    const r = 1.2 + rand() * 3.8;
    ctx.globalAlpha = 0.2 + rand() * 0.55;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 1.8, r * 0.7, (rand() - 0.5) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  return toTexture(canvas);
}

function paintKelpForest(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1280, 860);
  const rand = createSeededRandom(197805);

  // Left and right underwater reef arch silhouettes
  const drawArch = (isRight: boolean) => {
    ctx.save();
    if (isRight) {
      ctx.translate(1280, 0);
      ctx.scale(-1, 1);
    }
    ctx.beginPath();
    ctx.moveTo(0, 860);
    ctx.lineTo(0, 80);
    ctx.bezierCurveTo(160, 120, 240, 260, 210, 440);
    ctx.bezierCurveTo(190, 560, 290, 690, 390, 860);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 120, 360, 860);
    grad.addColorStop(0, 'rgba(12, 13, 12, 0.92)');
    grad.addColorStop(0.7, 'rgba(22, 24, 22, 0.75)');
    grad.addColorStop(1, 'rgba(12, 13, 12, 0)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.clip();
    drawCrossHatching(ctx, 0, 80, 400, 780, -35, 11, '#cfc7b8', 0.14, rand);
    ctx.restore();
  };

  drawArch(false);
  drawArch(true);

  // Flowing sumi-e kelp ribbons rising smoothly from reef floor
  const stalks = [130, 210, 295, 365, 920, 1005, 1090, 1165];
  for (const baseX of stalks) {
    const h = 420 + rand() * 340;
    const pts: Array<[number, number]> = [];
    for (let step = 0; step <= 8; step++) {
      const frac = step / 8;
      const sway = Math.sin(frac * 5.0 + baseX * 0.02) * (24 + frac * 30);
      pts.push([baseX + sway, 855 - frac * h]);
    }
    drawInkBrushStroke(ctx, pts, 9 + rand() * 7, '#0d0e0d', rand, 5);
    drawInkBrushStroke(ctx, pts, 2.2, 'rgba(218, 212, 198, 0.45)', rand, 2);

    // Organic curved kelp blades
    for (let i = 1; i < pts.length - 1; i++) {
      const [kx, ky] = pts[i];
      const side = i % 2 === 0 ? 1 : -1;
      drawInkBrushStroke(
        ctx,
        [
          [kx, ky],
          [kx + side * (26 + rand() * 24), ky - 14 - rand() * 18],
          [kx + side * (46 + rand() * 28), ky - 6 + rand() * 14],
        ],
        8,
        'rgba(18, 20, 18, 0.75)',
        rand,
        4,
      );
    }
  }

  return toTexture(canvas);
}

function paintBronzeBell(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 1024);
  const rand = createSeededRandom(197806);

  // Subtle submerged seabed silt mound beneath bell
  drawInkWashBlob(
    ctx,
    512,
    785,
    360,
    92,
    'rgba(16, 16, 14, 0.88)',
    'rgba(16, 16, 14, 0.25)',
  );

  // Warm vermilion lantern aura behind the bronze bell
  drawInkWashBlob(
    ctx,
    512,
    495,
    340,
    340,
    'rgba(196, 86, 52, 0.30)',
    'rgba(184, 59, 40, 0.08)',
  );

  ctx.save();
  ctx.translate(512, 520);
  ctx.rotate(-0.14);

  // Crown loop (kanon / hanging eye)
  ctx.strokeStyle = '#181614';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(0, -242, 46, Math.PI, 0);
  ctx.stroke();

  ctx.strokeStyle = '#d9b58e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-4, -242, 40, Math.PI * 1.05, Math.PI * 1.75);
  ctx.stroke();

  // Bell body silhouette (smooth flared cast bronze profile)
  ctx.beginPath();
  ctx.moveTo(-98, -210);
  ctx.bezierCurveTo(-132, -145, -148, -25, -186, 95);
  ctx.bezierCurveTo(-212, 168, -244, 205, -264, 232);
  ctx.quadraticCurveTo(0, 272, 264, 232);
  ctx.bezierCurveTo(244, 205, 212, 168, 186, 95);
  ctx.bezierCurveTo(148, -25, 132, -145, 98, -210);
  ctx.quadraticCurveTo(0, -238, -98, -210);
  ctx.closePath();

  const bellGrad = ctx.createLinearGradient(-250, -180, 250, 210);
  bellGrad.addColorStop(0, '#12110f');
  bellGrad.addColorStop(0.26, '#382a20');
  bellGrad.addColorStop(0.46, '#c58b60');
  bellGrad.addColorStop(0.62, '#624432');
  bellGrad.addColorStop(0.85, '#1c1815');
  bellGrad.addColorStop(1, '#0d0c0b');
  ctx.fillStyle = bellGrad;
  ctx.fill();

  // Clip copperplate cross-hatching and relief bands inside bell
  ctx.save();
  ctx.clip();
  drawCrossHatching(ctx, -270, -240, 540, 530, -26, 8, '#0b0a09', 0.42, rand);
  drawCrossHatching(ctx, -270, -240, 240, 530, 32, 10, '#f0e5d2', 0.2, rand);

  // Raised cast relief rings across bell waist and sound bow
  const bands = [-140, -118, 68, 92, 178];
  for (const by of bands) {
    drawInkBrushStroke(
      ctx,
      [
        [-255, by],
        [0, by + 26],
        [255, by],
      ],
      6,
      '#12100e',
      rand,
      4,
    );
    drawInkBrushStroke(
      ctx,
      [
        [-245, by - 5],
        [-30, by + 18],
        [150, by + 12],
      ],
      3,
      '#e5caa6',
      rand,
      3,
    );
  }

  // Carved vermilion foundry seal mark on bell face
  ctx.fillStyle = 'rgba(184, 59, 40, 0.85)';
  ctx.fillRect(-34, -46, 68, 68);
  ctx.strokeStyle = '#efeae0';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(-26, -38, 52, 52);
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(0, 8);
  ctx.moveTo(-16, -11);
  ctx.lineTo(16, -11);
  ctx.stroke();

  ctx.restore();

  // Outer etched contour & inner mouth shadow
  ctx.strokeStyle = '#efeae0';
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-98, -210);
  ctx.bezierCurveTo(-132, -145, -148, -25, -186, 95);
  ctx.bezierCurveTo(-212, 168, -244, 205, -264, 232);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Bell mouth cavity & bronze clapper peeking out
  ctx.fillStyle = '#090908';
  ctx.beginPath();
  ctx.ellipse(0, 232, 250, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#996a48';
  ctx.beginPath();
  ctx.arc(28, 248, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#efeae0';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(22, 244, 22, Math.PI * 1.1, Math.PI * 1.8);
  ctx.stroke();

  // Weathered hemp rope coiled across the crown
  drawInkBrushStroke(
    ctx,
    [
      [-70, -242],
      [0, -210],
      [82, -238],
      [148, -165],
      [215, -45],
    ],
    11,
    '#cfc5b2',
    rand,
    6,
  );

  ctx.restore();
  return toTexture(canvas);
}

function paintDawnSeabirds(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1280, 620);
  const rand = createSeededRandom(197807);

  // Warm sun wash disc behind dawn mist
  drawInkWashBlob(
    ctx,
    840,
    310,
    240,
    240,
    'rgba(242, 224, 194, 0.42)',
    'rgba(208, 128, 86, 0.14)',
  );

  // Sumi-e calligraphy seabirds gliding across the morning strait
  const birds = [
    { x: 310, y: 225, s: 1.0 },
    { x: 425, y: 175, s: 0.72 },
    { x: 545, y: 248, s: 0.58 },
    { x: 705, y: 162, s: 0.86 },
    { x: 960, y: 215, s: 0.65 },
  ];

  for (const bird of birds) {
    const w = 52 * bird.s;
    const h = 18 * bird.s;
    drawInkBrushStroke(
      ctx,
      [
        [bird.x - w, bird.y + h * 0.4],
        [bird.x - w * 0.45, bird.y - h],
        [bird.x, bird.y + h * 0.15],
        [bird.x + w * 0.45, bird.y - h * 0.85],
        [bird.x + w, bird.y + h * 0.55],
      ],
      4.5 * bird.s,
      '#1a1917',
      rand,
      4,
    );
  }

  return toTexture(canvas);
}

export function createInkDioramaTextures(): InkDioramaTextures {
  const volcanicHorizon = paintVolcanicHorizon();
  const stormClouds = paintStormClouds();
  const woodenJetty = paintWoodenJetty();
  const outriggerBoat = paintOutriggerBoat();
  const kelpForest = paintKelpForest();
  const bronzeBell = paintBronzeBell();
  const dawnSeabirds = paintDawnSeabirds();

  return {
    volcanicHorizon,
    stormClouds,
    woodenJetty,
    outriggerBoat,
    kelpForest,
    bronzeBell,
    dawnSeabirds,
    dispose: () => {
      volcanicHorizon.dispose();
      stormClouds.dispose();
      woodenJetty.dispose();
      outriggerBoat.dispose();
      kelpForest.dispose();
      bronzeBell.dispose();
      dawnSeabirds.dispose();
    },
  };
}
