import { describe, expect, it } from 'vitest';
import { CLASS_ORDER } from './config';
import { CLASS_INFO } from './copy';

const len = (s: string) => [...s.replace(/\s/g, '')].length;

describe('結果頁文案（SPEC 第 4 節）', () => {
  for (const c of CLASS_ORDER) {
    const info = CLASS_INFO[c];
    it(`${info.name}：標語 ≤10 字、描述 60～80 字`, () => {
      expect(len(info.tagline)).toBeLessThanOrEqual(10);
      expect(len(info.description)).toBeGreaterThanOrEqual(60);
      expect(len(info.description)).toBeLessThanOrEqual(80);
    });
    it(`${info.name}：最佳拍檔與冤家是別的職業，且不是同一個`, () => {
      expect(info.best).not.toBe(c);
      expect(info.rival).not.toBe(c);
      expect(info.best).not.toBe(info.rival);
    });
  }

  it('最佳拍檔、冤家都成對（A 的拍檔的拍檔還是 A），分享文案才不會自相矛盾', () => {
    for (const c of CLASS_ORDER) {
      expect(CLASS_INFO[CLASS_INFO[c].best].best).toBe(c);
      expect(CLASS_INFO[CLASS_INFO[c].rival].rival).toBe(c);
    }
  });
});
