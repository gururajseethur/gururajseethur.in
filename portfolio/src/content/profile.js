/**
 * VERIFIED PROFILE & SAFE RENDERING HELPERS
 * All structured content is rendered as escaped text; outbound URLs are constrained
 * to verified domains and the configured mailto address.
 */

export const esc = (s = '') =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const ALLOWED_HOSTS = new Set([
  'github.com',
  'in.linkedin.com',
  'www.linkedin.com',
  'linkedin.com',
  'www.behance.net',
  'behance.net',
  'gururajseethur.in',
]);

const ALLOWED_MAILTO = 'mailto:gururajseethur@gmail.com';

/** Constrain outbound URLs to verified HTTPS hosts or the configured mailto inbox. */
export function safeHref(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (trimmed === ALLOWED_MAILTO) return ALLOWED_MAILTO;
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'https:' && !u.username && !u.password && !u.port && ALLOWED_HOSTS.has(u.hostname)) {
      return u.href;
    }
  } catch {
    return '';
  }
  return '';
}

export const profile = {
  name: 'Gururaj Seethur',
  location: 'Bengaluru, India',
  languages: ['English', 'Kannada'],
  email: 'gururajseethur@gmail.com',
  mailto: ALLOWED_MAILTO,
  links: {
    linkedin: 'https://in.linkedin.com/in/gururaj-seethur',
    github: 'https://github.com/gururajseethur',
    behance: 'https://www.behance.net/gururajseethur',
  },
  recognition: {
    title: 'Employee of the Quarter (Apr–Jun 2025)',
    org: 'CreditAccess Grameen Limited',
    detail: 'Marketing & Communications · Bengaluru, India',
  },
  education: {
    title: 'Master Diploma in Cyber Security & Ethical Hacking',
    org: 'Boston Institute of Analytics (BIA)',
    period: '2025–2026',
    ojt: 'Assessed On-the-Job Training (Apr–Oct 2026)',
  },
};
