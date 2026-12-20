import { CLASS_ORDER, type ClassKey } from '../quiz/config';
import { CLASS_INFO } from '../quiz/copy';
import { CARD_H, CARD_W, drawBackground, drawFooter, drawFrame, loadFonts, loadImage } from './card';

const GOLD = '#e6c27a';
const FONT = '"Noto Sans TC", "Inter", "PingFang TC", "Microsoft JhengHei", sans-serif';
const COLS = 4;
const PORTRAIT_W = 224;
const PORTRAIT_H = 298; // 立繪 512×683 的比例
const GAP = 16;

export interface BattleCardData {
  leader: string;
  members: { classKey: ClassKey; merc: boolean; nickname?: string }[];
  waveReached: number;
  cleared: boolean;
  seconds: number;
  mvp: string;
}

/** 小隊裡沒有真人的職業，隨機挑一個當「還缺…」。四種真人都不同時還有 2 種可挑。 */
export function missingClass(members: BattleCardData['members'], rand: () => number = Math.random): ClassKey {
  const have = new Set(members.filter((m) => !m.merc).map((m) => m.classKey));
  const missing = CLASS_ORDER.filter((c) => !have.has(c));
  return missing[Math.floor(rand() * missing.length)] ?? CLASS_ORDER[0];
}

function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  let t = text;
  while (t.length > 1 && ctx.measureText(t).width > max) t = t.slice(0, -1);
  return t === text ? t : `${t}…`;
}

export async function renderBattleCard(
  data: BattleCardData,
  portrait: (k: ClassKey) => string,
  host: string,
  siteUrl: string,
  need: ClassKey = missingClass(data.members),
): Promise<Blob> {
  const keys = [...new Set(data.members.map((m) => m.classKey))];
  const [imgs] = await Promise.all([Promise.all(keys.map((k) => loadImage(portrait(k)))), loadFonts(host)]);
  const byKey = new Map(keys.map((k, i) => [k, imgs[i]]));

  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器不支援 Canvas');

  drawBackground(ctx, data.members[0]?.classKey ?? 'knight');
  drawFrame(ctx, '戰績卡');

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3efe2';
  ctx.font = `700 64px ${FONT}`;
  ctx.fillText(fit(ctx, `${data.leader}的小隊`, 880), CARD_W / 2, 220);

  const rowW = COLS * PORTRAIT_W + (COLS - 1) * GAP;
  const x0 = (CARD_W - rowW) / 2;
  const y0 = 300;
  data.members.slice(0, COLS).forEach((m, i) => {
    const x = x0 + i * (PORTRAIT_W + GAP);
    ctx.save();
    ctx.globalAlpha = m.merc ? 0.55 : 1;
    ctx.drawImage(byKey.get(m.classKey)!, x, y0, PORTRAIT_W, PORTRAIT_H);
    ctx.restore();
    ctx.fillStyle = m.merc ? '#b9b2d6' : '#f3efe2';
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText(fit(ctx, m.merc ? '傭兵' : (m.nickname ?? CLASS_INFO[m.classKey].name), PORTRAIT_W), x + PORTRAIT_W / 2, y0 + PORTRAIT_H + 40);
  });

  const m = Math.floor(data.seconds / 60);
  const s = String(Math.floor(data.seconds % 60)).padStart(2, '0');
  ctx.fillStyle = data.cleared ? GOLD : '#f3efe2';
  ctx.font = `700 88px ${FONT}`;
  ctx.fillText(data.cleared ? '討伐暗影巨龍！' : `打到第 ${data.waveReached} 波`, CARD_W / 2, 790);
  ctx.fillStyle = '#b9b2d6';
  ctx.font = `400 32px ${FONT}`;
  ctx.fillText(`${data.cleared ? '通關' : '撐了'}用時 ${m}:${s}`, CARD_W / 2, 875);
  ctx.fillStyle = '#f3efe2';
  ctx.font = `600 38px ${FONT}`;
  ctx.fillText(fit(ctx, `MVP：${data.mvp}`, 880), CARD_W / 2, 960);

  ctx.fillStyle = GOLD;
  ctx.font = `700 46px ${FONT}`;
  ctx.fillText(`還缺一個${CLASS_INFO[need].name}！`, CARD_W / 2, 1040);

  drawFooter(ctx, host, siteUrl);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('戰績卡輸出失敗'))), 'image/png'),
  );
}
