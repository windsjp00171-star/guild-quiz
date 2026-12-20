// 讀寫一律包 try/catch：無痕模式、被封鎖時讀不到，就當成新的訪客（SPEC 第 3 節）。
type Store = 'local' | 'session';
const pick = (s: Store) => (s === 'local' ? localStorage : sessionStorage);

export function readStore(store: Store, key: string): string | null {
  try {
    return pick(store).getItem(key);
  } catch {
    return null;
  }
}

export function writeStore(store: Store, key: string, value: string): void {
  try {
    pick(store).setItem(key, value);
  } catch {
    /* 寫不進去就算了：頂多下次不記得暱稱 */
  }
}

export function removeStore(store: Store, key: string): void {
  try {
    pick(store).removeItem(key);
  } catch {
    /* 同上 */
  }
}
