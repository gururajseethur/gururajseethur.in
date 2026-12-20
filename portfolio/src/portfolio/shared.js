/**
 * SHARED PORTFOLIO SHELL — consistent header, footer, safe link binding,
 * high-level architecture diagrams and entrance motion.
 */
import { logoUrl } from '../core/assets.js';
import { urlFor } from '../core/router.js';
import { esc, profile, safeHref } from '../content/profile.js';

const NAV_ITEMS = [
  { route: 'cyber', label: 'Cybersecurity' },
  { route: 'creative', label: 'Creative' },
  { route: 'archive', label: 'Archive' },
  { route: 'contact', label: 'Contact' },
];

export function renderHeader({ activeRoute, subtitle }) {
  return `
    <header class="d-header">
      <a class="d-brand" href="${esc(urlFor(activeRoute === 'study' ? 'cyber' : activeRoute))}" data-top="1" aria-label="Scroll to top">
        <img class="d-brand-logo" src="${logoUrl}" alt="GS logo" width="947" height="788">
        <span>Gururaj Seethur<small>${esc(subtitle)}</small></span>
      </a>
      <nav class="d-nav" aria-label="Portfolio navigation">
        ${NAV_ITEMS.map((item) => {
          const isCurrent = item.route === activeRoute || (activeRoute === 'study' && item.route === 'cyber');
          return `<a href="${esc(urlFor(item.route))}" data-route="${esc(item.route)}"${isCurrent ? ' aria-current="page" class="is-active"' : ''}>${esc(item.label)}</a>`;
        }).join('')}
      </nav>
      <div class="d-header-actions">
        <button class="d-home btn-ghost" type="button" aria-label="Return to the interactive homepage">
          <span aria-hidden="true">←</span> Home
        </button>
      </div>
    </header>`;
}

export function renderFooter() {
  const gh = safeHref(profile.links.github);
  const li = safeHref(profile.links.linkedin);
  const be = safeHref(profile.links.behance);
  const mail = safeHref(profile.mailto);
  return `
    <footer class="d-foot">
      <span>${esc(profile.name)} · ${esc(profile.location)} · ${esc(profile.languages.join(' & '))}</span>
      <div class="d-foot-links">
        <a href="${esc(urlFor('archive'))}" data-route="archive">Archive</a>
        <a href="${esc(urlFor('contact'))}" data-route="contact">Contact</a>
        ${li ? `<a href="${esc(li)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>` : ''}
        ${gh ? `<a href="${esc(gh)}" target="_blank" rel="noopener noreferrer">GitHub</a>` : ''}
        ${be ? `<a href="${esc(be)}" target="_blank" rel="noopener noreferrer">Behance</a>` : ''}
        ${mail ? `<a href="${esc(mail)}">Email</a>` : ''}
      </div>
    </footer>`;
}

export function renderArchDiagram(nodes = []) {
  return `<ol class="p-arch-flow" aria-label="Architecture flow">
    ${nodes.map((label) => `<li>${esc(label)}</li>`).join('')}
  </ol>`;
}

export function bindShell(root, { onHome, onNavigate }) {
  root.addEventListener('click', (e) => {
    if (e.target.closest('.d-home')) {
      onHome();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const topLink = e.target.closest('a[data-top]');
    if (topLink) {
      e.preventDefault();
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      root.querySelector('.d-scroll')?.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'instant' });
      return;
    }
    const routeLink = e.target.closest('a[data-route]');
    if (routeLink) {
      e.preventDefault();
      const route = routeLink.dataset.route;
      const slug = routeLink.dataset.slug || null;
      onNavigate(route, slug);
    }
  });

  return { scroller: root.querySelector('.d-scroll'), brandLogo: root.querySelector('.d-brand-logo') };
}

export function createRevealController(root, scroller) {
  let io = null;
  function trigger(animate = true) {
    if (io) io.disconnect();
    const els = root.querySelectorAll('.p-reveal');
    if (!animate || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    els.forEach((el) => el.classList.remove('is-in'));
    io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { root: scroller, threshold: 0.08 }
    );
    els.forEach((el, i) => {
      el.style.setProperty('--i', Math.min(i, 8));
      io.observe(el);
    });
  }
  function disconnect() {
    if (io) io.disconnect();
  }
  return { trigger, disconnect };
}
