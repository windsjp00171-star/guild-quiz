import qrcode from 'qrcode-generator';
import { AXIS_LABELS, CLASS_ORDER, type ClassKey } from '../quiz/config';
import { CLASS_INFO } from '../quiz/copy';
import type { ClassNumbers } from '../quiz/score';

export const CARD_W = 1080;
export const CARD_H = 1350;
const GOLD = '#e6c27a';
const FONT = '"Noto Sans TC", "Inter", "PingFang TC", "Microsoft JhengHei", sans-serif';

type Ctx = CanvasRenderingContext2D;

function star(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.28;
    const a = (Math.PI / 4) * i - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

/** 固定種子的亂數：同一個職業每次畫出的星空一樣。 */
function rng(seed: number): () => number {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

export function drawBackground(ctx: Ctx, key: ClassKey): void {
  const { color, colorSoft } = CLASS_INFO[key];
  const bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, colorSoft);
  bg.addColorStop(1, '#0d0b1e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const glow = ctx.createRadialGradient(540, 480, 40, 540, 480, 520);
  glow.addColorStop(0, `${color}59`);
  glow.addColorStop(1, `${color}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const rand = rng(CLASS_ORDER.indexOf(key) + 7);
  ctx.fillStyle = GOLD;
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.15 + rand() * 0.45;
    star(ctx, 70 + rand() * (CARD_W - 140), 70 + rand() * (CARD_H - 140), 3 + rand() * 7);
  }
  ctx.globalAlpha = 1;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawFrame(ctx: Ctx, label = '職業卡'): void {
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 7;
  roundRect(ctx, 34, 34, CARD_W - 68, CARD_H - 68, 30);
  ctx.stroke();
  ctx.lineWidth = 2;
  roundRect(ctx, 58, 58, CARD_W - 116, CARD_H - 116, 20);
  ctx.stroke();

  ctx.fillStyle = GOLD;
  for (const [x, y] of [[34, 34], [CARD_W - 34, 34], [34, CARD_H - 34], [CARD_W - 34, CARD_H - 34]]) {
    star(ctx, x, y, 26);
  }
  for (const x of [CARD_W / 2]) {
    star(ctx, x, 34, 14);
    star(ctx, x, CARD_H - 34, 14);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 30px ${FONT}`;
  ctx.fillStyle = GOLD;
  ctx.fillText(`冒險者公會　${label}`, CARD_W / 2, 112);
}

function archPath(ctx: Ctx, cx: number, top: number, bottom: number, half: number): void {
  ctx.beginPath();
  ctx.moveTo(cx - half, bottom);
  ctx.lineTo(cx - half, top + half);
  ctx.arc(cx, top + half, half, Math.PI, 0);
  ctx.lineTo(cx + half, bottom);
  ctx.closePath();
}

function drawPortrait(ctx: Ctx, key: ClassKey, img: HTMLImageElement): void {
  const { color } = CLASS_INFO[key];
  archPath(ctx, 540, 160, 800, 330);
  const fill = ctx.createLinearGradient(0, 160, 0, 800);
  fill.addColorStop(0, `${color}33`);
  fill.addColorStop(1, '#ffffff10');
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.stroke();

  // 立繪不裁切，讓武器和披風可以蓋過拱門邊框，畫面比較有層次
  const h = 680;
  const w = (img.width / img.height) * h;
  ctx.drawImage(img, 540 - w / 2, 810 - h, w, h);
}

function drawTitle(ctx: Ctx, key: ClassKey): void {
  const info = CLASS_INFO[key];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 92px ${FONT}`;
  ctx.fillText(info.name, 540, 900);
  ctx.fillStyle = info.color;
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText(info.tagline, 540, 958);
}

function drawRadar(ctx: Ctx, key: ClassKey, scores: ClassNumbers, cx: number, cy: number, r: number): void {
  const color = CLASS_INFO[key].color;
  const point = (i: number, scale: number): [number, number] => {
    const a = -Math.PI / 2 + (Math.PI * 2 * i) / CLASS_ORDER.length;
    return [cx + Math.cos(a) * r * scale, cy + Math.sin(a) * r * scale];
  };
  const poly = (scale: (i: number) => number) => {
    ctx.beginPath();
    CLASS_ORDER.forEach((_, i) => ctx.lineTo(...point(i, scale(i))));
    ctx.closePath();
  };

  ctx.strokeStyle = `${GOLD}66`;
  ctx.lineWidth = 2;
  for (const ring of [1 / 3, 2 / 3, 1]) {
    poly(() => ring);
    ctx.stroke();
  }
  CLASS_ORDER.forEach((_, i) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(...point(i, 1));
    ctx.stroke();
  });

  poly((i) => Math.max(scores[CLASS_ORDER[i]], 6) / 100);
  ctx.fillStyle = `${color}59`;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  CLASS_ORDER.forEach((c, i) => {
    const own = c === key;
    ctx.font = `700 ${own ? 30 : 26}px ${FONT}`;
    ctx.fillStyle = own ? color : '#cfc9e6';
    ctx.fillText(AXIS_LABELS[c], ...point(i, 1.34));
  });
}

function drawPartners(ctx: Ctx, key: ClassKey): void {
  const info = CLASS_INFO[key];
  const rows: [string, ClassKey][] = [['最佳拍檔', info.best], ['冤家', info.rival]];
  ctx.textAlign = 'left';
  rows.forEach(([label, other], i) => {
    const y = 1020 + i * 92;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#b9b2d6';
    ctx.font = `400 28px ${FONT}`;
    ctx.fillText(label, 640, y);
    ctx.fillStyle = CLASS_INFO[other].color;
    ctx.font = `700 52px ${FONT}`;
    ctx.fillText(CLASS_INFO[other].name, 640, y + 56);
  });
}

function drawQr(ctx: Ctx, url: string): void {
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const n = qr.getModuleCount();
  const size = 140;
  const pad = 10;
  const x = 872;
  const y = 1120;
  const cell = size / n;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, x - pad, y - pad, size + pad * 2, size + pad * 2, 12);
  ctx.fill();
  ctx.fillStyle = '#14122b';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) ctx.fillRect(x + c * cell, y + r * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
}

export function drawFooter(ctx: Ctx, host: string, siteUrl: string): void {
  drawQr(ctx, siteUrl);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = GOLD;
  ctx.font = `600 26px ${FONT}`;
  ctx.fillText(host, 640, 1218);
  ctx.fillStyle = '#b9b2d6';
  ctx.font = `400 24px ${FONT}`;
  ctx.fillText('掃描來測你的職業', 640, 1256);
}

/** 中文用系統的繁中字型（iOS 苹方、Android Noto、Windows 正黑），只需等 Inter 載入。 */
export async function loadFonts(host: string): Promise<void> {
  await document.fonts.load('600 28px "Inter"', host);
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`立繪載入失敗：${src}`));
    img.src = src;
  });
}

export async function renderCard(
  key: ClassKey,
  scores: ClassNumbers,
  portraitUrl: string,
  host: string,
  siteUrl: string,
): Promise<Blob> {
  const [img] = await Promise.all([loadImage(portraitUrl), loadFonts(host)]);
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器不支援 Canvas');

  drawBackground(ctx, key);
  drawFrame(ctx);
  drawPortrait(ctx, key, img);
  drawTitle(ctx, key);
  drawRadar(ctx, key, scores, 290, 1122, 108);
  drawPartners(ctx, key);
  drawFooter(ctx, host, siteUrl);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('角色卡輸出失敗'))), 'image/png'),
  );
}
