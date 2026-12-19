import { describe, expect, it } from 'vitest';
import { decodeResult, encodeResult } from './result-url';

const scores = { knight: 100, healer: 50, mage: 0, rogue: 33, bard: 67, ranger: 80 };

describe('結果網址參數', () => {
  it('編碼後可以還原，分享連結才看得到同一張卡', () => {
    const qs = encodeResult('mage', scores);
    expect(decodeResult(new URLSearchParams(qs))).toEqual({ classKey: 'mage', scores });
  });

  it('職業不合法 → null（頁面會導回首頁，不畫出壞卡）', () => {
    expect(decodeResult(new URLSearchParams('c=dragon&s=1,2,3,4,5,6'))).toBeNull();
    expect(decodeResult(new URLSearchParams(''))).toBeNull();
  });

  it('能力值格式不對或超出 0～100 → 退回預設能力圖，職業仍保留', () => {
    for (const bad of ['1,2,3', 'a,b,c,d,e,f', '101,0,0,0,0,0', '-1,0,0,0,0,0', '1.5,0,0,0,0,0']) {
      const r = decodeResult(new URLSearchParams(`c=bard&s=${bad}`));
      expect(r?.classKey).toBe('bard');
      expect(r?.scores.bard).toBe(100);
    }
  });
});
