/**
 * INTERACTION & CAMERA — hover, scroll, touch and the eye-zoom camera.
 */
export const interaction = {
  // Desktop: the screen is split into creative (left) and cyber (right) at this point.
  // 'eyes' = the midpoint between the two eyes (follows the portrait), or a number 0–1 of viewport width.
  splitAt: 'eyes',

  // How quickly the hover activation eases in/out (higher = snappier). Per second.
  hoverEase: 9,

  scroll: {
    // Wheel delta (in pixels) that equals the full "pre-commit" journey.
    pixelsToCommit: 520,
    // Single wheel events smaller than this are ignored (trackpad drift / inertia noise).
    minEventDelta: 4,
    // Scroll progress (0–1) at which the destination locks in.
    commitAt: 1.0,
    // After this long without scrolling, progress drains away gently (ms)…
    idleGraceMs: 650,
    // …at this rate per second. Slow, deliberate scrolling still accumulates and commits;
    // a stray flick drains back to the homepage.
    decayPerSecond: 0.35,
    // How far the camera travels (0–1 of the full zoom) while the visitor is still deciding.
    previewDepth: 0.26,
  },

  touch: {
    // Upward swipe distance (fraction of viewport height) that commits the zoom.
    swipeCommitOfVh: 0.22,
    // Taps closer than this (px) to an eye select it — deliberately generous.
    eyeHitRadiusPx: 64,
  },

  camera: {
    // Full zoom duration after the destination is committed (seconds).
    zoomDuration: 3.4,
    // Return-home (reverse) duration.
    returnDuration: 2.6,
    /**
     * Multi-stage journey. Each stop sets how large the selected iris appears on screen,
     * as a fraction of the viewport's shorter side, at a point in the 0–1 journey.
     * The camera moves through these continuously (no stops, no cuts).
     *   face  — passes exactly through homepage layout C (cinematic close-up of the face)
     *   eye   — close-up of the selected eye (photo still sharp)
     *   iris  — the standalone high-resolution iris has taken over
     *   through — the pupil opens over the whole screen into the next world
     */
    stops: [
      { at: 0.0, name: 'portrait' },
      { at: 0.26, name: 'face', irisOfShortSide: 0.024 },
      { at: 0.5, name: 'eye', irisOfShortSide: 0.11 },
      { at: 0.72, name: 'iris', irisOfShortSide: 0.42 },
      { at: 1.0, name: 'through', pupilCoversDiagonal: 1.15 },
    ],
    // The face stop centres between the eyes (slightly lower); later stops centre the eye.
    faceFocusDrop: 0.6,            // in iris radii below the eye line
    // Iris size (fraction of short side) where the sharp standalone iris takes over the photo.
    portalHandover: [0.07, 0.16],
    // Photo fades/defocuses between these iris sizes (fraction of short side).
    photoFade: [0.16, 0.5],
    // From this journey point the next world is visible through the pupil.
    pupilRevealFrom: 0.74,
  },
};
