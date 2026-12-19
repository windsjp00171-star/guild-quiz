import {
  CLASS_ORDER,
  MAIN_POINTS,
  QUESTIONS,
  SUB_POINTS,
  type ClassKey,
  type Question,
} from './config';

export type TieBreak = 'none' | 'primary' | 'last-answer' | 'order';
export type ClassNumbers = Record<ClassKey, number>;

export interface QuizResult {
  classKey: ClassKey;
  raw: ClassNumbers;
  mainCount: ClassNumbers;
  normalized: ClassNumbers;
  tieBreak: TieBreak;
}

const zero = (): ClassNumbers => ({ knight: 0, healer: 0, mage: 0, rogue: 0, bard: 0, ranger: 0 });

/** 每個職業的理論滿分（每題挑對它最有利的選項）。各職業不同，所以要分別正規化。 */
export function maxScores(questions: Question[] = QUESTIONS): ClassNumbers {
  const max = zero();
  for (const q of questions) {
    for (const c of CLASS_ORDER) {
      max[c] += Math.max(
        ...q.options.map((o) => (o.main === c ? MAIN_POINTS : o.sub === c ? SUB_POINTS : 0)),
      );
    }
  }
  return max;
}

function assertValid(answers: number[], questions: Question[]): void {
  if (answers.length !== questions.length) {
    throw new Error(`作答數量不符：需要 ${questions.length} 題，收到 ${answers.length} 題`);
  }
  answers.forEach((a, i) => {
    if (!Number.isInteger(a) || a < 0 || a >= questions[i].options.length) {
      throw new Error(`第 ${i + 1} 題的選項無效：${a}`);
    }
  });
}

export function scoreAnswers(answers: number[], questions: Question[] = QUESTIONS): QuizResult {
  assertValid(answers, questions);
  const raw = zero();
  const mainCount = zero();
  answers.forEach((a, i) => {
    const { main, sub } = questions[i].options[a];
    raw[main] += MAIN_POINTS;
    raw[sub] += SUB_POINTS;
    mainCount[main] += 1;
  });

  const top = Math.max(...CLASS_ORDER.map((c) => raw[c]));
  let tied = CLASS_ORDER.filter((c) => raw[c] === top);
  let tieBreak: TieBreak = 'none';

  if (tied.length > 1) {
    // (1) 被選為主職業的次數
    const mostMain = Math.max(...tied.map((c) => mainCount[c]));
    const byMain = tied.filter((c) => mainCount[c] === mostMain);
    if (byMain.length < tied.length) tieBreak = 'primary';
    tied = byMain;
  }
  if (tied.length > 1) {
    // (2) 最後一題所選選項的主職業，在名單裡就選它
    const last = questions[questions.length - 1].options[answers[answers.length - 1]].main;
    if (tied.includes(last)) {
      tied = [last];
      tieBreak = 'last-answer';
    }
  }
  if (tied.length > 1) {
    // (3) 固定順序取第一個（tied 本來就依 CLASS_ORDER 排列）
    tied = [tied[0]];
    tieBreak = 'order';
  }

  const max = maxScores(questions);
  const normalized = zero();
  for (const c of CLASS_ORDER) normalized[c] = Math.round((raw[c] / max[c]) * 100);
  return { classKey: tied[0], raw, mainCount, normalized, tieBreak };
}
