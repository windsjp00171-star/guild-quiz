import { h, type Page } from '../lib/dom';
import { CLASS_INFO } from '../quiz/copy';
import { decodeResult } from '../quiz/result-url';
import { renderCard } from '../share/card';
import { partyPanel } from './party-panel';
import { FROM_QUIZ_KEY } from './quiz';
import { artUrl, topBar } from './ui';

function tookTestHere(): boolean {
  try {
    return sessionStorage.getItem(FROM_QUIZ_KEY) === '1';
  } catch {
    return false;
  }
}

function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const result: Page = (root, nav, params) => {
  const decoded = decodeResult(params);
  if (!decoded) return nav('/', { replace: true });
  const { classKey, scores } = decoded;
  const info = CLASS_INFO[classKey];
  const best = CLASS_INFO[info.best];
  const rival = CLASS_INFO[info.rival];
  const mine = tookTestHere();

  const shareUrl = `${location.origin}/result?${params.toString()}`;
  const shareText = `我是「${info.name}」！${info.tagline}。我的最佳拍檔是${best.name}，快去找一個！`;
  const filename = `guild-card-${classKey}.png`;

  const shareBtn = h('button', { class: 'btn btn-gold', type: 'button', 'data-tour': 'share-card', disabled: '' }, '分享角色卡');
  const saveBtn = h('button', { class: 'btn btn-ghost', type: 'button', disabled: '' }, '下載圖片');
  const status = h('p', { class: 'hint', role: 'status' }, '角色卡繪製中…');
  const slot = h('div', { class: 'card-slot', 'data-tour': 'card', style: `--c:${info.color}` });

  const bar = topBar([
    { target: 'card', text: '這是你的專屬角色卡，六角圖是你在六種個性上的分數。' },
    { target: 'share-card', text: '按這裡分享給朋友。手機會跳出分享選單；電腦或不支援時會直接下載圖片。' },
    ...(mine ? [{ target: 'create-party', text: '想和朋友一起冒險？取個暱稱就能建立小隊，再把連結傳給朋友。' }] : []),
    { target: 'retake', text: '想看看自己還有沒有別的面向，可以再測一次。' },
  ]);

  root.append(
    bar,
    h(
      'main',
      { class: 'result' },
      slot,
      h(
        'section',
        { class: 'result-info', style: `--c:${info.color}` },
        h('p', { class: 'eyebrow' }, mine ? '你的職業是' : '這位冒險者的職業是'),
        h('h1', {}, info.name),
        h('p', { class: 'tagline' }, info.tagline),
        h('p', { class: 'desc' }, info.description),
        h(
          'dl',
          { class: 'pairs' },
          h('div', {}, h('dt', {}, '最佳拍檔'), h('dd', { style: `color:${best.color}` }, best.name)),
          h('div', {}, h('dt', {}, '冤家'), h('dd', { style: `color:${rival.color}` }, rival.name)),
        ),
        h('div', { class: 'actions' }, shareBtn, saveBtn),
        status,
        ...(mine ? [partyPanel(nav, classKey, scores)] : []),
        h('a', { class: mine ? 'btn btn-ghost' : 'btn btn-gold', href: '/quiz', 'data-link': '', 'data-tour': 'retake' }, mine ? '再測一次' : '我也要測'),
      ),
    ),
  );

  renderCard(classKey, scores, artUrl(classKey), location.host, location.origin + '/')
    .then((blob) => {
      const img = h('img', { alt: `${info.name}角色卡：${info.tagline}`, width: '1080', height: '1350' });
      img.src = URL.createObjectURL(blob);
      slot.replaceChildren(img);
      status.textContent = '';
      shareBtn.removeAttribute('disabled');
      saveBtn.removeAttribute('disabled');

      saveBtn.addEventListener('click', () => download(blob, filename));
      shareBtn.addEventListener('click', async () => {
        const file = new File([blob], filename, { type: 'image/png' });
        const data = { files: [file], title: '冒險者公會', text: shareText, url: shareUrl };
        try {
          if (navigator.canShare?.(data)) await navigator.share(data);
          else download(blob, filename);
        } catch (e) {
          if ((e as DOMException).name === 'AbortError') return; // 使用者自己取消
          download(blob, filename);
          status.textContent = '無法開啟分享選單，已改為下載圖片。';
        }
      });
    })
    .catch(() => {
      status.textContent = '角色卡產生失敗，請重新整理頁面再試一次。';
    });
};
