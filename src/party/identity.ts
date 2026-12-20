import { readStore, writeStore } from '../lib/storage';
import { CODE_ALPHABET, CODE_LENGTH, CODE_PATTERN, NICKNAME_MAX } from './config';

const DEVICE_KEY = 'guild-quiz:device-id';
export const NICK_KEY = 'guild-quiz:nickname';

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export function generateCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
}

export function normalizeCode(raw: string): string | null {
  const code = raw.trim().toUpperCase();
  return CODE_PATTERN.test(code) ? code : null;
}

export function cleanNickname(raw: string): string | null {
  const name = raw.trim();
  return name.length >= 1 && [...name].length <= NICKNAME_MAX ? name : null;
}

/**
 * 辨識「我」的匿名代號：本機隨機產生的 ID 再做 SHA-256，資料庫看到的只有雜湊。
 * shortcut: 非 HTTPS（例如手機連區網測試）沒有 crypto.subtle，退回直接用原始 ID，
 * 上線走 HTTPS 後會自動改用雜湊；若同一裝置兩種情境混用會被當成不同人。
 */
export async function myDeviceId(): Promise<string> {
  let id = readStore('local', DEVICE_KEY);
  if (!id) {
    id = hex(crypto.getRandomValues(new Uint8Array(16)));
    writeStore('local', DEVICE_KEY, id);
  }
  if (!crypto.subtle) return id;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
  return hex(new Uint8Array(digest));
}
