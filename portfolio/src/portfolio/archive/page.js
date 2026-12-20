/**
 * ARCHIVE PAGE (/archive)
 * Search + category, year, technology, and work-type filters across all verified projects and works.
 */
import { archiveItems } from '../../content/archive.js';
import { esc, safeHref } from '../../content/profile.js';
import { urlFor } from '../../core/router.js';
import { bindShell, createRevealController, renderFooter, renderHeader } from '../shared.js';

const uniq = (arr) => [...new Set(arr)].sort((a, b) => String(b).localeCompare(String(a)));

export function createArchivePage(root, { onHome, onNavigate }) {
  const categories = ['All', ...new Set(archiveItems.map((i) => i.category))];
  const years = ['All', ...uniq(archiveItems.map((i) => i.year))];
  const technologies = ['All', ...new Set(archiveItems.flatMap((i) => i.technologies)).values()].sort((a, b) =>
    a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b)
  );
  const workTypes = ['All', ...new Set(archiveItems.map((i) => i.workType))];

  root.innerHTML = `
    ${renderHeader({ activeRoute: 'archive', subtitle: 'Archive' })}
    <div class="d-scroll" id="top">
      <div class="p-container">
        <section class="p-hero is-single p-reveal" aria-labelledby="ar-title">
          <h1 id="ar-title">Project &amp; Work Archive</h1>
          <p class="p-summary">Search case studies, creative work, certifications and training.</p>
        </section>

        <section class="p-section" aria-label="Archive filters and results">
          <div class="p-filters p-reveal">
            <div class="p-filter-row">
              <div class="p-field p-field-search">
                <label for="ar-search">Search</label>
                <input id="ar-search" class="p-input" type="search" placeholder="Search title, summary, or technology…" autocomplete="off">
              </div>
              <div class="p-field">
                <label for="ar-cat">Category</label>
                <select id="ar-cat" class="p-select">${categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select>
              </div>
              <div class="p-field">
                <label for="ar-year">Year</label>
                <select id="ar-year" class="p-select">${years.map((y) => `<option value="${esc(y)}">${esc(y)}</option>`).join('')}</select>
              </div>
              <div class="p-field">
                <label for="ar-tech">Technology</label>
                <select id="ar-tech" class="p-select">${technologies.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}</select>
              </div>
              <div class="p-field">
                <label for="ar-type">Work Type</label>
                <select id="ar-type" class="p-select">${workTypes.map((w) => `<option value="${esc(w)}">${esc(w)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="p-filter-bar">
              <span class="p-count" id="ar-count" aria-live="polite"></span>
              <button class="p-reset-btn" id="ar-reset" type="button">Reset filters</button>
            </div>
          </div>

          <h2 class="visually-hidden">Search results</h2>
          <div class="p-cards" id="ar-grid"></div>
        </section>
      </div>
      ${renderFooter()}
    </div>`;

  const { scroller } = bindShell(root, { onHome, onNavigate });
  const reveal = createRevealController(root, scroller);

  const searchEl = root.querySelector('#ar-search');
  const catEl = root.querySelector('#ar-cat');
  const yearEl = root.querySelector('#ar-year');
  const techEl = root.querySelector('#ar-tech');
  const typeEl = root.querySelector('#ar-type');
  const countEl = root.querySelector('#ar-count');
  const resetEl = root.querySelector('#ar-reset');
  const gridEl = root.querySelector('#ar-grid');

  function renderGrid() {
    const q = searchEl.value.trim().toLowerCase();
    const cat = catEl.value;
    const year = yearEl.value;
    const tech = techEl.value;
    const wtype = typeEl.value;

    const filtered = archiveItems.filter((item) => {
      if (cat !== 'All' && item.category !== cat) return false;
      if (year !== 'All' && item.year !== year) return false;
      if (tech !== 'All' && !item.technologies.includes(tech)) return false;
      if (wtype !== 'All' && item.workType !== wtype) return false;
      if (q) {
        const hay = `${item.title} ${item.summary} ${item.category} ${item.workLabel} ${item.technologies.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    countEl.textContent = `Showing ${filtered.length} of ${archiveItems.length} verified entries`;

    if (!filtered.length) {
      gridEl.innerHTML = `<div class="p-empty">No entries match the current filters. Try clearing one or more filters.</div>`;
      return;
    }

    gridEl.innerHTML = filtered.map((item) => {
      const studyUrl = item.slug ? urlFor('study', { slug: item.slug }) : '';
      const extHref = safeHref(item.externalUrl);
      const titleHtml = studyUrl
        ? `<a href="${esc(studyUrl)}" data-route="study" data-slug="${esc(item.slug)}">${esc(item.title)}</a>`
        : extHref
          ? `<a href="${esc(extHref)}" target="_blank" rel="noopener noreferrer">${esc(item.title)}</a>`
          : esc(item.title);

      return `
        <article class="p-card">
          <div class="p-card-top">
            <span class="p-badge ${esc(item.badgeClass)}">${esc(item.workLabel)}</span>
            <span class="p-year">${esc(item.year)} · ${esc(item.category)}</span>
          </div>
          <h3>${titleHtml}</h3>
          <p>${esc(item.summary)}</p>
          ${item.technologies.length ? `<ul class="p-tags" aria-label="Technologies">
            ${item.technologies.map((t) => `<li>${esc(t)}</li>`).join('')}
          </ul>` : ''}
          ${studyUrl || extHref ? `<div class="p-card-foot">
            ${studyUrl ? `<a class="p-link" href="${esc(studyUrl)}" data-route="study" data-slug="${esc(item.slug)}">Read case study <span class="p-btn-icon" aria-hidden="true">→</span></a>` : '<span></span>'}
            ${extHref ? `<a class="p-link p-link-muted" href="${esc(extHref)}" target="_blank" rel="noopener noreferrer">${esc(item.externalLabel)} <span aria-hidden="true">↗</span></a>` : ''}
          </div>` : ''}
        </article>`;
    }).join('');
  }

  searchEl.addEventListener('input', renderGrid);
  [catEl, yearEl, techEl, typeEl].forEach((el) => el.addEventListener('change', renderGrid));

  resetEl.addEventListener('click', () => {
    searchEl.value = '';
    catEl.value = 'All';
    yearEl.value = 'All';
    techEl.value = 'All';
    typeEl.value = 'All';
    renderGrid();
    searchEl.focus();
  });

  function show({ animate = true } = {}) {
    root.hidden = false;
    root.classList.toggle('no-anim', !animate);
    scroller.scrollTop = 0;
    renderGrid();
    reveal.trigger(animate);
  }

  function hide() {
    root.hidden = true;
    reveal.disconnect();
  }

  return {
    show,
    hide,
    focus: () => root.querySelector('.d-home').focus({ preventScroll: true }),
  };
}
