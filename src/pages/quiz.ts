import { h, type Page } from '../lib/dom';
import { QUESTIONS } from '../quiz/config';
import { encodeResult } from '../quiz/result-url';
import { scoreAnswers } from '../quiz/score';
import { topBar } from './ui';

export const FROM_QUIZ_KEY = 'guild-quiz:took-test';

function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const quiz: Page = (root, nav) => {
  // 選項顯示順序每題隨機，但整輪測驗固定（按「上一題」回去不會再換位置）
  const orders = QUESTIONS.map((q) => shuffled(q.options.length));
  const answers: number[] = [];
  let step = 0;

  const bar = topBar([
    { target: 'quiz-progress', text: '這裡是目前的進度，一共 8 題。' },
    { target: 'quiz-options', text: '點選最像你的那一項，會自動跳到下一題。選項位置每次都不一樣。' },
  ]);
  const main = h('main', { class: 'quiz' });
  root.append(bar, main);

  const finish = () => {
    const r = scoreAnswers(answers);
    try {
      sessionStorage.setItem(FROM_QUIZ_KEY, '1');
    } catch {
      /* 讀寫不到就當作沒有；只影響結果頁要不要多顯示「我也要測」 */
    }
    nav(`/result?${encodeResult(r.classKey, r.normalized)}`);
  };

  const draw = () => {
    const q = QUESTIONS[step];
    const options = orders[step].map((optIndex, pos) => {
      const btn = h(
        'button',
        { class: 'option', type: 'button' },
        h('span', { class: 'badge' }, 'ABCD'[pos]),
        h('span', {}, q.options[optIndex].text),
      );
      btn.addEventListener('click', () => {
        if (main.classList.contains('locked')) return;
        main.classList.add('locked');
        btn.classList.add('picked');
        answers[step] = optIndex;
        setTimeout(() => {
          main.classList.remove('locked');
          if (step === QUESTIONS.length - 1) return finish();
          step += 1;
          draw();
        }, 260);
      });
      return btn;
    });

    const back = h('button', { class: 'link-btn', type: 'button' }, '← 上一題');
    back.addEventListener('click', () => {
      step -= 1;
      draw();
    });
    const pct = ((step + 1) / QUESTIONS.length) * 100;
    main.replaceChildren(
      h(
        'div',
        { class: 'progress', 'data-tour': 'quiz-progress' },
        h('span', {}, `第 ${step + 1} / ${QUESTIONS.length} 題`),
        h('div', { class: 'track', role: 'progressbar', 'aria-valuenow': String(step + 1), 'aria-valuemax': String(QUESTIONS.length) }, h('i', { style: `width:${pct}%` })),
      ),
      h('h2', { class: 'question' }, q.text),
      h('div', { class: 'options', 'data-tour': 'quiz-options' }, ...options),
      step > 0 ? back : h('span'),
    );
  };
  draw();
};
