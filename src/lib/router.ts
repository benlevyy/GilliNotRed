import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'product'; id: string }
  | { name: 'edit'; id: string }
  | { name: 'new'; barcode?: string }
  | { name: 'settings' }
  | { name: 'lookup' };

function parse(hash: string): Route {
  const [path, qs] = hash.replace(/^#\/?/, '').split('?');
  const parts = path.split('/').filter(Boolean);
  const params = new URLSearchParams(qs ?? '');
  if (parts[0] === 'product' && parts[1]) {
    return parts[2] === 'edit' ? { name: 'edit', id: parts[1] } : { name: 'product', id: parts[1] };
  }
  if (parts[0] === 'new') return { name: 'new', barcode: params.get('barcode') ?? undefined };
  if (parts[0] === 'settings') return { name: 'settings' };
  if (parts[0] === 'lookup') return { name: 'lookup' };
  return { name: 'home' };
}

export function useRoute(): Route {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const onChange = () => {
      setHash(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return parse(hash);
}

export function go(path: string) {
  location.hash = path;
}

export function back(fallback = '/') {
  if (history.length > 1) history.back();
  else go(fallback);
}

/** Navigate without leaving the current page in history (e.g. lookup page -> product page). */
export function replace(path: string) {
  location.replace(`#${path}`);
}
