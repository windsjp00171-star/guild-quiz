import data from './questions.json';

export type ClassKey = 'knight' | 'healer' | 'mage' | 'rogue' | 'bard' | 'ranger';

export interface Option {
  text: string;
  main: ClassKey;
  sub: ClassKey;
}
export interface Question {
  text: string;
  options: Option[];
}

export const MAIN_POINTS = 2;
export const SUB_POINTS = 1;

// 平手規則 3 與六角圖軸的順序。題目與順序都在 questions.json，Python 平衡腳本讀同一份。
export const CLASS_ORDER = data.order as ClassKey[];
export const QUESTIONS = data.questions as Question[];

// 六角圖六個軸，與 CLASS_ORDER 一一對應
export const AXIS_LABELS: Record<ClassKey, string> = {
  knight: '守護',
  healer: '治癒',
  mage: '智慧',
  rogue: '速度',
  bard: '魅力',
  ranger: '探索',
};
