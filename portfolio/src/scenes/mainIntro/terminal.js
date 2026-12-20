/**
 * STAGE A — SYSTEM BOOT TERMINAL
 * Real DOM text (editable, selectable, readable on phones). Everything is computed from the
 * intro clock `t`, so skipping or seeking always shows the correct frame.
 */
import { mainIntro } from '../../config/mainIntro.js';
import { keyframes, hash01, clamp } from '../../core/util.js';

const B = mainIntro.boot;

export function createTerminal(root) {
  root.innerHTML = `
    <div class="term" role="img" aria-label="Boot sequence: system checks complete">
      <svg class="term-frame" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true">
        <path d="M24 2 H976 L998 24 V536 L976 558 H24 L2 536 V24 Z" />
      </svg>
      <header class="term-head" aria-hidden="true">
        <span>${B.title}</span><span class="term-pid">PID 862A</span>
      </header>
      <ol class="term-lines" aria-hidden="true"></ol>
      <div class="term-progress" aria-hidden="true">
        <div class="term-bar"><i></i></div>
        <span class="term-pct">0%</span>
      </div>
    </div>`;

  const lineList = root.querySelector('.term-lines');
  const lines = B.lines.map(() => {
    const li = document.createElement('li');
    li.innerHTML = '<span class="lbl"></span><span class="dots"></span><span class="st"></span>';
    lineList.appendChild(li);
    return { li, lbl: li.children[0], dots: li.children[1], st: li.children[2], cache: '' };
  });
  const term = root.querySelector('.term');
  const pid = root.querySelector('.term-pid');
  const bar = root.querySelector('.term-bar i');
  const pct = root.querySelector('.term-pct');
  let lastPid = -1;
  let lastPct = -1;

  function render(t) {
    // Visibility and the CRT-style power-off at the end of the stage.
    const off = B.powerOff;
    if (t >= off.end || t < 0) { root.style.visibility = 'hidden'; return; }
    root.style.visibility = 'visible';
    let opacity = clamp(t / 0.12);
    let squash = 1;
    if (t > off.start) {
      const k = (t - off.start) / (off.end - off.start);
      const flicker = hash01(Math.floor(t * 30), 7) > 0.35 ? 1 : 0.35; // controlled, short
      opacity *= (1 - k * 0.6) * flicker;
      squash = Math.max(0.004, 1 - Math.pow(k, 0.6));
    }
    term.style.opacity = opacity;
    term.style.transform = `scaleY(${squash})`;

    // Header PID changes about twice a second, like the reference.
    const pidStep = Math.floor(t / B.pidChangeEvery);
    if (pidStep !== lastPid) {
      lastPid = pidStep;
      pid.textContent = 'PID ' + Math.floor(hash01(pidStep, 3) * 0xffff).toString(16).toUpperCase().padStart(4, '0');
    }

    // Lines.
    let cursorPlaced = false;
    B.lines.forEach((cfg, i) => {
      const L = lines[i];
      const label = '> ' + cfg.label;
      const typed = Math.floor((t - cfg.at) / B.typeSpeed);
      let lbl = '', dots = '', st = '', cursor = false;
      if (t >= cfg.at) {
        lbl = label.slice(0, clamp(typed, 0, label.length));
        if (typed >= label.length && cfg.dots) {
          const dotT = cfg.doneAt ? clamp((t - cfg.at - label.length * B.typeSpeed) / Math.max(0.05, cfg.doneAt - cfg.at - label.length * B.typeSpeed)) : 1;
          dots = ' ' + '.'.repeat(Math.floor(dotT * cfg.dots));
        }
        if (cfg.doneAt && t >= cfg.doneAt) { st = ' ' + cfg.status; dots = ' ' + '.'.repeat(cfg.dots); }
        const busy = !cfg.doneAt ? typed < label.length : t < cfg.doneAt;
        const nextStarted = B.lines[i + 1] && t >= B.lines[i + 1].at;
        cursor = busy && !nextStarted;
      } else if (!cursorPlaced && i > 0 && t >= lineEnd(B.lines[i - 1]) && t < cfg.at) {
        lbl = '> '; cursor = true; // the waiting prompt "> _" seen at 0.75 s
      }
      if (cursor) cursorPlaced = true;
      const key = lbl + '|' + dots + '|' + st + '|' + cursor;
      if (key !== L.cache) {
        L.cache = key;
        L.lbl.textContent = lbl;
        L.dots.textContent = dots;
        L.st.textContent = st;
        L.st.className = 'st ' + (cfg.statusClass || '');
        L.li.classList.toggle('has-cursor', cursor);
        L.li.style.display = lbl ? '' : 'none';
      }
    });

    // Progress bar.
    const p = Math.round(keyframes(B.progress, t));
    if (p !== lastPct) {
      lastPct = p;
      bar.style.transform = `scaleX(${p / 100})`;
      pct.textContent = p + '%';
    }
  }

  /** Time at which a line has finished (typed and, if it has one, status shown). */
  function lineEnd(cfg) {
    return cfg.doneAt ?? cfg.at + (cfg.label.length + 2) * B.typeSpeed;
  }

  return { render, el: root };
}
