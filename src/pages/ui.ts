import { h } from '../lib/dom';
import { startTour, type TourStep } from '../lib/tour';

/** 每頁右上角的「？ 教學」按鈕（Rule 15） */
export function topBar(steps: TourStep[]): HTMLElement {
  const help = h('button', { class: 'help-btn', type: 'button', 'data-tour': 'help' }, '？ 教學');
  help.addEventListener('click', () => startTour(steps));
  return h(
    'header',
    { class: 'topbar' },
    h('a', { class: 'brand', href: '/', 'data-link': '' }, '冒險者公會'),
    help,
  );
}

export const artUrl = (key: string) => `${import.meta.env.BASE_URL}art/${key}.webp`;
