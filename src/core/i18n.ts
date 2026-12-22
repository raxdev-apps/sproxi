import type { BadgeId, ContinentId, DailyRitualId, EmotionId, FoodId, Language, MiniGameId, RoomId, StageId } from './types';

export interface Translations {
  appName: string;
  tagline: string;
  defaultPetName: string;
  levelShort: string;
  xpLabel: string;
  coinsLabel: string;
  streakDays: (n: number) => string;
  dewShields: (n: number) => string;
  stats: {
    hunger: string;
    joy: string;
    energy: string;
    hygiene: string;
  };
  dock: {
    feed: string;
    play: string;
    focus: string;
    habits: string;
    care: string;
    more: string;
  };
  stages: Record<StageId, string>;
  emotions: Record<EmotionId, string>;
  foods: Record<FoodId, { name: string; desc: string }>;
  cosmetics: Record<string, { name: string; desc: string }>;
  cosmeticSlots: {
    heartColor: string;
    hat: string;
    glasses: string;
    neck: string;
    room: string;
  };
  rooms: Record<RoomId, string> & {
    title: string;
    autoLabel: string;
    autoDesc: string;
  };
  rituals: {
    title: string;
    subtitle: string;
    claimReward: (coins: number) => string;
    claimedToast: (coins: number, xp: number) => string;
    done: string;
    items: Record<DailyRitualId, { title: string; target: string }>;
  };
  journal: {
    title: string;
    subtitle: string;
    tabStory: string;
    tabBadges: string;
    passportTitle: string;
    passportCount: (n: number, total: number) => string;
    emptyMemories: string;
    badgeClaimedToast: (coins: number, xp: number) => string;
    badges: Record<BadgeId, { title: string; desc: string }>;
  };
  onboarding: {
    title: string;
    subtitle: string;
    nameLabel: string;
    modeLabel: string;
    modes: {
      balanced: { title: string; desc: string; tag: string };
      cozy: { title: string; desc: string };
      challenge: { title: string; desc: string };
    };
    startBtn: string;
    hatchHint: string;
  };
  actions: {
    feed: string;
    bath: string;
    sleep: string;
    wake: string;
    petHint: string;
    equip: string;
    equipped: string;
    unequip: string;
    buy: string;
    close: string;
    save: string;
    cancel: string;
    claim: string;
    claimed: string;
    copy: string;
    copied: string;
    download: string;
    exportSave: string;
    importSave: string;
    resetSave: string;
  };
  focus: {
    title: string;
    subtitle: string;
    startBtn: string;
    finishEarly: string;
    running: string;
    completedToast: (coins: number, xp: number) => string;
    lockSafeNote: string;
    presets: { mins: number; label: string }[];
  };
  ambient: {
    title: string;
    subtitle: string;
    sfxToggle: string;
    items: {
      off: string;
      rain: string;
      hearth: string;
      meadow: string;
      chimes: string;
    };
  };
  habits: {
    title: string;
    subtitle: string;
    addPlaceholder: string;
    addBtn: string;
    completedToday: (done: number, total: number) => string;
    shieldInfo: string;
    bedtimeTitle: string;
    bedtimeDesc: string;
  };
  mood: {
    title: string;
    privacyNote: string;
    prompt: string;
    levels: string[];
    notePlaceholder: string;
    logBtn: string;
    loggedToday: string;
    calendarTitle: string;
    supportTitle: string;
    supportBody: string;
    supportLine: string;
  };
  games: {
    title: string;
    subtitle: string;
    energyNeed: (n: number) => string;
    tooTired: string;
    tooSick: string;
    asleepBlock: string;
    playBtn: string;
    bestScore: string;
    timeLeft: string;
    score: string;
    rewardSummary: (coins: number, xp: number) => string;
    playAgain: string;
    items: Record<MiniGameId, { name: string; desc: string; controls: string }>;
  };
  care: {
    title: string;
    bathTitle: string;
    bathDesc: string;
    bathBtn: string;
    sleepTitle: string;
    sleepDesc: string;
    shopTitle: string;
    chestTitle: string;
    chestDesc: string;
    chestPick: string;
    chestWon: (coins: number) => string;
  };
  lineage: {
    title: string;
    subtitle: string;
    seedsAvailable: string;
    firstSeedHint: string;
    createSeedBtn: string;
    plantSeedTitle: string;
    plantPlaceholder: string;
    plantBtn: string;
    mapTitle: string;
    continentsCount: (n: number) => string;
    treesTitle: string;
    treesDesc: (planted: number, nextGoal: number) => string;
    continents: Record<ContinentId, string>;
  };
  photo: {
    title: string;
    subtitle: string;
    snapBtn: string;
    downloadBtn: string;
    weeklyTitle: string;
    weeklySummary: (hours: string, habits: number, streak: number) => string;
  };
  hibernation: {
    title: string;
    desc: string;
    steps: {
      remedy: string;
      warmMeal: string;
      bath: string;
      hug: string;
    };
  };
  settings: {
    title: string;
    petName: string;
    mode: string;
    liteMode: string;
    liteModeDesc: string;
    sound: string;
    dataTitle: string;
    devTitle: string;
    devNote: string;
    devButtons: {
      addLevel: string;
      nextStage: string;
      triggerCold: string;
      addCoins: string;
      sim2h: string;
      sim24h: string;
      clearEmotion: string;
    };
  };
  pwa: {
    installBtn: string;
    iosBtn: string;
    iosTitle: string;
    iosBody: string;
    offlineBanner: string;
  };
  egg: {
    tapToHatch: string;
    hatchingProgress: (xp: number, req: number) => string;
  };
  evolution: {
    title: string;
    subtitle: (name: string, stage: string) => string;
    continueBtn: string;
  };
  toasts: {
    notEnoughCoins: string;
    tummyAche: string;
    dewdropGrumpy: string;
    remedyGiven: string;
    coldCured: string;
    exported: string;
    imported: string;
    importError: string;
    seedCreated: string;
    seedPlanted: string;
    seedInvalid: string;
    hibernationWake: string;
  };
}

const sl: Translations = {
  appName: 'Sproxi',
  tagline: 'Vzgoji malega 3D kalčka, ki raste skupaj s tabo.',
  defaultPetName: 'Kalček',
  levelShort: 'St.',
  xpLabel: 'XP',
  coinsLabel: 'Kovanci',
  streakDays: (n) => `${n} d niz`,
  dewShields: (n) => `${n} rosni ščit`,
  stats: {
    hunger: 'Sitost',
    joy: 'Veselje',
    energy: 'Energija',
    hygiene: 'Čistoča',
  },
  dock: {
    feed: 'Hrana',
    play: 'Igre',
    focus: 'Fokus',
    habits: 'Navade',
    care: 'Nega',
    more: 'Več',
  },
  stages: {
    egg: 'Jajce',
    baby: 'Dojenček',
    child: 'Otrok',
    teen: 'Najstnik',
    adult: 'Odrasel',
  },
  emotions: {
    ecstatic: 'Navdušen',
    happy: 'Vesel',
    proud: 'Ponosen',
    curious: 'Radoveden',
    cozy: 'Udoben',
    hungry: 'Lačen',
    sleepy: 'Zaspan',
    sleeping: 'Spi',
    sad: 'Žalosten',
    crying: 'Joka',
    grumpy: 'Godrnjav',
    sick: 'Prehlajen',
  },
  foods: {
    dewdrop: { name: 'Kapljica rose', desc: '+8 sitost · 3x zapored povzroči godrnjavost' },
    wild_berry: { name: 'Gozdna jagoda', desc: '+15 sitost, +5 veselje' },
    honey_cookie: { name: 'Medeni piškot', desc: '+20 sitost, +15 veselje · 3x zapored = trebušček' },
    warm_soup: { name: 'Topla juha', desc: '+35 sitost, +5 energije' },
    fruit_bowl: { name: 'Sadna skleda', desc: '+30 sitost, +10 veselje' },
    warm_cocoa: { name: 'Topli kakav', desc: '+15 sitost, +20 energije' },
    golden_nectar: { name: 'Zlati nektar', desc: '+45 sitost, +20 veselje, +20 energije' },
    herbal_remedy: { name: 'Zeliščni napoj', desc: 'Pozdravi prehlad ob vsaj 1 h spanja' },
  },
  cosmetics: {
    heart_gold: { name: 'Zlato srce', desc: 'Izvorna topla zlata svetloba' },
    heart_rose: { name: 'Rožnati kremen', desc: 'Nežen pastelno rožnat sijaj srca' },
    heart_mint: { name: 'Metin žad', desc: 'Svež metin sijaj srca' },
    heart_sky: { name: 'Nebesni opal', desc: 'Mirna nebesno modra svetloba' },
    heart_lavender: { name: 'Sivka', desc: 'Večerna vijolična iskrica' },
    hat_beret: { name: 'Terakota baretka', desc: 'Umetniška kapa s stebelcem' },
    hat_sunhat: { name: 'Slamnik', desc: 'Poletni klobuk s trakom žajblja' },
    hat_crown: { name: 'Listna krona', desc: 'Krona iz mladih listov in zlatih popkov' },
    glasses_round: { name: 'Okrogla očala', desc: 'Študijska očala za fokus seje' },
    glasses_sun: { name: 'Sončna očala', desc: 'Kul zaščita pred močnim soncem' },
    neck_bowtie: { name: 'Metuljček', desc: 'Urejen terakota metuljček' },
    neck_scarf: { name: 'Pleten šal', desc: 'Topel jesenski šal za hladne dni' },
    neck_bell: { name: 'Metin zvonček', desc: 'Nežen trakec z zlatim zvončkom' },
    room_lights: { name: 'Pravljične lučke', desc: 'Topla girlanda lučk nad oknom · tapni za utrip' },
    room_plant: { name: 'Lončnica monstera', desc: 'Buina zelena rastlina ob preprogi · tapni za šelest' },
    room_cushion: { name: 'Mahova blazina', desc: 'Mehka žametna blazina za najudobnejši kotiček' },
    room_lantern: { name: 'Papirnata svetilka', desc: 'Topla talna lučka ob oknu · tapni za sijaj' },
    room_mobile: { name: 'Zvezdni vrtiljak', desc: 'Nežen lesen vrtiljak z listi in zlatimi zvezdicami' },
  },
  cosmeticSlots: {
    heartColor: 'Srce',
    hat: 'Kape',
    glasses: 'Očala',
    neck: 'Dodatki',
    room: 'Soba',
  },
  rooms: {
    title: 'Prostori doma',
    cottage: 'Sobica',
    kitchen: 'Kuhinja',
    bath: 'Kopalnica',
    garden: 'Vrt',
    bedroom: 'Spalnica',
    autoLabel: 'Pametno prehajanje',
    autoDesc: 'Kalček sam preide v kuhinjo ob hrani, v kopalnico ob kopeli, na vrt ob igri in v spalnico za spanje.',
  },
  rituals: {
    title: 'Dnevni obredi',
    subtitle: '3 majhni dnevni cilji za dodatne kovance in XP.',
    claimReward: (coins) => `Prevzemi +${coins}`,
    claimedToast: (coins, xp) => `Dnevni obred opravljen! +${coins} kovancev, +${xp} XP`,
    done: 'Prevzeto',
    items: {
      feed: { title: 'Nahrani Kalčka', target: '1× obrok' },
      pet: { title: 'Nežno božanje', target: '3× pobožaj ali počohaj' },
      activity: { title: 'Skupna aktivnost', target: 'Kopel, navada, fokus ali mini-igra' },
    },
  },
  journal: {
    title: 'Kalčkov dnevnik in dosežki',
    subtitle: 'Skupni spomini, raziskani prostori doma in posebni mejniki.',
    tabStory: 'Spomini',
    tabBadges: 'Dosežki',
    passportTitle: 'Potni list prostorov',
    passportCount: (n, total) => `Obiskanih ${n} / ${total} prostorov`,
    emptyMemories: 'Nahrani, pobožaj ali okopaj Kalčka in tukaj bo zapisal svoje prve spomine!',
    badgeClaimedToast: (coins, xp) => `Dosežek odklenjen! +${coins} kovancev, +${xp} XP`,
    badges: {
      first_steps: { title: 'Prvi koraki', desc: 'Dosezi 2. stopnjo s Kalčkom' },
      home_explorer: { title: 'Raziskovalec doma', desc: 'Obišči vseh 5 prostorov hiške in vrta' },
      pet_master: { title: 'Mojster čohanja', desc: 'Pobožaj ali počohaj Kalčka 10×' },
      gourmet: { title: 'Mali gurman', desc: 'Pripravi in postrezi 5 obrokov' },
      deep_focus: { title: 'Mirni fokus', desc: 'Zberi 15 minut skupnega fokusa' },
      playful_spirit: { title: 'Igrivi duh', desc: 'Odigraj 3 mini-igre na vrtu' },
      cozy_decorator: { title: 'Notranji oblikovalec', desc: 'Kupi 3 dodatke ali opremo za sobico' },
      loyal_streak: { title: 'Zvesti prijatelj', desc: 'Ohrani 3-dnevni niz druženja' },
    },
  },
  onboarding: {
    title: 'Spoznaj svojega Kalčka',
    subtitle: '3D ljubljenček, ki raste vsakič, ko poskrbiš zase: fokus, dnevne navade, spanje in razpoloženje.',
    nameLabel: 'Ime tvojega lika',
    modeLabel: 'Izberi ritem igre',
    modes: {
      balanced: {
        title: 'Uravnoteženo',
        desc: 'Naraven dnevni ritem brez pritiska. Nikoli ne umre.',
        tag: 'Priporočeno',
      },
      cozy: {
        title: 'Cozy (Mirno)',
        desc: '40 % počasnejši upad potreb za najbolj sproščeno skrb.',
      },
      challenge: {
        title: 'Izziv',
        desc: 'Po 48 h zanemarjanja pade v hibernacijo (okrevanje v 4 korakih).',
      },
    },
    startBtn: 'Začni z jajčkom',
    hatchHint: 'Dotakni se 3D jajčka ali opravi prvi korak, da se izvali!',
  },
  actions: {
    feed: 'Nahrani',
    bath: 'Kopel',
    sleep: 'Spanje',
    wake: 'Zbudi',
    petHint: 'Zavrti 3D lika ali ga pobožaj po glavi, srcu in trebuščku',
    equip: 'Obleci',
    equipped: 'Oblečeno',
    unequip: 'Snemi',
    buy: 'Kupi',
    close: 'Zapri',
    save: 'Shrani',
    cancel: 'Prekliči',
    claim: 'Odpri',
    claimed: 'Odprto danes',
    copy: 'Kopiraj',
    copied: 'Kopirano',
    download: 'Prenesi PNG',
    exportSave: 'Izvozi shranjeno igro',
    importSave: 'Uvozi datoteko',
    resetSave: 'Ponastavi igro',
  },
  focus: {
    title: 'Fokus soborec',
    subtitle: 'Kalček si nadene slušalke in dela s tabo. Časovnik teče po časovnem žigu.',
    startBtn: 'Začni fokus',
    finishEarly: 'Končaj zgodaj',
    running: 'Fokus v teku — brez kazni ob zaklenjenem zaslonu',
    completedToast: (coins, xp) => `Fokus opravljen! +${coins} kovancev, +${xp} XP`,
    lockSafeNote: 'Zaklenjen zaslon ni kazen. Ob koncu prejmeš kovance, XP in ponosnega Kalčka.',
    presets: [
      { mins: 1, label: '1 min (hitri test)' },
      { mins: 15, label: '15 min' },
      { mins: 25, label: '25 min' },
      { mins: 45, label: '45 min' },
    ],
  },
  ambient: {
    title: 'Zvoki okolja',
    subtitle: 'Nežna zvočna kulisa za mirno igro, fokus ali spanje',
    sfxToggle: 'Vsi zvoki',
    items: {
      off: 'Tišina',
      rain: 'Nežen dež',
      hearth: 'Kamin',
      meadow: 'Jutranji vrt',
      chimes: 'Zvončki',
    },
  },
  habits: {
    title: 'Dnevne navade',
    subtitle: 'Vsaka odkljukana navada napolni Kalčkovo energijo, XP in ohranja tvoj niz.',
    addPlaceholder: 'Dodaj lastno navado...',
    addBtn: 'Dodaj',
    completedToday: (done, total) => `Danes opravljeno: ${done} / ${total}`,
    shieldInfo: 'Vsak teden dobiš 1 rosni ščit, ki samodejno zaščiti tvoj niz ob zamujenem dnevu.',
    bedtimeTitle: 'Večerni ritem',
    bedtimeDesc: '15 min pred uro spanja Kalček zeha in si nadene spalno kapo.',
  },
  mood: {
    title: 'Ogledalo razpoloženja',
    privacyNote: 'Popolnoma zasebno — zapis ostane samo na tvoji napravi.',
    prompt: 'Kako se danes počutiš? (10 sekund zase)',
    levels: ['Težak dan', 'Utrujen', 'V redu', 'Dobro', 'Odlično'],
    notePlaceholder: 'Kratka misel za danes (neobvezno)...',
    logBtn: 'Zabeleži razpoloženje',
    loggedToday: 'Današnje razpoloženje je shranjeno.',
    calendarTitle: 'Zadnjih 14 dni',
    supportTitle: 'Nisi sam/a',
    supportBody:
      'Opazili smo nekaj zaporednih težkih dni. Sproxi ni terapija, a če potrebuješ pogovor, je pomoč vedno blizu.',
    supportLine: 'Zaupni telefon Samarijan (SLO): 116 123 (24/7, brezplačno) · TOM telefon: 116 111',
  },
  games: {
    title: 'Mini-igre (30 s)',
    subtitle: 'Vse 4 igre so odprte od 1. stopnje. Višje razvojne stopnje prinesejo večji množitelj nagrad.',
    energyNeed: (n) => `${n} energije`,
    tooTired: 'Pod 15 energije Kalček potrebuje počitek ali prigrizek.',
    tooSick: 'Ko je prehlajen, ne igra hitrih iger (Lov na kapljice, Skok med oblaki).',
    asleepBlock: 'Kalček trenutno spi. Zbudi ga, če želiš igrati.',
    playBtn: 'Igraj',
    bestScore: 'Rekord',
    timeLeft: 'Čas',
    score: 'Točke',
    rewardSummary: (coins, xp) => `Nagrada: +${coins} kovancev · +${xp} XP`,
    playAgain: 'Igraj znova',
    items: {
      dewdrop_catch: {
        name: 'Lov na kapljice',
        desc: 'Ujemaj sijoče kapljice rose in se izogni blatnim kapljam.',
        controls: 'Povleci s prstom ali uporabi tipki ← →',
      },
      cloud_hop: {
        name: 'Skok med oblaki',
        desc: 'Skači po mehkih oblakih in nabiraj sončne žarke.',
        controls: 'Tapni zaslon ali pritisni preslednico za skok',
      },
      heart_rhythm: {
        name: 'Srčni ritem',
        desc: 'Tapni ob pravem trenutku, ko zlati krog doseže srce.',
        controls: 'Tapni krog ali pritisni preslednico v ritmu',
      },
      smoothie_bar: {
        name: 'Smoothie bar',
        desc: 'Zmešaj točno tiste sestavine, ki si jih zaželi Kalček.',
        controls: 'Izberi 3 prave sestavine po receptu',
      },
    },
  },
  care: {
    title: 'Nega in trgovina',
    bathTitle: 'Mehurčkasta kopel',
    bathDesc: 'Osveži čistočo (+40) in prikliče sijoče milne mehurčke.',
    bathBtn: 'Okopaj Kalčka',
    sleepTitle: 'Počitek in spanje',
    sleepDesc: 'Med spanjem energija raste (+18/h) in zeliščni napoj pozdravi prehlad.',
    shopTitle: 'Kozmetična trgovina',
    chestTitle: 'Brezplačno dnevno darilo',
    chestDesc: 'Izberi eno izmed treh skrinjic — vedno brezplačno, brez plačljivih naključij.',
    chestPick: 'Izberi skrinjico',
    chestWon: (coins) => `Našel si +${coins} kovancev!`,
  },
  lineage: {
    title: 'Semena in rodovnik',
    subtitle: 'Vsak odrasel Kalček odda redko seme. Prvo seme prejmeš ob stopnji Otrok (Lvl 6).',
    seedsAvailable: 'Razpoložljiva semena',
    firstSeedHint: 'Dosezi stopnjo Otrok (Lvl 6) za prvo seme, nato eno na vsako novo stopnjo.',
    createSeedBtn: 'Ustvari darilno seme',
    plantSeedTitle: 'Posadi seme prijatelja',
    plantPlaceholder: 'Prilepi kodo semena (npr. SPROXI-EU-...)',
    plantBtn: 'Posadi seme',
    mapTitle: 'Zemljevid rodu po celinah',
    continentsCount: (n) => `Tvoj rod je na ${n} / 6 celinah`,
    treesTitle: 'Pravo drevo v svetu',
    treesDesc: (planted, nextGoal) =>
      `Posajenih dreves: ${planted}. Naslednje drevo se posadi pri ${nextGoal} potomcih v rodu.`,
    continents: {
      EU: 'Evropa',
      NA: 'Severna Amerika',
      SA: 'Južna Amerika',
      AF: 'Afrika',
      AS: 'Azija',
      OC: 'Oceanija',
    },
  },
  photo: {
    title: 'Foto kotiček in tedenski povzetek',
    subtitle: 'Ujemi 3D Polaroid kartico svojega Kalčka ali deli svoj tedenski napredek.',
    snapBtn: 'Posnemi Polaroid',
    downloadBtn: 'Prenesi sliko',
    weeklyTitle: 'Tedenski povzetek',
    weeklySummary: (hours, habits, streak) =>
      `Ta teden si bil ${hours} h v fokusu, odkljukal ${habits} navad in držiš ${streak}-dnevni niz.`,
  },
  hibernation: {
    title: 'Kalček je v hibernaciji',
    desc: 'V načinu Izziv se po daljšem zanemarjanju zavije v zimski spanec. Nikoli ne umre — prebudi ga v 4 nežnih korakih:',
    steps: {
      remedy: '1. Zeliščni napoj',
      warmMeal: '2. Topel obrok (juha ali kakav)',
      bath: '3. Topla kopel',
      hug: '4. Topel objem (dotakni se srca)',
    },
  },
  settings: {
    title: 'Nastavitve in orodja',
    petName: 'Ime lika',
    mode: 'Način igre',
    liteMode: 'Lite način (varčevanje z baterijo)',
    liteModeDesc: 'Nižja ločljivost in mirnejši delci za starejše telefone.',
    sound: 'Zvočni učinki (Web Audio)',
    dataTitle: 'Lokalno shranjevanje (IndexedDB)',
    devTitle: 'Razvijalski predal (Testiranje)',
    devNote: 'Hitro preizkusi vse stopnje, 12 čustev, bolezni in simulacijo časa.',
    devButtons: {
      addLevel: '+1 stopnja',
      nextStage: 'Naslednja faza',
      triggerCold: 'Sproži prehlad',
      addCoins: '+200 kovancev',
      sim2h: 'Simuliraj +2 h',
      sim24h: 'Simuliraj +24 h',
      clearEmotion: 'Samodejno čustvo',
    },
  },
  pwa: {
    installBtn: 'Namesti aplikacijo',
    iosBtn: 'Namesti na iPhone',
    iosTitle: 'Namestitev na iPhone / iPad',
    iosBody: '1. Tapni gumb Deli v Safariju. 2. Izberi »Dodaj na začetni zaslon«.',
    offlineBanner: 'Način brez povezave — tvoja igra je varno shranjena lokalno.',
  },
  egg: {
    tapToHatch: 'Nežno tapkaj jajčko, da se izvali',
    hatchingProgress: (xp, req) => `Toplina za izvalitev: ${xp} / ${req} XP`,
  },
  evolution: {
    title: 'Evolucijska ceremonija!',
    subtitle: (name, stage) => `${name} je zrasel v stopnjo ${stage}!`,
    continueBtn: 'Nadaljuj pot',
  },
  toasts: {
    notEnoughCoins: 'Premalo kovancev. Zaženi fokus ali odigraj mini-igro!',
    tummyAche: 'Preveč sladkarij! Kalčka boli trebušček (-15 energije).',
    dewdropGrumpy: 'Že tretja kapljica rose zapored... Kalček je malo godrnjav!',
    remedyGiven: 'Zeliščni napoj zaužit. Pošlji ga spat za 1 uro, da ozdravi!',
    coldCured: 'Prehlad je popolnoma ozdravljen!',
    exported: 'Shranjena igra je izvožena (JSON).',
    imported: 'Shranjena igra uspešno uvožena!',
    importError: 'Neveljavna datoteka shranjene igre.',
    seedCreated: 'Novo darilno seme je pripravljeno za deljenje!',
    seedPlanted: 'Seme prijatelja je vzklilo v tvojem rodovniku!',
    seedInvalid: 'Vnesi veljavno kodo semena (npr. SPROXI-EU-...).',
    hibernationWake: 'Kalček se je prebudil iz hibernacije in te veselo objema!',
  },
};

const en: Translations = {
  appName: 'Sproxi',
  tagline: 'Raise a tiny 3D sprout that grows when you do.',
  defaultPetName: 'Sproxi',
  levelShort: 'Lvl',
  xpLabel: 'XP',
  coinsLabel: 'Coins',
  streakDays: (n) => `${n}d streak`,
  dewShields: (n) => `${n} dew shield`,
  stats: {
    hunger: 'Fullness',
    joy: 'Joy',
    energy: 'Energy',
    hygiene: 'Hygiene',
  },
  dock: {
    feed: 'Feed',
    play: 'Play',
    focus: 'Focus',
    habits: 'Habits',
    care: 'Care',
    more: 'More',
  },
  stages: {
    egg: 'Egg',
    baby: 'Baby',
    child: 'Child',
    teen: 'Teen',
    adult: 'Adult',
  },
  emotions: {
    ecstatic: 'Ecstatic',
    happy: 'Happy',
    proud: 'Proud',
    curious: 'Curious',
    cozy: 'Cozy',
    hungry: 'Hungry',
    sleepy: 'Sleepy',
    sleeping: 'Sleeping',
    sad: 'Sad',
    crying: 'Crying',
    grumpy: 'Grumpy',
    sick: 'Sick',
  },
  foods: {
    dewdrop: { name: 'Dewdrop', desc: '+8 fullness · 3 in a row makes Sproxi grumpy' },
    wild_berry: { name: 'Wild Berry', desc: '+15 fullness, +5 joy' },
    honey_cookie: { name: 'Honey Cookie', desc: '+20 fullness, +15 joy · 3 in a row = tummy ache' },
    warm_soup: { name: 'Warm Soup', desc: '+35 fullness, +5 energy' },
    fruit_bowl: { name: 'Fruit Bowl', desc: '+30 fullness, +10 joy' },
    warm_cocoa: { name: 'Warm Cocoa', desc: '+15 fullness, +20 energy' },
    golden_nectar: { name: 'Golden Nectar', desc: '+45 fullness, +20 joy, +20 energy' },
    herbal_remedy: { name: 'Herbal Remedy', desc: 'Cures a cold after at least 1h of sleep' },
  },
  cosmetics: {
    heart_gold: { name: 'Golden Heart', desc: 'Original warm sunlit heart glow' },
    heart_rose: { name: 'Rose Quartz', desc: 'Gentle pastel rose heart glow' },
    heart_mint: { name: 'Mint Jade', desc: 'Fresh mint emerald aura' },
    heart_sky: { name: 'Sky Opal', desc: 'Calm morning sky glow' },
    heart_lavender: { name: 'Lavender', desc: 'Cozy twilight spark' },
    hat_beret: { name: 'Terracotta Beret', desc: 'Painterly beret with tiny stem' },
    hat_sunhat: { name: 'Straw Sunhat', desc: 'Summer hat with sage ribbon' },
    hat_crown: { name: 'Leaf Crown', desc: 'Woven sprout leaves and golden buds' },
    glasses_round: { name: 'Study Glasses', desc: 'Round specs for deep focus sessions' },
    glasses_sun: { name: 'Sun Shades', desc: 'Chill shades for sunny days' },
    neck_bowtie: { name: 'Bowtie', desc: 'Crisp terracotta bowtie' },
    neck_scarf: { name: 'Knit Scarf', desc: 'Cozy autumn scarf for chilly days' },
    neck_bell: { name: 'Mint Bell', desc: 'Soft ribbon with golden bell' },
    room_lights: { name: 'Fairy Lights', desc: 'Warm string lights across the window · tap to twinkle' },
    room_plant: { name: 'Potted Monstera', desc: 'Lush terracotta plant by the rug · tap to rustle' },
    room_cushion: { name: 'Velvet Moss Cushion', desc: 'Plush sage pillow for a super cozy corner' },
    room_lantern: { name: 'Paper Floor Lantern', desc: 'Warm lantern by the rug · tap to toggle glow' },
    room_mobile: { name: 'Star & Leaf Mobile', desc: 'Hanging wooden mobile gently swaying overhead' },
  },
  cosmeticSlots: {
    heartColor: 'Heart',
    hat: 'Hats',
    glasses: 'Glasses',
    neck: 'Neck',
    room: 'Room',
  },
  rooms: {
    title: 'Home Spaces',
    cottage: 'Living Room',
    kitchen: 'Kitchen',
    bath: 'Spa Bath',
    garden: 'Garden',
    bedroom: 'Bedroom',
    autoLabel: 'Smart Auto-Room',
    autoDesc: 'Kalček walks to the kitchen for meals, spa for baths, garden for play, and loft bedroom for sleep.',
  },
  rituals: {
    title: 'Daily Rituals',
    subtitle: '3 tiny daily quests for bonus coins & XP.',
    claimReward: (coins) => `Claim +${coins}`,
    claimedToast: (coins, xp) => `Daily ritual complete! +${coins} coins, +${xp} XP`,
    done: 'Claimed',
    items: {
      feed: { title: 'Feed Kalček', target: '1 meal' },
      pet: { title: 'Gentle Pets', target: 'Pet or rub 3×' },
      activity: { title: 'Care or Play', target: 'Bath, habit, focus, or mini-game' },
    },
  },
  journal: {
    title: "Kalček's Journal & Badges",
    subtitle: 'Cherished memories, explored spaces, and milestone rewards.',
    tabStory: 'Memories',
    tabBadges: 'Badges',
    passportTitle: 'Home Spaces Passport',
    passportCount: (n, total) => `Explored ${n} / ${total} spaces`,
    emptyMemories: 'Feed, pet, or bathe Kalček and they will jot down their first memories here!',
    badgeClaimedToast: (coins, xp) => `Milestone unlocked! +${coins} coins, +${xp} XP`,
    badges: {
      first_steps: { title: 'First Steps', desc: 'Reach Level 2 together' },
      home_explorer: { title: 'Home Explorer', desc: 'Visit all 5 cottage & garden spaces' },
      pet_master: { title: 'Cuddle Master', desc: 'Pet or rub Kalček 10 times' },
      gourmet: { title: 'Little Gourmet', desc: 'Serve 5 tasty meals' },
      deep_focus: { title: 'Deep Focus', desc: 'Complete 15 minutes of focus together' },
      playful_spirit: { title: 'Playful Spirit', desc: 'Play 3 mini-games' },
      cozy_decorator: { title: 'Cozy Decorator', desc: 'Unlock 3 wearables or room decor items' },
      loyal_streak: { title: 'Loyal Friend', desc: 'Keep a 3-day care streak' },
    },
  },
  onboarding: {
    title: 'Meet Your 3D Sproxi',
    subtitle: 'A tiny 3D companion that grows whenever you care for yourself: focus, habits, sleep, and mood.',
    nameLabel: 'Name your companion',
    modeLabel: 'Choose your pace',
    modes: {
      balanced: {
        title: 'Balanced',
        desc: 'Natural daily rhythm without stress. Never dies.',
        tag: 'Recommended',
      },
      cozy: {
        title: 'Cozy',
        desc: '40% slower stat decay for the calmest daily care.',
      },
      challenge: {
        title: 'Challenge',
        desc: 'After 48h neglect Sproxi hibernates (4-step gentle recovery).',
      },
    },
    startBtn: 'Start with Egg',
    hatchHint: 'Tap the 3D egg or complete a habit to hatch!',
  },
  actions: {
    feed: 'Feed',
    bath: 'Bath',
    sleep: 'Sleep',
    wake: 'Wake Up',
    petHint: 'Orbit 360° or tap head, heart, and belly to interact',
    equip: 'Wear',
    equipped: 'Wearing',
    unequip: 'Remove',
    buy: 'Buy',
    close: 'Close',
    save: 'Save',
    cancel: 'Cancel',
    claim: 'Open',
    claimed: 'Opened today',
    copy: 'Copy',
    copied: 'Copied',
    download: 'Download PNG',
    exportSave: 'Export Save JSON',
    importSave: 'Import Save',
    resetSave: 'Reset Progress',
  },
  focus: {
    title: 'Focus Buddy',
    subtitle: 'Sproxi puts on headphones and works alongside you. Uses real timestamps.',
    startBtn: 'Start Focus',
    finishEarly: 'End Early',
    running: 'Focusing together — locking screen is completely safe',
    completedToast: (coins, xp) => `Focus complete! +${coins} coins, +${xp} XP`,
    lockSafeNote: 'No penalty for locking your phone. Finish to earn coins, XP, and a proud Sproxi.',
    presets: [
      { mins: 1, label: '1 min (quick test)' },
      { mins: 15, label: '15 min' },
      { mins: 25, label: '25 min' },
      { mins: 45, label: '45 min' },
    ],
  },
  ambient: {
    title: 'Ambient Soundscapes',
    subtitle: 'Soft procedural atmosphere for focus, calm play, or bedtime',
    sfxToggle: 'All audio',
    items: {
      off: 'Silence',
      rain: 'Soft Rain',
      hearth: 'Hearth',
      meadow: 'Garden',
      chimes: 'Chimes',
    },
  },
  habits: {
    title: 'Daily Habits',
    subtitle: 'Every checked habit boosts energy, XP, coins, and keeps your streak alive.',
    addPlaceholder: 'Add a personal habit...',
    addBtn: 'Add',
    completedToday: (done, total) => `Completed today: ${done} / ${total}`,
    shieldInfo: 'You receive 1 weekly Dew Shield to automatically protect your streak on a missed day.',
    bedtimeTitle: 'Evening Rhythm',
    bedtimeDesc: '15 minutes before bedtime, Sproxi yawns and puts on a sleep cap.',
  },
  mood: {
    title: 'Mood Mirror',
    privacyNote: '100% private — your mood calendar stays strictly on this device.',
    prompt: 'How are you feeling today? (10 seconds for yourself)',
    levels: ['Tough day', 'Low', 'Okay', 'Good', 'Radiant'],
    notePlaceholder: 'A brief note for yourself (optional)...',
    logBtn: 'Log Mood',
    loggedToday: "Today's check-in is saved.",
    calendarTitle: 'Last 14 days',
    supportTitle: 'You are not alone',
    supportBody:
      'We noticed several tough days in a row. Sproxi is not therapy, and if you need someone to talk to, free confidential help is always available.',
    supportLine: 'International helplines: findahelpline.com · EU: 116 123 · US/CA: 988',
  },
  games: {
    title: 'Mini-Games (30s)',
    subtitle: 'All 4 games unlocked from Level 1. Higher evolution stages multiply your rewards.',
    energyNeed: (n) => `${n} energy`,
    tooTired: 'Below 15 energy Sproxi needs rest or a snack first.',
    tooSick: 'While sick, Sproxi skips the two fast games (Dewdrop Catch & Cloud Hop).',
    asleepBlock: 'Sproxi is sleeping right now. Wake them up to play.',
    playBtn: 'Play',
    bestScore: 'Best',
    timeLeft: 'Time',
    score: 'Score',
    rewardSummary: (coins, xp) => `Reward: +${coins} coins · +${xp} XP`,
    playAgain: 'Play Again',
    items: {
      dewdrop_catch: {
        name: 'Dewdrop Catch',
        desc: 'Catch shimmering dewdrops and golden droplets while dodging mud.',
        controls: 'Drag across screen or use ← → arrow keys',
      },
      cloud_hop: {
        name: 'Cloud Hop',
        desc: 'Hop across cozy drifting clouds and gather sunbeams.',
        controls: 'Tap screen or press Space to jump',
      },
      heart_rhythm: {
        name: 'Heart Rhythm',
        desc: 'Tap in sync as the golden rings reach Sproxi’s heart.',
        controls: 'Tap the heart ring or press Space on the beat',
      },
      smoothie_bar: {
        name: 'Smoothie Bar',
        desc: 'Blend the exact 3 ingredients Sproxi is craving.',
        controls: 'Pick matching ingredients in order',
      },
    },
  },
  care: {
    title: 'Care & Boutique',
    bathTitle: 'Bubble Bath',
    bathDesc: 'Restores hygiene (+40) with gentle floating soap bubbles.',
    bathBtn: 'Give Bubble Bath',
    sleepTitle: 'Rest & Sleep',
    sleepDesc: 'While sleeping, energy restores (+18/h) and Herbal Remedy cures a cold.',
    shopTitle: 'Cosmetics Shop',
    chestTitle: 'Free Daily Gift',
    chestDesc: 'Choose one of three gift chests — always free, zero paid lootboxes.',
    chestPick: 'Pick a chest',
    chestWon: (coins) => `You found +${coins} coins!`,
  },
  lineage: {
    title: 'Seeds & World Lineage',
    subtitle: 'Every growing Sproxi yields a rare seed. First seed unlocks at Child stage (Lvl 6).',
    seedsAvailable: 'Available Seeds',
    firstSeedHint: 'Reach Child stage (Lvl 6) for your first seed, plus one at every new stage.',
    createSeedBtn: 'Create Gift Seed',
    plantSeedTitle: "Plant a Friend's Seed",
    plantPlaceholder: 'Paste seed code (e.g. SPROXI-EU-...)',
    plantBtn: 'Plant Seed',
    mapTitle: 'World Lineage Map',
    continentsCount: (n) => `Your lineage spans ${n} / 6 continents`,
    treesTitle: 'Real Tree Milestone',
    treesDesc: (planted, nextGoal) =>
      `Trees planted: ${planted}. Next real tree milestone at ${nextGoal} descendants.`,
    continents: {
      EU: 'Europe',
      NA: 'North America',
      SA: 'South America',
      AF: 'Africa',
      AS: 'Asia',
      OC: 'Oceania',
    },
  },
  photo: {
    title: 'Photo Booth & Weekly Recap',
    subtitle: 'Capture a live 3D Polaroid card of your Sproxi or save your weekly summary.',
    snapBtn: 'Capture Polaroid',
    downloadBtn: 'Download Card',
    weeklyTitle: 'Weekly Summary',
    weeklySummary: (hours, habits, streak) =>
      `This week you focused for ${hours}h, checked off ${habits} habits, and kept a ${streak}-day streak.`,
  },
  hibernation: {
    title: 'Sproxi is Hibernating',
    desc: 'In Challenge mode, extended neglect puts Sproxi into cozy hibernation. They never die — wake them in 4 gentle steps:',
    steps: {
      remedy: '1. Herbal Remedy',
      warmMeal: '2. Warm Meal (soup or cocoa)',
      bath: '3. Warm Bubble Bath',
      hug: '4. Warm Hug (tap heart)',
    },
  },
  settings: {
    title: 'Settings & Tools',
    petName: 'Companion Name',
    mode: 'Game Mode',
    liteMode: 'Lite Mode (battery saver)',
    liteModeDesc: 'Lower pixel ratio and calmer particles for older devices.',
    sound: 'Sound Effects (Web Audio)',
    dataTitle: 'Local Storage (IndexedDB)',
    devTitle: 'Developer Drawer (Testing)',
    devNote: 'Instantly test all 5 stages, 12 emotions, cold recovery, and time simulation.',
    devButtons: {
      addLevel: '+1 Level',
      nextStage: 'Next Stage',
      triggerCold: 'Trigger Cold',
      addCoins: '+200 Coins',
      sim2h: 'Simulate +2h',
      sim24h: 'Simulate +24h',
      clearEmotion: 'Auto Emotion',
    },
  },
  pwa: {
    installBtn: 'Install App',
    iosBtn: 'Install on iOS',
    iosTitle: 'Install on iPhone / iPad',
    iosBody: '1. Tap the Share button in Safari. 2. Choose "Add to Home Screen".',
    offlineBanner: 'Offline Mode — your companion is safely saved locally.',
  },
  egg: {
    tapToHatch: 'Gently tap the egg to warm & hatch it',
    hatchingProgress: (xp, req) => `Hatching warmth: ${xp} / ${req} XP`,
  },
  evolution: {
    title: 'Evolution Ceremony!',
    subtitle: (name, stage) => `${name} evolved into ${stage}!`,
    continueBtn: 'Continue Journey',
  },
  toasts: {
    notEnoughCoins: 'Not enough coins. Start a focus timer or play a mini-game!',
    tummyAche: 'Too many sweets! Sproxi got a tummy ache (-15 energy).',
    dewdropGrumpy: 'Three dewdrops in a row... Sproxi looks grumpy!',
    remedyGiven: 'Herbal Remedy taken! Let Sproxi sleep for 1h to cure the cold.',
    coldCured: 'All better! The cold is completely cured.',
    exported: 'Save file exported as JSON.',
    imported: 'Save file imported successfully!',
    importError: 'Invalid Sproxi save file.',
    seedCreated: 'A rare gift seed is ready to share!',
    seedPlanted: "Friend's seed sprouted in your lineage!",
    seedInvalid: 'Please enter a valid seed code (e.g. SPROXI-EU-...).',
    hibernationWake: 'Sproxi woke up from hibernation and sends a big hug!',
  },
};

export const I18N: Record<Language, Translations> = { sl, en };

export function getT(lang: Language): Translations {
  return I18N[lang];
}
