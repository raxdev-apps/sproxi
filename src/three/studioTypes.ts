export type StudioBackdropMode = 'room' | 'studio_cream' | 'studio_grid';
export type CameraPreset = 'front' | 'threeQuarter' | 'side' | 'back' | 'face';
export type MouthStyle = 'open_smile' | 'gentle_smile';
export type CharacterAction = 'jump' | 'wave' | 'dance' | 'stroll';

export interface CharacterDesignConfig {
  // Proportions
  headScaleX: number;
  headScaleY: number;
  headScaleZ: number;
  headY: number;
  eyeSize: number;
  eyeSpacing: number;
  eyeY: number;
  cheekBlush: number;
  mouthStyle: MouthStyle;
  sproutScale: number;
  leafSpread: number;
  stemHeight: number;
  heartScale: number;
  heartGlow: number;
  armSpread: number;
  armLength: number;
  shellHeight: number;
  // Colors, contrast & PBR materials
  skinTop: string;
  skinMid: string;
  skinShadow: string;
  skinRoughness: number;
  envIntensity: number;
  contrastExposure: number;
  leafColor: string;
  shellColor: string;
  heartColor: string;
  eyeColor: string;
}

export interface CharacterPreset {
  id: string;
  nameSl: string;
  nameEn: string;
  descSl: string;
  descEn: string;
  swatch: [string, string, string];
  config: CharacterDesignConfig;
}

/**
 * Pixar-warm 1:1 calibration matching the beloved HD Sproxi render & 360° turnaround:
 * soft chubby lower cheeks, lower soulful espresso eyes, cute open happy smile,
 * creamy-peach SSS skin warmth, juicy veined spring-green sprout, cracked mint shell,
 * and radiant honey-cream heart.
 */
export const DEFAULT_DESIGN_CONFIG: CharacterDesignConfig = {
  headScaleX: 1.05,
  headScaleY: 0.99,
  headScaleZ: 0.98,
  headY: 1.28,
  eyeSize: 1.06,
  eyeSpacing: 0.228,
  eyeY: -0.095,
  cheekBlush: 0.74,
  mouthStyle: 'open_smile',
  sproutScale: 1.04,
  leafSpread: 1.02,
  stemHeight: 1.0,
  heartScale: 1.04,
  heartGlow: 0.45,
  armSpread: 0.56,
  armLength: 1.0,
  shellHeight: 1.0,
  skinTop: '#F9DAC0',
  skinMid: '#EEBA95',
  skinShadow: '#D58F6C',
  skinRoughness: 0.62,
  envIntensity: 0.22,
  contrastExposure: 0.94,
  leafColor: '#72B834',
  shellColor: '#A6CCC8',
  heartColor: '#FFC444',
  eyeColor: '#261108',
};

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: 'warm_pixar',
    nameSl: '1. Pixar Kalček (Izvirni)',
    nameEn: '1. Pixar Warm Original',
    descSl: 'Topel, mehak breskov ton, velike tople oči in prisrčen nasmeh iz HD slike',
    descEn: 'Warm velvety peach SSS glow, soulful baby eyes, and cozy smile from your render',
    swatch: ['#EEBA95', '#72B834', '#A6CCC8'],
    config: { ...DEFAULT_DESIGN_CONFIG },
  },
  {
    id: 'vivid_contrast',
    nameSl: '2. Živi Kontrast',
    nameEn: '2. Vivid Contrast',
    descSl: 'Enaka prisrčna oblika, vendar globlji, močnejši in bolj nasičeni toni',
    descEn: 'Same adorable silhouette with deeper, punchier color contrast',
    swatch: ['#E2A276', '#569E1F', '#78B0AB'],
    config: {
      ...DEFAULT_DESIGN_CONFIG,
      cheekBlush: 0.82,
      skinTop: '#F3C098',
      skinMid: '#E2A276',
      skinShadow: '#BC714B',
      skinRoughness: 0.6,
      envIntensity: 0.18,
      contrastExposure: 0.89,
      leafColor: '#569E1F',
      shellColor: '#78B0AB',
      heartColor: '#F8AE22',
    },
  },
  {
    id: 'vinyl_collectible',
    nameSl: '3. Vinil Figura',
    nameEn: '3. Designer Vinyl',
    descSl: 'Svilnat sijaj zbirateljske igrače, večje oči in nežen zaprt nasmeh',
    descEn: 'Satin collectible toy sheen, bigger eyes, gentle closed smile',
    swatch: ['#F0C09B', '#6CB42E', '#90C4C2'],
    config: {
      ...DEFAULT_DESIGN_CONFIG,
      headScaleX: 1.09,
      headScaleY: 0.96,
      eyeSize: 1.12,
      eyeSpacing: 0.236,
      cheekBlush: 0.76,
      mouthStyle: 'gentle_smile',
      sproutScale: 0.98,
      skinTop: '#FADCC2',
      skinMid: '#F0C09B',
      skinShadow: '#D18C68',
      skinRoughness: 0.42,
      envIntensity: 0.28,
      contrastExposure: 0.94,
      leafColor: '#6CB42E',
      shellColor: '#90C4C2',
      heartColor: '#FFC84C',
    },
  },
  {
    id: 'peach_blossom',
    nameSl: '4. Breskov Cvet',
    nameEn: '4. Peach Blossom',
    descSl: 'Še toplejša rožnato-breskova lička, spomladanski kalček in zlato srce',
    descEn: 'Extra rosy warm peach blush, spring-lime sprout, glowing heart',
    swatch: ['#F0AE94', '#74BE32', '#92C5CC'],
    config: {
      ...DEFAULT_DESIGN_CONFIG,
      headScaleX: 1.07,
      eyeSize: 1.09,
      cheekBlush: 0.9,
      sproutScale: 1.08,
      armSpread: 0.62,
      skinTop: '#FAD6C0',
      skinMid: '#F0AE94',
      skinShadow: '#CE8068',
      skinRoughness: 0.58,
      envIntensity: 0.22,
      contrastExposure: 0.93,
      leafColor: '#74BE32',
      shellColor: '#92C5CC',
      heartColor: '#FFAC4E',
    },
  },
  {
    id: 'golden_sunbeam',
    nameSl: '5. Zlati Sonček',
    nameEn: '5. Golden Sunbeam',
    descSl: 'Sončna marelična toplota, bujen gozdni kalček in žareče srce',
    descEn: 'Sun-kissed apricot warmth, lush sprout, radiant honey heart',
    swatch: ['#EDAE78', '#58A628', '#74B8B6'],
    config: {
      ...DEFAULT_DESIGN_CONFIG,
      eyeSize: 1.06,
      cheekBlush: 0.76,
      sproutScale: 1.12,
      leafSpread: 0.98,
      heartScale: 1.12,
      heartGlow: 0.56,
      armSpread: 0.64,
      skinTop: '#FBD2A6',
      skinMid: '#EDAE78',
      skinShadow: '#C9804C',
      skinRoughness: 0.6,
      envIntensity: 0.22,
      contrastExposure: 0.93,
      leafColor: '#58A628',
      shellColor: '#74B8B6',
      heartColor: '#FFC832',
    },
  },
];

const DESIGN_STORAGE_KEY = 'sproxi_studio_design_v4';

export function loadDesignConfig(): CharacterDesignConfig {
  try {
    const raw = localStorage.getItem(DESIGN_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DESIGN_CONFIG };
    const parsed = JSON.parse(raw) as Partial<CharacterDesignConfig>;
    return { ...DEFAULT_DESIGN_CONFIG, ...parsed };
  } catch {
    return { ...DEFAULT_DESIGN_CONFIG };
  }
}

export function saveDesignConfig(cfg: CharacterDesignConfig): void {
  try {
    localStorage.setItem(DESIGN_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}
