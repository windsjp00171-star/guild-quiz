import type { ClassKey } from '../../quiz/config';
import { CARDS, type Card } from '../config/cards';
import { Battle, buildRoster } from './battle';
import { createRng } from './rng';

export interface SimResult {
  waveReached: number;
  cleared: boolean;
  seconds: number;
}

export type CardStrategy = 'random' | 'smart';

// 「聰明」玩家的偏好順序：先補強通用輸出與生存，再拿職業限定
const SMART_ORDER = ['atk', 'hp', 'cd', 'def', 'crit', 'spd', 'meteor', 'pierce', 'anthem', 'heal', 'taunt', 'rogue'];

function chooseCard(offer: Card[], strategy: CardStrategy, rand: () => number): Card {
  if (strategy === 'random') return offer[Math.floor(rand() * offer.length)];
  return [...offer].sort((a, b) => SMART_ORDER.indexOf(a.id) - SMART_ORDER.indexOf(b.id))[0];
}

/** 無畫面跑完一整局（平衡驗證與測試用）。 */
export function simulate(real: ClassKey[], seed: number, strategy: CardStrategy = 'random'): SimResult {
  const rng = createRng(seed);
  const battle = new Battle(buildRoster(real.map((classKey) => ({ classKey, merc: false })), rng), rng);
  const pickRng = createRng(seed ^ 0x9e3779b9);
  while (!battle.over) {
    battle.update(0.5);
    if (battle.phase === 'picking') battle.pickCard(chooseCard(battle.offered, strategy, pickRng).id);
  }
  return { waveReached: battle.waveReached, cleared: battle.cleared, seconds: battle.time };
}

export const ALL_CARD_IDS = CARDS.map((c) => c.id);
