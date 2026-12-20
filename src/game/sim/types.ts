import type { ClassKey } from '../../quiz/config';
import type { Card } from '../config/cards';
import type { EnemyKind } from '../config/enemies';

export type Team = 'ally' | 'enemy';
export type Phase = 'intro' | 'fighting' | 'picking' | 'won' | 'lost';

export interface Unit {
  id: number;
  team: Team;
  kind: ClassKey | EnemyKind;
  merc: boolean;
  slot: number; // 隊伍內由前到後的順序
  maxHp: number;
  hp: number;
  alive: boolean;
  attackTimer: number;
  skillTimer: number;
  stun: number; // 被擊退：這段時間內不能行動
  damageDealt: number;
  healingDone: number;
}

export interface RosterEntry {
  classKey: ClassKey;
  merc: boolean;
  nickname?: string;
}

export type BattleEvent =
  | { t: 'wave'; wave: number }
  | { t: 'attack'; source: number; target: number }
  | { t: 'damage'; target: number; amount: number; crit: boolean; source: number }
  | { t: 'miss'; target: number }
  | { t: 'heal'; target: number; amount: number; source: number }
  | { t: 'skill'; source: number; name: string }
  | { t: 'telegraph'; source: number; name: string; seconds: number }
  | { t: 'knockback'; target: number }
  | { t: 'death'; id: number }
  | { t: 'revive'; id: number }
  | { t: 'offer'; cards: Card[] }
  | { t: 'phase'; phase: Phase };
