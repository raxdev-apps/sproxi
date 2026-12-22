import type { EmotionId, Language, SproxiState } from './types';

export function isNearBedtime(state: SproxiState, now = Date.now()): boolean {
  if (!state.bedtimeEnabled) return false;
  const d = new Date(now);
  const currentMins = d.getHours() * 60 + d.getMinutes();
  const bedMins = state.bedtimeHour * 60 + state.bedtimeMinute;
  const diff = (bedMins - currentMins + 1440) % 1440;
  // Within 15 minutes before bedtime or up to 90 minutes past bedtime
  return diff <= 15 || diff >= 1440 - 90;
}

/**
 * Computes Sproxi's active emotion from the 12-state engine rules (PDF p. 8 & 15):
 * ecstatic, happy, proud, curious, cozy, hungry, sleepy, sleeping, sad, crying, grumpy, sick
 */
export function computeEmotion(state: SproxiState, now = Date.now()): EmotionId {
  if (state.forcedEmotion) return state.forcedEmotion;
  if (state.hibernating) return 'sleeping';
  if (state.asleep) return 'sleeping';

  const sickUntreatedHours =
    state.sick && state.sickSince && !state.remedyTakenAt
      ? (now - state.sickSince) / 3600000
      : 0;

  // Crying: joy < 15 OR (hunger < 15 AND hygiene < 25) OR sick untreated > 6h
  if (
    state.joy < 15 ||
    (state.hunger < 15 && state.hygiene < 25) ||
    sickUntreatedHours > 6
  ) {
    return 'crying';
  }

  // Sick
  if (state.sick) return 'sick';

  // Grumpy: 3 dewdrops in a row OR woken with energy < 40 OR tummy ache
  if (
    state.consecutiveDewdrops >= 3 ||
    (state.wokenGrumpyUntil !== null && now < state.wokenGrumpyUntil) ||
    (state.tummyAcheUntil !== null && now < state.tummyAcheUntil)
  ) {
    return 'grumpy';
  }

  // Needs thresholds (< 30)
  if (state.hunger < 30) return 'hungry';
  if (state.energy < 30 || isNearBedtime(state, now)) return 'sleepy';
  if (state.joy < 30) return 'sad';

  // Positive contextual emotions
  if (state.proudUntil !== null && now < state.proudUntil) return 'proud';
  if (state.curiousUntil !== null && now < state.curiousUntil) return 'curious';

  if (
    state.hunger >= 85 &&
    state.joy >= 85 &&
    state.energy >= 80 &&
    state.hygiene >= 80
  ) {
    return 'ecstatic';
  }

  if (state.focus.active) return 'proud';

  // Cozy during evening or after warm soup/cocoa/bath
  const lastEvent = state.memoryEvents[state.memoryEvents.length - 1];
  if (
    lastEvent &&
    now - lastEvent.timestamp < 1000 * 60 * 20 &&
    (lastEvent.type === 'bathed' || lastEvent.detail === 'warm_cocoa' || lastEvent.detail === 'warm_soup')
  ) {
    return 'cozy';
  }

  return 'happy';
}

export function getSpeechBubble(state: SproxiState, emotion: EmotionId, lang: Language, now = Date.now()): string {
  const isSl = lang === 'sl';

  if (state.stage === 'egg') {
    return isSl
      ? 'Notri bije toplo zlato srce... Nežno me pobožaj!'
      : 'A warm golden heart beats inside... Gently tap me!';
  }

  if (state.hibernating) {
    return isSl
      ? 'Zzzz... potrebujem 4 nežne korake, da se zbudim.'
      : 'Zzzz... I need 4 gentle steps to wake up.';
  }

  if (state.focus.active) {
    return isSl
      ? 'Slušalke so gor! Fokusirava se skupaj.'
      : 'Headphones on! Focusing right beside you.';
  }

  // Recent memory-driven bubbles (within 15 seconds)
  const latest = state.memoryEvents[state.memoryEvents.length - 1];
  if (latest && now - latest.timestamp < 15000) {
    switch (latest.type) {
      case 'comforted':
        return isSl ? 'Hvala za objem... takoj mi je lažje.' : 'Thank you for the comfort... I feel better already.';
      case 'focus_done':
        return isSl ? 'Uspelo nama je! Zelo sem ponosen na naju.' : 'We did it! I am so proud of us.';
      case 'habit_done':
        return isSl ? 'Še ena zdrava navada! Čutim svežo energijo.' : 'Another healthy habit! I can feel the fresh energy.';
      case 'tummy_ache':
        return isSl ? 'Uf, preveč medenih piškotov... boli me trebušček.' : 'Oof, too many honey cookies... my tummy hurts.';
      case 'bathed':
        return isSl ? 'O, kako sveže in čisto! Mehurčki so zakon.' : 'So fresh and clean! Bubbles feel wonderful.';
      case 'woke_early':
        return isSl ? 'Mmm... še malo bi spal, premalo energije imam.' : 'Mmm... I was still sleepy, not enough energy yet.';
      case 'evolved':
        return isSl ? 'Poglej me! Zrasel sem skupaj s tabo!' : 'Look at me! I grew right alongside you!';
      case 'mood_logged':
        return isSl ? 'Hvala, da si si vzel trenutek zase. Vedno sem tukaj.' : 'Thank you for checking in with yourself. I am always here.';
      case 'cured':
        return isSl ? 'Prehlad je mimo! Spet sem poln življenja.' : 'My cold is gone! I feel full of life again.';
      default:
        break;
    }
  }

  const byEmotionSl: Record<EmotionId, string> = {
    ecstatic: 'Danes kar žarim! Najboljši par sva!',
    happy: 'Lepo te je videti! Kaj bova počela danes?',
    proud: 'Odlično nama gre! Moj kalček kar raste.',
    curious: 'Hmm, kaj pa je tam? Zavrti me malo!',
    cozy: 'Tako toplo in mirno je tukaj s tabo.',
    hungry: 'Trebušček mi kruli... bi dobil kaj toplega?',
    sleepy: isNearBedtime(state, now)
      ? 'Čas za spanje je blizu... zehhh.'
      : 'Zehhh... kratek počitek bi mi zelo prijal.',
    sleeping: 'Zzz... nabiram novo energijo za jutri...',
    sad: 'Malo sem osamljen... me pobožaš ali se poigrava?',
    crying: 'Šmrc... prosim, pobožaj me in poskrbi zame.',
    grumpy:
      state.consecutiveDewdrops >= 3
        ? 'Spet samo kapljica rose? Rad bi pravi obrok!'
        : 'Hmph... malo sem godrnjav.',
    sick: state.remedyTakenAt
      ? 'Napoj deluje... zdaj rabim samo še 1 uro spanja.'
      : 'Ačih! Prehlajen sem. Zeliščni napoj in spanec bi pomagala.',
  };

  const byEmotionEn: Record<EmotionId, string> = {
    ecstatic: 'I am glowing today! We make the best team!',
    happy: 'So good to see you! What should we do today?',
    proud: 'We are doing amazing! My sprout feels taller already.',
    curious: 'Ooh, what is that? Spin me around!',
    cozy: 'Everything feels so warm and peaceful with you.',
    hungry: 'My tummy is rumbling... could I have a cozy bite?',
    sleepy: isNearBedtime(state, now)
      ? 'Bedtime is almost here... yawn.'
      : 'Yawn... a little nap would feel wonderful.',
    sleeping: 'Zzz... recharging energy for tomorrow...',
    sad: 'Feeling a little lonely... could I get a pat or a game?',
    crying: 'Sniffle... please pet me and help me feel better.',
    grumpy:
      state.consecutiveDewdrops >= 3
        ? 'Another plain dewdrop? I want a real meal!'
        : 'Hmph... feeling a bit grumpy right now.',
    sick: state.remedyTakenAt
      ? 'The herbal remedy is working... now I just need 1h of sleep.'
      : 'Achoo! I caught a cold. Herbal Remedy and rest will help.',
  };

  return isSl ? byEmotionSl[emotion] : byEmotionEn[emotion];
}
