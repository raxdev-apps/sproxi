import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { COSMETIC_CATALOG } from '../core/catalog';
import type { EmotionId, ReactionType, StageId, TouchZone } from '../core/types';
import {
  createBodySkinTexture,
  createChestAuraTexture,
  createContactShadowTexture,
  createCrackedShellBumpTexture,
  createCrackedShellTexture,
  createEggSpeckleTexture,
  createHeartGlowTexture,
  createLeafBumpTexture,
  createLeafTexture,
  createParticleSpriteTexture,
  createPixarEyeTexture,
  createStemBlendTexture,
  createVinylNormalMap,
  repaintBodySkinTexture,
  repaintCrackedShellTexture,
  repaintHeartGlowTexture,
  repaintLeafTexture,
  repaintPixarEyeTexture,
  repaintStemBlendTexture,
  UnifiedHeadTextureAtlas,
  uses3DEyes,
} from './faceTextures';
import {
  DEFAULT_DESIGN_CONFIG,
  type CharacterAction,
  type CharacterDesignConfig,
} from './studioTypes';

export interface CharacterAccessoryConfig {
  hat: string | null;
  glasses: string | null;
  neck: string | null;
  heartColorId: string;
  focusHeadphones: boolean;
  sleepCap: boolean;
}

export const HEART_BLOOM_LAYER = 1;

interface ParticleSlot {
  sprite: THREE.Sprite;
  active: boolean;
  age: number;
  life: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  baseScale: number;
}

/**
 * Pixar-style warm wrap subsurface scattering + velvety backlit rim shader extension
 * with optional sickly pale-green tint uniform for skin materials.
 */
function applyWarmSubsurfaceShader(
  mat: THREE.MeshPhysicalMaterial,
  scatterHex: number,
  scatterStrength: number,
  rimStrength: number,
  cacheKey: string,
  sickUniform?: { value: number },
) {
  const scatterColor = new THREE.Color(scatterHex);
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uScatterColor = { value: scatterColor };
    shader.uniforms.uScatterStrength = { value: scatterStrength };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.uniforms.uSickMix = sickUniform ?? { value: 0 };

    shader.fragmentShader =
      `uniform vec3 uScatterColor;\nuniform float uScatterStrength;\nuniform float uRimStrength;\nuniform float uSickMix;\n` +
      shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 sssN = normalize(normal);
      vec3 sssV = normalize(vViewPosition);
      float sssFresnel = pow(1.0 - clamp(dot(sssN, sssV), 0.0, 1.0), 2.1);
      float sssLuma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
      float sssShadow = clamp(1.0 - sssLuma * 1.45, 0.0, 1.0);
      outgoingLight += uScatterColor * (sssShadow * uScatterStrength + sssFresnel * uRimStrength);
      if (uSickMix > 0.001) {
        outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.84, 1.03, 0.80), clamp(uSickMix, 0.0, 1.0) * 0.52);
      }
      #include <opaque_fragment>
      `,
    );
  };
  mat.needsUpdate = true;
}

/**
 * Soft, gently beveled warm glowing heart sitting snugly flush on the chest (matches Pixar render!)
 */
function createPuffyHeartGeometry(scale = 0.145): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.78 * scale);
  s.bezierCurveTo(1.22 * scale, 0.08 * scale, 1.15 * scale, 1.06 * scale, 0.46 * scale, 1.06 * scale);
  s.bezierCurveTo(0.16 * scale, 1.04 * scale, 0, 0.78 * scale, 0, 0.56 * scale);
  s.bezierCurveTo(0, 0.78 * scale, -0.16 * scale, 1.04 * scale, -0.46 * scale, 1.06 * scale);
  s.bezierCurveTo(-1.15 * scale, 1.06 * scale, -1.22 * scale, 0.08 * scale, 0, -0.78 * scale);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.09 * scale,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 1,
    bevelSize: 0.15 * scale,
    bevelThickness: 0.095 * scale,
  });
  geo.center();
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const sizeX = Math.max(0.001, bb.max.x - bb.min.x);
  const sizeY = Math.max(0.001, bb.max.y - bb.min.y);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / sizeX, (pos.getY(i) - bb.min.y) / sizeY);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Smooth, fully subdivided double-sided curved baby sprout leaf cushion (zero flat-cap facets!)
 */
function createSculptedLeafGeometry(length = 0.35, width = 0.175): THREE.BufferGeometry {
  const segU = 16;
  const segV = 20;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushSide = (signZ: number) => {
    const baseIndex = positions.length / 3;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const wProfile = Math.sin(Math.pow(v, 0.7) * Math.PI) * width;
      const archZ = Math.sin(v * Math.PI) * 0.048 - v * v * 0.032;
      const y = v * length;

      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const s = (u - 0.5) * 2;
        const x = s * wProfile;
        const across = Math.max(0, 1 - s * s);
        const along = Math.sin(v * Math.PI);
        const thickness = 0.023 * Math.sqrt(across) * along;
        const cup = Math.abs(s) * 0.024 * along;
        const z = archZ + cup + signZ * thickness;

        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }

    const row = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = baseIndex + iv * row + iu;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        if (signZ > 0) {
          indices.push(a, b, c, b, d, c);
        } else {
          indices.push(a, c, b, b, c, d);
        }
      }
    }
  };

  pushSide(1);
  pushSide(-1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Anatomically sculpted Pixar baby head (exact pear-cheek silhouette, gentle recessed 3D eye sockets,
 * tiny cute button nose hint visible in 3/4 & side profile, and unified front-centered UVs at u=0.5!)
 */
function createPixarHeadGeometry(): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(0.565, 64, 48, -Math.PI / 2, Math.PI * 2, 0, Math.PI);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / 0.565; // -1 (chin) .. +1 (crown)

    // 1. Adorable baby pear-apple head contour: slightly narrower crown dome, plump squishy lower cheeks!
    const cheekSwell = 1.0 + 0.115 * Math.exp(-Math.pow((ny + 0.28) / 0.34, 2));
    const crownTaper = 1.0 - 0.065 * Math.exp(-Math.pow((ny - 0.68) / 0.36, 2));
    const chinSoft = ny < -0.55 ? 1.0 - 0.04 * Math.pow((-ny - 0.55) / 0.45, 2) : 1.0;

    x *= cheekSwell * crownTaper * chinSoft * 1.05;
    y *= 0.99;
    z *= (0.97 + 0.055 * Math.exp(-Math.pow((ny + 0.24) / 0.38, 2))) * crownTaper;

    // 2. Front-face micro-sculpting (z > 0.15): recessed eye sockets + soft chubby cheeks + tiny nose hint!
    if (z > 0.15) {
      // Recessed 3D eye sockets around (±0.228, -0.095) so 3D eyes nestle naturally inside the face
      const dLeft = Math.hypot(x + 0.228, y + 0.095);
      const dRight = Math.hypot(x - 0.228, y + 0.095);
      const socketIndent =
        -0.036 * Math.exp(-Math.pow(dLeft / 0.118, 2)) -
        0.036 * Math.exp(-Math.pow(dRight / 0.118, 2));

      // Plump baby cheek mounds right below outer edges of eyes
      const cLeft = Math.hypot(x + 0.33, y + 0.21);
      const cRight = Math.hypot(x - 0.33, y + 0.21);
      const cheekBump =
        0.024 * Math.exp(-Math.pow(cLeft / 0.17, 2)) +
        0.024 * Math.exp(-Math.pow(cRight / 0.17, 2));

      // Subtle cute rounded baby button-nose hint (matches 3/4 & side turnaround profile!)
      const dNose = Math.hypot(x, y + 0.142);
      const noseBump = 0.022 * Math.exp(-Math.pow(dNose / 0.055, 2));

      // Soft smile dimple pocket around mouth
      const dMouth = Math.hypot(x * 0.85, y + 0.225);
      const mouthIndent = -0.014 * Math.exp(-Math.pow(dMouth / 0.085, 2));

      z += socketIndent + cheekBump + noseBump + mouthIndent;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Plump continuous pear-shaped baby torso flowing seamlessly into sloping shoulders & hips
 */
function createChibiTorsoGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = bottom pelvis (y=0.23), 1 = neck snug top (y=0.95)
    const y = 0.23 + t * 0.72;
    let r: number;
    if (t < 0.16) {
      r = Math.sin((t / 0.16) * (Math.PI / 2)) * 0.382;
    } else if (t < 0.56) {
      const u = (t - 0.16) / 0.4;
      r = 0.382 + Math.sin(u * Math.PI) * 0.048;
    } else {
      const u = (t - 0.56) / 0.44;
      r = 0.382 * (1 - 0.43 * Math.pow(u, 1.45));
    }
    pts.push(new THREE.Vector2(Math.max(0.003, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 44);
  geo.scale(1.03, 1.0, 0.96);
  return geo;
}

/**
 * Thick double-walled cracked pale-mint eggshell pants with crisp triangular zig-zag peaks
 * and real ceramic shell thickness around the waist rim (matches HD Pixar render!)
 */
function createThickEggshellPantsGeometry(): THREE.BufferGeometry {
  const segU = 64;
  const segV = 22;
  const outerR = 0.43;
  const thickness = 0.032;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const getRimOffset = (ang: number) => {
    // Crisp organic 8-peak zig-zag triangular teeth around the waist!
    const tri = Math.abs((((ang / (Math.PI * 2)) * 8 + 8) % 1) * 2 - 1); // 0..1 sharp triangle wave
    const wobble = Math.sin(ang * 3 + 0.6) * 0.018 + Math.cos(ang * 5 - 0.4) * 0.012;
    return (tri - 0.45) * 0.115 + wobble;
  };

  const sampleShell = (u: number, v: number, radius: number): [number, number, number] => {
    const ang = u * Math.PI * 2;
    // phi: top waist (~0.43*PI) down to bottom (~0.96*PI)
    const phi = THREE.MathUtils.lerp(Math.PI * 0.42, Math.PI * 0.96, v);
    const sx = Math.cos(ang) * Math.sin(phi) * radius * 1.03;
    const sz = Math.sin(ang) * Math.sin(phi) * radius * 0.97;
    let sy = Math.cos(phi) * radius * 0.84;

    // Apply crisp zig-zag peak profile weighted strongly near the upper rim (v = 0)
    const rimWeight = Math.pow(Math.max(0, 1 - v * 2.4), 1.35);
    sy += getRimOffset(ang) * rimWeight;
    return [sx, sy, sz];
  };

  const row = segU + 1;

  // 1. Outer wall
  const outerStart = 0;
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const [x, y, z] = sampleShell(u, v, outerR);
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = outerStart + iv * row + iu;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // 2. Inner wall
  const innerStart = positions.length / 3;
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const [x, y, z] = sampleShell(u, v, outerR - thickness);
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = innerStart + iv * row + iu;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  // 3. Solid beveled top rim connecting outer rim (v=0) to inner rim (v=0)
  const rimStart = positions.length / 3;
  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    const [ox, oy, oz] = sampleShell(u, 0, outerR);
    const [ix, iy, iz] = sampleShell(u, 0, outerR - thickness);
    positions.push(ox, oy, oz);
    uvs.push(u, 0.02);
    positions.push(ix, iy + 0.004, iz);
    uvs.push(u, 0.05);
  }
  for (let iu = 0; iu < segU; iu++) {
    const a = rimStart + iu * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Soft tapered chubby baby arm with rounded hand, cute thumb & 3 tiny soft sculpted fingers!
 */
function createChibiArmGroup(skinMat: THREE.Material, isLeft: boolean): THREE.Group {
  const g = new THREE.Group();
  const side = isLeft ? -1 : 1;

  const armPts: THREE.Vector2[] = [];
  const steps = 22;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = palm end (-0.36), 1 = rounded shoulder (+0.04)
    const y = -0.36 + t * 0.4;
    let r: number;
    if (t < 0.18) {
      r = Math.sin((t / 0.18) * (Math.PI / 2)) * 0.088;
    } else if (t < 0.8) {
      const u = (t - 0.18) / 0.62;
      r = 0.088 + u * 0.024;
    } else {
      const u = (t - 0.8) / 0.2;
      r = Math.cos(u * (Math.PI / 2)) * 0.112;
    }
    armPts.push(new THREE.Vector2(Math.max(0.002, r), y));
  }
  const arm = new THREE.Mesh(new THREE.LatheGeometry(armPts, 24), skinMat);
  arm.castShadow = true;
  arm.receiveShadow = true;
  g.add(arm);

  // Cute tiny rounded baby thumb on inner side of palm
  const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), skinMat);
  thumb.position.set(-side * 0.068, -0.285, 0.028);
  thumb.scale.set(0.84, 1.24, 0.84);
  thumb.rotation.z = side * 0.42;
  g.add(thumb);

  // 3 subtle soft little rounded finger nubs at tip of hand (matching Pixar hands!)
  const fingerGeo = new THREE.SphereGeometry(0.028, 10, 8);
  for (let f = -1; f <= 1; f++) {
    const finger = new THREE.Mesh(fingerGeo, skinMat);
    finger.position.set(f * 0.032, -0.358 + Math.abs(f) * 0.01, 0.012);
    finger.scale.set(0.88, 1.32, 0.86);
    g.add(finger);
  }

  return g;
}

/**
 * Articulated chubby baby leg pivoted cleanly at HIP (local y = 0 -> hip at world y = 0.36, foot flush at y = -0.36 -> world y = 0!)
 */
function createArticulatedLegGroup(skinMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();

  const legPts: THREE.Vector2[] = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = -0.3 + t * 0.35; // -0.30 (ankle) to +0.05 (hip ball)
    const r = 0.104 + Math.sin(t * Math.PI * 0.72) * 0.034;
    legPts.push(new THREE.Vector2(r, y));
  }
  const leg = new THREE.Mesh(new THREE.LatheGeometry(legPts, 24), skinMat);
  leg.castShadow = true;
  leg.receiveShadow = true;
  g.add(leg);

  // Cute plump rounded foot sitting flush at local y = -0.36 (world y = 0)
  const foot = new THREE.Mesh(new THREE.SphereGeometry(0.108, 18, 14), skinMat);
  foot.scale.set(0.96, 0.58, 1.32);
  foot.position.set(0, -0.298, 0.056);
  foot.castShadow = true;
  foot.receiveShadow = true;
  g.add(foot);

  // 3 adorable tiny soft baby toes along front of foot
  const toeGeo = new THREE.SphereGeometry(0.03, 10, 8);
  for (let t = -1; t <= 1; t++) {
    const toe = new THREE.Mesh(toeGeo, skinMat);
    toe.position.set(t * 0.038, -0.326, 0.174 - Math.abs(t) * 0.012);
    toe.scale.set(1.0, 0.78, 1.0);
    g.add(toe);
  }

  return g;
}

export class CharacterView {
  public readonly root = new THREE.Group();
  public readonly touchProxies: THREE.Mesh[] = [];

  private readonly characterPivot = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly eyes3DGroup = new THREE.Group();
  private readonly bodyGroup = new THREE.Group();
  private readonly sproutGroup = new THREE.Group();
  private readonly leftArmGroup = new THREE.Group();
  private readonly rightArmGroup = new THREE.Group();
  private readonly leftLegGroup = new THREE.Group();
  private readonly rightLegGroup = new THREE.Group();
  private readonly accessoryHeadGroup = new THREE.Group();
  private readonly accessoryNeckGroup = new THREE.Group();
  private readonly outfitGroup = new THREE.Group();
  private readonly eggGroup = new THREE.Group();
  private readonly figureGroup = new THREE.Group();
  private readonly customGlbGroup = new THREE.Group();
  private readonly particleGroup = new THREE.Group();
  private readonly contactShadowMesh: THREE.Mesh;

  private readonly headAtlas: UnifiedHeadTextureAtlas;
  private readonly headMat: THREE.MeshPhysicalMaterial;
  private readonly skinMat: THREE.MeshPhysicalMaterial;
  private readonly eyelidMat: THREE.MeshPhysicalMaterial;
  private readonly eyeMat: THREE.MeshPhysicalMaterial;
  private readonly heartMat: THREE.MeshStandardMaterial;
  private readonly eggHeartMat: THREE.MeshStandardMaterial;
  private readonly leafMat: THREE.MeshPhysicalMaterial;
  private readonly stemMat: THREE.MeshStandardMaterial;
  private readonly stemCollarMat: THREE.MeshStandardMaterial;
  private readonly crackedShellMat: THREE.MeshStandardMaterial;
  private readonly mintShortsMat: THREE.MeshStandardMaterial;
  private readonly hoodieMat: THREE.MeshStandardMaterial;
  private readonly jacketMat: THREE.MeshStandardMaterial;
  private readonly scarfMat: THREE.MeshStandardMaterial;
  private readonly khakiMat: THREE.MeshStandardMaterial;
  private readonly leatherMat: THREE.MeshStandardMaterial;
  private readonly creamMat: THREE.MeshStandardMaterial;
  private readonly sickUniform = { value: 0 };

  private readonly bodySkinTex: THREE.CanvasTexture;
  private readonly vinylNormalTex: THREE.CanvasTexture;
  private readonly eyeTex: THREE.CanvasTexture;
  private readonly shellTex: THREE.CanvasTexture;
  private readonly shellBumpTex: THREE.CanvasTexture;
  private readonly leafTex: THREE.CanvasTexture;
  private readonly leafBumpTex: THREE.CanvasTexture;
  private readonly stemBlendTex: THREE.CanvasTexture;
  private readonly heartGlowTex: THREE.CanvasTexture;
  private readonly chestAuraTex: THREE.CanvasTexture;
  private readonly contactShadowTex: THREE.CanvasTexture;

  private headMesh!: THREE.Mesh;
  private leftEyeGroup!: THREE.Group;
  private rightEyeGroup!: THREE.Group;
  private leftEyeDome!: THREE.Mesh;
  private rightEyeDome!: THREE.Mesh;
  private leftLid!: THREE.Mesh;
  private rightLid!: THREE.Mesh;
  private leftLidTilt!: THREE.Group;
  private rightLidTilt!: THREE.Group;
  private sweatDropMesh!: THREE.Mesh;
  private cookieGroup!: THREE.Group;
  private stemMesh!: THREE.Mesh;
  private leftLeafMesh!: THREE.Mesh;
  private rightLeafMesh!: THREE.Mesh;
  private heartMesh!: THREE.Mesh;
  private heartLight!: THREE.PointLight;
  private eggHeartMesh!: THREE.Mesh;
  private tailMesh!: THREE.Mesh;
  private headTouchProxy!: THREE.Mesh;
  private heartTouchProxy!: THREE.Mesh;
  private bellyTouchProxy!: THREE.Mesh;
  private sproutTouchProxy!: THREE.Mesh;

  private glbMixer: THREE.AnimationMixer | null = null;
  private customGlbLoaded = false;

  private designConfig: CharacterDesignConfig = { ...DEFAULT_DESIGN_CONFIG };
  private lastSkinKey = '';
  private lastLeafHex = '';
  private lastShellHex = '';
  private lastEyeHex = '';

  private stage: StageId = 'baby';
  private emotion: EmotionId = 'happy';
  private accessories: CharacterAccessoryConfig = {
    hat: null,
    glasses: null,
    neck: null,
    heartColorId: 'heart_gold',
    focusHeadphones: false,
    sleepCap: false,
  };

  // Spring squash, jump, wiggle, rotating eyelids, sprout spring physics & idle fidgets
  private squashScaleY = 1;
  private squashVelY = 0;
  private jumpOffset = 0;
  private jumpVel = 0;
  private wiggleTime = 0;
  private blinkTimer = 2.8;
  private blinkPhase = 0;
  private isBlinking = false;
  private saccadeTimer = 1.8;
  private saccadeTargetX = 0;
  private saccadeTargetY = 0;
  private saccadeX = 0;
  private saccadeY = 0;
  private sproutPosZ = 0;
  private sproutVelZ = 0;
  private sproutPosX = 0;
  private sproutVelX = 0;
  private prevPosX = 0;
  private prevPosZ = 0;
  private prevJumpOffset = 0;
  private cookieActive = false;
  private cookieTime = 0;
  private fidgetKind: 'look' | 'scratch' | 'hop' | null = null;
  private fidgetTimer = 0;
  private fidgetCooldown = 5.4;
  private ambientParticleCooldown = 0;

  private posX = 0;
  private posZ = 0;
  private facingYaw = 0;
  private walkPhase = 0;
  private walkSpeed = 0;
  private walkTarget: THREE.Vector2 | null = null;
  private moveInput = new THREE.Vector2(0, 0);
  private activeAction: 'wave' | 'dance' | null = null;
  private actionTimer = 0;

  private particleTextures: Record<
    'heart' | 'tear' | 'zzz' | 'bubble' | 'sparkle' | 'confetti',
    THREE.CanvasTexture
  >;
  private particles: ParticleSlot[] = [];
  private disposableGeometries: THREE.BufferGeometry[] = [];
  private disposableMaterials: THREE.Material[] = [];
  private disposableTextures: THREE.Texture[] = [];

  constructor(maxAnisotropy: number) {
    this.headAtlas = new UnifiedHeadTextureAtlas(maxAnisotropy);

    this.bodySkinTex = createBodySkinTexture(maxAnisotropy);
    this.vinylNormalTex = createVinylNormalMap(256, 1.45);
    this.eyeTex = createPixarEyeTexture(maxAnisotropy, DEFAULT_DESIGN_CONFIG.eyeColor);
    this.shellTex = createCrackedShellTexture(maxAnisotropy);
    this.shellBumpTex = createCrackedShellBumpTexture(maxAnisotropy);
    this.leafTex = createLeafTexture(maxAnisotropy);
    this.leafBumpTex = createLeafBumpTexture(maxAnisotropy);
    this.stemBlendTex = createStemBlendTexture(maxAnisotropy);
    this.heartGlowTex = createHeartGlowTexture(maxAnisotropy);
    this.chestAuraTex = createChestAuraTexture();
    this.contactShadowTex = createContactShadowTexture();

    this.disposableTextures.push(
      this.bodySkinTex,
      this.vinylNormalTex,
      this.eyeTex,
      this.shellTex,
      this.shellBumpTex,
      this.leafTex,
      this.leafBumpTex,
      this.stemBlendTex,
      this.heartGlowTex,
      this.chestAuraTex,
      this.contactShadowTex,
    );

    const vinylNormalScale = new THREE.Vector2(0.11, 0.11);

    // Unified Pixar Head Material (vinyl micro-grain normal map + warm peach SSS + sick tint!)
    this.headMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: this.headAtlas.get('happy'),
      normalMap: this.vinylNormalTex,
      normalScale: vinylNormalScale,
      roughness: DEFAULT_DESIGN_CONFIG.skinRoughness,
      metalness: 0.0,
      sheen: 0.78,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0xffd2b8),
      clearcoat: 0.1,
      clearcoatRoughness: 0.48,
      envMapIntensity: DEFAULT_DESIGN_CONFIG.envIntensity,
    });
    applyWarmSubsurfaceShader(
      this.headMat,
      0xe8906b,
      0.24,
      0.14,
      'pixar-skin-head-v2',
      this.sickUniform,
    );

    // Matching Body Skin Material (identical warm velvety vinyl peach SSS!)
    this.skinMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: this.bodySkinTex,
      normalMap: this.vinylNormalTex,
      normalScale: vinylNormalScale,
      roughness: DEFAULT_DESIGN_CONFIG.skinRoughness,
      metalness: 0.0,
      sheen: 0.78,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0xffd2b8),
      clearcoat: 0.1,
      clearcoatRoughness: 0.48,
      envMapIntensity: DEFAULT_DESIGN_CONFIG.envIntensity,
    });
    applyWarmSubsurfaceShader(
      this.skinMat,
      0xe8906b,
      0.24,
      0.14,
      'pixar-skin-body-v2',
      this.sickUniform,
    );

    // Matching matte-vinyl 3D rotating eyelid material
    this.eyelidMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(DEFAULT_DESIGN_CONFIG.skinMid),
      normalMap: this.vinylNormalTex,
      normalScale: vinylNormalScale,
      roughness: DEFAULT_DESIGN_CONFIG.skinRoughness + 0.04,
      metalness: 0.0,
      sheen: 0.65,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xffd2b8),
      envMapIntensity: DEFAULT_DESIGN_CONFIG.envIntensity,
    });
    applyWarmSubsurfaceShader(
      this.eyelidMat,
      0xe8906b,
      0.2,
      0.12,
      'pixar-eyelid-v2',
      this.sickUniform,
    );

    // Wet glossy soulful Pixar 3D eye material
    this.eyeMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: this.eyeTex,
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 0.45,
    });

    // Fresh plump veined dewy green leaves with sunlit lime subsurface translucency!
    this.leafMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: this.leafTex,
      bumpMap: this.leafBumpTex,
      bumpScale: 0.008,
      roughness: 0.34,
      metalness: 0.0,
      clearcoat: 0.26,
      clearcoatRoughness: 0.3,
      envMapIntensity: 0.26,
    });
    applyWarmSubsurfaceShader(this.leafMat, 0x9cd83c, 0.22, 0.16, 'pixar-leaf-sss-v1');

    this.stemMat = new THREE.MeshStandardMaterial({
      color: 0x72b834,
      roughness: 0.46,
      metalness: 0.0,
      envMapIntensity: 0.22,
    });

    this.stemCollarMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.stemBlendTex,
      roughness: 0.54,
      metalness: 0.0,
      envMapIntensity: 0.22,
    });

    this.crackedShellMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.shellTex,
      bumpMap: this.shellBumpTex,
      bumpScale: 0.018,
      roughness: 0.56,
      metalness: 0.0,
      envMapIntensity: 0.24,
    });

    this.mintShortsMat = new THREE.MeshStandardMaterial({
      color: 0x8abdb6,
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.26,
    });

    this.hoodieMat = new THREE.MeshStandardMaterial({
      color: 0x89aa80,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.26,
    });

    this.jacketMat = new THREE.MeshStandardMaterial({
      color: 0xe6decb,
      roughness: 0.8,
      metalness: 0.0,
      envMapIntensity: 0.26,
    });

    this.scarfMat = new THREE.MeshStandardMaterial({
      color: 0xc5684b,
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.24,
    });

    this.khakiMat = new THREE.MeshStandardMaterial({
      color: 0x8f7a5c,
      roughness: 0.84,
      metalness: 0.0,
      envMapIntensity: 0.24,
    });

    this.leatherMat = new THREE.MeshStandardMaterial({
      color: 0x855b3f,
      roughness: 0.64,
      metalness: 0.04,
      envMapIntensity: 0.32,
    });

    this.creamMat = new THREE.MeshStandardMaterial({
      color: 0xf4ecde,
      roughness: 0.52,
      metalness: 0.0,
      envMapIntensity: 0.28,
    });

    this.heartMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.heartGlowTex,
      emissive: 0xffc444,
      emissiveMap: this.heartGlowTex,
      emissiveIntensity: 0.45,
      roughness: 0.34,
      metalness: 0.02,
      envMapIntensity: 0.22,
    });

    this.eggHeartMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.heartGlowTex,
      emissive: 0xffc444,
      emissiveMap: this.heartGlowTex,
      emissiveIntensity: 0.56,
      roughness: 0.3,
      metalness: 0.02,
      envMapIntensity: 0.24,
    });

    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.46,
    });
    const shadowGeo = this.trackGeo(new THREE.PlaneGeometry(1.36, 1.36));
    this.contactShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadowMesh.rotation.x = -Math.PI / 2;
    this.contactShadowMesh.position.y = 0.015;

    this.disposableMaterials.push(
      this.headMat,
      this.skinMat,
      this.eyelidMat,
      this.eyeMat,
      this.leafMat,
      this.stemMat,
      this.stemCollarMat,
      this.crackedShellMat,
      this.mintShortsMat,
      this.hoodieMat,
      this.jacketMat,
      this.scarfMat,
      this.khakiMat,
      this.leatherMat,
      this.creamMat,
      this.heartMat,
      this.eggHeartMat,
      shadowMat,
    );

    this.particleTextures = {
      heart: createParticleSpriteTexture('heart'),
      tear: createParticleSpriteTexture('tear'),
      zzz: createParticleSpriteTexture('zzz'),
      bubble: createParticleSpriteTexture('bubble'),
      sparkle: createParticleSpriteTexture('sparkle'),
      confetti: createParticleSpriteTexture('confetti'),
    };

    this.root.add(this.contactShadowMesh);
    this.root.add(this.characterPivot);
    this.root.add(this.particleGroup);
    this.characterPivot.add(this.customGlbGroup);
    this.customGlbGroup.visible = false;

    this.buildEgg(maxAnisotropy);
    this.buildBaseFigure();
    this.buildTouchProxies();
    this.initParticlePool();

    this.setStage('baby');
    this.setEmotion('happy');
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.disposableGeometries.push(g);
    return g;
  }

  private buildEgg(maxAnisotropy: number) {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28;
      const angle = t * Math.PI;
      const y = -Math.cos(angle) * 0.7 + 0.82;
      const r = Math.sin(angle) * (0.54 - 0.11 * t);
      pts.push(new THREE.Vector2(Math.max(0.002, r), y));
    }
    const eggGeo = this.trackGeo(new THREE.LatheGeometry(pts, 40));
    const eggTex = createEggSpeckleTexture(maxAnisotropy);
    this.disposableTextures.push(eggTex);

    const eggMat = new THREE.MeshPhysicalMaterial({
      map: eggTex,
      roughness: 0.34,
      metalness: 0.0,
      clearcoat: 0.3,
      clearcoatRoughness: 0.28,
    });
    this.disposableMaterials.push(eggMat);

    const eggShell = new THREE.Mesh(eggGeo, eggMat);
    eggShell.castShadow = true;
    eggShell.receiveShadow = true;
    this.eggGroup.add(eggShell);

    const eggHeartGeo = this.trackGeo(createPuffyHeartGeometry(0.155));
    this.eggHeartMesh = new THREE.Mesh(eggHeartGeo, this.eggHeartMat);
    this.eggHeartMesh.position.set(0, 0.78, 0.51);
    this.eggHeartMesh.layers.enable(HEART_BLOOM_LAYER);
    this.eggGroup.add(this.eggHeartMesh);

    const cushionMat = new THREE.MeshStandardMaterial({ color: 0xe3d3b6, roughness: 0.88 });
    this.disposableMaterials.push(cushionMat);
    const cushion = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.68, 0.72, 0.22, 28)), cushionMat);
    cushion.position.y = 0.11;
    cushion.scale.set(1, 0.85, 1);
    cushion.receiveShadow = true;
    cushion.castShadow = true;
    this.eggGroup.add(cushion);

    const cushionRim = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.62, 0.11, 14, 32)), cushionMat);
    cushionRim.rotation.x = Math.PI / 2;
    cushionRim.position.y = 0.13;
    this.eggGroup.add(cushionRim);

    this.characterPivot.add(this.eggGroup);
  }

  private buildBaseFigure() {
    this.characterPivot.add(this.figureGroup);
    this.figureGroup.add(this.bodyGroup);
    this.figureGroup.add(this.headGroup);
    this.bodyGroup.add(this.outfitGroup);
    this.bodyGroup.add(this.leftArmGroup);
    this.bodyGroup.add(this.rightArmGroup);
    this.bodyGroup.add(this.leftLegGroup);
    this.bodyGroup.add(this.rightLegGroup);
    this.bodyGroup.add(this.accessoryNeckGroup);
    this.headGroup.add(this.sproutGroup);
    this.headGroup.add(this.accessoryHeadGroup);
    this.headGroup.add(this.eyes3DGroup);

    // ---- HEAD: Anatomically sculpted Pixar baby head with unified zero-seam UV face ----
    const headGeo = this.trackGeo(createPixarHeadGeometry());
    this.headMesh = new THREE.Mesh(headGeo, this.headMat);
    this.headMesh.castShadow = true;
    this.headMesh.receiveShadow = true;
    this.headGroup.add(this.headMesh);

    // ---- SOULFUL RECESSED 3D PIXAR BABY EYES (ZERO bulky plastic torus rings!) ----
    const scleraMat = new THREE.MeshStandardMaterial({
      color: 0xfdf7ef,
      roughness: 0.34,
      metalness: 0.0,
      envMapIntensity: 0.2,
    });
    this.disposableMaterials.push(scleraMat);

    const eyeDomeGeo = this.trackGeo(
      new THREE.SphereGeometry(0.116, 32, 24, -Math.PI / 2, Math.PI * 2, 0, Math.PI),
    );
    const scleraGeo = this.trackGeo(new THREE.SphereGeometry(0.123, 24, 20));
    const eyelidGeo = this.trackGeo(
      new THREE.SphereGeometry(0.126, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    );

    const buildOneEye = (xSign: number) => {
      const eyeHolder = new THREE.Group();
      eyeHolder.position.set(xSign * DEFAULT_DESIGN_CONFIG.eyeSpacing, DEFAULT_DESIGN_CONFIG.eyeY, 0.476);
      eyeHolder.rotation.y = xSign * 0.28;
      eyeHolder.rotation.x = 0.05;

      // Soft ivory outer sclera crescent peeking cleanly on the outer edge of each eye
      const sclera = new THREE.Mesh(scleraGeo, scleraMat);
      sclera.scale.set(1.03, 1.08, 0.5);
      sclera.position.set(xSign * 0.015, 0.0, -0.014);
      eyeHolder.add(sclera);

      // Glossy wet espresso-chestnut 3D iris dome with crisp dual catchlights
      const dome = new THREE.Mesh(eyeDomeGeo, this.eyeMat);
      dome.scale.set(0.98, 1.07, 0.62);
      dome.position.set(-xSign * 0.004, 0, 0.004);
      eyeHolder.add(dome);

      // Rotating 3D skin eyelid hemisphere for realistic smooth blink & expressive lid tilts
      const lidTilt = new THREE.Group();
      lidTilt.position.set(0, 0, 0.003);
      const lid = new THREE.Mesh(eyelidGeo, this.eyelidMat);
      lid.scale.set(1.04, 1.09, 0.67);
      lid.rotation.x = -Math.PI * 0.54; // fully tucked open by default
      lidTilt.add(lid);
      eyeHolder.add(lidTilt);

      return { eyeHolder, dome, lid, lidTilt };
    };

    const leftEye = buildOneEye(-1);
    const rightEye = buildOneEye(1);
    this.leftEyeGroup = leftEye.eyeHolder;
    this.rightEyeGroup = rightEye.eyeHolder;
    this.leftEyeDome = leftEye.dome;
    this.rightEyeDome = rightEye.dome;
    this.leftLid = leftEye.lid;
    this.rightLid = rightEye.lid;
    this.leftLidTilt = leftEye.lidTilt;
    this.rightLidTilt = rightEye.lidTilt;
    this.eyes3DGroup.add(this.leftEyeGroup, this.rightEyeGroup);

    // Glossy 3D sweat drop on right temple (slides gently down when emotion === 'sick')
    const sweatMat = new THREE.MeshPhysicalMaterial({
      color: 0xdcf4ff,
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    });
    this.disposableMaterials.push(sweatMat);
    const sweatPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const y = (t - 0.5) * 0.14;
      const r = t < 0.4 ? Math.sin((t / 0.4) * Math.PI * 0.5) * 0.042 : (1 - t) * 0.07;
      sweatPts.push(new THREE.Vector2(Math.max(0.001, r), y));
    }
    this.sweatDropMesh = new THREE.Mesh(this.trackGeo(new THREE.LatheGeometry(sweatPts, 16)), sweatMat);
    this.sweatDropMesh.position.set(0.39, 0.24, 0.34);
    this.sweatDropMesh.rotation.z = -0.18;
    this.sweatDropMesh.visible = false;
    this.headGroup.add(this.sweatDropMesh);

    // Sculpted 3D chocolate-chip cookie prop (flies into mouth on 'eat'!)
    this.cookieGroup = new THREE.Group();
    const cookieDoughMat = new THREE.MeshStandardMaterial({
      color: 0xd99b52,
      roughness: 0.82,
      metalness: 0.0,
    });
    const chocoMat = new THREE.MeshStandardMaterial({
      color: 0x4b2c1a,
      roughness: 0.45,
      metalness: 0.05,
    });
    this.disposableMaterials.push(cookieDoughMat, chocoMat);
    const cookieDisc = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.12, 0.125, 0.045, 20)), cookieDoughMat);
    cookieDisc.rotation.x = Math.PI * 0.5;
    this.cookieGroup.add(cookieDisc);
    const chipGeo = this.trackGeo(new THREE.SphereGeometry(0.022, 8, 8));
    const chipOffsets = [
      [-0.045, 0.035, 0.02],
      [0.04, 0.04, 0.02],
      [0.0, -0.015, 0.023],
      [-0.04, -0.05, 0.02],
      [0.05, -0.035, 0.02],
    ];
    for (const [cx, cy, cz] of chipOffsets) {
      const chip = new THREE.Mesh(chipGeo, chocoMat);
      chip.position.set(cx, cy, cz);
      chip.scale.set(1, 1, 0.6);
      this.cookieGroup.add(chip);
    }
    this.cookieGroup.visible = false;
    this.characterPivot.add(this.cookieGroup);

    // ---- TWO-LEAF GREEN SPROUT WITH ORGANIC FLARED COLLAR & SPARKLING DEWDROPS ----
    this.sproutGroup.position.set(0, 0.51, 0);

    // Smoothly curved Lathe stem flare blending seamlessly from peach crown into fresh lime green
    const collarPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const y = -0.02 + t * 0.15;
      const r = 0.031 + Math.pow(1 - t, 2.3) * 0.072;
      collarPts.push(new THREE.Vector2(r, y));
    }
    const collarGeo = this.trackGeo(new THREE.LatheGeometry(collarPts, 24));
    const collar = new THREE.Mesh(collarGeo, this.stemCollarMat);
    this.sproutGroup.add(collar);

    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(0.004, 0.16, 0.0),
      new THREE.Vector3(0, 0.25, 0),
    ]);
    const stemGeo = this.trackGeo(new THREE.TubeGeometry(stemCurve, 14, 0.029, 12, false));
    this.stemMesh = new THREE.Mesh(stemGeo, this.stemMat);
    this.stemMesh.castShadow = true;
    this.sproutGroup.add(this.stemMesh);

    const leafGeo = this.trackGeo(createSculptedLeafGeometry(0.36, 0.175));
    this.leftLeafMesh = new THREE.Mesh(leafGeo, this.leafMat);
    this.leftLeafMesh.position.set(-0.01, 0.22, 0);
    this.leftLeafMesh.rotation.set(0.14, 0.18, 1.02);
    this.leftLeafMesh.castShadow = true;

    this.rightLeafMesh = new THREE.Mesh(leafGeo, this.leafMat);
    this.rightLeafMesh.position.set(0.01, 0.23, 0);
    this.rightLeafMesh.rotation.set(0.1, -0.18, -0.98);
    this.rightLeafMesh.scale.set(1.04, 1.04, 1.04);
    this.rightLeafMesh.castShadow = true;

    const dewMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4fcff,
      roughness: 0.04,
      metalness: 0.0,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    });
    this.disposableMaterials.push(dewMat);

    const dewdropR = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.024, 14, 12)), dewMat);
    dewdropR.scale.set(1.05, 1.15, 0.65);
    dewdropR.position.set(0.02, 0.22, 0.044);
    this.rightLeafMesh.add(dewdropR);

    const dewdropL = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.017, 12, 10)), dewMat);
    dewdropL.position.set(-0.082, 0.21, 0.026);
    this.leftLeafMesh.add(dewdropL);

    this.sproutGroup.add(this.leftLeafMesh, this.rightLeafMesh);

    // ---- PLUMP PEAR-SHAPED TORSO, ARTICULATED ARMS, ARTICULATED LEGS & CUTE TAIL ----
    const torsoGeo = this.trackGeo(createChibiTorsoGeometry());
    const torso = new THREE.Mesh(torsoGeo, this.skinMat);
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.bodyGroup.add(torso);

    // Cute little round baby tail nub on the back
    this.tailMesh = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.09, 16, 14)), this.skinMat);
    this.tailMesh.position.set(0, 0.36, -0.4);
    this.tailMesh.castShadow = true;
    this.bodyGroup.add(this.tailMesh);

    // Flush glowing honey-gold chest heart (enabled on Selective Bloom layer 1!)
    const heartGeo = this.trackGeo(createPuffyHeartGeometry(0.142));
    this.heartMesh = new THREE.Mesh(heartGeo, this.heartMat);
    this.heartMesh.position.set(0, 0.66, 0.348);
    this.heartMesh.layers.enable(HEART_BLOOM_LAYER);
    this.bodyGroup.add(this.heartMesh);

    const chestAuraMat = new THREE.MeshBasicMaterial({
      map: this.chestAuraTex,
      transparent: true,
      depthWrite: false,
    });
    this.disposableMaterials.push(chestAuraMat);
    const chestAura = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(0.48, 0.48)), chestAuraMat);
    chestAura.position.set(0, 0.66, 0.352);
    chestAura.renderOrder = 2;
    this.bodyGroup.add(chestAura);

    this.heartLight = new THREE.PointLight(0xffc444, 0.22, 1.45, 2);
    this.heartLight.position.set(0, 0.66, 0.52);
    this.bodyGroup.add(this.heartLight);

    // Articulated shoulder-pivoted arms with tiny fingers & thumbs
    this.leftArmGroup.position.set(-0.295, 0.77, 0.01);
    this.leftArmGroup.rotation.z = -DEFAULT_DESIGN_CONFIG.armSpread;
    this.leftArmGroup.add(createChibiArmGroup(this.skinMat, true));

    this.rightArmGroup.position.set(0.295, 0.77, 0.01);
    this.rightArmGroup.rotation.z = DEFAULT_DESIGN_CONFIG.armSpread;
    this.rightArmGroup.add(createChibiArmGroup(this.skinMat, false));

    // Articulated hip-pivoted baby legs (world y = 0.36 -> feet rest flush on y = 0!)
    this.leftLegGroup.position.set(-0.17, 0.36, 0);
    this.leftLegGroup.add(createArticulatedLegGroup(this.skinMat));

    this.rightLegGroup.position.set(0.17, 0.36, 0);
    this.rightLegGroup.add(createArticulatedLegGroup(this.skinMat));

    this.headGroup.position.set(0, DEFAULT_DESIGN_CONFIG.headY, 0);
  }

  private buildTouchProxies() {
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    this.disposableMaterials.push(proxyMat);

    this.headTouchProxy = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.68, 12, 10)), proxyMat);
    this.headTouchProxy.position.set(0, 1.42, 0);
    this.headTouchProxy.userData.touchZone = 'head' satisfies TouchZone;

    this.sproutTouchProxy = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.4, 10, 8)), proxyMat);
    this.sproutTouchProxy.position.set(0, 2.22, 0);
    this.sproutTouchProxy.userData.touchZone = 'sprout' satisfies TouchZone;

    this.heartTouchProxy = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.3, 10, 8)), proxyMat);
    this.heartTouchProxy.position.set(0, 0.68, 0.36);
    this.heartTouchProxy.userData.touchZone = 'heart' satisfies TouchZone;

    this.bellyTouchProxy = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.48, 12, 10)), proxyMat);
    this.bellyTouchProxy.position.set(0, 0.56, 0);
    this.bellyTouchProxy.userData.touchZone = 'belly' satisfies TouchZone;

    this.characterPivot.add(
      this.headTouchProxy,
      this.sproutTouchProxy,
      this.heartTouchProxy,
      this.bellyTouchProxy,
    );
    this.touchProxies.push(
      this.heartTouchProxy,
      this.sproutTouchProxy,
      this.headTouchProxy,
      this.bellyTouchProxy,
    );
  }

  private clearGroup(group: THREE.Group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
    }
  }

  private syncModelVisibility() {
    if (this.customGlbLoaded) {
      this.customGlbGroup.visible = true;
      this.eggGroup.visible = false;
      this.figureGroup.visible = false;
    } else {
      this.customGlbGroup.visible = false;
      this.eggGroup.visible = this.stage === 'egg';
      this.figureGroup.visible = this.stage !== 'egg';
    }
  }

  private rebuildStageOutfit() {
    this.clearGroup(this.outfitGroup);
    this.syncModelVisibility();

    if (this.stage === 'egg') {
      this.headTouchProxy.position.set(0, 0.9, 0);
      this.heartTouchProxy.position.set(0, 0.78, 0.54);
      this.bellyTouchProxy.position.set(0, 0.55, 0);
      this.sproutTouchProxy.position.set(0, 1.45, 0);
      return;
    }

    const stageScales: Record<Exclude<StageId, 'egg'>, number> = {
      baby: 0.94,
      child: 1.0,
      teen: 1.06,
      adult: 1.12,
    };
    const sc = stageScales[this.stage];
    this.figureGroup.scale.setScalar(sc);
    this.tailMesh.visible = this.stage === 'baby';

    this.headTouchProxy.position.set(0, 1.42 * sc, 0);
    this.sproutTouchProxy.position.set(0, 2.2 * sc, 0);
    this.heartTouchProxy.position.set(0, 0.67 * sc, 0.36 * sc);
    this.bellyTouchProxy.position.set(0, 0.52 * sc, 0);

    if (this.stage === 'baby') {
      // Thick double-walled jagged cracked pale-mint eggshell pants (#A6CCC8)
      const pants = new THREE.Mesh(createThickEggshellPantsGeometry(), this.crackedShellMat);
      pants.position.y = 0.52;
      pants.castShadow = true;
      pants.receiveShadow = true;
      this.outfitGroup.add(pants);
      this.heartMesh.position.z = 0.352;
    } else if (this.stage === 'child') {
      const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.41, 0.28, 28), this.mintShortsMat);
      waist.position.y = 0.43;
      waist.scale.set(1.03, 1, 0.96);
      waist.castShadow = true;
      this.outfitGroup.add(waist);

      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.16, 0.18, 18), this.mintShortsMat);
      legL.position.set(-0.17, 0.28, 0.01);
      const legR = legL.clone();
      legR.position.x = 0.17;
      this.outfitGroup.add(legL, legR);

      const emblem = new THREE.Mesh(createSculptedLeafGeometry(0.12, 0.055), this.leafMat);
      emblem.position.set(0.22, 0.32, 0.34);
      emblem.rotation.z = -0.55;
      this.outfitGroup.add(emblem);
      this.heartMesh.position.z = 0.352;
    } else if (this.stage === 'teen') {
      const hoodie = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.43, 0.5, 28), this.hoodieMat);
      hoodie.position.y = 0.65;
      hoodie.scale.set(1.04, 1, 0.98);
      hoodie.castShadow = true;
      this.outfitGroup.add(hoodie);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.09, 14, 28), this.hoodieMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.9, -0.02);
      this.outfitGroup.add(collar);

      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.1), this.hoodieMat);
      pocket.position.set(0, 0.48, 0.38);
      this.outfitGroup.add(pocket);

      const slL = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.2, 10, 16), this.hoodieMat);
      slL.position.set(-0.4, 0.72, 0.01);
      slL.rotation.z = -0.58;
      const slR = slL.clone();
      slR.position.x = 0.4;
      slR.rotation.z = 0.58;
      this.outfitGroup.add(slL, slR);

      const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.39, 0.2, 24), this.mintShortsMat);
      shorts.position.y = 0.33;
      this.outfitGroup.add(shorts);

      const shoeL = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), this.creamMat);
      shoeL.scale.set(1.0, 0.72, 1.38);
      shoeL.position.set(-0.175, 0.085, 0.065);
      shoeL.castShadow = true;
      const soleL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.125, 0.045, 18), this.mintShortsMat);
      soleL.scale.set(1, 1, 1.35);
      soleL.position.set(-0.175, 0.025, 0.065);
      const shoeR = shoeL.clone();
      shoeR.position.x = 0.175;
      const soleR = soleL.clone();
      soleR.position.x = 0.175;
      this.outfitGroup.add(shoeL, soleL, shoeR, soleR);

      this.heartMesh.position.z = 0.42;
    } else if (this.stage === 'adult') {
      const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.41, 0.48, 24), this.creamMat);
      vest.position.y = 0.64;
      this.outfitGroup.add(vest);

      const jacketL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.46, 0.44), this.jacketMat);
      jacketL.position.set(-0.26, 0.62, 0.02);
      jacketL.castShadow = true;
      const jacketR = jacketL.clone();
      jacketR.position.x = 0.26;
      this.outfitGroup.add(jacketL, jacketR);

      const slL = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.22, 10, 16), this.hoodieMat);
      slL.position.set(-0.42, 0.7, 0.01);
      slL.rotation.z = -0.58;
      const slR = slL.clone();
      slR.position.x = 0.42;
      slR.rotation.z = 0.58;
      this.outfitGroup.add(slL, slR);

      const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 14, 28), this.scarfMat);
      scarfRing.rotation.x = Math.PI / 2;
      scarfRing.position.set(0, 0.9, 0.02);
      const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.07), this.scarfMat);
      scarfTail.position.set(0.2, 0.72, 0.38);
      scarfTail.rotation.z = 0.12;
      this.outfitGroup.add(scarfRing, scarfTail);

      const pants = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 24), this.khakiMat);
      pants.position.y = 0.34;
      this.outfitGroup.add(pants);

      const bootL = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), this.leatherMat);
      bootL.scale.set(1.0, 0.75, 1.38);
      bootL.position.set(-0.175, 0.085, 0.065);
      const bootR = bootL.clone();
      bootR.position.x = 0.175;
      this.outfitGroup.add(bootL, bootR);

      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.22), this.leatherMat);
      pack.position.set(0, 0.64, -0.44);
      pack.castShadow = true;
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), this.khakiMat);
      flap.position.set(0, 0.55, -0.56);
      this.outfitGroup.add(pack, flap);

      this.heartMesh.position.z = 0.42;
    }
  }

  private rebuildAccessories() {
    this.clearGroup(this.accessoryHeadGroup);
    this.clearGroup(this.accessoryNeckGroup);

    const heartSpec = COSMETIC_CATALOG.find((c) => c.id === this.accessories.heartColorId);
    const heartHex = heartSpec ? heartSpec.color : this.designConfig.heartColor;
    repaintHeartGlowTexture(this.heartGlowTex, heartHex);
    this.heartMat.color.set(0xffffff);
    this.heartMat.emissive.set(heartHex);
    this.eggHeartMat.color.set(0xffffff);
    this.eggHeartMat.emissive.set(heartHex);
    this.heartLight.color.set(heartHex);

    if (this.stage === 'egg') return;

    if (this.accessories.focusHeadphones) {
      const bandMat = new THREE.MeshStandardMaterial({ color: 0x3b4d42, roughness: 0.4, metalness: 0.25 });
      const padMat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.55 });
      this.disposableMaterials.push(bandMat, padMat);

      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.052, 12, 32, Math.PI), bandMat);
      arch.position.set(0, 0.02, 0);
      this.accessoryHeadGroup.add(arch);

      const cupGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.13, 20);
      cupGeo.rotateZ(Math.PI / 2);
      const cupL = new THREE.Mesh(cupGeo, padMat);
      cupL.position.set(-0.63, -0.02, 0);
      const cupR = cupL.clone();
      cupR.position.x = 0.63;
      this.accessoryHeadGroup.add(cupL, cupR);
    }

    if (this.accessories.sleepCap) {
      const capMat = new THREE.MeshStandardMaterial({ color: 0x89b7c9, roughness: 0.85 });
      this.disposableMaterials.push(capMat);
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.085, 10, 24), this.creamMat);
      brim.rotation.x = Math.PI / 2;
      brim.position.set(0, 0.45, 0);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.43, 0.68, 20), capMat);
      cone.position.set(0.14, 0.74, -0.08);
      cone.rotation.z = -0.42;
      cone.rotation.x = -0.2;
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), this.creamMat);
      pom.position.set(0.32, 1.03, -0.18);
      this.accessoryHeadGroup.add(brim, cone, pom);
    } else if (this.accessories.hat) {
      if (this.accessories.hat === 'hat_beret') {
        const beret = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 14), this.scarfMat);
        beret.scale.set(1.15, 0.35, 1.08);
        beret.position.set(-0.1, 0.52, -0.02);
        beret.rotation.z = 0.18;
        this.accessoryHeadGroup.add(beret);
      } else if (this.accessories.hat === 'hat_sunhat') {
        const strawMat = new THREE.MeshStandardMaterial({ color: 0xe9d5a1, roughness: 0.78 });
        this.disposableMaterials.push(strawMat);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.86, 0.055, 28), strawMat);
        brim.position.set(0, 0.48, 0);
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.5, 0.28, 24), strawMat);
        crown.position.set(0, 0.62, 0);
        const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.51, 0.075, 24), this.hoodieMat);
        ribbon.position.set(0, 0.52, 0);
        this.accessoryHeadGroup.add(brim, crown, ribbon);
      } else if (this.accessories.hat === 'hat_crown') {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.05, 10, 28), this.stemMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, 0.48, 0);
        this.accessoryHeadGroup.add(ring);
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const leaf = new THREE.Mesh(createSculptedLeafGeometry(0.18, 0.085), this.leafMat);
          leaf.position.set(Math.cos(ang) * 0.43, 0.5, Math.sin(ang) * 0.43);
          leaf.rotation.y = -ang + Math.PI / 2;
          leaf.rotation.x = 0.4;
          this.accessoryHeadGroup.add(leaf);
        }
      }
    }

    if (this.accessories.glasses) {
      const isSun = this.accessories.glasses === 'glasses_sun';
      const frameMat = new THREE.MeshStandardMaterial({
        color: isSun ? 0x26322c : 0x4b382e,
        roughness: 0.25,
        metalness: 0.45,
      });
      const lensMat = new THREE.MeshPhysicalMaterial({
        color: isSun ? 0x202b25 : 0xe4f5f0,
        transparent: true,
        opacity: isSun ? 0.85 : 0.26,
        roughness: 0.1,
      });
      this.disposableMaterials.push(frameMat, lensMat);

      const ringGeo = new THREE.TorusGeometry(0.15, 0.02, 10, 24);
      const lensGeo = new THREE.CircleGeometry(0.14, 20);

      const leftRim = new THREE.Mesh(ringGeo, frameMat);
      leftRim.position.set(-0.225, -0.09, 0.58);
      const rightRim = new THREE.Mesh(ringGeo, frameMat);
      rightRim.position.set(0.225, -0.09, 0.58);

      const leftLens = new THREE.Mesh(lensGeo, lensMat);
      leftLens.position.set(-0.225, -0.09, 0.578);
      const rightLens = new THREE.Mesh(lensGeo, lensMat);
      rightLens.position.set(0.225, -0.09, 0.578);

      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.022), frameMat);
      bridge.position.set(0, -0.075, 0.585);

      this.accessoryHeadGroup.add(leftRim, rightRim, leftLens, rightLens, bridge);
    }

    if (this.accessories.neck) {
      if (this.accessories.neck === 'neck_bowtie') {
        const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.15, 4), this.scarfMat);
        bowL.rotation.z = -Math.PI / 2;
        bowL.position.set(-0.085, 0.9, 0.34);
        const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.15, 4), this.scarfMat);
        bowR.rotation.z = Math.PI / 2;
        bowR.position.set(0.085, 0.9, 0.34);
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), this.scarfMat);
        knot.position.set(0, 0.9, 0.36);
        this.accessoryNeckGroup.add(bowL, bowR, knot);
      } else if (this.accessories.neck === 'neck_scarf' && this.stage !== 'adult') {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.08, 12, 24), this.scarfMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, 0.9, 0.02);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.06), this.scarfMat);
        tail.position.set(0.2, 0.72, 0.34);
        this.accessoryNeckGroup.add(ring, tail);
      } else if (this.accessories.neck === 'neck_bell') {
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.042, 10, 24), this.mintShortsMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.set(0, 0.9, 0.02);
        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), this.heartMat);
        bell.position.set(0, 0.84, 0.34);
        this.accessoryNeckGroup.add(collar, bell);
      }
    }
  }

  private initParticlePool() {
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.particleTextures.heart,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.particleGroup.add(sprite);
      this.particles.push({
        sprite,
        active: false,
        age: 0,
        life: 1,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 0,
        baseScale: 0.2,
      });
    }
  }

  private spawnParticle(
    kind: 'heart' | 'tear' | 'zzz' | 'bubble' | 'sparkle' | 'confetti',
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life = 1.4,
    scale = 0.24,
    tintHex = 0xffffff,
    gravity = 0,
  ) {
    const slot = this.particles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.gravity = gravity;
    slot.baseScale = scale;
    slot.sprite.material.map = this.particleTextures[kind];
    slot.sprite.material.color.setHex(tintHex);
    slot.sprite.material.needsUpdate = true;
    slot.sprite.position.set(x, y, z);
    slot.sprite.scale.setScalar(scale);
    slot.sprite.material.opacity = 1;
    slot.sprite.visible = true;
  }

  private applyFaceState(key: EmotionId | 'blink') {
    this.headMat.map = this.headAtlas.get(key);
    this.headMat.needsUpdate = true;
    this.eyes3DGroup.visible = uses3DEyes(key);
  }

  // ---- PUBLIC PLAYABLE 3D MOVEMENT & ACTION API ----

  public walkTo(x: number, z: number) {
    if (this.stage === 'egg') {
      this.playReaction('pet');
      return;
    }
    const maxR = 2.35;
    const dist = Math.hypot(x, z);
    const tx = dist > maxR ? (x / dist) * maxR : x;
    const tz = dist > maxR ? (z / dist) * maxR : z;
    this.walkTarget = new THREE.Vector2(tx, tz);
    this.activeAction = null;
  }

  public setMoveInput(dx: number, dz: number) {
    this.moveInput.set(dx, dz);
    if (Math.abs(dx) > 0.01 || Math.abs(dz) > 0.01) {
      this.walkTarget = null;
      this.activeAction = null;
    }
  }

  public returnToCenter() {
    this.walkTarget = null;
    this.moveInput.set(0, 0);
    this.posX = 0;
    this.posZ = 0;
    this.facingYaw = 0;
    this.root.position.set(0, 0, 0);
  }

  public triggerAction(action: CharacterAction) {
    if (action === 'jump') {
      if (this.jumpOffset <= 0.02) {
        this.squashVelY = 4.2;
        this.jumpVel = 3.85;
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2;
          this.spawnParticle('sparkle', Math.cos(ang) * 0.35, 0.25, Math.sin(ang) * 0.35, Math.cos(ang) * 0.5, 0.9, Math.sin(ang) * 0.5, 0.9, 0.2);
        }
      }
      return;
    }

    if (action === 'stroll') {
      if (this.stage === 'egg') {
        this.triggerAction('jump');
        return;
      }
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.85 + Math.random() * 1.25;
      this.walkTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      return;
    }

    if (action === 'wave') {
      this.walkTarget = null;
      this.activeAction = 'wave';
      this.actionTimer = 2.0;
      this.squashVelY = -2.4;
      for (let i = 0; i < 3; i++) {
        this.spawnParticle('heart', (Math.random() - 0.5) * 0.5, 1.65, 0.35, (Math.random() - 0.5) * 0.3, 0.75, 0.1, 1.2, 0.22);
      }
      return;
    }

    if (action === 'dance') {
      this.walkTarget = null;
      this.activeAction = 'dance';
      this.actionTimer = 3.2;
      this.jumpVel = 2.2;
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        this.spawnParticle(
          i % 2 === 0 ? 'heart' : 'sparkle',
          Math.cos(ang) * 0.45,
          1.2 + Math.random() * 0.5,
          Math.sin(ang) * 0.45,
          Math.cos(ang) * 0.45,
          0.9,
          Math.sin(ang) * 0.45,
          1.35,
          0.22,
        );
      }
    }
  }

  public getWorldPosition(): { x: number; z: number } {
    return { x: this.posX, z: this.posZ };
  }

  // ---- DIRECT .GLB IMPORT (Tripo / Meshy / Blender models!) ----

  public async loadCustomGLB(arrayBuffer: ArrayBuffer): Promise<void> {
    const loader = new GLTFLoader();
    return new Promise<void>((resolve, reject) => {
      loader.parse(
        arrayBuffer,
        '',
        (gltf) => {
          this.clearCustomGLB();
          const model = gltf.scene;

          // Normalize bounding box cleanly so feet sit flush at y = 0 and total height ≈ 2.05 units
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const maxH = Math.max(0.001, size.y);
          const scale = 2.05 / maxH;
          model.scale.setScalar(scale);
          model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

          model.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });

          this.customGlbGroup.add(model);
          if (gltf.animations && gltf.animations.length > 0) {
            this.glbMixer = new THREE.AnimationMixer(model);
            this.glbMixer.clipAction(gltf.animations[0]).play();
          }
          this.customGlbLoaded = true;
          this.syncModelVisibility();
          this.playReaction('evolve');
          resolve();
        },
        (err) => reject(err),
      );
    });
  }

  public clearCustomGLB() {
    if (this.glbMixer) {
      this.glbMixer.stopAllAction();
      this.glbMixer = null;
    }
    this.clearGroup(this.customGlbGroup);
    this.customGlbLoaded = false;
    this.syncModelVisibility();
  }

  public hasCustomGLB(): boolean {
    return this.customGlbLoaded;
  }

  // ---- STANDARD STAGE & EMOTION SETTERS ----

  public setStage(stage: StageId) {
    if (this.stage === stage && this.outfitGroup.children.length > 0) return;
    this.stage = stage;
    this.rebuildStageOutfit();
    this.rebuildAccessories();
  }

  public setEmotion(emotion: EmotionId) {
    this.emotion = emotion;
    this.applyFaceState(emotion);
  }

  public setAccessories(config: CharacterAccessoryConfig) {
    const changed =
      config.hat !== this.accessories.hat ||
      config.glasses !== this.accessories.glasses ||
      config.neck !== this.accessories.neck ||
      config.heartColorId !== this.accessories.heartColorId ||
      config.focusHeadphones !== this.accessories.focusHeadphones ||
      config.sleepCap !== this.accessories.sleepCap;
    this.accessories = { ...config };
    if (changed) {
      this.rebuildAccessories();
    }
  }

  public playReaction(reaction: ReactionType) {
    switch (reaction) {
      case 'pet':
      case 'comfort': {
        this.squashVelY = -3.8;
        this.jumpVel = 1.45;
        for (let i = 0; i < 4; i++) {
          this.spawnParticle(
            'heart',
            (Math.random() - 0.5) * 0.7,
            1.5 + Math.random() * 0.4,
            0.35 + (Math.random() - 0.5) * 0.3,
            (Math.random() - 0.5) * 0.35,
            0.75 + Math.random() * 0.35,
            (Math.random() - 0.5) * 0.2,
            1.35,
            0.22 + Math.random() * 0.08,
          );
        }
        break;
      }
      case 'eat': {
        this.squashVelY = -4.2;
        this.jumpVel = 1.1;
        this.cookieActive = true;
        this.cookieTime = 0;
        for (let i = 0; i < 4; i++) {
          this.spawnParticle(
            'sparkle',
            (Math.random() - 0.5) * 0.6,
            1.25 + Math.random() * 0.4,
            0.45,
            (Math.random() - 0.5) * 0.45,
            0.7 + Math.random() * 0.35,
            0.15,
            1.1,
            0.2,
          );
        }
        break;
      }
      case 'bath': {
        this.wiggleTime = 1.2;
        for (let i = 0; i < 12; i++) {
          this.spawnParticle(
            'bubble',
            (Math.random() - 0.5) * 1.1,
            0.4 + Math.random() * 1.2,
            (Math.random() - 0.5) * 0.8,
            (Math.random() - 0.5) * 0.3,
            0.65 + Math.random() * 0.45,
            (Math.random() - 0.5) * 0.3,
            1.9,
            0.22 + Math.random() * 0.14,
          );
        }
        break;
      }
      case 'levelUp':
      case 'evolve': {
        this.jumpVel = 3.4;
        this.squashVelY = 4.6;
        const confettiPalette = [0xff6b8b, 0xffd166, 0x7bc653, 0x6ec6e6, 0xc38cff, 0xff9b54];
        for (let i = 0; i < 20; i++) {
          const ang = (i / 20) * Math.PI * 2;
          const isConfetti = i % 3 !== 0;
          this.spawnParticle(
            isConfetti ? 'confetti' : i % 6 === 0 ? 'heart' : 'sparkle',
            Math.cos(ang) * 0.38,
            1.25 + Math.random() * 0.85,
            Math.sin(ang) * 0.38,
            Math.cos(ang) * (0.85 + Math.random() * 0.6),
            1.8 + Math.random() * 1.1,
            Math.sin(ang) * (0.85 + Math.random() * 0.6),
            isConfetti ? 2.1 : 1.5,
            isConfetti ? 0.16 + Math.random() * 0.08 : 0.25,
            isConfetti ? confettiPalette[i % confettiPalette.length] : 0xffffff,
            isConfetti ? -2.9 : 0,
          );
        }
        break;
      }
      case 'grumpy': {
        this.wiggleTime = 0.8;
        this.squashVelY = -3.0;
        break;
      }
      default: {
        this.squashVelY = -2.5;
        break;
      }
    }
  }

  public applyDesignConfig(cfg: CharacterDesignConfig) {
    this.designConfig = { ...cfg };

    const sx = cfg.headScaleX / 1.05;
    const sy = cfg.headScaleY / 0.99;
    const sz = cfg.headScaleZ / 0.98;
    this.headMesh.scale.set(sx, sy, sz);
    this.headGroup.position.y = cfg.headY;

    this.leftEyeGroup.position.set(-cfg.eyeSpacing, cfg.eyeY, 0.476 * sz);
    this.rightEyeGroup.position.set(cfg.eyeSpacing, cfg.eyeY, 0.476 * sz);
    this.leftEyeGroup.scale.setScalar(cfg.eyeSize);
    this.rightEyeGroup.scale.setScalar(cfg.eyeSize);

    if (cfg.eyeColor !== this.lastEyeHex) {
      this.lastEyeHex = cfg.eyeColor;
      repaintPixarEyeTexture(this.eyeTex, cfg.eyeColor);
    }

    this.sproutGroup.position.y = 0.51 * sy;
    this.sproutGroup.scale.setScalar(cfg.sproutScale);
    this.stemMesh.scale.y = cfg.stemHeight;
    const leafY = 0.22 * cfg.stemHeight;
    this.leftLeafMesh.position.y = leafY;
    this.rightLeafMesh.position.y = leafY + 0.01;
    this.leftLeafMesh.rotation.z = 1.02 * cfg.leafSpread;
    this.rightLeafMesh.rotation.z = -0.98 * cfg.leafSpread;

    this.heartMesh.scale.setScalar(cfg.heartScale);
    if (this.accessories.heartColorId === 'heart_gold') {
      repaintHeartGlowTexture(this.heartGlowTex, cfg.heartColor);
      this.heartMat.color.set(0xffffff);
      this.heartMat.emissive.set(cfg.heartColor);
      this.eggHeartMat.color.set(0xffffff);
      this.eggHeartMat.emissive.set(cfg.heartColor);
      this.heartLight.color.set(cfg.heartColor);
    }

    this.leftArmGroup.scale.set(1, cfg.armLength, 1);
    this.rightArmGroup.scale.set(1, cfg.armLength, 1);
    this.outfitGroup.scale.set(1, this.stage === 'baby' ? cfg.shellHeight : 1, 1);

    this.headMat.roughness = cfg.skinRoughness;
    this.skinMat.roughness = cfg.skinRoughness;
    this.eyelidMat.roughness = cfg.skinRoughness + 0.04;
    this.headMat.envMapIntensity = cfg.envIntensity;
    this.skinMat.envMapIntensity = cfg.envIntensity;
    this.eyelidMat.envMapIntensity = cfg.envIntensity;
    this.leafMat.envMapIntensity = cfg.envIntensity * 1.15;
    this.stemMat.envMapIntensity = cfg.envIntensity;
    this.stemCollarMat.envMapIntensity = cfg.envIntensity;
    this.crackedShellMat.envMapIntensity = cfg.envIntensity * 1.08;
    this.heartMat.envMapIntensity = cfg.envIntensity * 1.1;

    const skinKey = `${cfg.skinTop}|${cfg.skinMid}|${cfg.skinShadow}`;
    if (skinKey !== this.lastSkinKey) {
      this.lastSkinKey = skinKey;
      this.eyelidMat.color.set(cfg.skinMid);
      repaintBodySkinTexture(this.bodySkinTex, cfg.skinTop, cfg.skinMid, cfg.skinShadow);
      repaintStemBlendTexture(this.stemBlendTex, cfg.skinTop, cfg.leafColor);
    }
    if (cfg.leafColor !== this.lastLeafHex) {
      this.lastLeafHex = cfg.leafColor;
      repaintLeafTexture(this.leafTex, cfg.leafColor);
      repaintStemBlendTexture(this.stemBlendTex, cfg.skinTop, cfg.leafColor);
      this.stemMat.color.set(cfg.leafColor);
    }
    if (cfg.shellColor !== this.lastShellHex) {
      this.lastShellHex = cfg.shellColor;
      repaintCrackedShellTexture(this.shellTex, cfg.shellColor);
    }

    if (
      this.headAtlas.setStyle(
        cfg.skinTop,
        cfg.skinMid,
        cfg.skinShadow,
        cfg.cheekBlush,
        cfg.mouthStyle,
      )
    ) {
      this.applyFaceState(this.emotion);
    }
  }

  public async exportGLB(): Promise<Blob> {
    const exporter = new GLTFExporter();
    const target = this.customGlbLoaded
      ? this.customGlbGroup
      : this.stage === 'egg'
        ? this.eggGroup
        : this.figureGroup;
    return new Promise<Blob>((resolve, reject) => {
      exporter.parse(
        target,
        (result) => {
          if (result instanceof ArrayBuffer) {
            resolve(new Blob([result], { type: 'model/gltf-binary' }));
          } else {
            resolve(new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }));
          }
        },
        (err) => reject(err),
        { binary: true },
      );
    });
  }

  public getTouchZone(obj: THREE.Object3D): TouchZone | null {
    return (obj.userData.touchZone as TouchZone) || null;
  }

  public update(dt: number, elapsed: number, liteMode: boolean, nightGlowBoost = false, studioMode = false) {
    const safeDt = Math.min(dt, 0.05);

    if (this.glbMixer) {
      this.glbMixer.update(safeDt);
    }

    // 1. LIVE 3D LOCOMOTION (WASD/Arrows or Tap-to-Walk on cozy room floor!)
    let moving = false;
    let vx = 0;
    let vz = 0;
    const maxSpeed = 1.45;
    const maxRadius = 2.35;

    if (!studioMode && this.stage !== 'egg' && this.emotion !== 'sleeping') {
      if (this.moveInput.lengthSq() > 0.001) {
        const len = this.moveInput.length();
        vx = (this.moveInput.x / len) * maxSpeed;
        vz = (this.moveInput.y / len) * maxSpeed;
        moving = true;
      } else if (this.walkTarget) {
        const dx = this.walkTarget.x - this.posX;
        const dz = this.walkTarget.y - this.posZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.07) {
          const spd = Math.min(maxSpeed, dist * 3.2);
          vx = (dx / dist) * spd;
          vz = (dz / dist) * spd;
          moving = true;
        } else {
          this.walkTarget = null;
        }
      }
    }

    if (moving) {
      this.posX += vx * safeDt;
      this.posZ += vz * safeDt;
      const r = Math.hypot(this.posX, this.posZ);
      if (r > maxRadius) {
        this.posX = (this.posX / r) * maxRadius;
        this.posZ = (this.posZ / r) * maxRadius;
      }
      const desiredYaw = Math.atan2(vx, vz);
      const diff = Math.atan2(Math.sin(desiredYaw - this.facingYaw), Math.cos(desiredYaw - this.facingYaw));
      this.facingYaw += diff * (1 - Math.exp(-10 * safeDt));
      this.walkSpeed = THREE.MathUtils.damp(this.walkSpeed, Math.hypot(vx, vz) / maxSpeed, 10, safeDt);
      this.walkPhase += safeDt * (8.5 + this.walkSpeed * 3.5);
    } else {
      this.walkSpeed = THREE.MathUtils.damp(this.walkSpeed, 0, 8, safeDt);
      if (studioMode) {
        this.posX = THREE.MathUtils.damp(this.posX, 0, 7, safeDt);
        this.posZ = THREE.MathUtils.damp(this.posZ, 0, 7, safeDt);
        const diff = Math.atan2(Math.sin(-this.facingYaw), Math.cos(-this.facingYaw));
        this.facingYaw += diff * (1 - Math.exp(-7 * safeDt));
      }
    }

    this.root.position.x = this.posX;
    this.root.position.z = this.posZ;
    this.characterPivot.rotation.y = this.facingYaw;

    // 2. ACTION TIMERS (Wave / Dance)
    if (this.activeAction) {
      this.actionTimer -= safeDt;
      if (this.actionTimer <= 0) {
        this.activeAction = null;
      }
    }

    // 2B. AUTONOMOUS IDLE FIDGETS (look around, head scratch, playful micro-hop)
    const isIdleFree =
      !studioMode &&
      this.stage !== 'egg' &&
      this.emotion !== 'sleeping' &&
      this.emotion !== 'crying' &&
      this.emotion !== 'sick' &&
      this.walkSpeed < 0.05 &&
      !this.activeAction &&
      !this.cookieActive;

    if (this.fidgetKind) {
      this.fidgetTimer -= safeDt;
      if (this.fidgetTimer <= 0 || !isIdleFree) {
        this.fidgetKind = null;
      }
    } else if (isIdleFree) {
      this.fidgetCooldown -= safeDt;
      if (this.fidgetCooldown <= 0) {
        const roll = Math.random();
        if (roll < 0.45) {
          this.fidgetKind = 'look';
          this.fidgetTimer = 2.0;
        } else if (roll < 0.78) {
          this.fidgetKind = 'scratch';
          this.fidgetTimer = 1.6;
        } else {
          this.fidgetKind = 'hop';
          this.fidgetTimer = 0.7;
          this.jumpVel = 1.75;
          this.squashVelY = 2.2;
        }
        this.fidgetCooldown = 4.6 + Math.random() * 3.4;
      }
    }

    // 2C. SICK GREEN SKIN TINT & 3D TEMPLE SWEAT DROP
    const targetSick = this.emotion === 'sick' ? 1 : 0;
    this.sickUniform.value = THREE.MathUtils.damp(this.sickUniform.value, targetSick, 5, safeDt);
    if (this.sweatDropMesh) {
      const showSweat = this.emotion === 'sick' && this.stage !== 'egg' && !this.customGlbLoaded;
      this.sweatDropMesh.visible = showSweat;
      if (showSweat) {
        const cycle = (elapsed * 0.75) % 1;
        this.sweatDropMesh.position.y = 0.28 - cycle * 0.24;
        const scalePulse = cycle < 0.2 ? cycle / 0.2 : cycle > 0.8 ? (1 - cycle) / 0.2 : 1;
        this.sweatDropMesh.scale.setScalar(0.75 + scalePulse * 0.3);
      }
    }

    // 2D. FLYING 3D CHOCOLATE-CHIP COOKIE ON EAT REACTION
    if (this.cookieActive && this.cookieGroup) {
      this.cookieTime += safeDt;
      const dur = 1.25;
      if (this.cookieTime >= dur || this.stage === 'egg') {
        this.cookieActive = false;
        this.cookieGroup.visible = false;
      } else {
        this.cookieGroup.visible = true;
        const p = this.cookieTime / dur;
        const sc = this.figureGroup.scale.y || 1;
        if (p < 0.42) {
          const k = p / 0.42;
          const ease = 1 - Math.pow(1 - k, 3);
          this.cookieGroup.position.set(
            THREE.MathUtils.lerp(0.68, 0.0, ease),
            THREE.MathUtils.lerp(0.95, 1.26 * sc, ease) + Math.sin(k * Math.PI) * 0.26,
            THREE.MathUtils.lerp(1.15, 0.56 * sc, ease),
          );
          this.cookieGroup.rotation.z = elapsed * 5.2;
          this.cookieGroup.scale.setScalar(1.0);
        } else {
          // 3 cute shrinking chomp bites right at the mouth
          const biteP = (p - 0.42) / 0.58;
          const biteScale = biteP < 0.33 ? 0.8 : biteP < 0.66 ? 0.5 : Math.max(0.05, (1 - biteP) * 1.4);
          this.cookieGroup.position.set(0, 1.24 * sc + Math.sin(biteP * Math.PI * 6) * 0.025, 0.54 * sc);
          this.cookieGroup.scale.setScalar(biteScale);
          this.squashScaleY = Math.min(1.15, this.squashScaleY + Math.sin(biteP * Math.PI * 6) * 0.012);
        }
      }
    }

    // 3. SQUASH-AND-STRETCH SPRING + JUMP PHYSICS
    const stiffness = 125;
    const damping = 12;
    const force = (1 - this.squashScaleY) * stiffness - this.squashVelY * damping;
    this.squashVelY += force * safeDt;
    this.squashScaleY = THREE.MathUtils.clamp(this.squashScaleY + this.squashVelY * safeDt, 0.76, 1.28);

    if (this.jumpOffset > 0 || this.jumpVel > 0) {
      this.jumpOffset += this.jumpVel * safeDt;
      this.jumpVel -= 10.5 * safeDt;
      if (this.jumpOffset <= 0) {
        this.jumpOffset = 0;
        if (Math.abs(this.jumpVel) > 1.2) this.squashVelY = -3.0;
        this.jumpVel = 0;
      }
    }

    // Dynamic contact shadow scales & softens naturally as Sproxi jumps
    const jumpShadowScale = Math.max(0.55, 1 - this.jumpOffset * 0.32);
    this.contactShadowMesh.scale.setScalar(jumpShadowScale);
    (this.contactShadowMesh.material as THREE.MeshBasicMaterial).opacity = 0.46 * jumpShadowScale;

    const breathSpeed =
      this.emotion === 'sleeping' ? 1.35 : this.emotion === 'ecstatic' ? 4.2 : this.emotion === 'sick' ? 5.5 : 2.3;
    const breathAmp = this.emotion === 'sleeping' ? 0.036 : 0.018;
    const breath = Math.sin(elapsed * breathSpeed) * breathAmp;

    const walkBob = Math.abs(Math.sin(this.walkPhase)) * 0.065 * this.walkSpeed;
    const danceBob = this.activeAction === 'dance' ? Math.abs(Math.sin(elapsed * 9.5)) * 0.09 : 0;
    const sleepCurlDrop = this.emotion === 'sleeping' && this.stage !== 'egg' ? -0.14 : 0;

    const invXZ = 1 / Math.sqrt(Math.max(0.5, this.squashScaleY));
    this.characterPivot.scale.set(
      invXZ * (1 - breath * 0.45),
      this.squashScaleY * (1 + breath),
      invXZ * (1 - breath * 0.45),
    );
    this.characterPivot.position.y = THREE.MathUtils.damp(
      this.characterPivot.position.y,
      this.jumpOffset + walkBob + danceBob + sleepCurlDrop,
      14,
      safeDt,
    );

    let rotZ = 0;
    let rotY = 0;
    let headRotYTarget = 0;
    if (this.wiggleTime > 0) {
      this.wiggleTime = Math.max(0, this.wiggleTime - safeDt);
      rotZ += Math.sin(elapsed * 26) * 0.11 * this.wiggleTime;
    }
    if (this.walkSpeed > 0.04) {
      rotZ += Math.sin(this.walkPhase) * 0.075 * this.walkSpeed;
    }
    if (this.activeAction === 'dance') {
      rotZ += Math.sin(elapsed * 9.5) * 0.12;
      rotY += Math.sin(elapsed * 4.75) * 0.28;
    } else if (this.activeAction === 'wave') {
      rotZ -= 0.07;
    } else if (this.fidgetKind === 'look') {
      headRotYTarget = Math.sin(this.fidgetTimer * Math.PI) * 0.34;
    } else if (this.fidgetKind === 'scratch') {
      rotZ += 0.07;
    }

    if (this.emotion === 'sick') {
      rotZ += Math.sin(elapsed * 32) * 0.022;
      this.headGroup.rotation.x = THREE.MathUtils.damp(this.headGroup.rotation.x, 0.12, 6, safeDt);
    } else if (this.emotion === 'ecstatic' || this.emotion === 'proud') {
      rotZ += Math.sin(elapsed * 4.5) * 0.05;
      rotY += Math.sin(elapsed * 2.25) * 0.08;
      this.headGroup.rotation.x = THREE.MathUtils.damp(this.headGroup.rotation.x, -0.04, 6, safeDt);
    } else if (this.emotion === 'crying' || this.emotion === 'sad') {
      this.headGroup.rotation.x = THREE.MathUtils.damp(this.headGroup.rotation.x, 0.14, 6, safeDt);
    } else if (this.emotion === 'sleeping') {
      rotZ += 0.14;
      this.headGroup.rotation.x = THREE.MathUtils.damp(this.headGroup.rotation.x, 0.28, 4, safeDt);
    } else if (this.emotion === 'curious') {
      rotZ += 0.085;
      this.headGroup.rotation.x = THREE.MathUtils.damp(this.headGroup.rotation.x, -0.05, 6, safeDt);
    } else {
      this.headGroup.rotation.x = THREE.MathUtils.damp(this.headGroup.rotation.x, 0, 6, safeDt);
    }
    this.headGroup.rotation.y = THREE.MathUtils.damp(this.headGroup.rotation.y, headRotYTarget, 6, safeDt);

    if (this.stage === 'egg') {
      this.eggGroup.rotation.z = rotZ + Math.sin(elapsed * 2.1) * 0.03;
      this.eggHeartMat.emissiveIntensity = 0.52 + Math.sin(elapsed * 3.0) * 0.2;
    } else {
      this.figureGroup.rotation.z = THREE.MathUtils.damp(this.figureGroup.rotation.z, rotZ, 10, safeDt);
      this.figureGroup.rotation.y = THREE.MathUtils.damp(this.figureGroup.rotation.y, rotY, 10, safeDt);
      const sleepLean = this.emotion === 'sleeping' ? 0.22 : 0;
      this.figureGroup.rotation.x = THREE.MathUtils.damp(this.figureGroup.rotation.x, sleepLean, 5, safeDt);
    }

    // 4. ARTICULATED LEGS & ARMS (Walk cycle, Jump pose, Wave, Dance, Scratch fidget, Curled Sleep!)
    const legSwing = Math.sin(this.walkPhase) * 0.52 * this.walkSpeed;
    const isAirborne = this.jumpOffset > 0.06;
    const targetLegL =
      this.emotion === 'sleeping'
        ? -0.78
        : isAirborne
          ? -0.35
          : this.activeAction === 'dance'
            ? Math.sin(elapsed * 9.5) * 0.34
            : legSwing;
    const targetLegR =
      this.emotion === 'sleeping'
        ? -0.78
        : isAirborne
          ? 0.35
          : this.activeAction === 'dance'
            ? -Math.sin(elapsed * 9.5) * 0.34
            : -legSwing;

    this.leftLegGroup.rotation.x = THREE.MathUtils.damp(this.leftLegGroup.rotation.x, targetLegL, 12, safeDt);
    this.rightLegGroup.rotation.x = THREE.MathUtils.damp(this.rightLegGroup.rotation.x, targetLegR, 12, safeDt);

    const baseSpread = -this.designConfig.armSpread;
    let targetArmLZ =
      this.emotion === 'ecstatic' || this.emotion === 'proud'
        ? -1.2 + Math.sin(elapsed * 6.5) * 0.16
        : this.emotion === 'sleeping'
          ? -0.22
          : baseSpread + Math.sin(elapsed * 2.3) * 0.04;
    let targetArmRZ = -targetArmLZ;
    let targetArmLX = this.emotion === 'sleeping' ? -0.62 : -legSwing * 0.85;
    let targetArmRX = this.emotion === 'sleeping' ? -0.62 : legSwing * 0.85;

    if (isAirborne) {
      targetArmLZ = -1.65;
      targetArmRZ = 1.65;
      targetArmLX = -0.2;
      targetArmRX = -0.2;
    } else if (this.activeAction === 'wave') {
      targetArmLZ = -0.45;
      targetArmRZ = 2.15 + Math.sin(elapsed * 16) * 0.38;
      targetArmRX = -0.25;
    } else if (this.activeAction === 'dance') {
      targetArmLZ = -1.35 + Math.sin(elapsed * 9.5) * 0.45;
      targetArmRZ = 1.35 + Math.sin(elapsed * 9.5) * 0.45;
      targetArmLX = Math.cos(elapsed * 9.5) * 0.32;
      targetArmRX = -Math.cos(elapsed * 9.5) * 0.32;
    } else if (this.fidgetKind === 'scratch') {
      targetArmRZ = 1.95 + Math.sin(elapsed * 18) * 0.18;
      targetArmRX = -0.42;
    }

    this.leftArmGroup.rotation.z = THREE.MathUtils.damp(this.leftArmGroup.rotation.z, targetArmLZ, 10, safeDt);
    this.rightArmGroup.rotation.z = THREE.MathUtils.damp(this.rightArmGroup.rotation.z, targetArmRZ, 10, safeDt);
    this.leftArmGroup.rotation.x = THREE.MathUtils.damp(this.leftArmGroup.rotation.x, targetArmLX, 10, safeDt);
    this.rightArmGroup.rotation.x = THREE.MathUtils.damp(this.rightArmGroup.rotation.x, targetArmRX, 10, safeDt);

    // 5. 2ND-ORDER SPRING PHYSICS SPROUT LAG (responds to walk acceleration, jump & breeze!)
    const moveAccX = (this.posX - this.prevPosX) / Math.max(0.008, safeDt);
    const moveAccZ = (this.posZ - this.prevPosZ) / Math.max(0.008, safeDt);
    const jumpVelDelta = (this.jumpOffset - this.prevJumpOffset) / Math.max(0.008, safeDt);
    this.prevPosX = this.posX;
    this.prevPosZ = this.posZ;
    this.prevJumpOffset = this.jumpOffset;

    const sproutEnergy =
      this.walkSpeed > 0.1
        ? 0.14
        : this.emotion === 'ecstatic' || this.activeAction === 'dance'
          ? 0.15
          : this.emotion === 'sad' || this.emotion === 'sick'
            ? 0.02
            : 0.06;
    const targetSpZ =
      Math.sin(elapsed * 2.8 + this.walkPhase * 0.45) * sproutEnergy -
      THREE.MathUtils.clamp(moveAccX * 0.08, -0.25, 0.25) -
      rotZ * 0.6;
    const droopX =
      this.emotion === 'sad' || this.emotion === 'crying' || this.emotion === 'sick' ? 0.24 : 0;
    const targetSpX =
      droopX +
      Math.cos(elapsed * 2.1) * sproutEnergy * 0.5 -
      THREE.MathUtils.clamp(moveAccZ * 0.08 + jumpVelDelta * 0.06, -0.28, 0.28);

    const spStiff = 52;
    const spDamp = 6.2;
    this.sproutVelZ += ((targetSpZ - this.sproutPosZ) * spStiff - this.sproutVelZ * spDamp) * safeDt;
    this.sproutPosZ = THREE.MathUtils.clamp(this.sproutPosZ + this.sproutVelZ * safeDt, -0.45, 0.45);
    this.sproutVelX += ((targetSpX - this.sproutPosX) * spStiff - this.sproutVelX * spDamp) * safeDt;
    this.sproutPosX = THREE.MathUtils.clamp(this.sproutPosX + this.sproutVelX * safeDt, -0.45, 0.45);

    this.sproutGroup.rotation.z = this.sproutPosZ;
    this.sproutGroup.rotation.x = this.sproutPosX;

    // 6. RADIANT HONEY-GOLD HEART PULSE (Selective Bloom amplifies gentle emissive glow!)
    const pulseRate = this.emotion === 'ecstatic' ? 4.8 : this.emotion === 'sleeping' ? 1.5 : 2.4;
    const glowBase = this.designConfig.heartGlow;
    const baseEmissive = nightGlowBoost
      ? glowBase * 1.55
      : this.emotion === 'sad' || this.emotion === 'crying' || this.emotion === 'sick'
        ? glowBase * 0.48
        : glowBase;
    this.heartMat.emissiveIntensity = baseEmissive + Math.sin(elapsed * pulseRate) * 0.08;
    this.heartLight.intensity = (nightGlowBoost ? 0.36 : 0.15) + Math.sin(elapsed * pulseRate) * 0.03;

    // 7. ROTATING 3D EYELIDS (Smooth natural blink + emotion eyelid shapes) + MICRO EYE SACCADES
    const has3DEyes = !this.customGlbLoaded && this.stage !== 'egg' && uses3DEyes(this.emotion);
    if (has3DEyes) {
      // Smooth 3D eyelid blink wave (no harsh texture snap!)
      if (!this.isBlinking && this.emotion !== 'sleepy') {
        this.blinkTimer -= safeDt;
        if (this.blinkTimer <= 0) {
          this.isBlinking = true;
          this.blinkPhase = 0;
        }
      } else if (this.isBlinking) {
        this.blinkPhase += safeDt / 0.16;
        if (this.blinkPhase >= 1) {
          this.isBlinking = false;
          this.blinkPhase = 0;
          this.blinkTimer = 2.6 + Math.random() * 2.9;
        }
      }
      const blinkCurve = this.isBlinking ? Math.sin(this.blinkPhase * Math.PI) : 0;

      // Expressive base eyelid angle & brow-like tilt per emotion
      let baseLidRotX = -Math.PI * 0.54; // wide open tucked back
      let lidTiltZ = 0;
      if (this.emotion === 'sleepy') {
        baseLidRotX = -0.68;
      } else if (this.emotion === 'grumpy') {
        baseLidRotX = -0.85;
        lidTiltZ = 0.28;
      } else if (this.emotion === 'sad' || this.emotion === 'crying') {
        baseLidRotX = -1.08;
        lidTiltZ = -0.22;
      } else if (this.emotion === 'sick') {
        baseLidRotX = -0.78;
        lidTiltZ = -0.18;
      } else if (this.emotion === 'cozy' || this.emotion === 'proud') {
        baseLidRotX = -1.22;
      }

      const closedLidRotX = 0.08;
      const targetLidRotX = THREE.MathUtils.lerp(baseLidRotX, closedLidRotX, blinkCurve);
      this.leftLid.rotation.x = THREE.MathUtils.damp(this.leftLid.rotation.x, targetLidRotX, 28, safeDt);
      this.rightLid.rotation.x = THREE.MathUtils.damp(this.rightLid.rotation.x, targetLidRotX, 28, safeDt);
      this.leftLidTilt.rotation.z = THREE.MathUtils.damp(this.leftLidTilt.rotation.z, -lidTiltZ, 12, safeDt);
      this.rightLidTilt.rotation.z = THREE.MathUtils.damp(this.rightLidTilt.rotation.z, lidTiltZ, 12, safeDt);

      // Subtle living micro eye saccades every 1.4 - 3.6s
      this.saccadeTimer -= safeDt;
      if (this.saccadeTimer <= 0) {
        this.saccadeTimer = 1.4 + Math.random() * 2.2;
        if (Math.random() < 0.35 || studioMode) {
          this.saccadeTargetX = 0;
          this.saccadeTargetY = 0;
        } else {
          this.saccadeTargetX = (Math.random() - 0.5) * 0.14;
          this.saccadeTargetY = (Math.random() - 0.5) * 0.08;
        }
      }
      this.saccadeX = THREE.MathUtils.damp(this.saccadeX, this.saccadeTargetX, 14, safeDt);
      this.saccadeY = THREE.MathUtils.damp(this.saccadeY, this.saccadeTargetY, 14, safeDt);
      this.leftEyeDome.rotation.y = this.saccadeX;
      this.rightEyeDome.rotation.y = this.saccadeX;
      this.leftEyeDome.rotation.x = this.saccadeY;
      this.rightEyeDome.rotation.x = this.saccadeY;
    } else if (this.isBlinking) {
      this.isBlinking = false;
      this.blinkPhase = 0;
    }

    // 8. AMBIENT EMOTION PARTICLES
    this.ambientParticleCooldown -= safeDt;
    if (this.ambientParticleCooldown <= 0 && this.stage !== 'egg') {
      const interval = liteMode ? 1.3 : 0.65;
      if (this.emotion === 'crying') {
        const side = Math.random() > 0.5 ? 0.22 : -0.22;
        this.spawnParticle('tear', side, 1.38, 0.54, side * 0.22, -0.45, 0.15, 0.95, 0.14);
        this.ambientParticleCooldown = interval * 0.7;
      } else if (this.emotion === 'sleeping') {
        this.spawnParticle('zzz', 0.35, 1.9, 0.2, 0.14, 0.42, 0, 2.2, 0.24);
        this.ambientParticleCooldown = interval * 1.9;
      } else if (this.emotion === 'ecstatic') {
        this.spawnParticle(
          'sparkle',
          (Math.random() - 0.5) * 1.2,
          0.95 + Math.random() * 1.0,
          (Math.random() - 0.5) * 0.6,
          0,
          0.45,
          0,
          1.4,
          0.18,
        );
        this.ambientParticleCooldown = interval * 1.5;
      } else {
        this.ambientParticleCooldown = 0.5;
      }
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.age += safeDt;
      if (p.age >= p.life) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      const t = p.age / p.life;
      p.vy += p.gravity * safeDt;
      p.sprite.position.x += p.vx * safeDt;
      p.sprite.position.y += p.vy * safeDt;
      p.sprite.position.z += p.vz * safeDt;
      const fade = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88;
      p.sprite.material.opacity = Math.max(0, fade);
      p.sprite.scale.setScalar(p.baseScale * (0.85 + t * 0.35));
    }
  }

  public dispose() {
    this.clearCustomGLB();
    this.headAtlas.dispose();
    Object.values(this.particleTextures).forEach((t) => t.dispose());
    this.particles.forEach((p) => p.sprite.material.dispose());
    this.disposableGeometries.forEach((g) => g.dispose());
    this.disposableMaterials.forEach((m) => m.dispose());
    this.disposableTextures.forEach((t) => t.dispose());
  }
}
