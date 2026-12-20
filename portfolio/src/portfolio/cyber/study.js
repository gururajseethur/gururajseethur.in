/**
 * INDIVIDUAL CASE STUDY PAGE (/cybersecurity/<slug>)
 * Renders defensive engineering case studies with non-sensitive architecture diagrams.
 */
import { cyberContent } from '../../content/cybersecurity.js';
import { esc, safeHref } from '../../content/profile.js';
import { urlFor } from '../../core/router.js';
import { bindShell, createRevealController, renderArchDiagram, renderFooter, renderHeader } from '../shared.js';

export function createStudyPage(root, { onHome, onNavigate }) {
  let scroller = null;
  let reveal = null;
  bindShell(root, { onHome, onNavigate });

  function render(slug) {
    const list = cyberContent.projects;
    const idx = list.findIndex((p) => p.slug === slug);
    const project = idx >= 0 ? list[idx] : null;

    if (!project) {
      root.innerHTML = `
        ${renderHeader({ activeRoute: 'study', subtitle: 'Case Study' })}
        <div class="d-scroll">
          <div class="p-container">
            <section class="p-hero is-single p-reveal is-in">
              <p class="p-eyebrow">Not Found</p>
              <h1>Case study unavailable</h1>
              <p class="p-summary">The requested case study could not be found. Browse all verified projects in the Cybersecurity portfolio or the Archive.</p>
              <div class="p-hero-actions">
                <a class="p-btn p-btn-primary" href="${esc(urlFor('cyber'))}" data-route="cyber">Cybersecurity Portfolio</a>
                <a class="p-btn p-btn-secondary" href="${esc(urlFor('archive'))}" data-route="archive">Open Archive</a>
              </div>
            </section>
          </div>
          ${renderFooter()}
        </div>`;
    } else {
      const prev = idx > 0 ? list[idx - 1] : null;
      const next = idx < list.length - 1 ? list[idx + 1] : null;
      const repoHref = safeHref(project.repo);

      root.innerHTML = `
        ${renderHeader({ activeRoute: 'study', subtitle: 'Case Study' })}
        <div class="d-scroll" id="top">
          <div class="p-container">
            <section class="p-hero is-single p-reveal" aria-labelledby="s-title">
              <nav class="p-breadcrumb" aria-label="Breadcrumb">
                <a href="${esc(urlFor('cyber'))}" data-route="cyber">Cybersecurity</a>
                <span aria-hidden="true">/</span>
                <span>${esc(project.shortTitle)}</span>
              </nav>
              <div class="p-card-top">
                <span class="p-badge ${esc(project.badgeClass)}">${esc(project.workLabel)}</span>
                <span class="p-year">${esc(project.year)}</span>
              </div>
              <h1 id="s-title">${esc(project.title)}</h1>
              <p class="p-summary">${esc(project.summary)}</p>
              <div class="p-hero-actions">
                ${repoHref ? `<a class="p-btn p-btn-primary" href="${esc(repoHref)}" target="_blank" rel="noopener noreferrer">View GitHub Repository <span aria-hidden="true">↗</span></a>` : ''}
                <a class="p-btn p-btn-secondary" href="${esc(urlFor('cyber'))}" data-route="cyber">← All Case Studies</a>
              </div>
              <dl class="p-study-facts">
                <div><dt>Work Type</dt><dd>${esc(project.workLabel)}</dd></div>
                <div><dt>Category</dt><dd>${esc(project.category)}</dd></div>
                <div><dt>Year</dt><dd>${esc(project.year)}</dd></div>
                <div><dt>Scope</dt><dd>${esc(project.scope)}</dd></div>
              </dl>
            </section>

            <section class="p-section" aria-labelledby="s-arch-h">
              <header class="p-sec-head p-reveal">
                <div class="p-sec-title-wrap">
                  <h2 id="s-arch-h">High-Level Defensive Architecture</h2>
                </div>
              </header>
              <div class="p-arch-box p-reveal">
                ${renderArchDiagram(project.diagram.nodes)}
                <p class="p-arch-caption">${esc(project.diagram.caption)}</p>
              </div>
            </section>

            <section class="p-section" aria-labelledby="s-details-h">
              <header class="p-sec-head p-reveal">
                <div class="p-sec-title-wrap">
                  <h2 id="s-details-h">Engineering &amp; Controls</h2>
                </div>
              </header>
              <div class="p-two-col">
                ${project.sections.map((sec) => `
                  <article class="p-panel p-reveal">
                    <h3>${esc(sec.heading)}</h3>
                    <p>${esc(sec.body)}</p>
                  </article>`).join('')}
                <article class="p-panel p-reveal">
                  <h3>Technologies &amp; Focus</h3>
                  <p>Key defensive domains and tooling areas covered in this work:</p>
                  <ul class="p-tags">
                    ${project.tags.map((t) => `<li>${esc(t)}</li>`).join('')}
                  </ul>
                </article>
              </div>
            </section>

            <nav class="p-study-nav p-reveal" aria-label="Case study pagination">
              ${prev ? `<a class="p-btn p-btn-secondary" href="${esc(urlFor('study', { slug: prev.slug }))}" data-route="study" data-slug="${esc(prev.slug)}">← ${esc(prev.shortTitle)}</a>` : '<span></span>'}
              ${next ? `<a class="p-btn p-btn-secondary" href="${esc(urlFor('study', { slug: next.slug }))}" data-route="study" data-slug="${esc(next.slug)}">${esc(next.shortTitle)} →</a>` : '<span></span>'}
            </nav>
          </div>
          ${renderFooter()}
        </div>`;
    }

    scroller = root.querySelector('.d-scroll');
    reveal = createRevealController(root, scroller);
  }

  function show({ slug, animate = true } = {}) {
    render(slug);
    root.hidden = false;
    root.classList.toggle('no-anim', !animate);
    if (scroller) scroller.scrollTop = 0;
    if (reveal) reveal.trigger(animate);
  }

  function hide() {
    root.hidden = true;
    if (reveal) reveal.disconnect();
  }

  return {
    show,
    hide,
    focus: () => root.querySelector('.d-home')?.focus({ preventScroll: true }),
  };
}
