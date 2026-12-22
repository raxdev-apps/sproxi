import * as THREE from 'three';
import type { EmotionId } from '../core/types';
import type { MouthStyle } from './studioTypes';

export type FaceKey = EmotionId | 'blink';

function shiftHexLightness(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Paints warm velvety baby-peach body skin with subtle subsurface chest glow & under-chin softness.
 */
export function repaintBodySkinTexture(
  tex: THREE.CanvasTexture,
  skinTop = '#F9DAC0',
  skinMid = '#EEBA95',
  skinShadow = '#D58F6C',
): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, skinShadow); // Soft warm shadow right under chin/neck
  grad.addColorStop(0.16, skinTop);
  grad.addColorStop(0.54, skinMid);
  grad.addColorStop(0.84, shiftHexLightness(skinMid, 0.94));
  grad.addColorStop(1.0, skinShadow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Delicate matte peach micro-velvet texture so skin never looks like flat plastic
  ctx.fillStyle = 'rgba(255, 244, 232, 0.045)';
  for (let i = 0; i < 240; i++) {
    const x = (i * 89) % canvas.width;
    const y = (i * 151) % canvas.height;
    ctx.fillRect(x, y, 2, 2);
  }
  tex.needsUpdate = true;
}

export function createBodySkinTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  repaintBodySkinTexture(tex);
  return tex;
}

/**
 * Rich, soulful 3D Pixar eye texture: deep velvety dark-espresso upper pupil,
 * warm glowing chestnut-amber lower iris rim, soft upper eyelid shadow, and dual crisp catchlights!
 */
export function createPixarEyeTexture(maxAnisotropy: number, eyeHex = '#261108'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  repaintPixarEyeTexture(tex, eyeHex);
  return tex;
}

export function repaintPixarEyeTexture(tex: THREE.CanvasTexture, eyeHex = '#261108'): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const w = 256;
  const h = 256;

  // Base deep rich warm-espresso fill across sphere
  ctx.fillStyle = eyeHex;
  ctx.fillRect(0, 0, w, h);

  // Front center of SphereGeometry(phiStart = -PI/2) is at u = 0.5, v = 0.5 -> (128, 128)
  const cx = 128;
  const cy = 128;

  // Warm chestnut-honey radial iris glow in lower half of eye
  const irisGrad = ctx.createRadialGradient(cx, cy + 28, 4, cx, cy + 16, 78);
  irisGrad.addColorStop(0.0, 'rgba(165, 92, 46, 0.92)');
  irisGrad.addColorStop(0.45, 'rgba(112, 56, 24, 0.65)');
  irisGrad.addColorStop(0.85, 'rgba(42, 18, 9, 0.25)');
  irisGrad.addColorStop(1.0, 'rgba(26, 10, 5, 0)');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy + 16, 78, 0, Math.PI * 2);
  ctx.fill();

  // Deep velvety glossy pupil center
  const pupilGrad = ctx.createRadialGradient(cx, cy - 4, 8, cx, cy - 2, 46);
  pupilGrad.addColorStop(0.0, 'rgba(18, 7, 4, 0.95)');
  pupilGrad.addColorStop(0.75, 'rgba(30, 13, 7, 0.85)');
  pupilGrad.addColorStop(1.0, 'rgba(38, 17, 8, 0)');
  ctx.fillStyle = pupilGrad;
  ctx.beginPath();
  ctx.arc(cx, cy - 2, 46, 0, Math.PI * 2);
  ctx.fill();

  // Soft warm ambient crescent bounce at bottom of iris (signature Pixar eye life!)
  const bounceGrad = ctx.createRadialGradient(cx + 4, cy + 44, 2, cx + 4, cy + 44, 28);
  bounceGrad.addColorStop(0.0, 'rgba(220, 146, 94, 0.55)');
  bounceGrad.addColorStop(1.0, 'rgba(220, 146, 94, 0)');
  ctx.fillStyle = bounceGrad;
  ctx.beginPath();
  ctx.ellipse(cx + 4, cy + 44, 28, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Primary large glossy studio window catchlight (upper-left)
  ctx.save();
  ctx.translate(cx - 24, cy - 24);
  ctx.rotate(-0.35);
  const hl1 = ctx.createRadialGradient(0, 0, 2, 0, 0, 19);
  hl1.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  hl1.addColorStop(0.78, 'rgba(255, 252, 246, 0.96)');
  hl1.addColorStop(1.0, 'rgba(255, 252, 246, 0)');
  ctx.fillStyle = hl1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Secondary tiny crisp pinpoint catchlight (lower-right)
  ctx.fillStyle = 'rgba(255, 252, 248, 0.92)';
  ctx.beginPath();
  ctx.arc(cx + 22, cy + 20, 6.2, 0, Math.PI * 2);
  ctx.fill();

  tex.needsUpdate = true;
}

/**
 * Seamless peach-to-sprout-green collar gradient so the stem grows organically out of the head crown!
 */
export function createStemBlendTexture(
  maxAnisotropy: number,
  skinHex = '#F9DAC0',
  leafHex = '#72B834',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  repaintStemBlendTexture(tex, skinHex, leafHex);
  return tex;
}

export function repaintStemBlendTexture(
  tex: THREE.CanvasTexture,
  skinHex = '#F9DAC0',
  leafHex = '#72B834',
): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, canvas.height, 0, 0);
  grad.addColorStop(0.0, skinHex);
  grad.addColorStop(0.24, '#E8D59C');
  grad.addColorStop(0.56, shiftHexLightness(leafHex, 1.12));
  grad.addColorStop(1.0, leafHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  tex.needsUpdate = true;
}

/**
 * Soft glowing cream-to-honey-gold heart texture + warm chest aura halo.
 */
export function createHeartGlowTexture(maxAnisotropy: number, heartHex = '#FFC444'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  repaintHeartGlowTexture(tex, heartHex);
  return tex;
}

export function repaintHeartGlowTexture(tex: THREE.CanvasTexture, heartHex = '#FFC444'): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0.0, '#FFFBE0');
  grad.addColorStop(0.42, '#FFE688');
  grad.addColorStop(0.78, heartHex);
  grad.addColorStop(1.0, shiftHexLightness(heartHex, 0.86));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  tex.needsUpdate = true;
}

export function createChestAuraTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0.0, 'rgba(255, 232, 138, 0.62)');
  grad.addColorStop(0.46, 'rgba(255, 206, 98, 0.26)');
  grad.addColorStop(1.0, 'rgba(255, 190, 80, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Shared branching crack paths for BOTH eggshell albedo and 3D bump map!
 */
const SHELL_CRACKS: number[][][] = [
  [[46, 52], [66, 146], [42, 224], [72, 304]],
  [[66, 146], [110, 186], [126, 254]],
  [[174, 58], [158, 166], [192, 238], [174, 314]],
  [[158, 166], [124, 212]],
  [[296, 54], [316, 158], [284, 232], [318, 302]],
  [[316, 158], [362, 198], [374, 260]],
  [[422, 62], [402, 166], [436, 246], [412, 320]],
  [[402, 166], [368, 226]],
  [[234, 92], [248, 178], [228, 252]],
];

export function repaintCrackedShellTexture(tex: THREE.CanvasTexture, baseHex = '#A6CCC8'): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, shiftHexLightness(baseHex, 1.1));
  grad.addColorStop(0.44, baseHex);
  grad.addColorStop(0.84, shiftHexLightness(baseHex, 0.89));
  grad.addColorStop(1.0, shiftHexLightness(baseHex, 0.78));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle matte ceramic speckled egg texture
  ctx.fillStyle = 'rgba(72, 102, 100, 0.14)';
  const dots = [
    [45, 190, 6], [115, 280, 5], [210, 220, 7], [310, 260, 5], [410, 210, 6],
    [70, 360, 5], [170, 380, 6], [275, 345, 5], [370, 370, 6], [460, 320, 5],
  ];
  for (const [x, y, r] of dots) {
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.78, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Crisp light rim highlight along crack edges
  ctx.strokeStyle = 'rgba(242, 252, 250, 0.5)';
  ctx.lineWidth = 3.4;
  for (const path of SHELL_CRACKS) {
    ctx.beginPath();
    path.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px + 2, py + 1.5);
      else ctx.lineTo(px + 2, py + 1.5);
    });
    ctx.stroke();
  }

  // Deep slate-teal hairline fractures
  ctx.strokeStyle = 'rgba(56, 84, 84, 0.74)';
  ctx.lineWidth = 2.8;
  for (const path of SHELL_CRACKS) {
    ctx.beginPath();
    path.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  tex.needsUpdate = true;
}

export function createCrackedShellTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  repaintCrackedShellTexture(tex);
  return tex;
}

/**
 * Matching linear-space Bump Map so studio light catches real sculpted depth in the eggshell cracks!
 */
export function createCrackedShellBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d8d8d8';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle matte ceramic pores
  ctx.fillStyle = 'rgba(180,180,180,0.22)';
  for (let i = 0; i < 320; i++) {
    ctx.fillRect((i * 71) % 512, (i * 113) % 512, 2, 2);
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  for (const path of SHELL_CRACKS) {
    ctx.beginPath();
    path.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  ctx.strokeStyle = '#202020';
  ctx.lineWidth = 3.2;
  for (const path of SHELL_CRACKS) {
    ctx.beginPath();
    path.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function repaintLeafTexture(tex: THREE.CanvasTexture, baseHex = '#72B834'): void {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0.0, shiftHexLightness(baseHex, 0.76));
  grad.addColorStop(0.4, baseHex);
  grad.addColorStop(0.8, shiftHexLightness(baseHex, 1.24));
  grad.addColorStop(1.0, shiftHexLightness(baseHex, 1.38));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Soft recessed center midrib + delicate arched lateral veins
  ctx.strokeStyle = 'rgba(232, 252, 176, 0.56)';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 254);
  ctx.lineTo(128, 18);
  ctx.stroke();

  ctx.lineWidth = 2.4;
  for (let y = 62; y <= 206; y += 34) {
    ctx.beginPath();
    ctx.moveTo(128, y + 18);
    ctx.quadraticCurveTo(96, y, 52, y - 15);
    ctx.moveTo(128, y + 18);
    ctx.quadraticCurveTo(160, y, 204, y - 15);
    ctx.stroke();
  }
  tex.needsUpdate = true;
}

export function createLeafTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  repaintLeafTexture(tex);
  return tex;
}

export function createLeafBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#505050';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 254);
  ctx.lineTo(128, 18);
  ctx.stroke();

  ctx.strokeStyle = '#c8c8c8';
  ctx.lineWidth = 3.2;
  for (let y = 62; y <= 206; y += 34) {
    ctx.beginPath();
    ctx.moveTo(128, y + 18);
    ctx.quadraticCurveTo(96, y, 52, y - 15);
    ctx.moveTo(128, y + 18);
    ctx.quadraticCurveTo(160, y, 204, y - 15);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Open-eye emotions use real 3D glossy dark-espresso eyes; closed/squinted emotions draw clean curves directly on head UV!
 */
export function uses3DEyes(key: FaceKey): boolean {
  return (
    key === 'happy' ||
    key === 'curious' ||
    key === 'hungry' ||
    key === 'sad' ||
    key === 'crying' ||
    key === 'grumpy' ||
    key === 'sleepy'
  );
}

/**
 * ============================================================================
 * UNIFIED 1024×1024 HEAD SKIN + EXPRESSION TEXTURE ATLAS (ZERO FLOATING DECAL!)
 * Maps directly onto SphereGeometry(phiStart = -PI/2) so:
 *   - Front center (+Z) is u = 0.50 (x = 512)
 *   - Equator (y = 0)   is v = 0.50 (y = 512)
 *   - 3D Eyes at (±0.228, -0.095, +0.485) project cleanly to x = 442 / 582, y = 568!
 * ============================================================================
 */
function paintUnifiedHeadCanvas(
  key: FaceKey,
  skinTop: string,
  skinMid: string,
  skinShadow: string,
  blushStrength: number,
  mouthStyle: MouthStyle,
): HTMLCanvasElement {
  const W = 1024;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // 1. Warm velvety Pixar peach vertical skin gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0.0, skinTop);
  grad.addColorStop(0.28, skinTop);
  grad.addColorStop(0.6, skinMid);
  grad.addColorStop(0.82, shiftHexLightness(skinMid, 0.93));
  grad.addColorStop(1.0, skinShadow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Soft luminous peach forehead highlight right above center of brow
  const browGlow = ctx.createRadialGradient(512, 370, 18, 512, 390, 195);
  browGlow.addColorStop(0.0, 'rgba(255, 245, 232, 0.36)');
  browGlow.addColorStop(0.6, 'rgba(255, 236, 218, 0.12)');
  browGlow.addColorStop(1.0, 'rgba(255, 236, 218, 0)');
  ctx.fillStyle = browGlow;
  ctx.beginPath();
  ctx.ellipse(512, 390, 195, 130, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle organic peach-green tint right at the crown pole (y = 0..56) where the sprout meets the head!
  const crownGrad = ctx.createLinearGradient(0, 0, 0, 72);
  crownGrad.addColorStop(0.0, 'rgba(182, 210, 114, 0.42)');
  crownGrad.addColorStop(0.55, 'rgba(220, 212, 150, 0.14)');
  crownGrad.addColorStop(1.0, 'rgba(249, 218, 192, 0)');
  ctx.fillStyle = crownGrad;
  ctx.fillRect(0, 0, W, 72);

  // Exact equirectangular UV coordinates matching our 3D sculpted sockets & eyes!
  const lx = 442;
  const rx = 582;
  const ey = 568;
  const my = 626;
  const blushRatio = blushStrength / 0.74;

  // 2. Soft warm peachy-coral cheeks hugging outer lower cheeks (exact Pixar render warmth!)
  const drawCheeks = (alpha: number, r = 232, g = 118, b = 96) => {
    if (alpha <= 0.01) return;
    const drawOne = (cx: number, cy: number) => {
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 56);
      cg.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
      cg.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${alpha * 0.46})`);
      cg.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 58, 38, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawOne(394, 622);
    drawOne(630, 622);
  };

  // 3. Soft warm eye-socket ambient occlusion so 3D eyes nestle deeply & organically in the cheeks!
  if (uses3DEyes(key)) {
    for (const cx of [lx, rx]) {
      const sg = ctx.createRadialGradient(cx, ey - 2, 18, cx, ey, 44);
      sg.addColorStop(0.0, 'rgba(130, 68, 46, 0.42)');
      sg.addColorStop(0.68, 'rgba(168, 96, 68, 0.18)');
      sg.addColorStop(1.0, 'rgba(188, 114, 84, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(cx, ey, 44, 42, 0, 0, Math.PI * 2);
      ctx.fill();

      // Delicate soft upper eyelid crease right above the eye
      ctx.strokeStyle = 'rgba(154, 86, 62, 0.34)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, ey + 2, 34, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
    }
  }

  // Tiny soft warm baby-nose shadow hint right between lower inner edges of eyes
  const noseShadow = ctx.createRadialGradient(512, 601, 1, 512, 601, 11);
  noseShadow.addColorStop(0.0, 'rgba(176, 102, 74, 0.24)');
  noseShadow.addColorStop(1.0, 'rgba(176, 102, 74, 0)');
  ctx.fillStyle = noseShadow;
  ctx.beginPath();
  ctx.ellipse(512, 601, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawOpenHappySmile = (cy = my, sc = 1.0) => {
    const hw = 24 * sc;
    const mh = 23 * sc;

    // Soft warm lower-lip/chin dimple shadow
    const chinG = ctx.createRadialGradient(512, cy + mh + 5 * sc, 1, 512, cy + mh + 5 * sc, 20 * sc);
    chinG.addColorStop(0.0, 'rgba(162, 90, 66, 0.28)');
    chinG.addColorStop(1.0, 'rgba(162, 90, 66, 0)');
    ctx.fillStyle = chinG;
    ctx.beginPath();
    ctx.ellipse(512, cy + mh + 4 * sc, 20 * sc, 8 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft warm upper-lip highlight
    ctx.strokeStyle = 'rgba(255, 240, 224, 0.45)';
    ctx.lineWidth = 3 * sc;
    ctx.beginPath();
    ctx.moveTo(512 - hw * 0.9, cy - 2);
    ctx.quadraticCurveTo(512, cy + 2, 512 + hw * 0.9, cy - 2);
    ctx.stroke();

    // Rich cozy berry-cocoa open baby mouth
    ctx.fillStyle = '#5F1F1E';
    ctx.beginPath();
    ctx.moveTo(512 - hw, cy);
    ctx.quadraticCurveTo(512, cy + 4 * sc, 512 + hw, cy);
    ctx.quadraticCurveTo(512 + hw * 0.88, cy + mh * 1.05, 512, cy + mh);
    ctx.quadraticCurveTo(512 - hw * 0.88, cy + mh * 1.05, 512 - hw, cy);
    ctx.closePath();
    ctx.fill();

    // Warm rosy-coral baby tongue curving up softly inside smile
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#E87E79';
    ctx.beginPath();
    ctx.ellipse(512, cy + mh * 0.84, hw * 0.7, mh * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 198, 192, 0.48)';
    ctx.beginPath();
    ctx.ellipse(512, cy + mh * 0.72, hw * 0.34, mh * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawGentleClosedSmile = (cy = my - 4) => {
    ctx.strokeStyle = '#793F2E';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(512, cy, 17, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (key) {
    case 'blink': {
      drawCheeks(0.68 * blushRatio);
      ctx.strokeStyle = '#331910';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.arc(lx, ey + 4, 22, Math.PI * 0.14, Math.PI * 0.86);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey + 4, 22, Math.PI * 0.14, Math.PI * 0.86);
      ctx.stroke();
      if (mouthStyle === 'gentle_smile') drawGentleClosedSmile();
      else drawOpenHappySmile(my, 0.94);
      break;
    }

    case 'ecstatic': {
      drawCheeks(Math.min(0.95, 0.84 * blushRatio), 236, 112, 94);
      ctx.strokeStyle = '#331910';
      ctx.lineWidth = 9.5;
      ctx.beginPath();
      ctx.arc(lx, ey + 10, 23, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey + 10, 23, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      drawOpenHappySmile(my - 2, 1.12);
      break;
    }

    case 'happy': {
      drawCheeks(blushStrength);
      if (mouthStyle === 'gentle_smile') drawGentleClosedSmile();
      else drawOpenHappySmile(my, 1.0);
      break;
    }

    case 'proud': {
      drawCheeks(0.74 * blushRatio);
      ctx.strokeStyle = '#331910';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(lx, ey + 9, 22, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey + 9, 22, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = '#8A5A42';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(lx - 16, ey - 30);
      ctx.quadraticCurveTo(lx, ey - 38, lx + 16, ey - 30);
      ctx.moveTo(rx - 16, ey - 30);
      ctx.quadraticCurveTo(rx, ey - 38, rx + 16, ey - 30);
      ctx.stroke();
      ctx.strokeStyle = '#793F2E';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(492, my + 4);
      ctx.quadraticCurveTo(502, my + 16, 512, my + 6);
      ctx.quadraticCurveTo(522, my + 16, 532, my + 4);
      ctx.stroke();
      break;
    }

    case 'curious': {
      drawCheeks(0.64 * blushRatio);
      ctx.strokeStyle = '#8A5A42';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(lx - 18, ey - 42);
      ctx.quadraticCurveTo(lx, ey - 50, lx + 16, ey - 40);
      ctx.moveTo(rx - 15, ey - 38);
      ctx.lineTo(rx + 18, ey - 40);
      ctx.stroke();
      ctx.fillStyle = '#8A3834';
      ctx.beginPath();
      ctx.ellipse(512, my + 8, 9.5, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'cozy': {
      drawCheeks(0.8 * blushRatio, 236, 120, 98);
      ctx.strokeStyle = '#331910';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.arc(lx, ey + 7, 21, Math.PI * 1.14, Math.PI * 1.86);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey + 7, 21, Math.PI * 1.14, Math.PI * 1.86);
      ctx.stroke();
      drawGentleClosedSmile();
      break;
    }

    case 'hungry': {
      drawCheeks(0.54 * blushRatio);
      ctx.strokeStyle = '#8A5A42';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(lx - 18, ey - 36);
      ctx.lineTo(lx + 18, ey - 44);
      ctx.moveTo(rx + 18, ey - 36);
      ctx.lineTo(rx - 18, ey - 44);
      ctx.stroke();
      ctx.fillStyle = '#7E322E';
      ctx.beginPath();
      ctx.ellipse(512, my + 8, 13.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E87E79';
      ctx.beginPath();
      ctx.ellipse(512, my + 14, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'sleepy': {
      drawCheeks(0.6 * blushRatio);
      ctx.strokeStyle = '#563222';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(lx - 26, ey - 2);
      ctx.lineTo(lx + 26, ey + 2);
      ctx.moveTo(rx - 26, ey + 2);
      ctx.lineTo(rx + 26, ey - 2);
      ctx.stroke();
      ctx.fillStyle = '#8A3834';
      ctx.beginPath();
      ctx.ellipse(512, my + 10, 10, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'sleeping': {
      drawCheeks(0.66 * blushRatio);
      ctx.strokeStyle = '#331910';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(lx, ey + 3, 21, Math.PI * 0.16, Math.PI * 0.84);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey + 3, 21, Math.PI * 0.16, Math.PI * 0.84);
      ctx.stroke();
      ctx.strokeStyle = '#854A36';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(512, my + 6, 6.5, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'sad': {
      drawCheeks(0.45 * blushRatio);
      ctx.strokeStyle = '#7E4F3A';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(lx - 20, ey - 32);
      ctx.lineTo(lx + 18, ey - 42);
      ctx.moveTo(rx + 20, ey - 32);
      ctx.lineTo(rx - 18, ey - 42);
      ctx.stroke();
      ctx.strokeStyle = '#824634';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(512, my + 22, 16, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
      break;
    }

    case 'crying': {
      drawCheeks(0.6 * blushRatio, 226, 114, 114);
      ctx.fillStyle = 'rgba(122, 206, 246, 0.88)';
      ctx.beginPath();
      ctx.ellipse(lx, ey + 28, 18, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(rx, ey + 28, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(lx - 8, ey + 30, 10, 42, 5);
      ctx.roundRect(rx - 2, ey + 30, 10, 42, 5);
      ctx.fill();
      ctx.strokeStyle = '#7E4F3A';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(lx - 20, ey - 30);
      ctx.lineTo(lx + 18, ey - 44);
      ctx.moveTo(rx + 20, ey - 30);
      ctx.lineTo(rx - 18, ey - 44);
      ctx.stroke();
      ctx.fillStyle = '#963F3C';
      ctx.beginPath();
      ctx.arc(512, my + 20, 14, Math.PI * 1.06, Math.PI * 1.94);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'grumpy': {
      drawCheeks(0.64 * blushRatio, 230, 108, 90);
      ctx.strokeStyle = '#563222';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 24, ey - 28);
      ctx.lineTo(lx + 24, ey - 10);
      ctx.moveTo(rx + 24, ey - 28);
      ctx.lineTo(rx - 24, ey - 10);
      ctx.stroke();
      ctx.strokeStyle = '#824634';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(494, my + 12);
      ctx.quadraticCurveTo(512, my, 530, my + 12);
      ctx.stroke();
      break;
    }

    case 'sick': {
      drawCheeks(0.62 * blushRatio, 224, 114, 114);
      ctx.strokeStyle = '#472E22';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(lx - 18, ey - 10);
      ctx.lineTo(lx + 12, ey + 3);
      ctx.lineTo(lx - 18, ey + 16);
      ctx.moveTo(rx + 18, ey - 10);
      ctx.lineTo(rx - 12, ey + 3);
      ctx.lineTo(rx + 18, ey + 16);
      ctx.stroke();
      ctx.fillStyle = '#82CBEF';
      ctx.beginPath();
      ctx.moveTo(618, 492);
      ctx.quadraticCurveTo(630, 514, 618, 520);
      ctx.quadraticCurveTo(606, 514, 618, 492);
      ctx.fill();
      ctx.strokeStyle = '#824634';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(488, my + 10);
      ctx.quadraticCurveTo(500, my, 512, my + 10);
      ctx.quadraticCurveTo(524, my + 20, 536, my + 10);
      ctx.stroke();
      break;
    }
  }

  return canvas;
}

export class UnifiedHeadTextureAtlas {
  private cache = new Map<FaceKey, THREE.CanvasTexture>();
  private maxAnisotropy: number;
  private skinTop = '#F9DAC0';
  private skinMid = '#EEBA95';
  private skinShadow = '#D58F6C';
  private blushStrength = 0.74;
  private mouthStyle: MouthStyle = 'open_smile';

  constructor(maxAnisotropy: number) {
    this.maxAnisotropy = maxAnisotropy;
  }

  setStyle(
    skinTop: string,
    skinMid: string,
    skinShadow: string,
    blushStrength: number,
    mouthStyle: MouthStyle,
  ): boolean {
    if (
      this.skinTop === skinTop &&
      this.skinMid === skinMid &&
      this.skinShadow === skinShadow &&
      Math.abs(this.blushStrength - blushStrength) < 0.015 &&
      this.mouthStyle === mouthStyle
    ) {
      return false;
    }
    this.skinTop = skinTop;
    this.skinMid = skinMid;
    this.skinShadow = skinShadow;
    this.blushStrength = blushStrength;
    this.mouthStyle = mouthStyle;
    this.dispose();
    return true;
  }

  get(key: FaceKey): THREE.CanvasTexture {
    const existing = this.cache.get(key);
    if (existing) return existing;
    const canvas = paintUnifiedHeadCanvas(
      key,
      this.skinTop,
      this.skinMid,
      this.skinShadow,
      this.blushStrength,
      this.mouthStyle,
    );
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.cache.set(key, tex);
    return tex;
  }

  dispose() {
    this.cache.forEach((tex) => tex.dispose());
    this.cache.clear();
  }
}

export function createEggSpeckleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F2E5CF';
  ctx.fillRect(0, 0, 512, 512);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(255, 248, 236, 0.45)');
  grad.addColorStop(1, 'rgba(204, 214, 200, 0.35)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const speckles = [
    [90, 140, 22], [180, 110, 15], [320, 150, 24], [420, 130, 17],
    [70, 260, 26], [155, 290, 19], [260, 230, 25], [360, 280, 21], [450, 250, 16],
    [120, 390, 23], [235, 370, 17], [340, 400, 26], [430, 375, 19],
    [290, 85, 13], [50, 350, 15], [475, 190, 14],
  ];
  for (const [x, y, r] of speckles) {
    ctx.fillStyle = 'rgba(142, 194, 186, 0.72)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.8, (x % 5) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createCobbleMossTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#736E63';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(48, 45, 40, 0.62)';
  ctx.lineWidth = 7;
  const stones = [
    [256, 256, 94],
    [136, 178, 72],
    [376, 184, 74],
    [142, 338, 72],
    [366, 344, 74],
    [256, 112, 66],
    [256, 398, 68],
  ];
  for (const [x, y, r] of stones) {
    ctx.fillStyle = '#948F83';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.85, (x % 3) * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  let seed = 109;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 460; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = 148 + rand() * 102;
    const x = 256 + Math.cos(ang) * dist;
    const y = 256 + Math.sin(ang) * dist;
    const r = 8 + rand() * 18;
    const shade = rand();
    ctx.fillStyle =
      shade > 0.6
        ? 'rgba(116, 162, 56, 0.62)'
        : shade > 0.3
          ? 'rgba(84, 128, 44, 0.64)'
          : 'rgba(140, 182, 74, 0.52)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 118);
  grad.addColorStop(0, 'rgba(48, 34, 24, 0.44)');
  grad.addColorStop(0.55, 'rgba(48, 34, 24, 0.16)');
  grad.addColorStop(1, 'rgba(48, 34, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createVinylNormalMap(size = 256, strength = 1.45): THREE.CanvasTexture {
  const heights = new Float32Array(size * size);
  const hash = (x: number, y: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  };
  const vnoise = (u: number, v: number, freq: number) => {
    const x = u * freq;
    const y = v * freq;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = hash(x0 % freq, y0 % freq);
    const b = hash((x0 + 1) % freq, y0 % freq);
    const c = hash(x0 % freq, (y0 + 1) % freq);
    const d = hash((x0 + 1) % freq, (y0 + 1) % freq);
    return a + (b - a) * sx + (c + (d - c) * sx - (a + (b - a) * sx)) * sy;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      heights[y * size + x] =
        vnoise(u, v, 24) * 0.55 + vnoise(u, v, 56) * 0.3 + vnoise(u, v, 112) * 0.15;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const l = heights[y * size + ((x - 1 + size) % size)];
      const r = heights[y * size + ((x + 1) % size)];
      const u = heights[((y - 1 + size) % size) * size + x];
      const d = heights[((y + 1) % size) * size + x];
      let nx = (l - r) * strength;
      let ny = (u - d) * strength;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex; // Linear NoColorSpace for normal maps!
}

export function createParticleSpriteTexture(
  kind: 'heart' | 'tear' | 'zzz' | 'bubble' | 'sparkle' | 'confetti',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  if (kind === 'heart') {
    ctx.fillStyle = '#F7BE48';
    ctx.beginPath();
    ctx.moveTo(64, 102);
    ctx.bezierCurveTo(18, 70, 16, 30, 42, 24);
    ctx.bezierCurveTo(54, 21, 62, 30, 64, 38);
    ctx.bezierCurveTo(66, 30, 74, 21, 86, 24);
    ctx.bezierCurveTo(112, 30, 110, 70, 64, 102);
    ctx.fill();
  } else if (kind === 'tear') {
    ctx.fillStyle = '#7ACBF5';
    ctx.beginPath();
    ctx.moveTo(64, 18);
    ctx.quadraticCurveTo(100, 68, 92, 92);
    ctx.arc(64, 86, 28, 0.2, Math.PI - 0.2);
    ctx.quadraticCurveTo(28, 68, 64, 18);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(54, 72, 6, 12, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'zzz') {
    ctx.font = '700 72px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF5D6';
    ctx.strokeStyle = '#4B446A';
    ctx.lineWidth = 6;
    ctx.strokeText('Z', 64, 66);
    ctx.fillText('Z', 64, 66);
  } else if (kind === 'bubble') {
    const grad = ctx.createRadialGradient(48, 46, 6, 64, 64, 52);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
    grad.addColorStop(0.65, 'rgba(182, 232, 245, 0.35)');
    grad.addColorStop(1, 'rgba(154, 200, 194, 0.72)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(64, 64, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.stroke();
  } else if (kind === 'confetti') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(22, 36, 84, 56);
  } else {
    ctx.fillStyle = '#F7CA5E';
    ctx.beginPath();
    ctx.moveTo(64, 12);
    ctx.quadraticCurveTo(70, 56, 116, 64);
    ctx.quadraticCurveTo(70, 72, 64, 116);
    ctx.quadraticCurveTo(58, 72, 12, 64);
    ctx.quadraticCurveTo(58, 56, 64, 12);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
