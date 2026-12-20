/**
 * CONTACT PAGE (/contact)
 * Static HTML/JS only: no visitor data collection, no client-side secrets, no backend form.
 * Provides verified LinkedIn, configured mailto inbox, GitHub, and Behance links.
 */
import { esc, profile, safeHref } from '../../content/profile.js';
import { bindShell, createRevealController, renderFooter, renderHeader } from '../shared.js';

export function createContactPage(root, { onHome, onNavigate }) {
  const mailHref = safeHref(profile.mailto);
  const liHref = safeHref(profile.links.linkedin);
  const ghHref = safeHref(profile.links.github);
  const beHref = safeHref(profile.links.behance);

  root.innerHTML = `
    ${renderHeader({ activeRoute: 'contact', subtitle: 'Contact' })}
    <div class="d-scroll" id="top">
      <div class="p-container">
        <section class="p-hero is-single p-reveal" aria-labelledby="ct-title">
          <h1 id="ct-title">Get in Touch</h1>
          <p class="p-summary">Reach me by email or LinkedIn for security roles, technical collaborations or creative production.</p>
        </section>

        <section class="p-section" aria-label="Contact channels">
          <div class="p-contact-grid">
            ${mailHref ? `
              <article class="p-contact-card p-reveal">
                <span class="p-contact-label">Email</span>
                <div class="p-contact-value">${esc(profile.email)}</div>
                <p class="p-contact-note">Direct inbox for cybersecurity opportunities, technical collaborations, and production inquiries.</p>
                <div class="p-contact-actions">
                  <a class="p-btn p-btn-primary" href="${esc(mailHref)}">Open Email Client <span aria-hidden="true">↗</span></a>
                  <button class="p-btn p-btn-secondary" id="ct-copy" type="button">Copy Address</button>
                </div>
                <div class="p-status" id="ct-status" role="status" aria-live="polite"></div>
              </article>` : ''}

            ${liHref ? `
              <article class="p-contact-card p-reveal">
                <span class="p-contact-label">LinkedIn</span>
                <div class="p-contact-value">in/gururaj-seethur</div>
                <p class="p-contact-note">Confirmed professional profile with credentials, experience, and direct messaging.</p>
                <div class="p-contact-actions">
                  <a class="p-btn p-btn-primary" href="${esc(liHref)}" target="_blank" rel="noopener noreferrer">Open LinkedIn <span aria-hidden="true">↗</span></a>
                </div>
              </article>` : ''}

            ${ghHref ? `
              <article class="p-contact-card p-reveal">
                <span class="p-contact-label">GitHub</span>
                <div class="p-contact-value">@gururajseethur</div>
                <p class="p-contact-note">Source repositories for AICP, SentinelMesh, SMB CIS v8 Framework, Self-Hosted Infrastructure, and Cyber Constellation.</p>
                <div class="p-contact-actions">
                  <a class="p-btn p-btn-secondary" href="${esc(ghHref)}" target="_blank" rel="noopener noreferrer">Open GitHub <span aria-hidden="true">↗</span></a>
                </div>
              </article>` : ''}

            ${beHref ? `
              <article class="p-contact-card p-reveal">
                <span class="p-contact-label">Behance</span>
                <div class="p-contact-value">behance.net/gururajseethur</div>
                <p class="p-contact-note">Published creative galleries and video production credits.</p>
                <div class="p-contact-actions">
                  <a class="p-btn p-btn-secondary" href="${esc(beHref)}" target="_blank" rel="noopener noreferrer">Open Behance <span aria-hidden="true">↗</span></a>
                </div>
              </article>` : ''}
          </div>
        </section>

        <section class="p-section" aria-labelledby="ct-loc-h">
          <header class="p-sec-head p-reveal">
            <div class="p-sec-title-wrap">
              <h2 id="ct-loc-h">Location &amp; Languages</h2>
            </div>
          </header>
          <div class="p-two-col">
            <div class="p-panel p-reveal">
              <h3>Base</h3>
              <p>${esc(profile.location)} (IST / UTC+05:30)</p>
            </div>
            <div class="p-panel p-reveal">
              <h3>Languages</h3>
              <p>${esc(profile.languages.join(' and '))}</p>
            </div>
          </div>
        </section>
      </div>
      ${renderFooter()}
    </div>`;

  const { scroller } = bindShell(root, { onHome, onNavigate });
  const reveal = createRevealController(root, scroller);

  const copyBtn = root.querySelector('#ct-copy');
  const statusEl = root.querySelector('#ct-status');
  let timer = 0;

  if (copyBtn && statusEl) {
    copyBtn.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(profile.email);
          statusEl.textContent = 'Email address copied to clipboard.';
        } else {
          statusEl.textContent = `Copy manually: ${profile.email}`;
        }
      } catch {
        statusEl.textContent = `Copy manually: ${profile.email}`;
      }
      timer = setTimeout(() => { statusEl.textContent = ''; }, 3000);
    });
  }

  function show({ animate = true } = {}) {
    root.hidden = false;
    root.classList.toggle('no-anim', !animate);
    scroller.scrollTop = 0;
    reveal.trigger(animate);
  }

  function hide() {
    root.hidden = true;
    clearTimeout(timer);
    reveal.disconnect();
  }

  return {
    show,
    hide,
    focus: () => root.querySelector('.d-home').focus({ preventScroll: true }),
  };
}
