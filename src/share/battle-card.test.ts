import { describe, expect, it } from 'vitest';
import { CLASS_ORDER } from '../quiz/config';
import { missingClass } from './battle-card';

const real = (...keys: (typeof CLASS_ORDER)[number][]) => keys.map((classKey) => ({ classKey, merc: false }));

describe('戰績卡「還缺一個…」', () => {
  it('只會挑小隊裡沒有真人的職業', () => {
    const members = [...real('knight', 'healer', 'mage'), { classKey: 'rogue' as const, merc: true }];
    for (let i = 0; i < 50; i++) expect(['rogue', 'bard', 'ranger']).toContain(missingClass(members));
  });
  it('傭兵不算「有」，否則會漏掉最需要補的職業', () => {
    expect(missingClass([{ classKey: 'bard', merc: true }], () => 0.99)).toBe('ranger');
  });
});
