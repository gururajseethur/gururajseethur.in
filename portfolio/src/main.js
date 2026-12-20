/**
 * APP ENTRY — wires the modules together. Each scene is independent; this file only decides
 * WHICH scene runs WHEN, through the central state machine.
 *
 *   scenes/mainIntro    boot terminal → particle logo → logo reveal → portrait reveal
 *   scenes/home         eye transformation, hover/scroll/touch selection, eye-centred zoom
 *   scenes/cyberIntro   ≈19 s cybersecurity intro
 *   scenes/creativeIntro  placeholder (future creative intro plugs in here)
 *   portfolio/*         content pages (normal scrolling)
 */
import '@fontsource/share-tech-mono/latin-400.css';
import '@fontsource/orbitron/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/stage.css';
import './styles/terminal.css';
import './styles/home.css';
import './styles/dashboard.css';

import { gsap } from 'gsap';
import { site } from './config/site.js';
import { particles as PCFG } from './config/particles.js';
import { cyberIntro as CI } from './config/cyberIntro.js';
import { createStateMachine, S } from './core/stateMachine.js';
import { navigate, onRouteChange, parseRoute, urlFor } from './core/router.js';
import { computeLayout } from './core/layout.js';
import { createCamera } from './core/camera.js';
import { loadCoreAssets, logoUrl, faceDetailUrl } from './core/assets.js';
import { homeLayouts } from './config/portrait.js';
import { fitCanvas, prefersReducedMotion } from './core/util.js';
import { createQuality } from './core/quality.js';
import { createBackground } from './scenes/background.js';
import { createMainIntro } from './scenes/mainIntro/index.js';
import { createHome } from './scenes/home/index.js';
import { createCalibration } from './scenes/home/calibration.js';
import { createCyberIntro } from './scenes/cyberIntro/index.js';
import { createCreativeIntro } from './scenes/creativeIntro/index.js';
import { createCyberDashboard } from './portfolio/cyber/dashboard.js';
import { createStudyPage } from './portfolio/cyber/study.js';
import { createCreativePage } from './portfolio/creative/page.js';
import { createArchivePage } from './portfolio/archive/page.js';
import { createContactPage } from './portfolio/contact/page.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const DEV_TOOLS = import.meta.env.DEV;
const DEBUG = DEV_TOOLS && params.has(site.debugParam);
const homeTitle = `Creative Production & Cybersecurity | ${site.name}`;
const pageTitles = { cyber: 'Cybersecurity', creative: 'Creative Production', archive: 'Work Archive', contact: 'Contact' };
const SESSION_KEY = 'gs-intro-seen';
const CYBER_KEY = 'gs-cyber-intro-seen';
const session = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k) => { try { sessionStorage.setItem(k, '1'); } catch { /* private mode */ } },
};

function pickTier() {
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const small = Math.min(innerWidth, innerHeight) < 600;
  if (small || cores <= 4 || mem <= 2) return PCFG.tiers.low;
  if (cores >= 8 && mem >= 8 && innerWidth >= 1400) return PCFG.tiers.high;
  return PCFG.tiers.medium;
}

async function boot() {
  const els = {
    stage: $('stage'), bg: $('bg'), world: $('world'), logoLayer: $('logoLayer'), logo3d: $('logo3d'),
    logoWire: $('logoWire'), logoSolid: $('logoSolid'), logoSheen: $('logoSheen'),
    portraitLayer: $('portraitLayer'), portraitImg: $('portraitImg'), fx: $('fx'), portal: $('portal'),
    terminal: $('terminal'), homeUi: $('homeUi'), skipBtn: $('skipBtn'), introControls: $('introControls'), introQuickNav: $('introQuickNav'),
    cyberIntro: $('cyberIntro'), creativeIntro: $('creativeIntro'),
    cyberPage: $('cyberPage'), studyPage: $('studyPage'), creativePage: $('creativePage'),
    archivePage: $('archivePage'), contactPage: $('contactPage'),
  };

  const machine = createStateMachine({ debug: DEBUG });
  let layout = computeLayout(innerWidth, innerHeight);
  const getLayout = () => layout;
  const tier = pickTier();
  const quality = createQuality({ startLevel: tier === PCFG.tiers.high ? 1 : tier === PCFG.tiers.medium ? 2 : 3, debug: DEBUG });
  if (DEBUG && params.get('quality')) quality.force(params.get('quality'));
  // Particle budgets follow the adaptive quality level.
  const tierLive = new Proxy(tier, { get: (o, k) => (k === 'fraction' ? quality.level.particles : o[k]) });
  const reduced = prefersReducedMotion();
  if (reduced) document.documentElement.classList.add('reduced-motion');

  // ---- assets (with fallbacks) ----
  const assets = await loadCoreAssets(layout, 1.35); // homepage stage B shows the portrait ~1.3× larger
  if (!assets.logo) document.documentElement.classList.add('no-logo');
  if (!assets.portrait) document.documentElement.classList.add('no-portrait');
  els.logoSolid.src = logoUrl;
  if (assets.portraitUrl) els.portraitImg.src = assets.portraitUrl;
  els.logoSheen.style.setProperty('--logo-mask', `url("${logoUrl}")`);
  document.querySelector('.cyber-intro-logo').src = logoUrl;
  // Fallback links get the correct URLs for this hosting mode.
  const fbLinks = document.querySelectorAll('#fallback a');
  if (fbLinks[0]) fbLinks[0].href = urlFor('cyber');
  if (fbLinks[1]) fbLinks[1].href = urlFor('creative');
  if (fbLinks[2]) fbLinks[2].href = urlFor('archive');
  if (fbLinks[3]) fbLinks[3].href = urlFor('contact');

  // Home utility links (Archive / Contact) and intro quick-nav get the correct URLs for this hosting mode.
  els.homeUi.querySelectorAll('.home-util-link').forEach((a) => {
    const r = a.dataset.route;
    if (r) a.href = urlFor(r);
  });
  els.introQuickNav?.querySelectorAll('.intro-nav-link').forEach((a) => {
    const r = a.dataset.route;
    if (r) a.href = urlFor(r);
  });

  // ---- shared pieces ----
  const fxCtx = els.fx.getContext('2d');
  let fxDpr = 1;
  const fx = {
    ctx: fxCtx,
    clear() { fxCtx.setTransform(1, 0, 0, 1, 0, 0); fxCtx.clearRect(0, 0, els.fx.width, els.fx.height); fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0); },
  };
  const background = createBackground(els.bg, quality);
  const camera = createCamera(els.world);

  const mainIntro = createMainIntro({ els, getLayout, tier: tierLive, assets, fx, background, machine });
  const layoutParam = DEV_TOOLS ? (params.get('layout') || '').toUpperCase() : '';
  const home = createHome({ els, getLayout, camera, machine, background, quality, layoutKey: homeLayouts[layoutParam] ? layoutParam : homeLayouts.active });
  home.usePortraitForMaps(assets.portrait);
  const cyberIntro = createCyberIntro({ root: els.cyberIntro, assets, tier, quality });
  const creativeIntro = createCreativeIntro({ root: els.creativeIntro });
  const dashboard = createCyberDashboard(els.cyberPage, { onHome: () => goHome(), onNavigate: (r, slug) => goToRoute(r, slug) });
  const studyPage = createStudyPage(els.studyPage, { onHome: () => goHome(), onNavigate: (r, slug) => goToRoute(r, slug) });
  const creativePage = createCreativePage(els.creativePage, { onHome: () => goHome(), onNavigate: (r, slug) => goToRoute(r, slug) });
  const archivePage = createArchivePage(els.archivePage, { onHome: () => goHome(), onNavigate: (r, slug) => goToRoute(r, slug) });
  const contactPage = createContactPage(els.contactPage, { onHome: () => goHome(), onNavigate: (r, slug) => goToRoute(r, slug) });
  const calibration = DEV_TOOLS && params.has(site.calibrationParam) ? createCalibration({ getLayout, camera, onChange: () => applyLayout() }) : null;

  // ---- layout ----
  function applyLayout() {
    layout = computeLayout(innerWidth, innerHeight);
    const { logo, portrait } = layout;
    Object.assign(els.logoLayer.style, { left: logo.x + 'px', top: logo.y + 'px', width: logo.w + 'px', height: logo.h + 'px' });
    Object.assign(els.portraitLayer.style, { left: portrait.x + 'px', top: portrait.y + 'px', width: portrait.w + 'px', height: portrait.h + 'px' });
    background.resize(layout.vw, layout.vh);
    fxDpr = fitCanvas(els.fx, layout.vw, layout.vh, quality.dpr('fx'));
    home.relayout();
    cyberIntro.resize(layout.vw, layout.vh);
    creativeIntro.resize(layout.vw, layout.vh);
    document.documentElement.classList.toggle('is-landscape', layout.landscape);
    document.documentElement.classList.toggle('is-portrait', !layout.landscape);
  }
  applyLayout();
  quality.onChange(() => { fxDpr = fitCanvas(els.fx, layout.vw, layout.vh, quality.dpr('fx')); cyberIntro.resize(layout.vw, layout.vh); });
  let resizeRaf = 0;
  const onResize = () => { cancelAnimationFrame(resizeRaf); resizeRaf = requestAnimationFrame(applyLayout); };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(applyLayout, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);

  // ---- skip & intro quick-nav controls ----
  function showSkip(on) {
    els.introControls.hidden = !on;
    els.skipBtn.hidden = !on;
  }
  function showIntroNav(on) { if (els.introQuickNav) els.introQuickNav.hidden = !on; }
  els.skipBtn.addEventListener('click', skipCurrent);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !els.skipBtn.hidden) skipCurrent(); });
  function skipCurrent() {
    if (mainIntro.running) mainIntro.skip();
    else if (cyberIntro.running) cyberIntro.skip();
    else if (creativeIntro.running) creativeIntro.skip();
  }

  els.introQuickNav?.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-route]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    goToRoute(a.dataset.route);
  });

  // ---- flows ----
  let current = null; // 'cyber' | 'creative' | 'study' | 'archive' | 'contact'
  let currentStudySlug = null;
  let jumpingFromIntro = false;

  function startHome({ playIntro }) {
    els.stage.style.visibility = '';
    if (playIntro) {
      home.resetForIntro();
      machine.go(S.BOOT);
      showSkip(true);
      showIntroNav(true);
      session.set(SESSION_KEY);
      const from = DEBUG && params.has('t') ? parseFloat(params.get('t')) : 0;
      mainIntro.play({ reducedMotion: reduced, from, freeze: DEBUG && params.has('t') }, () => {
        showSkip(false);
        showIntroNav(false);
        home.playTransformation(() => {
          if (!jumpingFromIntro) els.homeUi.querySelector('.eye-label').focus({ preventScroll: true });
        }, { instant: reduced || jumpingFromIntro });
      });
    } else {
      showIntroNav(false);
      mainIntro.showFinal();
      home.playTransformation(null, { instant: reduced || machine.is(S.RETURN_HOME) });
    }
  }

  els.homeUi.querySelector('.replay-btn').addEventListener('click', () => {
    if (!machine.is(S.HOME_IDLE)) return;
    startHome({ playIntro: true });
  });

  // ---- home → portfolio: the next world appears THROUGH the pupil during the zoom ----
  let skipPortfolioIntro = false;
  let dest = null;            // destination layer being revealed through the pupil (forward)
  let returning = false;      // reverse journey in progress
  let returnLayer = null;     // layer shrinking back into the pupil (reverse)

  /** Clip a layer to the pupil / aperture shape drawn by the iris (exact same geometry). */
  function clipTo(el, info) {
    if (!info || info.through >= 0.999) { el.style.clipPath = ''; el.style.webkitClipPath = ''; return; }
    const v = info.polygon
      ? `polygon(${info.polygon.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`
      : `circle(${info.radius.toFixed(1)}px at ${info.x.toFixed(1)}px ${info.y.toFixed(1)}px)`;
    el.style.clipPath = v; el.style.webkitClipPath = v;
  }

  function startDestination(eye) {
    if (skipPortfolioIntro || reduced) {
      // Forward button / reduced motion: the portfolio page itself appears through the pupil.
      const page = eye === 'cyber' ? dashboard : creativePage;
      page.show({ animate: false });
      dest = { eye, el: eye === 'cyber' ? els.cyberPage : els.creativePage, kind: 'page' };
      return;
    }
    if (eye === 'cyber') {
      const short = CI.shortOnRepeat && session.get(CYBER_KEY);
      session.set(CYBER_KEY);
      cyberIntro.play({ short }, () => showContent('cyber', { fromIntro: true }));
      dest = { eye, el: els.cyberIntro, kind: 'intro' };
    } else {
      creativeIntro.play({}, () => showContent('creative', { fromIntro: true }));
      dest = { eye, el: els.creativeIntro, kind: 'intro' };
    }
  }

  function hideReturnLayer() {
    if (!returnLayer) return;
    clipTo(returnLayer, null);
    if (returnLayer === els.cyberIntro) cyberIntro.hide();
    else { creativePage.hide(); gsap.set(els.creativePage, { clearProps: 'opacity' }); }
    returnLayer = null;
  }

  home.onPupil = (info) => {
    if (returning) { if (returnLayer) { if (info) clipTo(returnLayer, info); else hideReturnLayer(); } return; }
    if (!info) return;
    if (!dest) startDestination(info.eye);
    clipTo(dest.el, info);
  };

  home.onArrive = (eye) => {
    current = eye;
    navigate(eye === 'cyber' ? 'cyber' : 'creative');
    machine.go(S.PORTFOLIO_INTRO, { eye });
    if (!dest) startDestination(eye);
    clipTo(dest.el, null);
    const kind = dest.kind;
    dest = null;
    skipPortfolioIntro = false;
    els.stage.style.visibility = 'hidden';
    document.documentElement.classList.remove('journey-committed'); // the journey is over: controls may return
    if (kind === 'page') showContent(eye, { fromIntro: false });
    else showSkip(true);
  };

  function hideAllPages() {
    dashboard.hide();
    studyPage.hide();
    creativePage.hide();
    archivePage.hide();
    contactPage.hide();
  }

  function showPage(route, { slug = null, fromIntro = false } = {}) {
    showSkip(false);
    showIntroNav(false);
    current = route;
    currentStudySlug = route === 'study' ? slug : null;
    machine.go(S.PORTFOLIO_CONTENT, { eye: route });
    els.stage.style.visibility = 'hidden';

    if (route === 'cyber') {
      studyPage.hide(); creativePage.hide(); archivePage.hide(); contactPage.hide();
      dashboard.show({ animate: !reduced });
      if (fromIntro) flyLogoIntoDashboard();
      else cyberIntro.hide();
      els.cyberPage.focus({ preventScroll: true });
    } else if (route === 'study') {
      dashboard.hide(); creativePage.hide(); archivePage.hide(); contactPage.hide();
      cyberIntro.hide(); creativeIntro.hide();
      studyPage.show({ slug, animate: !reduced });
      els.studyPage.focus({ preventScroll: true });
    } else if (route === 'creative') {
      dashboard.hide(); studyPage.hide(); archivePage.hide(); contactPage.hide();
      creativeIntro.hide();
      creativePage.show({ animate: !reduced });
      els.creativePage.focus({ preventScroll: true });
    } else if (route === 'archive') {
      dashboard.hide(); studyPage.hide(); creativePage.hide(); contactPage.hide();
      cyberIntro.hide(); creativeIntro.hide();
      archivePage.show({ animate: !reduced });
      els.archivePage.focus({ preventScroll: true });
    } else if (route === 'contact') {
      dashboard.hide(); studyPage.hide(); creativePage.hide(); archivePage.hide();
      cyberIntro.hide(); creativeIntro.hide();
      contactPage.show({ animate: !reduced });
      els.contactPage.focus({ preventScroll: true });
    }
    const title = route === 'study' ? els.studyPage.querySelector('h1')?.textContent : pageTitles[route];
    document.title = title ? `${title} | ${site.name}` : homeTitle;
  }

  function showContent(eye, { fromIntro }) {
    showPage(eye === 'cyber' ? 'cyber' : 'creative', { fromIntro });
  }

  function goToRoute(route, slug = null) {
    navigate(route, { slug });
    if (mainIntro.running || machine.inIntro()) {
      jumpingFromIntro = true;
      mainIntro.skip();
      jumpingFromIntro = false;
    }
    if (machine.is(S.EYE_TRANSFORMATION)) home.playTransformation(null, { instant: true });
    showPage(route, { slug, fromIntro: false });
  }

  els.homeUi.querySelector('.home-utility-nav')?.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-route]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (!machine.is(S.HOME_IDLE, S.EYE_TRANSFORMATION)) return;
    goToRoute(a.dataset.route);
  });

  /** The cyber intro's final GS logo moves into the dashboard header (no hard cut). */
  function flyLogoIntoDashboard() {
    const from = cyberIntro.logoEl.getBoundingClientRect();
    const to = dashboard.brandLogo.getBoundingClientRect();
    const ghost = cyberIntro.logoEl;
    els.cyberPage.classList.add('is-entering');
    dashboard.brandLogo.style.opacity = 0;
    gsap.timeline({
      onComplete: () => {
        dashboard.brandLogo.style.opacity = '';
        els.cyberPage.classList.remove('is-entering');
        cyberIntro.hide();
        gsap.set(ghost, { clearProps: 'transform' });
        cyberIntro.canvas.style.opacity = '';
      },
    })
      .to(ghost, {
        x: to.left - from.left + (to.width - from.width) / 2,
        y: to.top - from.top + (to.height - from.height) / 2,
        scale: to.width / from.width,
        duration: CI.toDashboard, ease: 'power3.inOut',
      }, 0)
      .to(cyberIntro.canvas, { opacity: 0, duration: CI.toDashboard * 0.8, ease: 'power1.inOut' }, 0.2)
      .fromTo(els.cyberPage, { opacity: 0 }, { opacity: 1, duration: CI.toDashboard * 0.8, ease: 'power1.out' }, 0.3);
  }

  /**
   * Portfolio → home, the exact reverse of the way in:
   *   cyber:    header logo flies back to centre on the navy grid → the pupil closes around
   *             that frame → the camera pulls back out of the eye to the live portrait.
   *   creative: the page shrinks back into the lens aperture → camera pulls back.
   */
  function goHome({ fromHistory = false } = {}) {
    if (!machine.is(S.PORTFOLIO_CONTENT, S.PORTFOLIO_INTRO)) return;
    document.title = homeTitle;
    if (!fromHistory) navigate('home');
    const eye = current || 'cyber';
    const returnEye = eye === 'creative' ? 'creative' : 'cyber';
    const wasContent = machine.is(S.PORTFOLIO_CONTENT);
    showSkip(false);
    creativeIntro.hide();
    if (!wasContent) cyberIntro.hide();
    machine.go(S.RETURN_HOME);
    mainIntro.showFinal();
    returning = true;
    els.stage.style.visibility = '';   // behind the page: lets the scene re-rasterise at rest scale
    home.prepareReturn();
    const label = () => els.homeUi.querySelector(`.eye-label[data-eye="${returnEye}"]`);
    const zoomOut = () => {
      els.stage.style.visibility = '';
      home.returnFrom(returnEye, () => {
        returning = false;
        hideReturnLayer();
        if (document.activeElement && document.activeElement !== document.body) label()?.focus({ preventScroll: true });
      });
    };

    if (reduced || !wasContent || (eye !== 'cyber' && eye !== 'creative')) {
      const activeEl = eye === 'study' ? els.studyPage : eye === 'archive' ? els.archivePage : eye === 'contact' ? els.contactPage : null;
      const targets = activeEl ? [activeEl] : [els.cyberPage, els.creativePage];
      gsap.to(targets, {
        opacity: 0, duration: 0.3,
        onComplete: () => { hideAllPages(); gsap.set([els.cyberPage, els.studyPage, els.creativePage, els.archivePage, els.contactPage], { clearProps: 'opacity' }); },
      });
      setTimeout(zoomOut, 160);
    } else if (eye === 'cyber') {
      cyberIntro.showHold();
      returnLayer = els.cyberIntro;
      const canvasEl = cyberIntro.canvas;
      canvasEl.style.opacity = 0;
      const ghost = cyberIntro.logoEl;
      const rest = ghost.getBoundingClientRect();
      const from = dashboard.brandLogo.getBoundingClientRect();
      gsap.set(ghost, { x: from.left - rest.left + (from.width - rest.width) / 2, y: from.top - rest.top + (from.height - rest.height) / 2, scale: from.width / rest.width });
      dashboard.brandLogo.style.opacity = 0;
      gsap.timeline({
        onComplete: () => {
          dashboard.hide(); dashboard.brandLogo.style.opacity = '';
          gsap.set(els.cyberPage, { clearProps: 'opacity' });
          gsap.set(ghost, { clearProps: 'transform' });
          zoomOut();
        },
      })
        .to(ghost, { x: 0, y: 0, scale: 1, duration: 0.9, ease: 'power3.inOut' }, 0)
        .to(canvasEl, { opacity: 1, duration: 0.6, ease: 'power1.inOut' }, 0)
        .to(els.cyberPage, { opacity: 0, duration: 0.55, ease: 'power1.in' }, 0.1);
    } else {
      returnLayer = els.creativePage;
      setTimeout(zoomOut, 160); // a few frames for the scene layer to re-rasterise
    }
    current = null;
  }

  // Browser Back / Forward. If a route change arrives while an animation is mid-flight,
  // it is reconciled as soon as the scene reaches a stable state (never two at once).
  function handleRoute(route, slug = null) {
    if (route === 'home') {
      if (machine.is(S.PORTFOLIO_CONTENT, S.PORTFOLIO_INTRO)) goHome({ fromHistory: true });
      return;
    }
    if (machine.is(S.PORTFOLIO_CONTENT)) {
      if (current !== route || (route === 'study' && currentStudySlug !== slug)) {
        showPage(route, { slug, fromIntro: false });
      }
      return;
    }
    if (machine.inIntro()) mainIntro.skip();
    if (machine.is(S.HOME_IDLE, S.EYE_TRANSFORMATION)) {
      if (machine.is(S.EYE_TRANSFORMATION)) home.playTransformation(null, { instant: true });
      if (route === 'cyber' || route === 'creative') {
        skipPortfolioIntro = true; // Forward button: fly in quickly, no long intro
        home.enter(route, { fast: true });
      } else {
        showPage(route, { slug, fromIntro: false });
      }
    }
  }
  onRouteChange(handleRoute);
  machine.onChange((next) => {
    if (next !== S.HOME_IDLE && next !== S.PORTFOLIO_CONTENT) return;
    // Stable state reached: make sure the scene matches the address bar.
    setTimeout(() => {
      const r = parseRoute();
      if (machine.is(S.HOME_IDLE) && r.name !== 'home' && !(DEBUG && params.has('ct'))) handleRoute(r.name, r.slug);
      else if (machine.is(S.PORTFOLIO_CONTENT) && (r.name === 'home' || r.name !== current || (r.name === 'study' && r.slug !== currentStudySlug))) handleRoute(r.name, r.slug);
    }, 0);
  });

  // ---- lazy extras: face detail layer once the homepage is live; cyber assets on intent ----
  let faceRequested = false, cyberPrefetched = false;
  machine.onChange((next) => {
    if (next === S.HOME_IDLE && !faceRequested) {
      faceRequested = true;
      const go = () => home.loadFaceDetail(faceDetailUrl);
      'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 800);
    }
  });

  // ---- development: homepage layout previews A / B / C ----
  if (DEV_TOOLS) {
    const bar = document.createElement('div');
    bar.className = 'layout-switcher';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Homepage layout preview');
    bar.innerHTML = '<span>Layout preview</span>' + ['A', 'B', 'C'].map((k) => `<button type="button" data-k="${k}" title="${homeLayouts[k].label}">${k}</button>`).join('');
    const mark = () => bar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.k === home.layoutKey));
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || !machine.is(S.HOME_IDLE)) return;
      home.setLayout(b.dataset.k);
      mark();
      try { const u = new URL(location.href); u.searchParams.set('layout', b.dataset.k); history.replaceState(history.state, '', u); } catch { /* ignore */ }
    });
    document.body.appendChild(bar);
    mark();
  }

  // ---- main loop (visible elapsed time; pauses cleanly when backgrounded) ----
  // Disable GSAP lagSmoothing so slow software-rendered frames (e.g. headless WebKit)
  // are not clamped down to 33 ms and preserve real-time visual pacing.
  gsap.ticker.lagSmoothing(0);
  let lastTickAt = performance.now();
  let pageHidden = document.hidden;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pageHidden = true;
      gsap.globalTimeline.pause();
    } else {
      pageHidden = false;
      lastTickAt = performance.now();
      gsap.globalTimeline.resume();
    }
  });
  gsap.ticker.add((time) => {
    if (pageHidden) return;
    const now = performance.now();
    const realDtMs = Math.max(0, now - lastTickAt);
    lastTickAt = now;
    const dt = Math.min(realDtMs / 1000, 1.0);
    // Adaptive quality: judge using true frame time while something heavy is animating.
    quality.frame(realDtMs, mainIntro.running || cyberIntro.running || !!home.state.eye || home.state.transforming);
    try {
      mainIntro.tick(dt, time);
      home.tick(dt, time);
      cyberIntro.tick(dt);
      creativeIntro.tick(dt);
      if (calibration && machine.is(S.HOME_IDLE, S.EYE_ZOOM)) calibration.draw();
      if (!cyberPrefetched && (home.state.active.cyber > 0.5 || home.state.eye === 'cyber')) { cyberPrefetched = true; cyberIntro.prefetch(); }
    } catch (err) {
      // Never leave the visitor stuck in a broken animation: jump to the working homepage.
      console.error('[animation error]', err);
      if (mainIntro.running) mainIntro.skip();
    }
  });

  // ---- initial route ----
  document.documentElement.classList.add('app-ready');
  const initial = parseRoute();
  if (DEBUG && params.has('ct')) {
    machine.go(S.HOME_IDLE); // debug only: freeze a cyber-intro frame
    els.stage.style.visibility = 'hidden';
    cyberIntro.seek(parseFloat(params.get('ct')));
    return;
  }
  if (initial.name !== 'home') {
    // Direct visit (/cybersecurity, /cybersecurity/<slug>, /creative, /archive, /contact):
    // open the destination immediately, prepare the homepage silently behind it.
    mainIntro.showFinal();
    showPage(initial.name, { slug: initial.slug, fromIntro: false });
  } else {
    const seen = site.mainIntroOncePerSession && session.get(SESSION_KEY);
    const force = DEBUG && params.has('t');
    const debugHome = DEBUG && params.has('home'); // ?debug&home → open straight onto the live homepage
    startHome({ playIntro: !debugHome && (force || !seen || params.has('intro')) });
  }

  // Debug helper: ?debug&zoom=cyber:0.6 freezes the eye zoom at that progress.
  if (DEBUG && params.has('zoom')) {
    const [eye, p] = params.get('zoom').split(':');
    const wait = () => (machine.is(S.HOME_IDLE) ? freezeZoom(eye, parseFloat(p)) : setTimeout(wait, 100));
    const freezeZoom = (e, v) => { home.state.eye = e; machine.go(S.EYE_ZOOM); home.state.committed = true; home.state.t = home.state.target = v; els.homeUi.classList.add('is-committed'); document.documentElement.classList.add('journey-committed'); };
    wait();
  }
  if (DEBUG) window.__gs = { machine, home, mainIntro, cyberIntro, camera, getLayout };
}

boot().catch((err) => {
  console.error('[boot failed] showing static fallback', err);
  document.documentElement.classList.remove('app-ready');
  document.documentElement.classList.add('app-failed');
});
