/** Scroll container on desktop browser layout (inside Screen shell). */
export function getBrowserScrollRoot() {
  if (typeof document === 'undefined') return null;
  if (document.documentElement.dataset.layout !== 'browser') return null;
  if (!window.matchMedia('(min-width: 1024px)').matches) return null;
  return document.querySelector('.fly-screen-main');
}

export function readScrollY() {
  const root = getBrowserScrollRoot();
  if (root) return root.scrollTop;
  return Math.max(
    window.scrollY || 0,
    document.documentElement?.scrollTop || 0,
    document.body?.scrollTop || 0,
  );
}

export function writeScrollY(y) {
  const root = getBrowserScrollRoot();
  if (root) {
    root.scrollTop = y;
    return;
  }
  try { window.scrollTo(0, y); } catch (_) {}
  try { if (document.documentElement) document.documentElement.scrollTop = y; } catch (_) {}
  try { if (document.body) document.body.scrollTop = y; } catch (_) {}
}

export function readMaxScrollY() {
  const root = getBrowserScrollRoot();
  if (root) return Math.max(0, root.scrollHeight - root.clientHeight);
  return Math.max(0, (document.documentElement?.scrollHeight || 0) - window.innerHeight);
}
