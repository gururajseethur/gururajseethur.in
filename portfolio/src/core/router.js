/**
 * ROUTER — real URLs for home, cybersecurity, case studies, creative, archive and contact,
 * with Back/Forward support. Uses clean paths on a server, and #/paths when opened from disk.
 */
import { site } from '../config/site.js';

const NAMES = Object.fromEntries(Object.entries(site.routes).map(([k, v]) => [v, k]));

function useHash() {
  if (site.routingMode === 'hash') return true;
  if (site.routingMode === 'history') return false;
  return location.protocol === 'file:' || location.protocol === 'blob:' || location.protocol === 'data:';
}

/** Base path the site is served from (supports deployment in a sub-folder). */
const BASE = (import.meta.env && import.meta.env.BASE_URL ? import.meta.env.BASE_URL : '/').replace(/\/$/, '');

function rawPath() {
  let path;
  if (useHash()) {
    path = location.hash.replace(/^#/, '') || '/';
  } else {
    path = location.pathname;
    if (BASE && path.startsWith(BASE)) path = path.slice(BASE.length) || '/';
  }
  return path.replace(/\/+$/, '') || '/';
}

export function parseRoute() {
  const path = rawPath();
  if (NAMES[path]) return { name: NAMES[path], slug: null, path };
  if (path.startsWith('/cybersecurity/')) {
    const slug = path.slice('/cybersecurity/'.length).replace(/[^a-z0-9-]/gi, '');
    if (slug) return { name: 'study', slug, path };
  }
  return { name: 'home', slug: null, path: '/' };
}

export function currentRoute() {
  return parseRoute().name;
}

export function currentSlug() {
  return parseRoute().slug;
}

export function urlFor(name, { slug = null } = {}) {
  const path = name === 'study' && slug ? `/cybersecurity/${encodeURIComponent(slug)}` : (site.routes[name] || '/');
  return useHash() ? '#' + path : BASE + path;
}

export function navigate(name, { replace = false, slug = null } = {}) {
  const url = urlFor(name, { slug });
  const state = { route: name, slug };
  const cur = parseRoute();
  if (cur.name === name && cur.slug === slug) replace = true;
  try {
    if (replace) history.replaceState(state, '', url);
    else history.pushState(state, '', url);
  } catch {
    /* some sandboxed previews block history; navigation still works in-page */
  }
  if (onRouteChange._sync) onRouteChange._sync(curKey(name, slug));
}

const curKey = (name, slug) => (slug ? `${name}:${slug}` : name);

/** Calls handler(routeName, slug) when the visitor uses Back/Forward. */
export function onRouteChange(handler) {
  let last = (() => { const r = parseRoute(); return curKey(r.name, r.slug); })();
  const fire = () => {
    const r = parseRoute();
    const k = curKey(r.name, r.slug);
    if (k === last) return;
    last = k;
    handler(r.name, r.slug);
  };
  onRouteChange._sync = (k) => { last = k; };
  window.addEventListener('popstate', fire);
  if (useHash()) window.addEventListener('hashchange', fire);
}
