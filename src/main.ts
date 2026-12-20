import '@fontsource/inter/latin-600.css';
import './style.css';
import type { Navigate, Page } from './lib/dom';
import { battlePage } from './pages/battle';
import { home } from './pages/home';
import { party } from './pages/party';
import { quiz } from './pages/quiz';
import { result } from './pages/result';

const routes: Record<string, Page> = { '/': home, '/quiz': quiz, '/result': result };
const root = document.getElementById('app') as HTMLElement;

const render = () => {
  const page = location.pathname.startsWith('/battle/') ? battlePage : location.pathname.startsWith('/p/') ? party : (routes[location.pathname] ?? home);
  root.replaceChildren();
  window.scrollTo(0, 0);
  page(root, nav, new URLSearchParams(location.search));
};

const nav: Navigate = (path, opts = {}) => {
  history[opts.replace ? 'replaceState' : 'pushState'](null, '', path);
  render();
};

document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-link]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  nav(a.getAttribute('href') ?? '/');
});
window.addEventListener('popstate', render);
render();
