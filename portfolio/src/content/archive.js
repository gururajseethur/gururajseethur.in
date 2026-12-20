/**
 * UNIFIED ARCHIVE DATA — powers /archive search and category/year/technology/work-type filters.
 */
import { cyberContent } from './cybersecurity.js';
import { creativeContent } from './creative.js';

export const archiveItems = [
  ...cyberContent.projects.map((p) => ({
    id: p.slug,
    title: p.title,
    summary: p.summary,
    category: p.category,
    year: p.year,
    technologies: p.tags,
    workType: p.workType,
    workLabel: p.workLabel,
    badgeClass: p.badgeClass,
    slug: p.slug,
    externalUrl: p.repo || '',
    externalLabel: p.repo ? 'GitHub' : '',
  })),
  ...creativeContent.publicWorks.map((w, idx) => ({
    id: `behance-${idx + 1}`,
    title: w.title,
    summary: w.summary,
    category: 'Creative',
    year: w.year,
    technologies: w.tags,
    workType: 'Published Work',
    workLabel: 'Behance · Public Credit',
    badgeClass: 'is-lab',
    slug: '',
    externalUrl: w.url,
    externalLabel: 'View on Behance',
  })),
  ...cyberContent.credentials.map((credential) => ({
    title: credential.title,
    summary: `${credential.issuer} · ${credential.date}`,
    category: 'Credentials & Learning',
    year: credential.date.match(/\b20\d{2}\b/)?.[0] ?? '',
    technologies: [],
    workType: 'Credential or Course',
    workLabel: 'Credential or Course',
    badgeClass: 'is-training',
  })),
];
