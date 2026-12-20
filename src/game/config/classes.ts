import type { ClassKey } from '../../quiz/config';

export type Row = 'front' | 'back';
export type Skill =
  | { kind: 'taunt'; cooldown: number; duration: number; selfDamageReduction: number }
  | { kind: 'heal'; cooldown: number; amount: number }
  | { kind: 'meteor'; cooldown: number; multiplier: number; hits: number }
  | { kind: 'anthem'; cooldown: number; bonus: number; duration: number }
  | { kind: 'pierce'; cooldown: number; multiplier: number; targets: number }
  | { kind: 'none' };

export interface ClassConfig {
  name: string;
  hp: number;
  atk: number;
  def: number;
  spd: number; // 每秒普攻次數
  critRate: number;
  row: Row;
  skill: Skill;
  skillName: string;
}

export const CLASS_CONFIG: Record<ClassKey, ClassConfig> = {
  knight: { name: '騎士', hp: 220, atk: 14, def: 12, spd: 0.8, critRate: 0.05, row: 'front', skillName: '盾牆',
    skill: { kind: 'taunt', cooldown: 8, duration: 3, selfDamageReduction: 0.5 } },
  healer: { name: '補師', hp: 140, atk: 8, def: 5, spd: 1.0, critRate: 0.05, row: 'back', skillName: '治癒之光',
    skill: { kind: 'heal', cooldown: 5, amount: 45 } },
  mage: { name: '法師', hp: 110, atk: 22, def: 3, spd: 0.7, critRate: 0.05, row: 'back', skillName: '流星雨',
    skill: { kind: 'meteor', cooldown: 7, multiplier: 1.5, hits: 1 } },
  rogue: { name: '刺客', hp: 120, atk: 20, def: 4, spd: 1.4, critRate: 0.3, row: 'front', skillName: '收頭',
    skill: { kind: 'none' } },
  bard: { name: '詩人', hp: 130, atk: 10, def: 5, spd: 1.0, critRate: 0.05, row: 'back', skillName: '激昂樂章',
    skill: { kind: 'anthem', cooldown: 10, bonus: 0.2, duration: 5 } },
  ranger: { name: '遊俠', hp: 140, atk: 16, def: 6, spd: 1.2, critRate: 0.05, row: 'back', skillName: '穿透箭',
    skill: { kind: 'pierce', cooldown: 6, multiplier: 2, targets: 2 } },
};
