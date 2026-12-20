/**
 * ASSET LOADING — picks a device-appropriate portrait size and never leaves the visitor
 * on a blank screen: a failed image resolves to null and the scene uses a fallback.
 */
import { portrait } from '../config/portrait.js';

// Vite turns these into hashed production URLs (or inline data in the single-file preview).
import logoUrl from '../assets/logo/gs-logo.png?url';
import p960 from '../assets/portrait/portrait-960.webp?url';
import p1440 from '../assets/portrait/portrait-1440.webp?url';
import p2172 from '../assets/portrait/portrait-2172.webp?url';
import faceDetailUrl from '../assets/eyes/face-detail.webp?url';

const PORTRAIT_URLS = { 960: p960, 1440: p1440, 2172: p2172 };

export function loadImage(src, timeoutMs = 15000) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    const timer = setTimeout(() => resolve(null), timeoutMs);
    img.onload = () => {
      clearTimeout(timer);
      (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve(img));
    };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = src;
  });
}

/** Choose the smallest portrait that stays sharp at the size it will be shown (plus zoom headroom). */
export function pickPortraitUrl(displayWidthCss) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const needed = displayWidthCss * dpr * 1.35; // headroom for the early part of the eye zoom
  const chosen = portrait.sources.find((s) => s.w >= needed) || portrait.sources[portrait.sources.length - 1];
  return PORTRAIT_URLS[chosen.w];
}

export async function loadCoreAssets(layout, restScale = 1) {
  const [logo, port] = await Promise.all([
    loadImage(logoUrl),
    loadImage(pickPortraitUrl(layout.portrait.w * restScale)),
  ]);
  return { logo, portrait: port, logoUrl, portraitUrl: port ? port.src : null };
}

export { logoUrl, PORTRAIT_URLS, faceDetailUrl };
