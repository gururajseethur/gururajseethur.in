/**
 * SCENE GEOMETRY — converts the composition config into pixel boxes for the current
 * viewport. Every renderer reads from here, so a resize or orientation change simply
 * recomputes these numbers and the running animation continues from the same time.
 */
import { composition, portrait as P } from '../config/portrait.js';

const LOGO_ASPECT = 788 / 947; // height / width of the approved logo file

export function computeLayout(vw, vh) {
  const aspect = vw / vh;
  const landscape = aspect >= composition.landscapeFromAspect;
  let logo, port;

  if (landscape) {
    const L = composition.landscape;
    // Scale to viewport height (like the 16:9 reference), but never let the logo overflow.
    let s = vh / L.frame.h;
    const maxW = vw * L.maxLogoWidthOfViewport;
    if (L.logo.w * s > maxW) s = maxW / L.logo.w;
    const cx = vw / 2;
    const frameLeft = cx - (L.frame.w / 2) * s;
    // Centre the frame vertically when we had to shrink it to fit the width.
    const frameTop = (vh - L.frame.h * s) / 2;
    logo = { x: frameLeft + L.logo.x * s, y: frameTop + L.logo.y * s, w: L.logo.w * s };
    port = { x: frameLeft + L.portrait.x * s, y: frameTop + L.portrait.y * s, w: L.portrait.w * s };
    // When shrunk by width, push the portrait down so it still meets the bottom edge.
    const portH = port.w * (P.height / P.width);
    const gap = vh - (port.y + portH);
    if (gap > 0) { port.y += gap * 0.9; logo.y += gap * 0.45; }
  } else {
    const C = composition.portrait;
    let ph = vh * C.portraitHeightOfVh;
    let pw = ph * (P.width / P.height);
    if (pw > vw * C.maxPortraitWidthOfVw) { pw = vw * C.maxPortraitWidthOfVw; ph = pw * (P.height / P.width); }
    port = { x: (vw - pw) / 2, y: vh - ph + ph * C.portraitBottomBleed, w: pw };
    // Logo: complete, never wider than the screen, framing the top of the head.
    const lw = Math.min(vw * C.logoWidthOfVw, (vh * C.logoMaxHeightOfVh) / LOGO_ASPECT);
    const lh = lw * LOGO_ASPECT;
    const lcy = Math.max(port.y + ph * C.logoCenterAtPortraitV, lh / 2 + vh * 0.03);
    logo = { x: (vw - lw) / 2, y: lcy - lh / 2, w: lw };
  }

  logo.h = logo.w * LOGO_ASPECT;
  port.h = port.w * (P.height / P.width);

  const eyes = {};
  for (const [key, e] of Object.entries(P.eyes)) {
    eyes[key] = { x: port.x + e.x * port.w, y: port.y + e.y * port.h, r: e.r * port.w };
  }

  return {
    vw, vh, landscape,
    logo, portrait: port, eyes,
    // Design scale relative to the 1080p reference (used to size particles, strokes, text).
    unit: Math.min(vh / 1080, vw / 1080),
  };
}
