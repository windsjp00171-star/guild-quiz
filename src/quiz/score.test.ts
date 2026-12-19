import { describe, expect, it } from 'vitest';
import { CLASS_ORDER, QUESTIONS, type ClassKey, type Question } from './config';
import { maxScores, scoreAnswers } from './score';

const OPTIONS_PER_QUESTION = 4;

function* allAnswerSets(): Generator<number[]> {
  const total = OPTIONS_PER_QUESTION ** QUESTIONS.length;
  for (let n = 0; n < total; n++) {
    const answers: number[] = [];
    let rest = n;
    for (let q = 0; q < QUESTIONS.length; q++) {
      answers.push(rest % OPTIONS_PER_QUESTION);
      rest = Math.floor(rest / OPTIONS_PER_QUESTION);
    }
    yield answers;
  }
}

function findAnswers(stage: string, extra: (answers: number[]) => boolean = () => true): number[] {
  for (const answers of allAnswerSets()) {
    if (scoreAnswers(answers).tieBreak === stage && extra(answers)) return answers;
  }
  throw new Error(`找不到走到「${stage}」的作答組合，題目設定可能已改變`);
}

describe('題目設定', () => {
  it('8 題、每題 4 選項、主副職業不同且皆為合法職業', () => {
    expect(QUESTIONS).toHaveLength(8);
    for (const q of QUESTIONS) {
      expect(q.options).toHaveLength(OPTIONS_PER_QUESTION);
      for (const o of q.options) {
        expect(CLASS_ORDER).toContain(o.main);
        expect(CLASS_ORDER).toContain(o.sub);
        expect(o.main).not.toBe(o.sub);
      }
    }
  });
});

describe('計分：主 +2、副 +1', () => {
  const qs: Question[] = [
    { text: 't', options: [{ text: 'a', main: 'mage', sub: 'rogue' }] },
  ];
  it('主職業 +2、副職業 +1', () => {
    const r = scoreAnswers([0], qs);
    expect(r.raw.mage).toBe(2);
    expect(r.raw.rogue).toBe(1);
    expect(r.classKey).toBe('mage');
  });
});

describe('平手規則（順序不可顛倒：主職業次數 → 第 8 題 → 固定順序）', () => {
  it('規則 1：同分時，被選為主職業次數多的勝出', () => {
    const answers = findAnswers('primary');
    const r = scoreAnswers(answers);
    const top = Math.max(...Object.values(r.raw));
    const tied = CLASS_ORDER.filter((c) => r.raw[c] === top);
    expect(tied.length).toBeGreaterThan(1);
    const mostMain = Math.max(...tied.map((c) => r.mainCount[c]));
    expect(r.mainCount[r.classKey]).toBe(mostMain);
    // 勝者必須是「主職業次數最多」的其中之一，而不是單純排在前面的職業
    expect(tied.filter((c) => r.mainCount[c] === mostMain)).toContain(r.classKey);
  });

  it('規則 2：仍平手時，若第 8 題所選的主職業在平手名單中就選它', () => {
    // 挑「固定順序會選到別人」的組合，才證明規則 2 真的發揮了作用
    const orderFirst = (answers: number[]): ClassKey => {
      const r = scoreAnswers(answers);
      const top = Math.max(...Object.values(r.raw));
      const topTied = CLASS_ORDER.filter((c) => r.raw[c] === top);
      const mostMain = Math.max(...topTied.map((c) => r.mainCount[c]));
      return topTied.filter((c) => r.mainCount[c] === mostMain)[0];
    };
    const answers = findAnswers(
      'last-answer',
      (a) => orderFirst(a) !== scoreAnswers(a).classKey,
    );
    const r = scoreAnswers(answers);
    const lastMain = QUESTIONS[7].options[answers[7]].main;
    expect(r.classKey).toBe(lastMain);
    expect(orderFirst(answers)).not.toBe(lastMain);
  });

  it('規則 3：以上都不分勝負，依 騎士→補師→法師→刺客→詩人→遊俠 取第一個', () => {
    const answers = findAnswers('order');
    const r = scoreAnswers(answers);
    const top = Math.max(...Object.values(r.raw));
    const stillTied = CLASS_ORDER.filter(
      (c) => r.raw[c] === top && r.mainCount[c] === Math.max(
        ...CLASS_ORDER.filter((x) => r.raw[x] === top).map((x) => r.mainCount[x]),
      ),
    );
    expect(stillTied.length).toBeGreaterThan(1);
    expect(r.classKey).toBe(stillTied[0]);
  });

  it('固定順序本身：騎士 補師 法師 刺客 詩人 遊俠', () => {
    expect(CLASS_ORDER).toEqual(['knight', 'healer', 'mage', 'rogue', 'bard', 'ranger']);
  });

  it('沒有平手時不套用任何規則', () => {
    const answers = [0, 0, 0, 0, 0, 0, 0, 0];
    expect(scoreAnswers(answers).tieBreak).toBe('none');
  });
});

describe('正規化成 0～100（六角圖）', () => {
  it('每個職業的滿分不同：只要每題都挑對該職業最有利的選項，就是 100', () => {
    const max = maxScores();
    for (const c of CLASS_ORDER) {
      const answers = QUESTIONS.map((q) => {
        const pts: number[] = q.options.map((o) => (o.main === c ? 2 : o.sub === c ? 1 : 0));
        return pts.indexOf(Math.max(...pts));
      });
      expect(scoreAnswers(answers).normalized[c]).toBe(100);
      expect(scoreAnswers(answers).raw[c]).toBe(max[c]);
    }
  });

  it('所有組合的分數都落在 0～100', () => {
    for (const answers of allAnswerSets()) {
      for (const v of Object.values(scoreAnswers(answers).normalized)) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(100);
      }
    }
  });
});

describe('輸入驗證', () => {
  it('題數不對或選項超出範圍就丟錯，不默默算出結果', () => {
    expect(() => scoreAnswers([0, 1])).toThrow();
    expect(() => scoreAnswers([0, 0, 0, 0, 0, 0, 0, 4])).toThrow();
    expect(() => scoreAnswers([0, 0, 0, 0, 0, 0, 0, -1])).toThrow();
    expect(() => scoreAnswers([0, 0, 0, 0, 0, 0, 0, 1.5])).toThrow();
  });
});

describe('平衡性（與 scripts/quiz_balance.py 同一組門檻）', () => {
  it('65,536 種作答下，每個職業占比都在 12%～22%', () => {
    const counts = Object.fromEntries(CLASS_ORDER.map((c) => [c, 0])) as Record<ClassKey, number>;
    let total = 0;
    for (const answers of allAnswerSets()) {
      counts[scoreAnswers(answers).classKey]++;
      total++;
    }
    for (const c of CLASS_ORDER) {
      expect(counts[c] / total, c).toBeGreaterThanOrEqual(0.12);
      expect(counts[c] / total, c).toBeLessThanOrEqual(0.22);
    }
  });
});
