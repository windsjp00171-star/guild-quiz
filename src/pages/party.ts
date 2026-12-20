import { h, type Navigate, type Page } from '../lib/dom';
import { writeStore } from '../lib/storage';
import { fetchParty, type Member, type Party } from '../party/api';
import { PARTY_MAX, PENDING_PARTY_KEY } from '../party/config';
import { myDeviceId, normalizeCode } from '../party/identity';
import { CLASS_INFO } from '../quiz/copy';
import { artUrl, topBar } from './ui';

const REFRESH_MS = 5000;

function memberCard(m: Member, index: number, isMe: boolean): HTMLElement {
  const info = CLASS_INFO[m.classKey];
  return h(
    'li',
    { class: 'slot filled', style: `--c:${info.color};--soft:${info.colorSoft}` },
    h('img', { src: artUrl(m.classKey), alt: `${info.name}立繪`, width: '512', height: '683' }),
    h('strong', {}, m.nickname),
    h('span', {}, info.name + (index === 0 ? '・隊長' : '') + (isMe ? '・我' : '')),
  );
}

const emptySlot = () => h('li', { class: 'slot empty' }, h('span', {}, '等待隊友…'));

async function copyOrShare(url: string, text: string, note: HTMLElement): Promise<void> {
  try {
    if (navigator.share) return await navigator.share({ title: '冒險者公會', text, url });
    await navigator.clipboard.writeText(url);
    note.textContent = '已複製邀請連結';
  } catch (e) {
    if ((e as DOMException).name === 'AbortError') return;
    note.textContent = '無法自動複製，請手動長按上方連結複製。';
  }
}

function view(party: Party, me: string, nav: Navigate): HTMLElement {
  const isMember = party.members.some((m) => m.deviceId === me);
  const full = party.members.length >= PARTY_MAX;
  const leader = party.members[0]?.nickname ?? '冒險者';
  const slots = Array.from({ length: PARTY_MAX }, (_, i) =>
    party.members[i] ? memberCard(party.members[i], i, party.members[i].deviceId === me) : emptySlot(),
  );

  const inviteUrl = `${location.origin}/p/${party.code}`;
  const note = h('p', { class: 'hint', role: 'status' });
  const share = h('button', { class: 'btn btn-gold', type: 'button' }, '邀請朋友');
  share.addEventListener('click', () =>
    copyOrShare(inviteUrl, `${leader}的小隊還缺人！測出你的職業，一起加入冒險。`, note),
  );

  const join = h('button', { class: 'btn btn-gold', type: 'button', 'data-tour': 'join-party' }, '測驗後加入小隊');
  join.addEventListener('click', () => {
    writeStore('session', PENDING_PARTY_KEY, party.code);
    nav('/quiz');
  });

  const actions = isMember
    ? h(
        'div',
        { class: 'invite', 'data-tour': 'invite-link' },
        h('input', { class: 'nick', type: 'text', readonly: '', value: inviteUrl, 'aria-label': '邀請連結' }),
        share,
        note,
      )
    : full
      ? h('p', { class: 'hint' }, '這個小隊已滿，你可以自己建立一個新的。')
      : join;

  return h(
    'main',
    { class: 'party' },
    h('p', { class: 'eyebrow' }, `小隊代碼 ${party.code}`),
    h('h1', {}, `${leader}的小隊`),
    h('p', { class: 'lead' }, `${party.members.length} / ${PARTY_MAX} 人${full ? '・已滿' : '・還有空位'}`),
    h('ul', { class: 'slots', 'data-tour': 'party-members' }, ...slots),
    actions,
    h('a', { class: 'btn btn-gold', href: `/battle/${party.code}`, 'data-link': '', 'data-tour': 'start-battle' }, '出發冒險'),
    h('a', { class: 'link-btn', href: '/quiz', 'data-link': '' }, '自己再測一次／建立新小隊'),
  );
}

export const party: Page = (root, nav) => {
  const code = normalizeCode(location.pathname.split('/')[2] ?? '');
  const bar = topBar([
    { target: 'party-members', text: '這是小隊成員，最多 4 人，空位會等朋友加入。' },
    { target: 'invite-link', text: '把這條邀請連結傳給朋友，朋友測完職業就會自動入隊。' },
    { target: 'join-party', text: '還不是成員的話，按這裡先去測驗，測完就能加入。' },
    { target: 'start-battle', text: '按「出發冒險」進入自動戰鬥，空位會由傭兵補上。' },
  ]);
  const body = h('div', {}, h('main', { class: 'party' }, h('p', { class: 'hint' }, '載入小隊中…')));
  root.append(bar, body);

  if (!code) {
    body.replaceChildren(h('main', { class: 'party' }, h('h1', {}, '小隊代碼不正確'), h('a', { class: 'btn btn-gold', href: '/', 'data-link': '' }, '回首頁')));
    return;
  }

  const load = async () => {
    try {
      const [found, me] = await Promise.all([fetchParty(code), myDeviceId()]);
      if (!body.isConnected) return;
      if (!found) {
        body.replaceChildren(h('main', { class: 'party' }, h('h1', {}, '找不到這個小隊'), h('p', { class: 'lead' }, '連結可能打錯了，請向朋友再要一次。'), h('a', { class: 'btn btn-gold', href: '/', 'data-link': '' }, '回首頁')));
        return;
      }
      body.replaceChildren(view(found, me, nav));
    } catch {
      if (body.isConnected && !body.querySelector('.slots')) {
        body.replaceChildren(h('main', { class: 'party' }, h('h1', {}, '暫時連不上小隊'), h('p', { class: 'lead' }, '請檢查網路後重新整理。')));
      }
    }
  };

  void load();
  const timer = setInterval(() => (body.isConnected ? void load() : clearInterval(timer)), REFRESH_MS);
};
