import { describe, expect, it } from 'vitest';
import { CODE_PATTERN } from './config';
import { cleanNickname, generateCode, normalizeCode } from './identity';

describe('小隊代碼', () => {
  it('產生的代碼一定符合資料庫的 check（否則寫入會被拒）', () => {
    for (let i = 0; i < 2000; i++) expect(generateCode()).toMatch(CODE_PATTERN);
  });
  it('使用者輸入容許大小寫與空白，但不合法的字元一律拒絕', () => {
    expect(normalizeCode(' abc234 ')).toBe('ABC234');
    for (const bad of ['', 'ABC12', 'ABC1234', 'ABCDE0', 'ABCDEI', 'ABCDEO', "AB'; --"]) {
      expect(normalizeCode(bad)).toBeNull();
    }
  });
});

describe('暱稱', () => {
  it('1～12 字（以字元計，不是位元組）', () => {
    expect(cleanNickname('  小明 ')).toBe('小明');
    expect(cleanNickname('一二三四五六七八九十甲乙')).toBe('一二三四五六七八九十甲乙');
    expect(cleanNickname('一二三四五六七八九十甲乙丙')).toBeNull();
    expect(cleanNickname('   ')).toBeNull();
  });
});
