import { CLASS_ORDER, type ClassKey } from './config';
import type { ClassNumbers } from './score';

export interface SharedResult {
  classKey: ClassKey;
  scores: ClassNumbers;
}

/** 網址參數是任何人都能改的輸入：職業不合法就放棄；能力值不合法就用預設圖。 */
const FALLBACK_OTHER = 40;

export function encodeResult(classKey: ClassKey, scores: ClassNumbers): string {
  const s = CLASS_ORDER.map((c) => scores[c]).join(',');
  return `c=${classKey}&s=${s}`;
}

export function decodeResult(params: URLSearchParams): SharedResult | null {
  const c = params.get('c');
  if (!c || !CLASS_ORDER.includes(c as ClassKey)) return null;
  const classKey = c as ClassKey;

  const parts = (params.get('s') ?? '').split(',');
  const nums = parts.map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : NaN));
  const valid = nums.length === CLASS_ORDER.length && nums.every((n) => n >= 0 && n <= 100);
  const scores = Object.fromEntries(
    CLASS_ORDER.map((k, i) => [k, valid ? nums[i] : k === classKey ? 100 : FALLBACK_OTHER]),
  ) as ClassNumbers;
  return { classKey, scores };
}
