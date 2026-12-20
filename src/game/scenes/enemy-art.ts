import type Phaser from 'phaser';

const SIZE = 128;

type Painter = (g: Phaser.GameObjects.Graphics) => void;

const eyes = (g: Phaser.GameObjects.Graphics, y: number, color = 0x20202a) => {
  g.fillStyle(0xffffff).fillCircle(50, y, 9).fillCircle(78, y, 9);
  g.fillStyle(color).fillCircle(52, y, 5).fillCircle(80, y, 5);
};

const PAINTERS: Record<string, Painter> = {
  slime: (g) => {
    g.fillStyle(0x4fc477).fillEllipse(64, 88, 108, 70).fillEllipse(64, 70, 84, 66);
    g.fillStyle(0x8be8a6, 0.8).fillEllipse(46, 62, 22, 12);
    eyes(g, 78);
  },
  goblin: (g) => {
    g.fillStyle(0x7a5a2c).fillRoundedRect(42, 78, 44, 40, 8);
    g.fillStyle(0x7bbf4a).fillTriangle(18, 56, 46, 40, 42, 70).fillTriangle(110, 56, 82, 40, 86, 70).fillCircle(64, 58, 28);
    eyes(g, 54, 0xb02020);
    g.fillStyle(0x2a2a2a).fillRect(54, 70, 20, 4);
  },
  bat: (g) => {
    g.fillStyle(0x6a3fa0).fillTriangle(8, 40, 52, 64, 36, 96).fillTriangle(120, 40, 76, 64, 92, 96);
    g.fillStyle(0x3d2466).fillEllipse(64, 70, 36, 46).fillTriangle(50, 40, 56, 58, 44, 58).fillTriangle(78, 40, 72, 58, 84, 58);
    g.fillStyle(0xffd34d).fillCircle(57, 66, 5).fillCircle(71, 66, 5);
  },
  gargoyle: (g) => {
    g.fillStyle(0x6b7280).fillTriangle(6, 30, 40, 60, 20, 100).fillTriangle(122, 30, 88, 60, 108, 100);
    g.fillStyle(0x9ca3af).fillRoundedRect(36, 50, 56, 66, 14).fillCircle(64, 42, 24);
    g.fillStyle(0x4b5563).fillTriangle(42, 28, 50, 8, 56, 30).fillTriangle(86, 28, 78, 8, 72, 30);
    g.fillStyle(0xff5a3c).fillCircle(56, 42, 5).fillCircle(72, 42, 5);
  },
  boss: (g) => {
    g.fillStyle(0x2a1745).fillTriangle(0, 50, 46, 70, 20, 112).fillTriangle(128, 50, 82, 70, 108, 112);
    g.fillStyle(0x3b2160).fillEllipse(64, 84, 68, 70).fillCircle(64, 44, 28);
    g.fillStyle(0x1b0f30).fillTriangle(44, 30, 38, 4, 56, 26).fillTriangle(84, 30, 90, 4, 72, 26);
    g.fillStyle(0xff3b3b).fillCircle(54, 42, 6).fillCircle(74, 42, 6);
    g.fillStyle(0xe9e4ff).fillTriangle(54, 58, 58, 68, 62, 58).fillTriangle(66, 58, 70, 68, 74, 58);
  },
};

/** 還沒有正式美術的敵人先用程式畫的剪影代替（SPEC 8.2 的素材到位後換成圖片）。 */
export function makeEnemyTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({}, false);
  for (const [kind, paint] of Object.entries(PAINTERS)) {
    if (scene.textures.exists(`enemy-${kind}`)) continue;
    g.clear();
    paint(g);
    g.generateTexture(`enemy-${kind}`, SIZE, SIZE);
  }
  g.destroy();
}
