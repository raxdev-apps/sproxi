import babyMasterImg from '../assets/images/sproxi_baby_master_1797778509146.jpg';
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { EmotionId, ReactionType, StageId, TouchZone } from '../core/types';
import { CharacterView, HEART_BLOOM_LAYER, type CharacterAccessoryConfig } from './CharacterView';
import { createCobbleMossTexture } from './faceTextures';
import type {
  CameraPreset,
  CharacterAction,
  CharacterDesignConfig,
  StudioBackdropMode,
} from './studioTypes';

export type RoomMood = 'morning' | 'day' | 'golden' | 'night';
export type RoomMoodSetting = 'auto' | RoomMood;

export interface SproxiStageHandle {
  playReaction: (reaction: ReactionType) => void;
  triggerAction: (action: CharacterAction) => void;
  captureSnapshot: () => string | null;
  resetCamera: () => void;
  setCameraPreset: (preset: CameraPreset) => void;
  exportGLB: () => Promise<Blob | null>;
  loadCustomGLB: (buffer: ArrayBuffer) => Promise<void>;
  clearCustomGLB: () => void;
  hasCustomGLB: () => boolean;
}

interface SproxiStageProps {
  stage: StageId;
  emotion: EmotionId;
  accessories: CharacterAccessoryConfig;
  designConfig: CharacterDesignConfig;
  studioBackdrop: StudioBackdropMode;
  turntable: boolean;
  studioMode?: boolean;
  asleep: boolean;
  roomMood: RoomMood;
  liteMode: boolean;
  onTouchZone: (zone: TouchZone) => void;
}

interface MoodPalette {
  bg: THREE.Color;
  sky: THREE.Color;
  keyColor: THREE.Color;
  keyIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  wallColor: THREE.Color;
  floorColor: THREE.Color;
  moteColor: THREE.Color;
  moteOpacity: number;
  moonOpacity: number;
  sunOpacity: number;
}

const MOOD_PALETTES: Record<RoomMood, MoodPalette> = {
  morning: {
    bg: new THREE.Color(0xf2e6d8),
    sky: new THREE.Color(0xf8cfb0),
    keyColor: new THREE.Color(0xffe7cf),
    keyIntensity: 1.24,
    hemiSky: new THREE.Color(0xfff4ea),
    hemiGround: new THREE.Color(0xc28a6e),
    hemiIntensity: 0.54,
    rimColor: new THREE.Color(0xffd7b3),
    rimIntensity: 0.38,
    wallColor: new THREE.Color(0xede0d1),
    floorColor: new THREE.Color(0xe3d4c2),
    moteColor: new THREE.Color(0xffdf9e),
    moteOpacity: 0.28,
    moonOpacity: 0.0,
    sunOpacity: 0.65,
  },
  day: {
    bg: new THREE.Color(0xf2eae0),
    sky: new THREE.Color(0xcde7f5),
    keyColor: new THREE.Color(0xfff4e2),
    keyIntensity: 1.26,
    hemiSky: new THREE.Color(0xfffbf4),
    hemiGround: new THREE.Color(0xbe876b),
    hemiIntensity: 0.55,
    rimColor: new THREE.Color(0xffe7cf),
    rimIntensity: 0.36,
    wallColor: new THREE.Color(0xede4d6),
    floorColor: new THREE.Color(0xe3d8c6),
    moteColor: new THREE.Color(0xffe9b2),
    moteOpacity: 0.24,
    moonOpacity: 0.0,
    sunOpacity: 0.35,
  },
  golden: {
    bg: new THREE.Color(0xead2b7),
    sky: new THREE.Color(0xf2ae64),
    keyColor: new THREE.Color(0xffc680),
    keyIntensity: 1.32,
    hemiSky: new THREE.Color(0xffe0b8),
    hemiGround: new THREE.Color(0xb87552),
    hemiIntensity: 0.52,
    rimColor: new THREE.Color(0xffb466),
    rimIntensity: 0.46,
    wallColor: new THREE.Color(0xe5cdb1),
    floorColor: new THREE.Color(0xdabf9f),
    moteColor: new THREE.Color(0xffd26f),
    moteOpacity: 0.38,
    moonOpacity: 0.0,
    sunOpacity: 0.75,
  },
  night: {
    bg: new THREE.Color(0x1e2538),
    sky: new THREE.Color(0x161d36),
    keyColor: new THREE.Color(0xc8daf7),
    keyIntensity: 0.8,
    hemiSky: new THREE.Color(0x6176a3),
    hemiGround: new THREE.Color(0x5e4746),
    hemiIntensity: 0.46,
    rimColor: new THREE.Color(0xffd28a),
    rimIntensity: 0.4,
    wallColor: new THREE.Color(0x2a3147),
    floorColor: new THREE.Color(0x23283a),
    moteColor: new THREE.Color(0xffdc85),
    moteOpacity: 0.52,
    moonOpacity: 0.9,
    sunOpacity: 0.0,
  },
};

const STUDIO_CREAM_BG = new THREE.Color(0xf3ece0);
const STUDIO_KEY_COLOR = new THREE.Color(0xfff4e4);
const STUDIO_HEMI_SKY = new THREE.Color(0xfffaf3);
const STUDIO_HEMI_GROUND = new THREE.Color(0xc48b6d);
const STUDIO_RIM_COLOR = new THREE.Color(0xffe8d2);

const CAMERA_PRESETS: Record<CameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  front: { pos: new THREE.Vector3(0, 1.26, 4.35), target: new THREE.Vector3(0, 0.86, 0) },
  threeQuarter: { pos: new THREE.Vector3(2.45, 1.38, 3.55), target: new THREE.Vector3(0, 0.86, 0) },
  side: { pos: new THREE.Vector3(4.3, 1.26, 0.02), target: new THREE.Vector3(0, 0.86, 0) },
  back: { pos: new THREE.Vector3(0, 1.26, -4.35), target: new THREE.Vector3(0, 0.86, 0) },
  face: { pos: new THREE.Vector3(0, 1.44, 2.38), target: new THREE.Vector3(0, 1.28, 0) },
};

const _pointerNdc = new THREE.Vector2();
const _currBg = new THREE.Color(0xeae1d3);
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
// Framed so 100% of Sproxi + cozy walkable rug sit cleanly ABOVE the bottom dock!
const DEFAULT_CAM_POS = new THREE.Vector3(0, 1.44, 4.72);
const DEFAULT_CAM_TARGET = new THREE.Vector3(0, 0.78, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const SproxiStage = forwardRef<SproxiStageHandle, SproxiStageProps>(function SproxiStage(
  {
    stage,
    emotion,
    accessories,
    designConfig,
    studioBackdrop,
    turntable,
    studioMode = false,
    asleep,
    roomMood,
    liteMode,
    onTouchZone,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const propsRef = useRef({
    stage,
    emotion,
    accessories,
    designConfig,
    studioBackdrop,
    turntable,
    studioMode,
    asleep,
    roomMood,
    liteMode,
    onTouchZone,
  });
  propsRef.current = {
    stage,
    emotion,
    accessories,
    designConfig,
    studioBackdrop,
    turntable,
    studioMode,
    asleep,
    roomMood,
    liteMode,
    onTouchZone,
  };

  const engineRef = useRef<{
    character: CharacterView;
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    renderFrame: (useBloom: boolean) => void;
    isSoftwareGl: boolean;
    targetCamPos: THREE.Vector3 | null;
    targetLookAt: THREE.Vector3 | null;
  } | null>(null);

  useImperativeHandle(ref, () => ({
    playReaction(reaction) {
      engineRef.current?.character.playReaction(reaction);
    },
    triggerAction(action) {
      engineRef.current?.character.triggerAction(action);
    },
    captureSnapshot() {
      const eng = engineRef.current;
      if (!eng) return null;
      // Render immediately before reading drawing buffer
      eng.renderFrame(!propsRef.current.liteMode && !eng.isSoftwareGl);
      try {
        return eng.renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    },
    resetCamera() {
      const eng = engineRef.current;
      if (!eng) return;
      eng.character.returnToCenter();
      eng.targetCamPos = DEFAULT_CAM_POS.clone();
      eng.targetLookAt = DEFAULT_CAM_TARGET.clone();
    },
    setCameraPreset(preset) {
      const eng = engineRef.current;
      if (!eng) return;
      const p = CAMERA_PRESETS[preset];
      eng.targetCamPos = p.pos.clone();
      eng.targetLookAt = p.target.clone();
    },
    async exportGLB() {
      const eng = engineRef.current;
      if (!eng) return null;
      return eng.character.exportGLB();
    },
    async loadCustomGLB(buffer) {
      const eng = engineRef.current;
      if (!eng) return;
      await eng.character.loadCustomGLB(buffer);
    },
    clearCustomGLB() {
      engineRef.current?.character.clearCustomGLB();
    },
    hasCustomGLB() {
      return engineRef.current?.character.hasCustomGLB() ?? false;
    },
  }));

  // Sync props into Three.js character without remounting WebGL
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.character.setStage(stage);
    eng.character.setEmotion(emotion);
    eng.character.setAccessories(accessories);
  }, [stage, emotion, accessories]);

  // Sync 3D Studio live sculpting & vivid contrast parameters
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.character.applyDesignConfig(designConfig);
    eng.renderer.toneMappingExposure = designConfig.contrastExposure;
  }, [designConfig]);

  // Dynamically sync High/Low Quality (pixel ratio + shadow map) when liteMode toggles
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const nextDpr = eng.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, liteMode ? 1 : 2);
    eng.renderer.setPixelRatio(nextDpr);
    const w = containerRef.current?.clientWidth || window.innerWidth;
    const h = Math.max(1, containerRef.current?.clientHeight || window.innerHeight);
    eng.renderer.setSize(w, h);
  }, [liteMode]);

  // Adjust orbit limits when entering/leaving 3D Studio (allow closer face zoom & full turnaround)
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.controls.minDistance = studioMode ? 2.1 : 2.8;
    eng.controls.maxDistance = studioMode ? 6.2 : 5.65;
    eng.controls.minPolarAngle = studioMode ? Math.PI * 0.14 : Math.PI * 0.22;
    eng.controls.maxPolarAngle = studioMode ? Math.PI * 0.62 : Math.PI * 0.5;
    if (studioMode) {
      eng.character.returnToCenter();
      eng.targetCamPos = CAMERA_PRESETS.front.pos.clone();
      eng.targetLookAt = CAMERA_PRESETS.front.target.clone();
    } else {
      eng.targetCamPos = DEFAULT_CAM_POS.clone();
      eng.targetLookAt = DEFAULT_CAM_TARGET.clone();
    }
  }, [studioMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = propsRef.current.designConfig.contrastExposure;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, propsRef.current.liteMode ? 1.25 : 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.appendChild(renderer.domElement);

    const initialMood: RoomMood = propsRef.current.asleep ? 'night' : propsRef.current.roomMood;
    const initPal = MOOD_PALETTES[initialMood];

    const scene = new THREE.Scene();
    scene.background = _currBg.copy(initPal.bg);
    scene.fog = new THREE.FogExp2(scene.background.getHex(), 0.055);

    // RoomEnvironment PMREM reflections for glossy eyes & subtle satin vinyl softness
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      60,
    );
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_CAM_TARGET);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.8;
    controls.maxDistance = 5.65; // Safely inside cottage backdrop (wall at z = -6.0)
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.5;
    controls.update();

    // Soft studio + sunlit window lighting rig
    const hemiLight = new THREE.HemisphereLight(
      initPal.hemiSky.getHex(),
      initPal.hemiGround.getHex(),
      initPal.hemiIntensity,
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(initPal.keyColor.getHex(), initPal.keyIntensity);
    keyLight.position.set(3.2, 5.4, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -2.6;
    keyLight.shadow.camera.right = 2.6;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -2.6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(initPal.rimColor.getHex(), initPal.rimIntensity);
    rimLight.position.set(-3.4, 3.1, -3.2);
    scene.add(rimLight);

    // Warm peach subsurface bounce light from front-below so chin & cheek shadows glow warmly (never muddy grey!)
    const warmBounceLight = new THREE.DirectionalLight(0xffb994, 0.34);
    warmBounceLight.position.set(-0.6, -2.2, 3.4);
    scene.add(warmBounceLight);

    // Track disposable scene resources cleanly
    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // =========================================================================
    // 1. TWO-TIER COBBLESTONE & VELVETY MOSS PEDESTAL (Matches turnaround sheets!)
    // =========================================================================
    const pedestalGroup = new THREE.Group();
    scene.add(pedestalGroup);

    const cobbleTex = track(createCobbleMossTexture(maxAniso));
    const cobbleTopMat = track(
      new THREE.MeshStandardMaterial({
        map: cobbleTex,
        roughness: 0.9,
        metalness: 0.0,
        envMapIntensity: 0.28,
      }),
    );
    const stoneSideMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x827f74,
        roughness: 0.88,
        metalness: 0.0,
        envMapIntensity: 0.26,
      }),
    );
    const stonePlinthMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x6f6c62,
        roughness: 0.92,
        metalness: 0.0,
        envMapIntensity: 0.24,
      }),
    );
    const plushMossMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x5d8b2e,
        roughness: 0.94,
        metalness: 0.0,
        envMapIntensity: 0.24,
      }),
    );
    const brightMossMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x74a33d,
        roughness: 0.92,
        metalness: 0.0,
        envMapIntensity: 0.24,
      }),
    );
    const pebbleMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x9b978c,
        roughness: 0.78,
        metalness: 0.02,
        envMapIntensity: 0.28,
      }),
    );

    // Flush carved cobblestone garden medallion (top flush at y = 0 so Sproxi walks smoothly off onto the rug!)
    const upperSlabGeo = track(new THREE.CylinderGeometry(1.16, 1.24, 0.032, 48));
    const upperSlab = new THREE.Mesh(upperSlabGeo, [stoneSideMat, cobbleTopMat, stoneSideMat]);
    upperSlab.position.y = -0.017;
    upperSlab.receiveShadow = true;
    pedestalGroup.add(upperSlab);

    // Subtle beveled stone rim collar beneath the cobblestone medallion
    const lowerPlinthGeo = track(new THREE.CylinderGeometry(1.24, 1.32, 0.022, 48));
    const lowerPlinth = new THREE.Mesh(lowerPlinthGeo, stonePlinthMat);
    lowerPlinth.position.y = -0.024;
    lowerPlinth.receiveShadow = true;
    pedestalGroup.add(lowerPlinth);

    // Plush sculpted 3D moss cushions hugging the outer walkable garden rim (radius ~ 2.28-2.46)
    const mossPuffGeo = track(new THREE.SphereGeometry(0.18, 14, 12));
    const mossSpots = [
      [-2.14, 0.01, 0.92, 1.35, 0.42, 1.0, 0],
      [-1.78, 0.01, 1.48, 1.05, 0.36, 0.9, 1],
      [2.02, 0.01, 1.12, 1.42, 0.44, 1.0, 0],
      [1.42, 0.01, 1.88, 1.12, 0.38, 0.85, 1],
      [2.32, 0.01, -0.52, 1.25, 0.4, 1.05, 0],
      [1.64, 0.01, -1.72, 1.35, 0.42, 0.95, 1],
      [-1.56, 0.01, -1.82, 1.38, 0.42, 1.0, 0],
      [-2.28, 0.01, -0.62, 1.08, 0.38, 0.95, 1],
    ];
    for (const [mx, my, mz, sx, sy, sz, alt] of mossSpots) {
      const puff = new THREE.Mesh(mossPuffGeo, alt ? brightMossMat : plushMossMat);
      puff.position.set(mx, my, mz);
      puff.scale.set(sx, sy, sz);
      puff.receiveShadow = true;
      pedestalGroup.add(puff);
    }

    // Tiny sculpted grass blade clusters around the outer sanctuary rim
    const bladeGeo = track(new THREE.ConeGeometry(0.024, 0.17, 5));
    bladeGeo.translate(0, 0.085, 0);
    const grassClusters = [
      { x: 2.08, z: 0.88, rotY: 0.4 },
      { x: -2.1, z: 0.78, rotY: -0.5 },
      { x: 1.76, z: -1.48, rotY: 2.1 },
      { x: -1.66, z: -1.64, rotY: -2.2 },
    ];
    for (const cl of grassClusters) {
      const cluster = new THREE.Group();
      cluster.position.set(cl.x, 0.015, cl.z);
      cluster.rotation.y = cl.rotY;
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(bladeGeo, b === 1 ? brightMossMat : plushMossMat);
        blade.position.set((b - 1) * 0.028, 0, (b % 2) * 0.02);
        blade.rotation.z = (b - 1) * 0.32;
        blade.rotation.x = b === 1 ? -0.15 : 0.12;
        blade.scale.setScalar(b === 1 ? 1.15 : 0.86);
        cluster.add(blade);
      }
      pedestalGroup.add(cluster);
    }

    // Smooth river pebbles tucked along the outer garden border
    const pebbleGeo = track(new THREE.DodecahedronGeometry(0.095, 1));
    const pebbleCoords = [
      [-2.32, 0.018, 0.24, 1.1],
      [-1.92, 0.014, 1.24, 0.8],
      [2.28, 0.018, 0.3, 1.0],
      [1.04, 0.014, -2.14, 0.92],
      [-1.02, 0.014, -2.12, 0.86],
    ];
    for (const [px, py, pz, ps] of pebbleCoords) {
      const peb = new THREE.Mesh(pebbleGeo, pebbleMat);
      peb.position.set(px, py, pz);
      peb.scale.set(ps * 1.25, ps * 0.56, ps);
      peb.rotation.set(0.15, px * 2.1, 0.08);
      peb.receiveShadow = true;
      pedestalGroup.add(peb);
    }

    // Golden tap-to-walk destination ripple ring (animates when user clicks/taps the floor!)
    const walkRingGeo = track(new THREE.RingGeometry(0.13, 0.2, 32));
    const walkRingMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffc857,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const walkRing = new THREE.Mesh(walkRingGeo, walkRingMat);
    walkRing.rotation.x = -Math.PI / 2;
    walkRing.position.y = 0.015;
    walkRing.visible = false;
    scene.add(walkRing);
    let walkRingAge = 99;

    // Invisible walkable floor hit-target plane (opacity: 0 so Three.js Raycaster still intersects it)
    const walkPlaneGeo = track(new THREE.CircleGeometry(2.32, 32));
    const walkPlaneMat = track(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const walkPlane = new THREE.Mesh(walkPlaneGeo, walkPlaneMat);
    walkPlane.rotation.x = -Math.PI / 2;
    walkPlane.position.y = 0.002;
    scene.add(walkPlane);

    // =========================================================================
    // 2. COZY SUNLIT COTTAGE ROOM SANCTUARY (Walkable woven rug, window & shelves)
    // =========================================================================
    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const floorMat = track(
      new THREE.MeshStandardMaterial({
        color: initPal.floorColor.getHex(),
        roughness: 0.92,
        metalness: 0.0,
      }),
    );
    const floorGeo = track(new THREE.CircleGeometry(18, 56));
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.04;
    floor.receiveShadow = true;
    roomGroup.add(floor);

    // Soft woven cream-sage round walkable rug (flush beneath the cobblestone medallion!)
    const rugGeo = track(new THREE.CylinderGeometry(2.58, 2.64, 0.022, 56));
    const rugMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf4ede0,
        roughness: 0.96,
        metalness: 0.0,
      }),
    );
    const rug = new THREE.Mesh(rugGeo, rugMat);
    rug.position.y = -0.025;
    rug.receiveShadow = true;
    roomGroup.add(rug);

    const rugRingGeo = track(new THREE.RingGeometry(2.14, 2.34, 56));
    const rugRingMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xc2d5bd,
        roughness: 0.95,
        metalness: 0.0,
      }),
    );
    const rugRing = new THREE.Mesh(rugRingGeo, rugRingMat);
    rugRing.rotation.x = -Math.PI / 2;
    rugRing.position.y = -0.012;
    rugRing.receiveShadow = true;
    roomGroup.add(rugRing);

    // Warm cream cottage back wall positioned gently in soft atmospheric depth (z = -6.0)
    const wallMat = track(
      new THREE.MeshStandardMaterial({
        color: initPal.wallColor.getHex(),
        roughness: 0.96,
        metalness: 0.0,
        envMapIntensity: 0.18,
      }),
    );
    const woodWarmMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xc2a585,
        roughness: 0.82,
        metalness: 0.0,
        envMapIntensity: 0.2,
      }),
    );
    const woodDarkMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xa6896b,
        roughness: 0.84,
        metalness: 0.0,
        envMapIntensity: 0.2,
      }),
    );
    const curtainMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf4ede1,
        roughness: 0.94,
        metalness: 0.0,
        envMapIntensity: 0.18,
      }),
    );

    const backWallGeo = track(new THREE.PlaneGeometry(20, 9.5));
    const backWall = new THREE.Mesh(backWallGeo, wallMat);
    backWall.position.set(0, 4.05, -6.0);
    roomGroup.add(backWall);

    // Subtle low wooden baseboard trim (soft & understated so Sproxi stays the hero)
    const wainscotGeo = track(new THREE.BoxGeometry(20, 0.55, 0.1));
    const wainscot = new THREE.Mesh(wainscotGeo, woodWarmMat);
    wainscot.position.set(0, 0.23, -5.94);
    roomGroup.add(wainscot);

    const trimLipGeo = track(new THREE.BoxGeometry(20, 0.07, 0.14));
    const trimLip = new THREE.Mesh(trimLipGeo, woodDarkMat);
    trimLip.position.set(0, 0.52, -5.92);
    roomGroup.add(trimLip);

    // Centered Cozy Cottage Window with live sky, sun/moon & sheer curtains
    const windowGroup = new THREE.Group();
    windowGroup.position.set(0, 2.55, -5.9);
    roomGroup.add(windowGroup);

    const skyPaneGeo = track(new THREE.PlaneGeometry(3.0, 2.85));
    const skyPaneMat = track(new THREE.MeshBasicMaterial({ color: initPal.sky.getHex() }));
    const skyPane = new THREE.Mesh(skyPaneGeo, skyPaneMat);
    skyPane.position.z = 0.02;
    windowGroup.add(skyPane);

    // Warm sun glow disc inside window (visible in morning/day/golden)
    const sunDiscGeo = track(new THREE.CircleGeometry(0.46, 28));
    const sunDiscMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfff2c7,
        transparent: true,
        opacity: initPal.sunOpacity,
      }),
    );
    const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
    sunDisc.position.set(0.68, 0.62, 0.04);
    windowGroup.add(sunDisc);

    // Soft crescent moon + twinkling stars (visible at night!)
    const nightSkyGroup = new THREE.Group();
    nightSkyGroup.position.z = 0.04;
    windowGroup.add(nightSkyGroup);

    const moonGeo = track(new THREE.CircleGeometry(0.32, 24));
    const moonMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfff1ba,
        transparent: true,
        opacity: initPal.moonOpacity,
      }),
    );
    const moon = new THREE.Mesh(moonGeo, moonMat);
    moon.position.set(-0.62, 0.68, 0);
    nightSkyGroup.add(moon);

    const starGeo = track(new THREE.CircleGeometry(0.045, 8));
    const starMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfff8dc,
        transparent: true,
        opacity: initPal.moonOpacity,
      }),
    );
    const starPositions = [
      [0.45, 0.85],
      [0.92, 0.44],
      [-0.12, 0.92],
      [0.25, 0.35],
      [-0.95, 0.25],
      [0.74, -0.18],
    ];
    for (const [sx, sy] of starPositions) {
      const st = new THREE.Mesh(starGeo, starMat);
      st.position.set(sx, sy, 0.01);
      nightSkyGroup.add(st);
    }

    // Wooden window frame & 2x2 cottage mullions
    const frameHGeo = track(new THREE.BoxGeometry(3.36, 0.18, 0.22));
    const frameVGeo = track(new THREE.BoxGeometry(0.18, 3.05, 0.22));
    const mullionHGeo = track(new THREE.BoxGeometry(3.04, 0.09, 0.12));
    const mullionVGeo = track(new THREE.BoxGeometry(0.09, 2.88, 0.12));
    const sillGeo = track(new THREE.BoxGeometry(3.65, 0.16, 0.38));

    const frameTop = new THREE.Mesh(frameHGeo, woodWarmMat);
    frameTop.position.set(0, 1.48, 0.08);
    windowGroup.add(frameTop);

    const frameBot = new THREE.Mesh(sillGeo, woodDarkMat);
    frameBot.position.set(0, -1.48, 0.14);
    windowGroup.add(frameBot);

    const frameL = new THREE.Mesh(frameVGeo, woodWarmMat);
    frameL.position.set(-1.58, 0, 0.08);
    windowGroup.add(frameL);

    const frameR = new THREE.Mesh(frameVGeo, woodWarmMat);
    frameR.position.set(1.58, 0, 0.08);
    windowGroup.add(frameR);

    const mullionH = new THREE.Mesh(mullionHGeo, woodWarmMat);
    mullionH.position.set(0, 0.08, 0.09);
    windowGroup.add(mullionH);

    const mullionV = new THREE.Mesh(mullionVGeo, woodWarmMat);
    mullionV.position.set(0, 0, 0.09);
    windowGroup.add(mullionV);

    // Sheer cream cottage curtains framing the window
    const curtainGeo = track(new THREE.CylinderGeometry(0.24, 0.34, 3.25, 14));
    for (const side of [-1, 1]) {
      const curtain = new THREE.Mesh(curtainGeo, curtainMat);
      curtain.position.set(side * 1.72, -0.02, 0.16);
      curtain.scale.set(0.85, 1, 0.45);
      windowGroup.add(curtain);
    }

    // Two cozy floating wooden shelves with potted plants & storybook touches
    const shelfGeo = track(new THREE.BoxGeometry(1.45, 0.1, 0.38));
    const potMat = track(
      new THREE.MeshStandardMaterial({ color: 0xd48462, roughness: 0.78, metalness: 0.02 }),
    );
    const ceramicMat = track(
      new THREE.MeshStandardMaterial({ color: 0xbadbd5, roughness: 0.42, metalness: 0.05 }),
    );
    const potGeo = track(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 16));
    const plantLeafGeo = track(new THREE.SphereGeometry(0.11, 12, 10));

    // Left shelf + potted plant
    const leftShelf = new THREE.Mesh(shelfGeo, woodWarmMat);
    leftShelf.position.set(-3.2, 2.15, -5.72);
    roomGroup.add(leftShelf);

    const leftPot = new THREE.Mesh(potGeo, potMat);
    leftPot.position.set(-3.35, 2.32, -5.7);
    roomGroup.add(leftPot);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const lf = new THREE.Mesh(plantLeafGeo, i % 2 === 0 ? plushMossMat : brightMossMat);
      lf.position.set(-3.35 + Math.cos(a) * 0.1, 2.5 + (i % 2) * 0.06, -5.7 + Math.sin(a) * 0.08);
      lf.scale.set(1.0, 1.35, 0.75);
      roomGroup.add(lf);
    }

    // Right shelf + ceramic pastel mug & cute plant
    const rightShelf = new THREE.Mesh(shelfGeo, woodWarmMat);
    rightShelf.position.set(3.2, 2.35, -5.72);
    roomGroup.add(rightShelf);

    const rightPot = new THREE.Mesh(potGeo, ceramicMat);
    rightPot.position.set(3.32, 2.52, -5.7);
    roomGroup.add(rightPot);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const lf = new THREE.Mesh(plantLeafGeo, brightMossMat);
      lf.position.set(3.32 + Math.cos(a) * 0.09, 2.7, -5.7 + Math.sin(a) * 0.08);
      lf.scale.set(0.95, 1.25, 0.75);
      roomGroup.add(lf);
    }

    // Delicate sunlit dust sparkles / tiny fireflies (subtle & airy, never big yellow blobs!)
    const moteCount = 14;
    const moteGeo = track(new THREE.SphereGeometry(0.013, 8, 8));
    const moteMat = track(
      new THREE.MeshBasicMaterial({
        color: initPal.moteColor.getHex(),
        transparent: true,
        opacity: initPal.moteOpacity,
      }),
    );
    const motes: { mesh: THREE.Mesh; radius: number; speed: number; yBase: number; phase: number }[] = [];
    for (let i = 0; i < moteCount; i++) {
      const m = new THREE.Mesh(moteGeo, moteMat);
      const radius = 1.45 + (i % 4) * 0.42;
      const speed = 0.12 + (i % 4) * 0.04;
      const yBase = 0.45 + (i % 5) * 0.36;
      const phase = (i / moteCount) * Math.PI * 2;
      scene.add(m);
      motes.push({ mesh: m, radius, speed, yBase, phase });
    }

    // =========================================================================
    // 2B. 3D STUDIO TURNAROUND GRID (Architectural turnaround reference sheet look!)
    // =========================================================================
    const studioGridGroup = new THREE.Group();
    studioGridGroup.visible = propsRef.current.studioBackdrop === 'studio_grid';
    scene.add(studioGridGroup);

    const floorGrid = new THREE.GridHelper(10, 20, 0xc7bba8, 0xdad0be);
    floorGrid.position.y = -0.036;
    studioGridGroup.add(floorGrid);
    disposables.push(floorGrid.geometry);
    if (Array.isArray(floorGrid.material)) {
      floorGrid.material.forEach((m) => disposables.push(m));
    } else {
      disposables.push(floorGrid.material);
    }

    // Subtle vertical turnaround grid lines behind Sproxi (matching design sheet grid!)
    const backGrid = new THREE.GridHelper(8, 16, 0xcbc0ad, 0xded5c5);
    backGrid.rotation.x = Math.PI / 2;
    backGrid.position.set(0, 1.4, -2.8);
    studioGridGroup.add(backGrid);
    disposables.push(backGrid.geometry);
    if (Array.isArray(backGrid.material)) {
      backGrid.material.forEach((m) => disposables.push(m));
    } else {
      disposables.push(backGrid.material);
    }

    // =========================================================================
    // 3. BUILD SCULPTED SPROXI CHARACTER
    // =========================================================================
    const character = new CharacterView(maxAniso);
    character.setStage(propsRef.current.stage);
    character.setEmotion(propsRef.current.emotion);
    character.setAccessories(propsRef.current.accessories);
    character.applyDesignConfig(propsRef.current.designConfig);
    scene.add(character.root);

    // =========================================================================
    // 3B. TRUE SELECTIVE BLOOM PIPELINE (Layer 1: Golden Heart ONLY!)
    // =========================================================================
    const initW = container.clientWidth || window.innerWidth;
    const initH = Math.max(1, container.clientHeight || window.innerHeight);

    const bloomLayer = new THREE.Layers();
    bloomLayer.set(HEART_BLOOM_LAYER);
    const darkMat = track(new THREE.MeshBasicMaterial({ color: 0x000000 }));
    const savedMaterials = new Map<string, THREE.Material | THREE.Material[]>();
    const savedBgColor = new THREE.Color();

    let bloomComposer: EffectComposer | null = null;
    let finalComposer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;

    if (!isSoftwareGl) {
      const renderScenePass = new RenderPass(scene, camera);

      bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.52, 0.42, 0.22);
      bloomComposer = new EffectComposer(renderer);
      bloomComposer.renderToScreen = false;
      bloomComposer.addPass(renderScenePass);
      bloomComposer.addPass(bloomPass);

      const mixPass = new ShaderPass(
        new THREE.ShaderMaterial({
          uniforms: {
            baseTexture: { value: null },
            bloomTexture: { value: bloomComposer.renderTarget2.texture },
          },
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform sampler2D baseTexture;
            uniform sampler2D bloomTexture;
            varying vec2 vUv;
            void main() {
              vec4 baseCol = texture2D(baseTexture, vUv);
              vec4 bloomCol = texture2D(bloomTexture, vUv);
              gl_FragColor = vec4(baseCol.rgb + bloomCol.rgb * 0.85, baseCol.a);
            }
          `,
        }),
        'baseTexture',
      );
      mixPass.needsSwap = true;

      const outputPass = new OutputPass();
      finalComposer = new EffectComposer(renderer);
      finalComposer.addPass(renderScenePass);
      finalComposer.addPass(mixPass);
      finalComposer.addPass(outputPass);
    }

    const darkenNonBloomed = (obj: THREE.Object3D) => {
      if ((obj as THREE.Mesh).isMesh && !bloomLayer.test(obj.layers)) {
        const mesh = obj as THREE.Mesh;
        savedMaterials.set(mesh.uuid, mesh.material);
        mesh.material = darkMat;
      }
    };

    const restoreMaterial = (obj: THREE.Object3D) => {
      const mat = savedMaterials.get(obj.uuid);
      if (mat) {
        (obj as THREE.Mesh).material = mat;
        savedMaterials.delete(obj.uuid);
      }
    };

    const renderFrame = (useSelectiveBloom: boolean) => {
      if (useSelectiveBloom && bloomComposer && finalComposer) {
        if (scene.background instanceof THREE.Color) {
          savedBgColor.copy(scene.background);
        }
        const prevFog = scene.fog;
        scene.background = null;
        scene.fog = null;
        scene.traverse(darkenNonBloomed);
        bloomComposer.render();
        scene.traverse(restoreMaterial);
        scene.background = savedBgColor;
        scene.fog = prevFog;
        finalComposer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    engineRef.current = {
      character,
      renderer,
      scene,
      camera,
      controls,
      renderFrame,
      isSoftwareGl,
      targetCamPos: null,
      targetLookAt: null,
    };

    // Expose convenient window.kalcek API bridge for console/automation testing
    const kalcekApi = {
      walkTo: (x: number, z: number) => character.walkTo(x, z),
      wave: () => character.triggerAction('wave'),
      dance: () => character.triggerAction('dance'),
      jump: () => character.triggerAction('jump'),
      feed: () => character.playReaction('eat'),
      bath: () => character.playReaction('bath'),
      celebrate: () => character.playReaction('levelUp'),
      exportGLB: () => character.exportGLB(),
    };
    (window as unknown as { kalcek?: typeof kalcekApi }).kalcek = kalcekApi;

    const onControlStart = () => {
      if (engineRef.current) {
        engineRef.current.targetCamPos = null;
        engineRef.current.targetLookAt = null;
      }
    };
    controls.addEventListener('start', onControlStart);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycast tap detection: petting Sproxi OR tapping floor to walk there!
    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;
    let downTime = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      const dur = performance.now() - downTime;
      if (dist > 10 || dur > 450) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(character.touchProxies, false);
      if (hits.length > 0) {
        const zone = character.getTouchZone(hits[0].object);
        if (zone) {
          propsRef.current.onTouchZone(zone);
          return;
        }
      }

      // Tap anywhere on the cozy rug to walk Sproxi there!
      if (!propsRef.current.studioMode && !propsRef.current.asleep && propsRef.current.stage !== 'egg') {
        const floorHits = raycaster.intersectObject(walkPlane, false);
        if (floorHits.length > 0) {
          const pt = floorHits[0].point;
          character.walkTo(pt.x, pt.z);
          walkRing.position.set(pt.x, 0.015, pt.z);
          walkRing.scale.setScalar(0.55);
          walkRing.visible = true;
          walkRingMat.opacity = 0.85;
          walkRingAge = 0;
        }
      }
    };

    // Keyboard locomotion (WASD / Arrow keys to walk, Space to jump)
    const keysDown = new Set<string>();
    const isTypingFocused = () => {
      const tag = document.activeElement?.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingFocused() || propsRef.current.studioMode || propsRef.current.asleep || propsRef.current.stage === 'egg') {
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'a' || k === 's' || k === 'd' || k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright') {
        keysDown.add(k);
      } else if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        character.triggerAction('jump');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.key.toLowerCase());
    };

    const onWindowBlur = () => {
      keysDown.clear();
      character.setMoveInput(0, 0);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      bloomComposer?.setSize(w, h);
      finalComposer?.setSize(w, h);
      bloomPass?.resolution.set(w, h);
    });
    resizeObserver.observe(container);

    // Continuous render loop with software-WebGL fence pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.elapsedTime;
      const {
        asleep: isAsleep,
        roomMood: moodProp,
        liteMode: isLite,
        studioBackdrop: backdropMode,
        turntable: isTurntable,
        studioMode: inStudioMode,
        stage: currStage,
      } = propsRef.current;

      const inCleanStudio = backdropMode !== 'room';
      roomGroup.visible = !inCleanStudio;
      studioGridGroup.visible = backdropMode === 'studio_grid';

      // Camera-relative keyboard movement (zero allocations!)
      if (!inStudioMode && !isAsleep && currStage !== 'egg' && keysDown.size > 0) {
        let forwardAmt = 0;
        let rightAmt = 0;
        if (keysDown.has('w') || keysDown.has('arrowup')) forwardAmt += 1;
        if (keysDown.has('s') || keysDown.has('arrowdown')) forwardAmt -= 1;
        if (keysDown.has('d') || keysDown.has('arrowright')) rightAmt += 1;
        if (keysDown.has('a') || keysDown.has('arrowleft')) rightAmt -= 1;

        if (forwardAmt !== 0 || rightAmt !== 0) {
          camera.getWorldDirection(_camForward);
          _camForward.y = 0;
          if (_camForward.lengthSq() > 0.0001) _camForward.normalize();
          _camRight.crossVectors(_camForward, _upAxis).normalize();
          const dx = _camForward.x * forwardAmt + _camRight.x * rightAmt;
          const dz = _camForward.z * forwardAmt + _camRight.z * rightAmt;
          character.setMoveInput(dx, dz);
        } else {
          character.setMoveInput(0, 0);
        }
      } else {
        character.setMoveInput(0, 0);
      }

      // Animate golden tap-to-walk destination ripple
      if (walkRing.visible) {
        walkRingAge += dt;
        const p = Math.min(1, walkRingAge / 0.65);
        walkRing.scale.setScalar(0.55 + p * 1.45);
        walkRingMat.opacity = (1 - p) * 0.82;
        if (p >= 1) {
          walkRing.visible = false;
        }
      }

      const effectiveMood: RoomMood = isAsleep && !inCleanStudio ? 'night' : moodProp;
      const pal = MOOD_PALETTES[effectiveMood];
      const lerpAlpha = 1 - Math.exp(-3.6 * dt);

      // Smooth time-of-day OR clean 3D Studio lighting transitions (zero allocations)
      _currBg.lerp(inCleanStudio ? STUDIO_CREAM_BG : pal.bg, lerpAlpha);
      scene.background = _currBg;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_currBg);
        scene.fog.density = THREE.MathUtils.damp(scene.fog.density, inCleanStudio ? 0.015 : 0.055, 4, dt);
      }

      keyLight.color.lerp(inCleanStudio ? STUDIO_KEY_COLOR : pal.keyColor, lerpAlpha);
      keyLight.intensity = THREE.MathUtils.damp(
        keyLight.intensity,
        inCleanStudio ? 1.32 : pal.keyIntensity,
        3.6,
        dt,
      );

      hemiLight.color.lerp(inCleanStudio ? STUDIO_HEMI_SKY : pal.hemiSky, lerpAlpha);
      hemiLight.groundColor.lerp(inCleanStudio ? STUDIO_HEMI_GROUND : pal.hemiGround, lerpAlpha);
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        inCleanStudio ? 0.54 : pal.hemiIntensity,
        3.6,
        dt,
      );

      rimLight.color.lerp(inCleanStudio ? STUDIO_RIM_COLOR : pal.rimColor, lerpAlpha);
      rimLight.intensity = THREE.MathUtils.damp(
        rimLight.intensity,
        inCleanStudio ? 0.36 : pal.rimIntensity,
        3.6,
        dt,
      );

      warmBounceLight.intensity = THREE.MathUtils.damp(
        warmBounceLight.intensity,
        effectiveMood === 'night' && !inCleanStudio ? 0.14 : 0.34,
        3.6,
        dt,
      );

      skyPaneMat.color.lerp(pal.sky, lerpAlpha);
      wallMat.color.lerp(pal.wallColor, lerpAlpha);
      floorMat.color.lerp(pal.floorColor, lerpAlpha);
      moteMat.color.lerp(pal.moteColor, lerpAlpha);
      moteMat.opacity = THREE.MathUtils.damp(moteMat.opacity, inCleanStudio ? 0 : pal.moteOpacity, 3.6, dt);

      sunDiscMat.opacity = THREE.MathUtils.damp(sunDiscMat.opacity, pal.sunOpacity, 3.2, dt);
      sunDisc.visible = sunDiscMat.opacity > 0.02;

      moonMat.opacity = THREE.MathUtils.damp(moonMat.opacity, pal.moonOpacity, 3.2, dt);
      starMat.opacity = moonMat.opacity * (0.72 + Math.sin(elapsed * 2.4) * 0.25);
      nightSkyGroup.visible = moonMat.opacity > 0.02;

      // Smooth camera preset / reset damping OR subtle camera follow while Sproxi walks!
      if (engineRef.current?.targetCamPos) {
        const tgt = engineRef.current.targetCamPos;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, tgt.x, 6.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, tgt.y, 6.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, tgt.z, 6.5, dt);
        if (engineRef.current.targetLookAt) {
          const lt = engineRef.current.targetLookAt;
          controls.target.x = THREE.MathUtils.damp(controls.target.x, lt.x, 6.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, lt.y, 6.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, lt.z, 6.5, dt);
        }
        if (
          camera.position.distanceTo(tgt) < 0.025 &&
          (!engineRef.current.targetLookAt || controls.target.distanceTo(engineRef.current.targetLookAt) < 0.02)
        ) {
          engineRef.current.targetCamPos = null;
          engineRef.current.targetLookAt = null;
        }
      } else if (!inStudioMode) {
        const charPos = character.getWorldPosition();
        controls.target.x = THREE.MathUtils.damp(controls.target.x, charPos.x * 0.55, 3.2, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, charPos.z * 0.55, 3.2, dt);
      }

      // Smooth 360° Studio Turntable (only overrides facing yaw while inside 3D Studio!)
      if (isTurntable) {
        character.root.rotation.y += dt * 0.65;
      } else if (inStudioMode && Math.abs(character.root.rotation.y) > 0.002) {
        const norm = Math.atan2(Math.sin(character.root.rotation.y), Math.cos(character.root.rotation.y));
        character.root.rotation.y = THREE.MathUtils.damp(norm, 0, 7, dt);
      }

      // Gently orbit bokeh dust motes / fireflies (hidden in clean studio backdrop)
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.mesh.visible = !inCleanStudio && (!isLite || i % 2 === 0);
        const a = elapsed * m.speed + m.phase;
        m.mesh.position.set(
          Math.cos(a) * m.radius,
          m.yBase + Math.sin(elapsed * 1.15 + m.phase) * 0.16,
          Math.sin(a) * m.radius,
        );
      }

      const nightGlowBoost = !inCleanStudio && (effectiveMood === 'night' || effectiveMood === 'golden');
      character.update(dt, elapsed, isLite, nightGlowBoost, inStudioMode);
      controls.update();
      renderFrame(!isLite && !isSoftwareGl);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      if ((window as unknown as { kalcek?: unknown }).kalcek === kalcekApi) {
        delete (window as unknown as { kalcek?: unknown }).kalcek;
      }
      bloomComposer?.dispose();
      finalComposer?.dispose();
      character.dispose();
      envRT.dispose();
      for (const d of disposables) {
        d.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F5EFE6] p-8 text-center">
        <div className="max-w-sm rounded-3xl bg-[#FFFDF8] p-8 shadow-sm">
          <img
            src={babyMasterImg}
            alt="Sproxi"
            className="mx-auto h-32 w-32 rounded-2xl object-cover"
            referrerPolicy="no-referrer"
          />
          <p className="mt-4 font-display text-lg font-semibold text-[#3A2D24]">Sproxi 3D</p>
          <p className="mt-1 text-sm text-[#736255]">WebGL is unavailable on this device.</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-full w-full cursor-grab active:cursor-grabbing touch-none select-none"
      aria-label="Sproxi 3D interactive stage"
    />
  );
});
