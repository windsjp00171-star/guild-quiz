export const PARTY_MAX = 4;
export const NICKNAME_MAX = 12;
export const CODE_LENGTH = 6;
// 與資料庫 check 一致：[A-HJ-NP-Z2-9]（拿掉容易看錯的 I、O、0、1）
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;
export const CODE_RETRIES = 5;
export const PENDING_PARTY_KEY = 'guild-quiz:pending-party';
