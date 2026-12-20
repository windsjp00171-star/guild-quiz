import type { ClassKey } from '../../quiz/config';
import { CLASS_ORDER } from '../../quiz/config';
import {
  BASE_CRIT_RATE, BASIC_ATTACK_MULTIPLIER, BETWEEN_WAVE_HEAL_PCT, BOND_PER_EXTRA_REAL, BOSS_WAVE,
  CARD_CHOICES, CRIT_MULTIPLIER, ENEMY_GROWTH_PER_WAVE, MAX_BATTLE_SECONDS, MERCENARY_STAT_MULT,
  MIN_COOLDOWN_MULT, PARTY_SIZE, REVIVE_HP_PCT, TICK, TOTAL_WAVES, WAVE_INTRO_SECONDS,
} from '../config/battle';
import { applyCard, CARDS, NO_MODS, type Card, type Mods } from '../config/cards';
import { CLASS_CONFIG } from '../config/classes';
import { ENEMY_CONFIG, type BossSkill, type EnemyKind } from '../config/enemies';
import { waveEnemies } from '../config/waves';
import { pick, shuffle, type Rng } from './rng';
import type { BattleEvent, Phase, RosterEntry, Unit } from './types';

/** 小隊補滿 4 人：空位由傭兵補上，優先挑隊裡還沒有的職業（SPEC 6.3）。 */
export function buildRoster(real: RosterEntry[], rng: Rng): RosterEntry[] {
  const have = new Set(real.map((r) => r.classKey));
  const missing = shuffle(rng, CLASS_ORDER.filter((c) => !have.has(c)));
  const mercs = missing.slice(0, PARTY_SIZE - real.length).map((classKey) => ({ classKey, merc: true }));
  return [...real, ...mercs].sort((a, b) => Number(CLASS_CONFIG[a.classKey].row === 'back') - Number(CLASS_CONFIG[b.classKey].row === 'back'));
}

export class Battle {
  time = 0;
  wave = 0;
  phase: Phase = 'intro';
  allies: Unit[] = [];
  enemies: Unit[] = [];
  mods: Mods = NO_MODS;
  events: BattleEvent[] = [];
  offered: Card[] = [];
  private introLeft = 0;
  private tauntLeft = 0;
  private anthemLeft = 0;
  private bossCasts = 0;
  private telegraph: { skill: BossSkill; left: number } | null = null;
  private nextId = 1;
  private acc = 0;
  private readonly bond: number;

  constructor(readonly roster: RosterEntry[], private readonly rng: Rng, firstWave = 1) {
    const reals = roster.filter((r) => !r.merc).length;
    this.bond = 1 + BOND_PER_EXTRA_REAL * Math.max(0, reals - 1);
    this.allies = roster.map((r, slot) => this.makeAlly(r, slot));
    this.startWave(firstWave);
  }

  // ---------- 數值 ----------
  private allyBase(u: Unit) {
    const c = CLASS_CONFIG[u.kind as ClassKey];
    const m = u.merc ? MERCENARY_STAT_MULT : 1;
    return { c, m };
  }
  private maxHpOf(u: Unit): number {
    if (u.team === 'enemy') return u.maxHp;
    const { c, m } = this.allyBase(u);
    return Math.round(c.hp * m * this.bond * (1 + this.mods.hp));
  }
  atkOf(u: Unit): number {
    if (u.team === 'enemy') return this.enemyStat(u, 'atk');
    const { c, m } = this.allyBase(u);
    const rogue = u.kind === 'rogue' ? this.mods.rogueAtk : 0;
    const anthem = this.anthemLeft > 0 ? this.anthemBonus() : 0;
    return c.atk * m * this.bond * (1 + this.mods.atk + rogue + anthem);
  }
  defOf(u: Unit): number {
    if (u.team === 'enemy') return this.enemyStat(u, 'def');
    const { c, m } = this.allyBase(u);
    return c.def * m * this.bond * (1 + this.mods.def);
  }
  spdOf(u: Unit): number {
    if (u.team === 'enemy') return ENEMY_CONFIG[u.kind as EnemyKind].spd;
    const anthem = this.anthemLeft > 0 ? this.anthemBonus() : 0;
    return CLASS_CONFIG[u.kind as ClassKey].spd * (1 + this.mods.spd + anthem);
  }
  private critOf(u: Unit): number {
    return u.team === 'enemy' ? 0 : (u.kind === 'rogue' ? CLASS_CONFIG.rogue.critRate : BASE_CRIT_RATE) + this.mods.crit;
  }
  private enemyStat(u: Unit, stat: 'atk' | 'def'): number {
    return ENEMY_CONFIG[u.kind as EnemyKind][stat] * (1 + ENEMY_GROWTH_PER_WAVE * (this.wave - 1));
  }
  private anthemBonus(): number {
    const s = CLASS_CONFIG.bard.skill;
    return (s.kind === 'anthem' ? s.bonus : 0) + this.mods.anthem;
  }
  private cooldown(base: number): number {
    return base * Math.max(MIN_COOLDOWN_MULT, 1 + this.mods.cd);
  }

  // ---------- 建立 ----------
  private blank(team: 'ally' | 'enemy', kind: Unit['kind'], slot: number, merc: boolean, hp: number): Unit {
    return {
      id: this.nextId++, team, kind, merc, slot, maxHp: hp, hp, alive: true,
      attackTimer: 0, skillTimer: 0, stun: 0, damageDealt: 0, healingDone: 0,
    };
  }
  private makeAlly(r: RosterEntry, slot: number): Unit {
    const u = this.blank('ally', r.classKey, slot, r.merc, 1);
    u.maxHp = u.hp = this.maxHpOf(u);
    return u;
  }
  private startWave(n: number): void {
    this.wave = n;
    const scale = 1 + ENEMY_GROWTH_PER_WAVE * (n - 1);
    this.enemies = waveEnemies(n).map((k, slot) => this.blank('enemy', k, slot, false, Math.round(ENEMY_CONFIG[k].hp * scale)));
    for (const a of this.allies) Object.assign(a, { attackTimer: 0, skillTimer: 0, stun: 0 });
    this.tauntLeft = 0;
    this.anthemLeft = 0;
    this.bossCasts = 0;
    this.telegraph = null;
    this.introLeft = WAVE_INTRO_SECONDS;
    this.setPhase('intro');
    this.events.push({ t: 'wave', wave: n });
  }
  private setPhase(p: Phase): void {
    this.phase = p;
    this.events.push({ t: 'phase', phase: p });
  }

  // ---------- 外部介面 ----------
  /** 取走累積的事件（畫面用來播放動畫）。 */
  drain(): BattleEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  update(dt: number): void {
    this.acc += dt;
    let steps = 0;
    while (this.acc >= TICK && steps++ < 1000) {
      this.acc -= TICK;
      this.tick();
    }
  }

  pickCard(id: string): void {
    const card = this.offered.find((c) => c.id === id);
    if (this.phase !== 'picking' || !card) return;
    this.mods = applyCard(this.mods, card);
    for (const a of this.allies) {
      const before = a.maxHp;
      a.maxHp = this.maxHpOf(a);
      if (a.alive) a.hp = card.fullHeal ? a.maxHp : Math.min(a.maxHp, a.hp + (a.maxHp - before));
    }
    this.offered = [];
    this.reviveAndHeal();
    this.startWave(this.wave + 1);
  }

  get tauntActive(): boolean { return this.tauntLeft > 0; }
  get anthemActive(): boolean { return this.anthemLeft > 0; }
  get waveReached(): number { return this.wave; }
  get cleared(): boolean { return this.phase === 'won'; }
  get over(): boolean { return this.phase === 'won' || this.phase === 'lost'; }

  // ---------- 主迴圈 ----------
  private tick(): void {
    if (this.over || this.phase === 'picking') return;
    this.time += TICK;
    if (this.time > MAX_BATTLE_SECONDS) return this.setPhase('lost');
    if (this.phase === 'intro') {
      this.introLeft -= TICK;
      if (this.introLeft <= 0) this.setPhase('fighting');
      return;
    }
    this.tauntLeft = Math.max(0, this.tauntLeft - TICK);
    this.anthemLeft = Math.max(0, this.anthemLeft - TICK);
    for (const u of [...this.allies, ...this.enemies]) this.act(u);
    this.updateTelegraph();
    this.checkEnd();
  }

  private act(u: Unit): void {
    if (!u.alive) return;
    if (u.stun > 0) {
      u.stun = Math.max(0, u.stun - TICK);
      return;
    }
    u.attackTimer += TICK * this.spdOf(u);
    if (u.attackTimer >= 1) {
      u.attackTimer -= 1;
      this.basicAttack(u);
    }
    u.team === 'ally' ? this.allySkill(u) : this.bossSkill(u);
  }

  private liveEnemies = () => this.enemies.filter((e) => e.alive);
  private liveAllies = () => this.allies.filter((a) => a.alive);

  private basicAttack(u: Unit): void {
    const target = u.team === 'ally' ? this.pickEnemyTarget(u) : this.pickAllyTarget();
    if (!target) return;
    this.events.push({ t: 'attack', source: u.id, target: target.id });
    this.hit(u, target, BASIC_ATTACK_MULTIPLIER);
  }
  private pickEnemyTarget(u: Unit): Unit | undefined {
    const live = this.liveEnemies();
    if (u.kind === 'rogue') return live.reduce<Unit | undefined>((lo, e) => (!lo || e.hp < lo.hp ? e : lo), undefined);
    return live[0];
  }
  private pickAllyTarget(): Unit | undefined {
    const live = this.liveAllies();
    if (this.tauntLeft > 0) {
      const knight = live.find((a) => a.kind === 'knight');
      if (knight) return knight;
    }
    return live.length ? pick(this.rng, live) : undefined;
  }

  /** 傷害 = max(1, 攻擊力 × 倍率 − 防禦力)，暴擊 ×1.8。 */
  private hit(src: Unit, dst: Unit, mult: number): void {
    if (!dst.alive) return;
    if (dst.team === 'enemy' && this.rng() < ENEMY_CONFIG[dst.kind as EnemyKind].dodge) {
      this.events.push({ t: 'miss', target: dst.id });
      return;
    }
    const crit = this.rng() < this.critOf(src);
    let dmg = Math.max(1, this.atkOf(src) * mult - this.defOf(dst)) * (crit ? CRIT_MULTIPLIER : 1);
    if (dst.kind === 'knight' && this.tauntLeft > 0) {
      const s = CLASS_CONFIG.knight.skill;
      if (s.kind === 'taunt') dmg *= 1 - s.selfDamageReduction;
    }
    this.damage(src, dst, Math.max(1, Math.round(dmg)), crit);
  }
  private damage(src: Unit, dst: Unit, amount: number, crit: boolean): void {
    const dealt = Math.min(amount, dst.hp);
    dst.hp -= dealt;
    src.damageDealt += dealt;
    this.events.push({ t: 'damage', target: dst.id, amount, crit, source: src.id });
    if (dst.hp <= 0) {
      dst.alive = false;
      this.events.push({ t: 'death', id: dst.id });
    }
  }

  // ---------- 職業技能 ----------
  private allySkill(u: Unit): void {
    const s = CLASS_CONFIG[u.kind as ClassKey].skill;
    if (s.kind === 'none') return;
    u.skillTimer += TICK;
    if (u.skillTimer < this.cooldown(s.cooldown)) return;
    const name = CLASS_CONFIG[u.kind as ClassKey].skillName;

    if (s.kind === 'heal') {
      const hurt = this.liveAllies().filter((a) => a.hp < a.maxHp);
      if (!hurt.length) return; // 沒人受傷就保留技能
      const t = hurt.reduce((lo, a) => (a.hp / a.maxHp < lo.hp / lo.maxHp ? a : lo));
      const amount = Math.round(s.amount * (1 + this.mods.heal));
      const healed = Math.min(amount, t.maxHp - t.hp);
      t.hp += healed;
      u.healingDone += healed;
      this.events.push({ t: 'skill', source: u.id, name }, { t: 'heal', target: t.id, amount: healed, source: u.id });
    } else if (s.kind === 'taunt') {
      this.tauntLeft = s.duration + this.mods.taunt;
      this.events.push({ t: 'skill', source: u.id, name });
    } else if (s.kind === 'meteor') {
      this.events.push({ t: 'skill', source: u.id, name });
      for (let i = 0; i < s.hits + this.mods.meteorHits; i++) {
        for (const e of this.liveEnemies()) this.hit(u, e, s.multiplier);
      }
    } else if (s.kind === 'anthem') {
      this.anthemLeft = s.duration;
      this.events.push({ t: 'skill', source: u.id, name });
    } else if (s.kind === 'pierce') {
      this.events.push({ t: 'skill', source: u.id, name });
      for (const e of this.liveEnemies().slice(0, s.targets + this.mods.pierce)) this.hit(u, e, s.multiplier);
    }
    u.skillTimer = 0;
  }

  // ---------- Boss ----------
  private bossSkill(u: Unit): void {
    const cfg = ENEMY_CONFIG[u.kind as EnemyKind].bossSkills;
    if (!cfg || this.telegraph) return;
    u.skillTimer += TICK;
    if (u.skillTimer < cfg.cooldown) return;
    u.skillTimer = 0;
    const skill = cfg.list[this.bossCasts++ % cfg.list.length];
    this.telegraph = { skill, left: skill.telegraph };
    this.events.push({ t: 'telegraph', source: u.id, name: skill.name, seconds: skill.telegraph });
  }
  private updateTelegraph(): void {
    const tg = this.telegraph;
    const boss = this.enemies.find((e) => e.kind === 'boss' && e.alive);
    if (!tg) return;
    if (!boss) {
      this.telegraph = null;
      return;
    }
    tg.left -= TICK;
    if (tg.left > 0) return;
    this.telegraph = null;
    this.events.push({ t: 'skill', source: boss.id, name: tg.skill.name });
    const live = this.liveAllies();
    const front = [...live].sort((a, b) => Number(CLASS_CONFIG[a.kind as ClassKey].row === 'back') - Number(CLASS_CONFIG[b.kind as ClassKey].row === 'back') || a.slot - b.slot).slice(0, 2);
    for (const t of tg.skill.target === 'all' ? live : front) {
      this.hit(boss, t, tg.skill.multiplier);
      if (tg.skill.knockback && t.alive) {
        t.stun = tg.skill.knockback;
        this.events.push({ t: 'knockback', target: t.id });
      }
    }
  }

  // ---------- 勝負 ----------
  private checkEnd(): void {
    if (!this.liveAllies().length) return this.setPhase('lost');
    if (this.liveEnemies().length) return;
    if (this.wave >= TOTAL_WAVES || this.wave >= BOSS_WAVE) return this.setPhase('won');
    const pool = CARDS.filter((c) => !c.only || this.roster.some((r) => r.classKey === c.only));
    this.offered = shuffle(this.rng, pool).slice(0, CARD_CHOICES);
    this.setPhase('picking');
    this.events.push({ t: 'offer', cards: this.offered });
  }
  private reviveAndHeal(): void {
    for (const a of this.allies) {
      if (!a.alive) {
        a.alive = true;
        a.hp = Math.max(1, Math.round(a.maxHp * REVIVE_HP_PCT));
        this.events.push({ t: 'revive', id: a.id });
      } else {
        a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * BETWEEN_WAVE_HEAL_PCT));
      }
    }
  }
}
