import { BOSS_WAVE, ELITE_WAVE } from './battle';
import type { EnemyKind } from './enemies';

const NORMAL_KINDS: EnemyKind[] = ['slime', 'goblin', 'bat'];
const FIRST_WAVE_COUNT = 3;
const LAST_NORMAL_WAVE_COUNT = 8; // 第 9 波
const LAST_NORMAL_WAVE = BOSS_WAVE - 1;

/** 該波的敵人清單（依場上由前到後的順序）。第 1～9 波數量從 3 隻線性加到 8 隻。 */
export function waveEnemies(wave: number): EnemyKind[] {
  if (wave >= BOSS_WAVE) return ['boss'];
  const count = Math.round(
    FIRST_WAVE_COUNT + ((wave - 1) * (LAST_NORMAL_WAVE_COUNT - FIRST_WAVE_COUNT)) / (LAST_NORMAL_WAVE - 1),
  );
  const list = Array.from({ length: count }, (_, i) => NORMAL_KINDS[(i + wave) % NORMAL_KINDS.length]);
  if (wave === ELITE_WAVE) list[0] = 'gargoyle';
  return list;
}
