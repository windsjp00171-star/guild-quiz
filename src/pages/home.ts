import { h, type Page } from '../lib/dom';
import { CLASS_ORDER } from '../quiz/config';
import { CLASS_INFO } from '../quiz/copy';
import { artUrl, topBar } from './ui';

export const home: Page = (root) => {
  const bar = topBar([
    { target: 'start-quiz', text: '按這裡開始。8 題生活小問題，沒有標準答案，選最像你的那個就好。' },
    { target: 'class-preview', text: '六種職業，你會成為其中一個。測完可以拿到專屬的角色卡。' },
  ]);

  const cards = CLASS_ORDER.map((key) => {
    const info = CLASS_INFO[key];
    const img = h('img', { src: artUrl(key), alt: `${info.name}立繪`, width: '512', height: '683', loading: 'lazy' });
    return h(
      'li',
      { class: 'class-chip', style: `--c:${info.color};--soft:${info.colorSoft}` },
      img,
      h('strong', {}, info.name),
      h('span', {}, info.tagline),
    );
  });

  root.append(
    bar,
    h(
      'main',
      { class: 'home' },
      h(
        'section',
        { class: 'hero' },
        h('p', { class: 'eyebrow' }, "ADVENTURERS' GUILD"),
        h('h1', {}, '你的職業', h('br'), '是什麼？'),
        h('p', { class: 'lead' }, '8 題生活情境題，測出你的 RPG 職業，領取一張可以分享的 Q 版角色卡。'),
        h('a', { class: 'btn btn-gold', href: '/quiz', 'data-link': '', 'data-tour': 'start-quiz' }, '開始測驗'),
        h('p', { class: 'hint' }, '約 1 分鐘・不用登入'),
      ),
      h('ul', { class: 'class-grid', 'data-tour': 'class-preview' }, ...cards),
    ),
  );
};
