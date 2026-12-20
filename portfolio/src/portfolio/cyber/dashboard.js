/**
 * CYBERSECURITY PORTFOLIO (/cybersecurity)
 * Elegant, cinematic defensive security portfolio built with Ion Indigo & Arctic Cyan.
 * Normal page scrolling inside .d-scroll; zero monitoring-console clutter or fake metrics.
 */
import { cyberContent } from '../../content/cybersecurity.js';
import { esc, profile, safeHref } from '../../content/profile.js';
import { urlFor } from '../../core/router.js';
import { bindShell, createRevealController, renderArchDiagram, renderFooter, renderHeader } from '../shared.js';

export function createCyberDashboard(root, { onHome, onNavigate }) {
  const H = cyberContent.hero;
  const projectsHtml = cyberContent.projects.map((p) => {
    const repoHref = safeHref(p.repo);
    const studyUrl = urlFor('study', { slug: p.slug });
    return `
      <article class="p-card p-reveal">
        <div class="p-card-top">
          <span class="p-badge ${esc(p.badgeClass)}">${esc(p.workLabel)}</span>
          <span class="p-year">${esc(p.year)}</span>
        </div>
        <h3><a href="${esc(studyUrl)}" data-route="study" data-slug="${esc(p.slug)}">${esc(p.title)}</a></h3>
        <p>${esc(p.summary)}</p>
        <ul class="p-tags" aria-label="Focus areas">
          ${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}
        </ul>
        <div class="p-card-foot">
          <a class="p-link" href="${esc(studyUrl)}" data-route="study" data-slug="${esc(p.slug)}">
            Read case study <span class="p-btn-icon" aria-hidden="true">→</span>
          </a>
          ${repoHref ? `<a class="p-link p-link-muted" href="${esc(repoHref)}" target="_blank" rel="noopener noreferrer">GitHub repo <span aria-hidden="true">↗</span></a>` : ''}
        </div>
      </article>`;
  }).join('');

  const capabilitiesHtml = cyberContent.capabilities.map((c) => `
    <div class="p-panel p-reveal">
      <h3>${esc(c.title)}</h3>
      <p>${esc(c.summary)}</p>
      <ul class="p-bullets">
        ${c.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}
      </ul>
    </div>`).join('');

  const credentialsHtml = cyberContent.credentials.map((cr) => `
    <div class="p-cred p-reveal${cr.highlight ? ' is-highlight' : ''}">
      <strong>${esc(cr.title)}</strong>
      <span>${esc(cr.issuer)}</span>
      <small>${esc(cr.date)}</small>
    </div>`).join('');

  const journeyHtml = cyberContent.journey.map((j) => `
    <li class="p-reveal">
      <div class="p-timeline-head">
        <strong>${esc(j.role)}</strong>
        <span>${esc(j.period)}</span>
      </div>
      <span>${esc(j.org)}</span>
      <p>${esc(j.body)}</p>
    </li>`).join('');

  const homelabProject = cyberContent.projects.find((p) => p.slug === 'self-hosted-security-homelab');

  root.innerHTML = `
    ${renderHeader({ activeRoute: 'cyber', subtitle: 'Cybersecurity' })}
    <div class="d-scroll" id="top">
      <div class="p-container">
        <section class="p-hero p-reveal" aria-labelledby="c-hero-title">
          <div>
            <p class="p-eyebrow">${esc(H.eyebrow)}</p>
            <h1 id="c-hero-title">${esc(H.name)}</h1>
            <p class="p-role">${esc(H.role)}</p>
            <p class="p-summary">${esc(H.summary)}</p>
            <div class="p-hero-actions">
              <a class="p-btn p-btn-primary" href="${esc(urlFor('archive'))}" data-route="archive">
                Explore Archive <span class="p-btn-icon" aria-hidden="true">→</span>
              </a>
              <a class="p-btn p-btn-secondary" href="${esc(urlFor('contact'))}" data-route="contact">
                Contact <span class="p-btn-icon" aria-hidden="true">→</span>
              </a>
            </div>
          </div>
          <dl class="p-hero-meta" aria-label="Profile highlights">
            <div><dt>Location</dt><dd>${esc(profile.location)}</dd></div>
            <div><dt>Languages</dt><dd>${esc(profile.languages.join(', '))}</dd></div>
            <div><dt>Primary Cert</dt><dd>CEH (Sep 2024 – Sep 2027)</dd></div>
            <div><dt>Program</dt><dd>BIA Master Diploma (2025–2026)</dd></div>
            <div><dt>Recognition</dt><dd>Employee of the Quarter (Apr–Jun 2025)</dd></div>
          </dl>
        </section>

        <section class="p-section" id="c-projects" aria-labelledby="c-projects-h">
          <header class="p-sec-head p-reveal">
            <div class="p-sec-title-wrap">
              <h2 id="c-projects-h">Case Studies &amp; Defensive Work</h2>
            </div>
            <p class="p-sec-sub">Independent repositories, Spinnaker Analytics assessed training, and self-owned security automation lab work—documented strictly from a defensive engineering standpoint.</p>
          </header>
          <div class="p-cards">${projectsHtml}</div>
        </section>

        <section class="p-section" id="c-capabilities" aria-labelledby="c-cap-h">
          <header class="p-sec-head p-reveal">
            <div class="p-sec-title-wrap">
              <h2 id="c-cap-h">Technical Capabilities</h2>
            </div>
            <p class="p-sec-sub">Core engineering strengths across defensive operations, network boundaries, and self-hosted automation.</p>
          </header>
          <div class="p-two-col">${capabilitiesHtml}</div>
        </section>

        <section class="p-section" id="c-homelab" aria-labelledby="c-lab-h">
          <header class="p-sec-head p-reveal">
            <div class="p-sec-title-wrap">
              <h2 id="c-lab-h">Homelab &amp; Self-Hosted Architecture</h2>
            </div>
            <p class="p-sec-sub">High-level logical boundary design for local AI and security experimentation—no sensitive hosts or credentials exposed.</p>
          </header>
          <div class="p-arch-box p-reveal">
            ${renderArchDiagram(homelabProject ? homelabProject.diagram.nodes : ['Access Boundary', 'Reverse Proxy', 'Container Services', 'Local AI Runtime'])}
            <p class="p-arch-caption">${esc(homelabProject ? homelabProject.diagram.caption : '')}</p>
          </div>
        </section>

        <section class="p-section" id="c-credentials" aria-labelledby="c-cred-h">
          <header class="p-sec-head p-reveal">
            <div class="p-sec-title-wrap">
              <h2 id="c-cred-h">Credentials &amp; Training</h2>
            </div>
            <p class="p-sec-sub">Verified certifications, diplomas, and workshops from LinkedIn and GitHub records.</p>
          </header>
          <div class="p-cred-grid">${credentialsHtml}</div>
        </section>

        <section class="p-section" id="c-journey" aria-labelledby="c-journey-h">
          <header class="p-sec-head p-reveal">
            <div class="p-sec-title-wrap">
              <h2 id="c-journey-h">Journey &amp; Recognition</h2>
            </div>
            <p class="p-sec-sub">From brand filmmaking and communications leadership into defensive cybersecurity engineering.</p>
          </header>
          <ol class="p-timeline">${journeyHtml}</ol>
        </section>
      </div>
      ${renderFooter()}
    </div>`;

  const { scroller, brandLogo } = bindShell(root, { onHome, onNavigate });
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
    brandLogo,
    root,
    focus: () => root.querySelector('.d-home').focus({ preventScroll: true }),
  };
}
