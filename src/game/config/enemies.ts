export type EnemyKind = 'slime' | 'goblin' | 'bat' | 'gargoyle' | 'boss';

export interface BossSkill {
  name: string;
  multiplier: number;
  telegraph: number; // 出招前的預警秒數
  target: 'all' | 'front';
  knockback: number; // 命中後被擊退（暫停攻擊）的秒數
}

export interface EnemyConfig {
  name: string;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  dodge: number;
  bossSkills?: { cooldown: number; list: BossSkill[] };
}

export const ENEMY_CONFIG: Record<EnemyKind, EnemyConfig> = {
  slime: { name: '史萊姆', hp: 70, atk: 8, def: 2, spd: 0.7, dodge: 0 },
  goblin: { name: '哥布林', hp: 40, atk: 9, def: 1, spd: 1.3, dodge: 0 },
  bat: { name: '蝙蝠', hp: 35, atk: 8, def: 1, spd: 1.0, dodge: 0.2 },
  gargoyle: { name: '石像鬼', hp: 280, atk: 14, def: 9, spd: 0.6, dodge: 0 },
  boss: {
    name: '暗影巨龍', hp: 2200, atk: 20, def: 8, spd: 0.55, dodge: 0,
    bossSkills: {
      cooldown: 6,
      list: [
        { name: '龍息', multiplier: 1.2, telegraph: 1.5, target: 'all', knockback: 0 },
        { name: '尾掃', multiplier: 1.6, telegraph: 1.5, target: 'front', knockback: 1 },
      ],
    },
  },
};
