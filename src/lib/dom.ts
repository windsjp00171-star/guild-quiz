type Child = Node | string;

/** 建立元素。文字一律走 textContent，不會把使用者輸入當 HTML 解析。 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...children);
  return el;
}

export type Navigate = (path: string, opts?: { replace?: boolean }) => void;
export type Page = (root: HTMLElement, nav: Navigate, params: URLSearchParams) => void;
