import type { EmotionId, RoomId, StageId } from './types';

import roomSanctuaryDayImg from '../assets/images/room_sanctuary_day_1797936109100.jpg';
import roomKitchenV2Img from '../assets/images/room_kitchen_v2_1797937753164.jpg';
import roomBathV2Img from '../assets/images/room_bath_v2_1797937753011.jpg';
import roomGardenDayImg from '../assets/images/room_garden_day_1797937241494.jpg';
import roomBedroomV2Img from '../assets/images/room_bedroom_v2_1797937753827.jpg';
import eggHdImg from '../assets/images/sproxi_egg_hd_1797783291747.jpg';
import babyHdImg from '../assets/images/sproxi_baby_hd_1797783293489.jpg';
import babyTurnaroundImg from '../assets/images/sproxi_baby_turnaround_1797783298284.jpg';
import babyCryingImg from '../assets/images/sproxi_baby_crying_1797936113224.jpg';
import babySleepingImg from '../assets/images/sproxi_baby_sleeping_1797936113929.jpg';
import babyHungryImg from '../assets/images/sproxi_baby_hungry_1797936115785.jpg';
import babyGrumpyImg from '../assets/images/sproxi_baby_grumpy_1797936115952.jpg';
import babySickImg from '../assets/images/sproxi_baby_sick_1797936116940.jpg';
import childHdImg from '../assets/images/sproxi_child_hd_1797783300694.jpg';
import teenHdImg from '../assets/images/sproxi_teen_hd_1797783300332.jpg';
import adultHdImg from '../assets/images/sproxi_adult_hd_1797783298913.jpg';
import eggHdCut from '../assets/cutouts/sproxi_egg_hd.webp';
import babyHdCut from '../assets/cutouts/sproxi_baby_hd.webp';
import babyCryingCut from '../assets/cutouts/sproxi_baby_crying.webp';
import babySleepingCut from '../assets/cutouts/sproxi_baby_sleeping.webp';
import babyHungryCut from '../assets/cutouts/sproxi_baby_hungry.webp';
import babyGrumpyCut from '../assets/cutouts/sproxi_baby_grumpy.webp';
import babySickCut from '../assets/cutouts/sproxi_baby_sick.webp';
import childHdCut from '../assets/cutouts/sproxi_child_hd.webp';
import teenHdCut from '../assets/cutouts/sproxi_teen_hd.webp';
import adultHdCut from '../assets/cutouts/sproxi_adult_hd.webp';

export interface HdAssetItem {
  id: string;
  stage?: StageId;
  emotion?: EmotionId;
  roomId?: RoomId;
  src: string;
  filename: string;
  titleSl: string;
  titleEn: string;
  subtitleSl: string;
  subtitleEn: string;
  aspect: 'square' | 'wide';
}

/** Vnaprej pripravljeni izrezi likov: čisti robovi (jajce brez luknje) in brez računanja ob zagonu. */
export const PREMADE_CUTOUTS: Record<string, string> = {
  [eggHdImg]: eggHdCut,
  [babyHdImg]: babyHdCut,
  [babyCryingImg]: babyCryingCut,
  [babySleepingImg]: babySleepingCut,
  [babyHungryImg]: babyHungryCut,
  [babyGrumpyImg]: babyGrumpyCut,
  [babySickImg]: babySickCut,
  [childHdImg]: childHdCut,
  [teenHdImg]: teenHdCut,
  [adultHdImg]: adultHdCut,
};

export const HD_ROOM_BG = roomSanctuaryDayImg;

export const HD_ROOMS: Record<RoomId, string> = {
  cottage: roomSanctuaryDayImg,
  kitchen: roomKitchenV2Img,
  bath: roomBathV2Img,
  garden: roomGardenDayImg,
  bedroom: roomBedroomV2Img,
};

export const ROOM_ORDER: RoomId[] = ['cottage', 'kitchen', 'bath', 'garden', 'bedroom'];

export const HD_STAGE_IMAGES: Record<StageId, string> = {
  egg: eggHdImg,
  baby: babyHdImg,
  child: childHdImg,
  teen: teenHdImg,
  adult: adultHdImg,
};

export const HD_BABY_EMOTION_IMAGES: Record<EmotionId, string> = {
  ecstatic: babyHdImg,
  happy: babyHdImg,
  proud: babyHdImg,
  curious: babyHdImg,
  cozy: babyHdImg,
  hungry: babyHungryImg,
  sleepy: babySleepingImg,
  sleeping: babySleepingImg,
  sad: babyCryingImg,
  crying: babyCryingImg,
  grumpy: babyGrumpyImg,
  sick: babySickImg,
};

export const PRELOAD_BABY_EMOTION_SRCS: string[] = [
  babyHdImg,
  babyCryingImg,
  babySleepingImg,
  babyHungryImg,
  babyGrumpyImg,
  babySickImg,
];

export function getHdCharacterImage(stage: StageId, emotion: EmotionId): string {
  if (stage === 'baby') {
    return HD_BABY_EMOTION_IMAGES[emotion] ?? babyHdImg;
  }
  return HD_STAGE_IMAGES[stage];
}

export const HD_GALLERY_ITEMS: HdAssetItem[] = [
  {
    id: 'room_sanctuary',
    roomId: 'cottage',
    src: roomSanctuaryDayImg,
    filename: 'sproxi-room-cottage-hd.jpg',
    titleSl: 'Prostor 1 · Dnevna sobica',
    titleEn: 'Space 1 · Cozy Living Room',
    subtitleSl: 'Sončna lesena sobica z okroglo preprogo in ločnim oknom',
    subtitleEn: 'Sunlit oak living room with woven rug & arched window',
    aspect: 'wide',
  },
  {
    id: 'room_kitchen',
    roomId: 'kitchen',
    src: roomKitchenV2Img,
    filename: 'sproxi-room-kitchen-hd.jpg',
    titleSl: 'Prostor 2 · Podeželska kuhinja',
    titleEn: 'Space 2 · Alpine Bakery Kitchen',
    subtitleSl: 'Krušna peč, terakota tla, bakrene posode in svež kruh z jagodami',
    subtitleEn: 'Wood-fired hearth, terracotta tiles, copper pans & fresh sourdough',
    aspect: 'wide',
  },
  {
    id: 'room_bath',
    roomId: 'bath',
    src: roomBathV2Img,
    filename: 'sproxi-room-bath-hd.jpg',
    titleSl: 'Prostor 3 · Botanični spa',
    titleEn: 'Space 3 · Botanical Conservatory Spa',
    subtitleSl: 'Stekleni zimski vrt, topli termalni bazenček s kamilicami in svečkami',
    subtitleEn: 'Glass conservatory, steaming stone onsen tub with chamomile & candles',
    aspect: 'wide',
  },
  {
    id: 'room_garden',
    roomId: 'garden',
    src: roomGardenDayImg,
    filename: 'sproxi-room-garden-hd.jpg',
    titleSl: 'Prostor 4 · Sončni vrt',
    titleEn: 'Space 4 · Sunlit Meadow Garden',
    subtitleSl: 'Cvetoči vrt z mahovnatimi kamni in sončnimi žarki skozi vrbo',
    subtitleEn: 'Blooming cottage garden with mossy stone clearing & sunbeams',
    aspect: 'wide',
  },
  {
    id: 'room_bedroom',
    roomId: 'bedroom',
    src: roomBedroomV2Img,
    filename: 'sproxi-room-bedroom-hd.jpg',
    titleSl: 'Prostor 5 · Podstrešna spalnica',
    titleEn: 'Space 5 · Attic Loft Bedroom',
    subtitleSl: 'Okroglo podstrešno okno, postelja z baldahinom in pravljične lučke',
    subtitleEn: 'Circular porthole window, canopy floor-nest bed & glowing bookshelves',
    aspect: 'wide',
  },
  {
    id: 'baby_front',
    stage: 'baby',
    emotion: 'happy',
    src: babyHdImg,
    filename: 'sproxi-01-baby-happy-hd.jpg',
    titleSl: 'Dojenček · Vesel (Glavni)',
    titleEn: 'Baby · Happy (Master)',
    subtitleSl: 'Glavni HD Pixar render v topli dnevni svetlobi',
    subtitleEn: 'Master HD Pixar render in warm sunlit studio light',
    aspect: 'square',
  },
  {
    id: 'baby_crying',
    stage: 'baby',
    emotion: 'crying',
    src: babyCryingImg,
    filename: 'sproxi-01-baby-crying-hd.jpg',
    titleSl: 'Dojenček · Žalosten / Joka',
    titleEn: 'Baby · Sad / Crying',
    subtitleSl: 'Solzice v očkah in sklonjen kalček, ki prosi za objem',
    subtitleEn: 'Glistening tears and drooping sprout asking for comfort',
    aspect: 'square',
  },
  {
    id: 'baby_sleeping',
    stage: 'baby',
    emotion: 'sleeping',
    src: babySleepingImg,
    filename: 'sproxi-01-baby-sleeping-hd.jpg',
    titleSl: 'Dojenček · Zaspan / Spi',
    titleEn: 'Baby · Sleepy / Sleeping',
    subtitleSl: 'Mirno zaprte očke in spokojen nočni počitek',
    subtitleEn: 'Peaceful closed eyes resting soundly at night',
    aspect: 'square',
  },
  {
    id: 'baby_hungry',
    stage: 'baby',
    emotion: 'hungry',
    src: babyHungryImg,
    filename: 'sproxi-01-baby-hungry-hd.jpg',
    titleSl: 'Dojenček · Lačen',
    titleEn: 'Baby · Hungry',
    subtitleSl: 'Proseče očke in ročice na trebuščku',
    subtitleEn: 'Hopeful wide eyes with paws resting on tummy',
    aspect: 'square',
  },
  {
    id: 'baby_grumpy',
    stage: 'baby',
    emotion: 'grumpy',
    src: babyGrumpyImg,
    filename: 'sproxi-01-baby-grumpy-hd.jpg',
    titleSl: 'Dojenček · Godrnjav',
    titleEn: 'Baby · Grumpy',
    subtitleSl: 'Napihnjena lička in prekrižane ročice',
    subtitleEn: 'Puffed rosy cheeks and crossed little arms',
    aspect: 'square',
  },
  {
    id: 'baby_sick',
    stage: 'baby',
    emotion: 'sick',
    src: babySickImg,
    filename: 'sproxi-01-baby-sick-hd.jpg',
    titleSl: 'Dojenček · Prehlajen',
    titleEn: 'Baby · Sick / Cold',
    subtitleSl: 'Zardela lička, utrujen pogled in ovenel kalček',
    subtitleEn: 'Flushed cheeks, droopy eyes, and wilted sprout',
    aspect: 'square',
  },
  {
    id: 'baby_turnaround',
    stage: 'baby',
    src: babyTurnaroundImg,
    filename: 'sproxi-01-baby-turnaround-360-hd.jpg',
    titleSl: 'Dojenček · 360° Pogledi (Tripo / Meshy)',
    titleEn: 'Baby · 360° Turnaround (Tripo / Meshy)',
    subtitleSl: 'Spredaj, 3/4, stran in zadaj z repkom — pripravljeno za 3D pretvorbo',
    subtitleEn: 'Front, 3/4, side & back with tail — ready for image-to-3D',
    aspect: 'wide',
  },
  {
    id: 'egg_front',
    stage: 'egg',
    src: eggHdImg,
    filename: 'sproxi-00-egg-hd.jpg',
    titleSl: 'Jajčece (LVL 0)',
    titleEn: 'Egg (LVL 0)',
    subtitleSl: 'Kremno pikčasto jajčece z žarečim srcem na blazinici',
    subtitleEn: 'Speckled cream egg with glowing golden heart on cushion',
    aspect: 'square',
  },
  {
    id: 'child_front',
    stage: 'child',
    src: childHdImg,
    filename: 'sproxi-02-child-hd.jpg',
    titleSl: 'Otrok (LVL 6–15)',
    titleEn: 'Child (LVL 6–15)',
    subtitleSl: 'Mehke metine hlačke z všitim zelenim listkom',
    subtitleEn: 'Soft mint knit shorts with stitched green leaf emblem',
    aspect: 'square',
  },
  {
    id: 'teen_front',
    stage: 'teen',
    src: teenHdImg,
    filename: 'sproxi-03-teen-hd.jpg',
    titleSl: 'Najstnik (LVL 16–30)',
    titleEn: 'Teen (LVL 16–30)',
    subtitleSl: 'Žajbljeva pletena kapuca z izrezom za srce in superge',
    subtitleEn: 'Sage knit hoodie with heart cutout & cream-mint sneakers',
    aspect: 'square',
  },
  {
    id: 'adult_front',
    stage: 'adult',
    src: adultHdImg,
    filename: 'sproxi-04-adult-hd.jpg',
    titleSl: 'Odrasel (LVL 31–50)',
    titleEn: 'Adult (LVL 31–50)',
    subtitleSl: 'Jakna z zadrgo, terakota pleteni šal, nahrbtnik in gojzarji',
    subtitleEn: 'Adventure jacket, terracotta knit scarf, backpack & boots',
    aspect: 'square',
  },
];
