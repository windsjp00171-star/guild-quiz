import { h, type Navigate } from '../lib/dom';
import { readStore, removeStore, writeStore } from '../lib/storage';
import type { ClassKey } from '../quiz/config';
import type { ClassNumbers } from '../quiz/score';
import { createParty, joinParty, PartyFullError } from '../party/api';
import { NICKNAME_MAX, PENDING_PARTY_KEY } from '../party/config';
import { cleanNickname, NICK_KEY, normalizeCode } from '../party/identity';

/** 結果頁上的「建立小隊」或「加入小隊」區塊（只給剛測完的人看）。 */
export function partyPanel(nav: Navigate, classKey: ClassKey, scores: ClassNumbers): HTMLElement {
  const pending = normalizeCode(readStore('session', PENDING_PARTY_KEY) ?? '');
  const input = h('input', {
    class: 'nick',
    type: 'text',
    maxlength: String(NICKNAME_MAX),
    placeholder: `你的暱稱（最多 ${NICKNAME_MAX} 字）`,
    'aria-label': '暱稱',
    autocomplete: 'nickname',
    value: readStore('local', NICK_KEY) ?? '',
  });
  const btn = h('button', { class: 'btn btn-gold', type: 'button', 'data-tour': 'create-party' }, pending ? `加入小隊 ${pending}` : '建立小隊');
  const msg = h('p', { class: 'hint', role: 'alert' });

  btn.addEventListener('click', async () => {
    const nickname = cleanNickname(input.value);
    if (!nickname) {
      msg.textContent = `請輸入 1～${NICKNAME_MAX} 個字的暱稱`;
      return input.focus();
    }
    btn.setAttribute('disabled', '');
    msg.textContent = pending ? '加入中…' : '建立中…';
    try {
      writeStore('local', NICK_KEY, nickname);
      const code = pending ?? (await createParty(nickname, classKey, scores));
      if (pending) await joinParty(pending, nickname, classKey, scores);
      removeStore('session', PENDING_PARTY_KEY);
      nav(`/p/${code}`);
    } catch (e) {
      msg.textContent = e instanceof PartyFullError ? '這個小隊已經滿 4 人了，你可以自己建立一個新的小隊。' : '連線失敗，請稍後再試。';
      if (e instanceof PartyFullError) removeStore('session', PENDING_PARTY_KEY);
      btn.removeAttribute('disabled');
    }
  });

  return h(
    'section',
    { class: 'party-panel' },
    h('h2', {}, pending ? '加入朋友的小隊' : '組一支冒險小隊'),
    h('p', { class: 'hint' }, pending ? '取個暱稱，就能加入小隊。' : '最多 4 人，把連結丟給朋友，朋友測完就會入隊。'),
    h('div', { class: 'nick-row' }, input, btn),
    msg,
  );
}
