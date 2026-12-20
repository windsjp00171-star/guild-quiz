import type { ClassKey } from '../../quiz/config';

/** 全隊加成。全部是「加法」累積，初始都是 0。 */
export interface Mods {
  atk: number;
  hp: number;
  def: number;
  spd: number;
  crit: number;
  cd: number; // 負值 = 冷卻縮短
  heal: number;
  taunt: number; // 秒
  meteorHits: number;
  pierce: number;
  anthem: number; // 激昂樂章加成的百分點
  rogueAtk: number;
}

export const NO_MODS: Mods = {
  atk: 0, hp: 0, def: 0, spd: 0, crit: 0, cd: 0, heal: 0, taunt: 0, meteorHits: 0, pierce: 0, anthem: 0, rogueAtk: 0,
};

export interface Card {
  id: string;
  name: string;
  desc: string;
  only?: ClassKey; // 職業限定：小隊裡有該職業才會出現
  delta: Partial<Mods>;
  fullHeal?: boolean;
}

export const CARDS: Card[] = [
  { id: 'atk', name: '戰意高昂', desc: '全隊攻擊力 +15%', delta: { atk: 0.15 } },
  { id: 'hp', name: '強健體魄', desc: '全隊生命上限 +20%，並回滿', delta: { hp: 0.2 }, fullHeal: true },
  { id: 'cd', name: '技能精通', desc: '全隊技能冷卻 −20%', delta: { cd: -0.2 } },
  { id: 'crit', name: '致命洞察', desc: '全隊暴擊率 +10%', delta: { crit: 0.1 } },
  { id: 'def', name: '堅固護甲', desc: '全隊防禦力 +20%', delta: { def: 0.2 } },
  { id: 'spd', name: '疾風步伐', desc: '全隊攻擊速度 +10%', delta: { spd: 0.1 } },
  { id: 'heal', name: '聖光祝福', desc: '補師治療量 +30%', only: 'healer', delta: { heal: 0.3 } },
  { id: 'taunt', name: '不動如山', desc: '騎士嘲諷時間 +1 秒', only: 'knight', delta: { taunt: 1 } },
  { id: 'meteor', name: '雙重流星', desc: '法師流星雨多打一次', only: 'mage', delta: { meteorHits: 1 } },
  { id: 'pierce', name: '貫穿之箭', desc: '遊俠穿透箭多射穿 1 個敵人', only: 'ranger', delta: { pierce: 1 } },
  { id: 'anthem', name: '激昂變奏', desc: '激昂樂章的加成 +10 個百分點', only: 'bard', delta: { anthem: 0.1 } },
  { id: 'rogue', name: '暗影之刃', desc: '刺客攻擊力 +25%', only: 'rogue', delta: { rogueAtk: 0.25 } },
];

export function applyCard(mods: Mods, card: Card): Mods {
  const next = { ...mods };
  for (const [k, v] of Object.entries(card.delta) as [keyof Mods, number][]) next[k] = mods[k] + v;
  return next;
}
