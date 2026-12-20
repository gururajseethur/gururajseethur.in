/**
 * CREATIVE PORTFOLIO (/creative)
 * Built around verified public Behance works and verified recognition.
 * Links galleries cleanly without claiming unverified specific roles or redistributing media.
 */
import { creativeContent } from '../../content/creative.js';
import { esc, profile, safeHref } from '../../content/profile.js';
import { urlFor } from '../../core/router.js';
import { bindShell, createRevealController, renderFooter, renderHeader } from '../shared.js';

export function createCreativePage(root, { onHome, onNavigate }) {
  const H = creativeContent.hero;
  const behanceProfile = safeHref(profile.links.behance);

  const worksHtml = creativeContent.publicWorks.map((w) => {
    const href = safeHref(w.url);
    return `
      <article class="p-card p-reveal">
        <div class="p-card-top">
          <span class="p-badge is-lab">${esc(w.platform)}</span>
          <span class="p-year">${esc(w.year)}</span>
        </div>
        <h3>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(w.title)}</a>` : esc(w.title)}</h3>
        <p>${esc(w.summary)}</p>
        <ul class="p-tags" aria-label="Tags">
          ${w.tags.map((t) => `<li>${esc(t)}</li>`).join('')}
        </ul>
        <div class="p-card-foot">
          ${href ? `<a class="p-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">Open on Behance <span aria-hidden="true">↗</span></a>` : ''}
        </div>
      </article>`;
  }).join('');

  const capsHtml = creativeContent.capabilities.map((c) => `
    <div class="p-panel p-reveal">
      <h3>${esc(c.title)}</h3>
      <p>${esc(c.body)}</p>
    </div>`).join('');

  root.innerHTML = `
    ${renderHeader({ activeRoute: 'creative', subtitle: 'Creative' })}
    <div class="d-scroll" id="top">
      <div class="p-container">
        <section class="p-hero p-reveal" aria-labelledby="cr-hero-title">
          <div>
            <p class="p-eyebrow">${esc(H.eyebrow)}</p>
            <h1 id="cr-hero-title">${esc(H.name)}</h1>
            <p class="p-role">${esc(H.role)}</p>
            <p class="p-summary">${esc(H.summary)}</p>
            <div class="p-hero-actions">
              ${behanceProfile ? `<a class="p-btn p-btn-primary" href="${esc(behanceProfile)}" target="_blank" rel="noopener noreferrer">Behance Profile <span aria-hidden="true">↗</span></a>` : ''}
              <a class="p-btn p-btn-secondary" href="${esc(urlFor('contact'))}" data-route="contact">
                Contact <span class="p-btn-icon" aria-hidden="true">→</span>
              </a>
            </div>
          </div>
          <dl class="p-hero-meta" aria-label="Creative summary">
            <div><dt>Location</dt><dd>${esc(profile.location)}</dd></div>
            <div><dt>Languages</dt><dd>${esc(profile.languages.join(', '))}</dd></div>
            <div><dt>Recognition</dt><dd>${esc(profile.recognition.title)}</dd></div>
            <div><dt>Organisation</dt><dd>${esc(profile.recognition.org)}</dd></div>
          </dl>
        </section>

        <section class="p-section" aria-labelledby="cr-works-h">
          <header class="p-sec-head p-reveal">
            <div class="p-sec-title-wrap">
              <h2 id="cr-works-h">Published Works on Behance</h2>
            </div>
            <p class="p-sec-sub">Publicly credited Behance galleries linked directly to their source without media redistribution.</p>
          </header>
          <div class="p-cards">${worksHtml}</div>
        </section>

        <section class="p-section" aria-labelledby="cr-cap-h">
          <header class="p-sec-head p-reveal">
            <div class="p-sec-title-wrap">
              <h2 id="cr-cap-h">Craft &amp; Production Discipline</h2>
            </div>
            <p class="p-sec-sub">Visual storytelling habits that carry directly into structured technical communication.</p>
          </header>
          <div class="p-two-col">${capsHtml}</div>
        </section>
      </div>
      ${renderFooter()}
    </div>`;

  const { scroller } = bindShell(root, { onHome, onNavigate });
  const reveal = createRevealController(root, scroller);

  function show({ animate = true } = {}) {
    root.hidden = false;
    root.classList.toggle('no-anim', !animate);
    scroller.scrollTop = 0;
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
