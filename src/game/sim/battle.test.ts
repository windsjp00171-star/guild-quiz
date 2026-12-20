import { describe, expect, it } from 'vitest';
import { CLASS_ORDER, type ClassKey } from '../../quiz/config';
import { MERCENARY_STAT_MULT, PARTY_SIZE } from '../config/battle';
import { applyCard, CARDS, NO_MODS } from '../config/cards';
import { CLASS_CONFIG } from '../config/classes';
import { waveEnemies } from '../config/waves';
import { Battle, buildRoster } from './battle';
import { createRng } from './rng';
import { simulate } from './simulate';
import type { BattleEvent } from './types';

const real = (...keys: ClassKey[]) => keys.map((classKey) => ({ classKey, merc: false }));
const make = (keys: ClassKey[], seed = 1, wave = 1) => {
  const rng = createRng(seed);
  return new Battle(buildRoster(real(...keys), rng), rng, wave);
};
/** 以 0.05 秒為單位推進，並記錄每個事件發生的時間。 */
function run(b: Battle, seconds: number, until?: (e: BattleEvent) => boolean) {
  const log: { at: number; e: BattleEvent }[] = [];
  for (let t = 0; t < seconds; t += 0.05) {
    b.update(0.05);
    for (const e of b.drain()) log.push({ at: b.time, e });
    if (until && log.some((x) => until(x.e))) break;
  }
  return log;
}

describe('小隊組成（SPEC 6.3）', () => {
  it('補滿 4 人，傭兵優先挑隊裡沒有的職業，且標示為傭兵', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const roster = buildRoster(real('knight'), createRng(seed));
      expect(roster).toHaveLength(PARTY_SIZE);
      const classes = roster.map((r) => r.classKey);
      expect(new Set(classes).size).toBe(PARTY_SIZE); // 沒有重複職業
      expect(roster.filter((r) => r.merc)).toHaveLength(3);
    }
  });
  it('真人可以重複同一職業，不強制互補', () => {
    expect(buildRoster(real('healer', 'healer'), createRng(1)).filter((r) => r.classKey === 'healer')).toHaveLength(2);
  });
  it('傭兵能力是 70%；每多一位真人隊友全隊 +5%', () => {
    const solo = make(['knight']);
    const squad = make(['knight', 'healer', 'mage', 'rogue']);
    const knight = (b: Battle) => b.allies.find((a) => a.kind === 'knight')!;
    expect(knight(solo).maxHp).toBe(CLASS_CONFIG.knight.hp);
    expect(knight(squad).maxHp).toBe(Math.round(CLASS_CONFIG.knight.hp * 1.15));
    const merc = solo.allies.find((a) => a.merc)!;
    expect(merc.maxHp).toBe(Math.round(CLASS_CONFIG[merc.kind as ClassKey].hp * MERCENARY_STAT_MULT));
  });
});

describe('傷害與技能', () => {
  it('傷害至少 1，不會因為對方防禦高就變 0', () => {
    const b = make(['healer'], 3, 5); // 第 5 波有防禦 9 的石像鬼，補師攻擊只有 8
    const dmg = run(b, 20).flatMap((x) => (x.e.t === 'damage' ? [x.e.amount] : []));
    expect(dmg.length).toBeGreaterThan(0);
    expect(Math.min(...dmg)).toBeGreaterThanOrEqual(1);
  });
  it('盾牆期間，敵人的普攻全部打向騎士', () => {
    let samples = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const b = make(['knight', 'healer', 'mage', 'rogue'], seed, 10); // Boss 戰夠長，技能一定放得出來
      const log = run(b, 14);
      const cast = log.find((x) => x.e.t === 'skill' && x.e.name === '盾牆');
      if (!cast) continue;
      const knight = b.allies.find((a) => a.kind === 'knight')!;
      const boss = b.enemies[0].id;
      for (const x of log) {
        if (x.at > cast.at && x.at < cast.at + 2.9 && x.e.t === 'attack' && x.e.source === boss) {
          samples++;
          expect(x.e.target).toBe(knight.id);
        }
      }
    }
    expect(samples).toBeGreaterThanOrEqual(5); // 樣本夠多，亂打的話不可能全中騎士
  });
  it('補師把治療給血量比例最低的隊友', () => {
    const b = make(['healer', 'knight', 'mage', 'rogue'], 5, 10);
    const target = b.allies.find((a) => a.kind === 'mage')!;
    target.hp = Math.floor(target.maxHp * 0.4);
    const heal = run(b, 8, (e) => e.t === 'heal').find((x) => x.e.t === 'heal');
    expect(heal && heal.e.t === 'heal' && heal.e.target).toBe(target.id);
  });
});

describe('Boss 預警（SPEC 6.4）', () => {
  it('每個招式出現前 1.5 秒有預警', () => {
    const b = make(['knight', 'healer', 'mage', 'rogue'], 4, 10);
    const log = run(b, 60);
    const tg = log.find((x) => x.e.t === 'telegraph')!;
    expect(tg).toBeDefined();
    const name = (tg.e as { name: string }).name;
    const fire = log.find((x) => x.at > tg.at && x.e.t === 'skill' && x.e.name === name)!;
    expect(fire.at - tg.at).toBeGreaterThanOrEqual(1.45);
    expect(fire.at - tg.at).toBeLessThanOrEqual(1.6);
  });
});

describe('波數與強化卡', () => {
  it('第 1～9 波敵人數量從 3 隻加到 8 隻，第 5 波有精英，第 10 波是 Boss', () => {
    expect(waveEnemies(1)).toHaveLength(3);
    expect(waveEnemies(9)).toHaveLength(8);
    expect(waveEnemies(5)).toContain('gargoyle');
    expect(waveEnemies(4)).not.toContain('gargoyle');
    expect(waveEnemies(10)).toEqual(['boss']);
  });
  it('職業限定卡只在小隊有該職業時出現（含傭兵）', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const b = make(['knight', 'healer', 'mage', 'rogue'], seed);
      run(b, 120, () => b.phase === 'picking');
      for (const c of b.offered) expect(!c.only || b.roster.some((r) => r.classKey === c.only)).toBe(true);
      expect(b.offered.every((c) => c.only !== 'bard' && c.only !== 'ranger')).toBe(true);
    }
  });
  it('生命卡：上限 +20% 並回滿；非挑選階段不能亂選', () => {
    const b = make(['knight', 'healer', 'mage', 'rogue'], 7);
    b.pickCard('hp');
    expect(b.mods.hp).toBe(0);
    run(b, 200, () => b.phase === 'picking');
    expect(b.phase).toBe('picking');
    const before = b.allies[0].maxHp;
    b.offered = [CARDS.find((c) => c.id === 'hp')!];
    b.pickCard('hp');
    expect(b.allies[0].maxHp).toBe(Math.round(before * 1.2));
    expect(b.allies[0].hp).toBe(b.allies[0].maxHp);
    expect(b.wave).toBe(2);
  });
  it('卡片效果是新物件，不會改到原本的設定', () => {
    const next = applyCard(NO_MODS, CARDS[0]);
    expect(NO_MODS.atk).toBe(0);
    expect(next.atk).toBe(0.15);
  });
});

describe('整局模擬與平衡目標（SPEC 第 12 節 M3）', () => {
  it('同一個種子結果完全相同', () => {
    expect(simulate(['mage'], 9)).toEqual(simulate(['mage'], 9));
  });
  it('全滅時回報失敗與到達的波數', () => {
    const r = simulate(['bard'], 11);
    expect(r.cleared).toBe(false);
    expect(r.waveReached).toBeGreaterThanOrEqual(1);
    expect(r.waveReached).toBeLessThanOrEqual(10);
  });
  const avg = (keys: ClassKey[], strategy: 'random' | 'smart', n: number) =>
    Array.from({ length: n }, (_, i) => simulate(keys, i + 1, strategy).waveReached).reduce((a, b) => a + b, 0) / n;

  it('只有 1 位真人（其餘傭兵）：平均打到第 5～7 波左右', () => {
    for (const c of CLASS_ORDER) {
      const a = avg([c], 'random', 40);
      expect(a, c).toBeGreaterThanOrEqual(5);
      expect(a, c).toBeLessThanOrEqual(7.5);
    }
  });
  it('4 位真人加上好的強化卡：有機會通關，但不是必勝', () => {
    const results = Array.from({ length: 100 }, (_, i) => simulate(['knight', 'healer', 'mage', 'rogue'], i + 1, 'smart'));
    const rate = results.filter((r) => r.cleared).length / results.length;
    expect(rate).toBeGreaterThan(0.05);
    expect(rate).toBeLessThan(0.7);
  });
});
