import { h } from './dom';

export interface TourStep {
  /** 對應 data-tour 屬性的值（不用 id / class，改版時教學才不會默默壞掉） */
  target: string;
  text: string;
}

const find = (name: string) => document.querySelector<HTMLElement>(`[data-tour="${name}"]`);

/** 聚焦式教學：把目標框出來，其餘壓暗，一步一步說明。 */
export function startTour(steps: TourStep[]): void {
  const list = steps.filter((s) => find(s.target));
  if (list.length === 0) return;
  let i = 0;

  const spot = h('div', { class: 'tour-spot' });
  const text = h('p', { class: 'tour-text' });
  const count = h('span', { class: 'tour-count' });
  const skip = h('button', { class: 'tour-skip', type: 'button' }, '略過');
  const next = h('button', { class: 'tour-next', type: 'button' });
  const tip = h(
    'div',
    { class: 'tour-tip', role: 'dialog', 'aria-label': '操作教學' },
    text,
    h('div', { class: 'tour-row' }, count, skip, next),
  );
  const layer = h('div', { class: 'tour-layer' }, spot, tip);

  const place = () => {
    const el = find(list[i].target);
    if (!el) return close();
    const r = el.getBoundingClientRect();
    const pad = 8;
    Object.assign(spot.style, {
      top: `${r.top - pad}px`,
      left: `${r.left - pad}px`,
      width: `${r.width + pad * 2}px`,
      height: `${r.height + pad * 2}px`,
    });
    const below = r.bottom + 16 + 150 < window.innerHeight;
    tip.style.top = below ? `${r.bottom + 16}px` : '';
    tip.style.bottom = below ? '' : `${window.innerHeight - r.top + 16}px`;
  };

  const show = () => {
    text.textContent = list[i].text;
    count.textContent = `${i + 1} / ${list.length}`;
    next.textContent = i === list.length - 1 ? '完成' : '下一步';
    find(list[i].target)?.scrollIntoView({ block: 'center', behavior: 'instant' });
    place();
    next.focus();
  };

  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
  function close() {
    window.removeEventListener('resize', place);
    window.removeEventListener('keydown', onKey);
    layer.remove();
  }

  next.addEventListener('click', () => (i === list.length - 1 ? close() : (i++, show())));
  skip.addEventListener('click', close);
  window.addEventListener('resize', place);
  window.addEventListener('keydown', onKey);
  document.body.append(layer);
  show();
}
