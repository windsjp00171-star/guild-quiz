import Phaser from 'phaser';
import type { ClassKey } from '../../quiz/config';
import { CLASS_INFO } from '../../quiz/copy';
import { CLASS_CONFIG } from '../config/classes';
import { ENEMY_CONFIG, type EnemyKind } from '../config/enemies';
import type { Battle } from '../sim/battle';
import type { BattleEvent, Unit } from '../sim/types';
import { makeEnemyTextures } from './enemy-art';

export const VIEW_W = 720;
export const VIEW_H = 1280;
const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const ALLY_H = 190;
const ENEMY_H = 112;
const BOSS_H = 330;

// 畫面節奏（毫秒）
const LUNGE_MS = 90;
const FLASH_MS = 80;
const FLOAT_MS = 800;

interface View {
  unit: Unit;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  homeX: number;
  homeY: number;
  baseScale: number;
  baseTint: number | null;
}

export interface BattleView {
  setSpeed(n: number): void;
  setPaused(p: boolean): void;
  destroy(): void;
}

class BattleScene extends Phaser.Scene {
  private views = new Map<number, View>();
  private bars!: Phaser.GameObjects.Graphics;
  private warn?: Phaser.GameObjects.Text;
  paused = false;
  speed = 1;

  constructor(
    private readonly battle: Battle,
    private readonly artUrl: (k: ClassKey) => string,
    private readonly onEvent: (e: BattleEvent) => void,
  ) {
    super('battle');
  }

  preload(): void {
    for (const k of new Set(this.battle.roster.map((r) => r.classKey))) this.load.image(`ally-${k}`, this.artUrl(k));
  }

  create(): void {
    makeEnemyTextures(this);
    this.drawBackground();
    this.bars = this.add.graphics().setDepth(50);
    this.battle.allies.forEach((u, i) => this.addAlly(u, i));
    this.flush();
  }

  update(_: number, delta: number): void {
    if (!this.paused) this.battle.update((delta / 1000) * this.speed);
    this.flush();
    this.drawBars();
  }

  // ---------- 場景 ----------
  private drawBackground(): void {
    const g = this.add.graphics().setDepth(-10);
    g.fillGradientStyle(0x2a2060, 0x2a2060, 0x14122b, 0x14122b, 1).fillRect(0, 0, VIEW_W, VIEW_H);
    g.fillStyle(0x1d3a2c, 0.55).fillRect(0, 1020, VIEW_W, VIEW_H - 1020);
    g.lineStyle(3, 0xe6c27a, 0.35).lineBetween(0, 1020, VIEW_W, 1020);
    g.fillStyle(0xe6c27a, 0.5);
    for (let i = 0; i < 40; i++) g.fillCircle(Phaser.Math.Between(10, VIEW_W - 10), Phaser.Math.Between(10, 900), Phaser.Math.Between(1, 3));
  }

  private addAlly(u: Unit, i: number): void {
    const cfg = CLASS_CONFIG[u.kind as ClassKey];
    const x = cfg.row === 'front' ? 210 : 105;
    const y = 300 + i * 215;
    const sprite = this.add.image(x, y, `ally-${u.kind}`).setDepth(y);
    const baseScale = ALLY_H / sprite.height;
    sprite.setScale(baseScale);
    const merc = u.merc;
    const roster = this.battle.roster[i];
    const label = this.add.text(x, y + ALLY_H / 2 + 6, merc ? '傭兵' : (roster.nickname ?? CLASS_INFO[u.kind as ClassKey].name), {
      fontFamily: FONT, fontSize: '22px', color: merc ? '#b9b2d6' : '#ffffff', stroke: '#14122b', strokeThickness: 4,
    }).setOrigin(0.5, 0).setDepth(y);
    const baseTint = merc ? 0xc9cde6 : null;
    if (baseTint !== null) sprite.setTint(baseTint);
    this.register({ unit: u, sprite, label, homeX: x, homeY: y, baseScale, baseTint });
  }

  private spawnEnemies(): void {
    const list = this.battle.enemies;
    const boss = list.length === 1 && list[0].kind === 'boss';
    const perCol = 4;
    list.forEach((u, i) => {
      const col = Math.floor(i / perCol);
      const inCol = Math.min(perCol, list.length - col * perCol);
      const row = i % perCol;
      const x = boss ? 500 : 460 + col * 150;
      const y = boss ? 620 : 600 - (inCol - 1) * 100 + row * 200;
      const sprite = this.add.image(x, y, `enemy-${u.kind}`).setDepth(y).setFlipX(false);
      const baseScale = (boss ? BOSS_H : ENEMY_H) / sprite.height;
      sprite.setScale(baseScale).setAlpha(0);
      this.tweens.add({ targets: sprite, alpha: 1, x: { from: x + 60, to: x }, duration: 350 });
      const label = this.add.text(x, y + (boss ? BOSS_H : ENEMY_H) / 2, ENEMY_CONFIG[u.kind as EnemyKind].name, {
        fontFamily: FONT, fontSize: '18px', color: '#ffd9d9', stroke: '#14122b', strokeThickness: 4,
      }).setOrigin(0.5, 0).setDepth(y);
      this.register({ unit: u, sprite, label, homeX: x, homeY: y, baseScale, baseTint: null });
    });
  }

  private register(v: View): void {
    this.views.set(v.unit.id, v);
    this.tweens.add({
      targets: v.sprite, scaleY: v.baseScale * 1.03, duration: 900 + Math.random() * 400,
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Math.random() * 500,
    });
  }

  private drawBars(): void {
    this.bars.clear();
    for (const v of this.views.values()) {
      const u = v.unit;
      if (!u.alive) continue;
      const w = u.team === 'ally' ? 80 : u.kind === 'boss' ? 160 : 64;
      const x = v.sprite.x - w / 2;
      const y = v.sprite.y - v.sprite.displayHeight / 2 - 14;
      this.bars.fillStyle(0x000000, 0.6).fillRect(x - 1, y - 1, w + 2, 9);
      this.bars.fillStyle(u.team === 'ally' ? 0x56d17a : 0xe0524d).fillRect(x, y, (w * u.hp) / u.maxHp, 7);
    }
  }

  // ---------- 事件 ----------
  private flush(): void {
    for (const e of this.battle.drain()) {
      this.handle(e);
      this.onEvent(e);
    }
  }

  private handle(e: BattleEvent): void {
    switch (e.t) {
      case 'wave': this.onWave(); break;
      case 'attack': this.lunge(e.source, e.target); break;
      case 'damage': this.onDamage(e.target, e.amount, e.crit); break;
      case 'miss': this.floatAt(e.target, 'MISS', '#9ca3af', 26); break;
      case 'heal': this.floatAt(e.target, `+${e.amount}`, '#6ee7a0', 30); break;
      case 'skill': this.onSkill(e.source, e.name); break;
      case 'telegraph': this.onTelegraph(e.name, e.seconds); break;
      case 'knockback': this.knock(e.target); break;
      case 'death': this.onDeath(e.id); break;
      case 'revive': this.onRevive(e.id); break;
      default: break;
    }
  }

  private onWave(): void {
    for (const [id, v] of this.views) {
      if (v.unit.team === 'enemy') {
        v.sprite.destroy();
        v.label.destroy();
        this.views.delete(id);
      }
    }
    this.spawnEnemies();
  }

  private lunge(sourceId: number, targetId: number): void {
    const s = this.views.get(sourceId);
    const t = this.views.get(targetId);
    if (!s || !t) return;
    const dx = Math.sign(t.sprite.x - s.sprite.x) * 36;
    this.tweens.add({ targets: s.sprite, x: s.homeX + dx, duration: LUNGE_MS, yoyo: true, ease: 'Quad.easeOut' });
  }

  private onDamage(id: number, amount: number, crit: boolean): void {
    const v = this.views.get(id);
    if (!v) return;
    this.floatAt(id, crit ? `${amount}!` : String(amount), crit ? '#ffd34d' : '#ffffff', crit ? 44 : 28);
    v.sprite.setTintFill(0xffffff);
    this.time.delayedCall(FLASH_MS, () => {
      if (!v.sprite.active || !v.unit.alive) return;
      v.baseTint === null ? v.sprite.clearTint() : v.sprite.setTint(v.baseTint);
    });
    this.tweens.add({ targets: v.sprite, x: v.homeX + Phaser.Math.Between(-6, 6), duration: 40, yoyo: true });
  }

  private onSkill(id: number, name: string): void {
    const v = this.views.get(id);
    if (!v) return;
    const color = v.unit.team === 'ally' ? 0xe6c27a : 0xff5a5a;
    const ring = this.add.circle(v.sprite.x, v.sprite.y, 24).setStrokeStyle(5, color).setDepth(90);
    this.tweens.add({ targets: ring, scale: 4, alpha: 0, duration: 450, onComplete: () => ring.destroy() });
    this.floatAt(id, name, v.unit.team === 'ally' ? '#e6c27a' : '#ff8a8a', 28, -70);
    if (v.unit.kind === 'boss') this.cameras.main.shake(260, 0.012);
  }

  private onTelegraph(name: string, seconds: number): void {
    this.warn?.destroy();
    const t = this.add.text(VIEW_W / 2, 120, `⚠ ${name}！`, {
      fontFamily: FONT, fontSize: '56px', color: '#ff5a5a', stroke: '#14122b', strokeThickness: 8, fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(200);
    this.warn = t;
    this.tweens.add({ targets: t, alpha: 0.25, duration: 200, yoyo: true, repeat: -1 });
    this.time.delayedCall(seconds * 1000, () => t.destroy());
  }

  private knock(id: number): void {
    const v = this.views.get(id);
    if (v) this.tweens.add({ targets: v.sprite, x: v.homeX - 40, duration: 120, yoyo: true });
  }

  private onDeath(id: number): void {
    const v = this.views.get(id);
    if (!v) return;
    v.label.setAlpha(0.5);
    if (v.unit.team === 'ally') {
      v.sprite.setTint(0x555566).setAlpha(0.4).setAngle(14);
      return;
    }
    this.tweens.add({
      targets: [v.sprite, v.label], alpha: 0, duration: 350,
      onComplete: () => { v.sprite.destroy(); v.label.destroy(); },
    });
    this.tweens.add({ targets: v.sprite, scale: v.baseScale * 0.6, y: v.homeY + 20, duration: 350 });
  }

  private onRevive(id: number): void {
    const v = this.views.get(id);
    if (!v) return;
    v.baseTint === null ? v.sprite.clearTint() : v.sprite.setTint(v.baseTint);
    v.sprite.setAlpha(1).setAngle(0);
    v.label.setAlpha(1);
    this.floatAt(id, '復活', '#6ee7a0', 26);
  }

  private floatAt(id: number, text: string, color: string, size: number, dy = -20): void {
    const v = this.views.get(id);
    if (!v) return;
    const t = this.add.text(v.sprite.x + Phaser.Math.Between(-12, 12), v.sprite.y + dy, text, {
      fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#14122b', strokeThickness: 5, fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(300);
    this.tweens.add({ targets: t, y: t.y - 70, alpha: 0, duration: FLOAT_MS, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }
}

export function createBattleView(
  parent: HTMLElement,
  battle: Battle,
  artUrl: (k: ClassKey) => string,
  onEvent: (e: BattleEvent) => void,
): BattleView {
  const scene = new BattleScene(battle, artUrl, onEvent);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: VIEW_W,
    height: VIEW_H,
    backgroundColor: '#14122b',
    audio: { noAudio: true },
    banner: false,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene,
  });
  return {
    setSpeed(n) {
      scene.speed = n;
      scene.tweens.timeScale = n;
      scene.time.timeScale = n;
    },
    setPaused(p) {
      scene.paused = p;
      if (p) scene.tweens.pauseAll(); else scene.tweens.resumeAll();
    },
    destroy: () => game.destroy(true),
  };
}
