import { h, type Page } from '../lib/dom';
import { fetchParty, logRun } from '../party/api';
import { normalizeCode } from '../party/identity';
import { BOSS_WAVE, TOTAL_WAVES } from '../game/config/battle';
import type { Card } from '../game/config/cards';
import { CLASS_INFO } from '../quiz/copy';
import type { Battle } from '../game/sim/battle';
import type { BattleEvent } from '../game/sim/types';
import { renderBattleCard } from '../share/battle-card';
import { artUrl, topBar } from './ui';

const SPEEDS = [1, 2];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function cardButton(c: Card, onPick: (id: string) => void): HTMLElement {
  const b = h('button', { class: 'upgrade', type: 'button' },
    h('strong', {}, c.name),
    h('span', {}, c.desc),
    c.only ? h('em', {}, `${CLASS_INFO[c.only].name}限定`) : h('em', {}, '全隊'),
  );
  b.addEventListener('click', () => onPick(c.id));
  return b;
}

function mvpOf(battle: Battle) {
  const mvp = battle.allies.reduce((a, b) => (b.damageDealt + b.healingDone > a.damageDealt + a.healingDone ? b : a));
  const who = battle.roster[battle.allies.indexOf(mvp)];
  const name = who.merc ? `傭兵${CLASS_INFO[who.classKey].name}` : (who.nickname ?? CLASS_INFO[who.classKey].name);
  return { mvp, name };
}

function summary(battle: Battle, logged: boolean | null, share: HTMLElement): HTMLElement {
  const { mvp, name } = mvpOf(battle);
  const title = battle.cleared ? '討伐成功！' : `倒在第 ${battle.waveReached} 波`;
  return h('div', { class: 'overlay' },
    h('div', { class: 'panel' },
      h('h2', {}, title),
      h('p', { class: 'lead' }, battle.cleared ? `暗影巨龍倒下了，用時 ${mmss(battle.time)}` : `撐了 ${mmss(battle.time)}，下次再挑戰`),
      h('p', {}, `MVP：${name}（輸出 ${Math.round(mvp.damageDealt)}・治療 ${Math.round(mvp.healingDone)}）`),
      logged === false ? h('p', { class: 'hint' }, '戰績暫時沒能記錄，不影響遊玩。') : h('span', {}),
      share,
      h('a', { class: 'btn btn-ghost', href: location.pathname, 'data-link': '' }, '再打一次'),
      h('a', { class: 'link-btn', href: '/', 'data-link': '' }, '回首頁'),
    ),
  );
}

/** 先把戰績卡畫好再開放按鈕：iOS 的分享選單必須在點擊當下呼叫，不能先等圖。 */
function shareButton(battle: Battle, leader: string, code: string): HTMLElement {
  const btn = h('button', { class: 'btn btn-gold', type: 'button', disabled: '', 'data-tour': 'battle-share' }, '分享戰績卡');
  const filename = '冒險者公會-戰績.png';
  void renderBattleCard(
    {
      leader, members: battle.roster, waveReached: battle.waveReached, cleared: battle.cleared,
      seconds: battle.time, mvp: mvpOf(battle).name,
    },
    artUrl, location.host, `${location.origin}/p/${code}`,
  ).then((blob) => {
    btn.removeAttribute('disabled');
    btn.addEventListener('click', async () => {
      const file = new File([blob], filename, { type: 'image/png' });
      const data = { files: [file], title: '冒險者公會', text: `我們的小隊打到${battle.cleared ? '通關' : `第 ${battle.waveReached} 波`}了，來加入！`, url: `${location.origin}/p/${code}` };
      try {
        if (navigator.canShare?.(data)) return await navigator.share(data);
      } catch (e) {
        if ((e as DOMException).name === 'AbortError') return;
      }
      const url = URL.createObjectURL(blob);
      h('a', { href: url, download: filename }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }, () => { btn.textContent = '戰績卡產生失敗'; });
  return btn;
}

export const battlePage: Page = (root, nav) => {
  const code = normalizeCode(location.pathname.split('/')[2] ?? '');
  const bar = topBar([
    { target: 'battle-wave', text: '這裡顯示目前第幾波，共 10 波，第 10 波是 Boss。' },
    { target: 'battle-speed', text: '戰鬥是自動的，按這裡可以切換 1 倍或 2 倍速度。' },
    { target: 'battle-share', text: '戰鬥結束後按這裡，把戰績卡分享給朋友，卡片會寫著還缺哪個職業。' },
    { target: 'battle-field', text: '左邊是你的小隊，右邊是敵人。Boss 出大招前會先跳出紅字預警。' },
  ]);
  const wave = h('span', { class: 'wave-tag', 'data-tour': 'battle-wave' }, '第 1 / 10 波');
  const speed = h('button', { class: 'btn btn-ghost speed', type: 'button', 'data-tour': 'battle-speed' }, '速度 1x');
  const field = h('div', { class: 'field', 'data-tour': 'battle-field' });
  const layer = h('div', {});
  root.append(bar, h('div', { class: 'hud' }, wave, speed), field, layer);

  if (!code) { nav('/', { replace: true }); return; }
  field.append(h('p', { class: 'hint' }, '集合小隊中…'));

  void (async () => {
    try {
      const party = await fetchParty(code);
      if (!party || !field.isConnected) { if (!party) nav('/', { replace: true }); return; }
      const [{ Battle, buildRoster }, { createRng }, { createBattleView }] = await Promise.all([
        import('../game/sim/battle'), import('../game/sim/rng'), import('../game/scenes/BattleScene'),
      ]);
      if (!field.isConnected) return;
      const rng = createRng(Date.now() >>> 0);
      const real = party.members.map((m) => ({ classKey: m.classKey, merc: false, nickname: m.nickname }));
      const battle = new Battle(buildRoster(real, rng), rng);
      field.replaceChildren();

      const pick = (id: string) => { layer.replaceChildren(); battle.pickCard(id); view.setPaused(false); };
      const onEvent = (e: BattleEvent) => {
        if (e.t === 'wave') wave.textContent = e.wave === BOSS_WAVE ? 'Boss 戰！' : `第 ${e.wave} / ${TOTAL_WAVES} 波`;
        if (e.t === 'offer') {
          layer.replaceChildren(h('div', { class: 'overlay' }, h('div', { class: 'panel' },
            h('h2', {}, '選一張強化卡'),
            h('div', { class: 'upgrades', 'data-tour': 'battle-cards' }, ...e.cards.map((c) => cardButton(c, pick))),
          )));
        }
        if (e.t === 'phase' && (e.phase === 'won' || e.phase === 'lost')) {
          const classes = battle.roster.map((r) => r.classKey);
          const share = shareButton(battle, party.members[0]?.nickname ?? '冒險者', code);
          layer.replaceChildren(summary(battle, null, share));
          void logRun(code, classes, real.length, battle.waveReached, battle.cleared).then((ok) => {
            if (!ok && layer.isConnected) layer.replaceChildren(summary(battle, false, share));
          });
        }
      };
      const view = createBattleView(field, battle, artUrl, onEvent);
      let i = 0;
      speed.addEventListener('click', () => {
        i = (i + 1) % SPEEDS.length;
        view.setSpeed(SPEEDS[i]);
        speed.textContent = `速度 ${SPEEDS[i]}x`;
      });
      const watch = setInterval(() => { if (!field.isConnected) { view.destroy(); clearInterval(watch); } }, 1000);
    } catch {
      field.replaceChildren(h('p', { class: 'hint' }, '暫時連不上小隊，請重新整理。'));
    }
  })();
};
