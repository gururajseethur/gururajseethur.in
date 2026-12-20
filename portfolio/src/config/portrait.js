/**
 * PORTRAIT & EYES — everything here is expressed in the portrait's own (intrinsic)
 * coordinate system, never in viewport pixels. The scene converts these into screen
 * positions every frame, so the eye effects follow the portrait as it scales and moves.
 *
 * Calibrate visually with the development calibration mode: add  ?calibrate  to the URL.
 */
export const portrait = {
  // Intrinsic size of portrait_website_2x.webp (all fractions below are of this size).
  width: 2172,
  height: 2896,

  // Responsive sources. The browser picks the smallest one that stays sharp.
  sources: [
    { src: 'src/assets/portrait/portrait-960.webp', w: 960 },
    { src: 'src/assets/portrait/portrait-1440.webp', w: 1440 },
    { src: 'src/assets/portrait/portrait-2172.webp', w: 2172 },
  ],

  /**
   * Eye centres, measured on the original WebP at 4x zoom.
   * (Brief's starting estimates were 44.6/24.9 and 60.0/25.5.)
   *   x, y   — iris centre as a fraction of portrait width / height
   *   r      — iris radius as a fraction of portrait WIDTH (27 px of 2172)
   *   opening — the visible eye opening (between the lids), in units of iris radius,
   *             relative to the iris centre. Used to mask the effects so lids stay natural.
   *             Points: outer corner, inner corner, top-of-upper-lid, bottom-of-lower-lid.
   */
  eyes: {
    creative: {            // viewer's LEFT eye → camera lens
      x: 0.4472,
      y: 0.2485,
      r: 0.01243,
      opening: {
        cornerA: [-2.07, 0.09],  // outer corner (towards viewer-left)
        cornerB: [1.85, 0.46],   // inner corner (towards nose)
        upper: [-0.19, -0.93],
        lower: [0.0, 0.98],
      },
    },
    cyber: {               // viewer's RIGHT eye → cybersecurity interface
      x: 0.6021,
      y: 0.2533,
      r: 0.01243,
      opening: {
        cornerA: [-2.41, 0.56],  // inner corner (towards nose)
        cornerB: [1.99, 0.46],   // outer corner
        upper: [0.0, -0.86],
        lower: [-0.09, 1.04],
      },
    },
  },
};

/**
 * FACE DETAIL LAYER — a 2× crop of the face cut from the PSD's master portrait
 * (portrait_transparent_4x_4344x5792). It is lazy-loaded after the homepage is ready and
 * shown only while the camera is close, so the face stays smooth during the zoom.
 * Box = its placement in portrait fractions.
 */
export const faceDetail = {
  src: 'face-detail.webp',
  box: { x0: 0.30, y0: 0.12, x1: 0.7401, y1: 0.40 },
  showFromScale: 1.5,
};

/**
 * HOMEPAGE CAMERA STAGES — one camera moving through a single composition:
 *   A  the exact final frame of the main intro (unchanged),
 *   B  the permanent interactive homepage: after the intro the camera pushes gently from A to B,
 *      and every return from a portfolio lands back on B,
 *   C  a cinematic close-up the eye journey passes through on its way to the selected eye.
 *
 * `active` is the homepage stage. In development (npm run dev, or a build with
 * VITE_DEV_TOOLS=true) a small switcher and ?layout=A|B|C let you preview each stage at rest.
 */
export const homeLayouts = {
  active: 'B',
  A: { label: 'A · Intro final frame', scale: 1, eyesAtY: null, eyeBoost: 0.55, dolly: 0 },
  B: { label: 'B · Homepage', scale: { landscape: 1.32, portrait: 1.24 }, eyesAtY: { landscape: 0.37, portrait: 0.36 }, eyeBoost: 0.8, dolly: 1.8 },
  C: { label: 'C · Journey close-up', faceWidthOfVw: { landscape: 0.46, portrait: 0.95 }, eyesAtY: { landscape: 0.44, portrait: 0.42 }, eyeBoost: 1, dolly: 2.4, maxScale: 3.6 },
};

/**
 * COMPOSITION — where the logo and portrait sit on screen.
 *
 * `landscape` is measured from the last frame of the reference video, in a
 * 1920 × 1080 design frame. It scales with viewport height and stays centred.
 * `portrait` (phones held upright, tall tablets) is a separate layout so the
 * 16:9 scene is never simply cropped.
 */
export const composition = {
  landscape: {
    frame: { w: 1920, h: 1080 },
    logo: { x: 417, y: 71, w: 1118 },      // GS logo box (width; height follows aspect)
    portrait: { x: 571, y: 105, w: 754 },  // portrait box (height follows aspect)
    maxLogoWidthOfViewport: 0.96,          // shrink everything if the logo would not fit
  },
  portrait: {
    // Fractions of viewport width / height. Phones cannot fit the 16:9 composition, so the
    // logo rises to frame the head (its ring and circuitry stay visible above the hair)
    // instead of the scene being cropped.
    logoWidthOfVw: 0.96,           // complete logo stays on screen
    logoMaxHeightOfVh: 0.42,
    logoCenterAtPortraitV: 0.1,    // logo centre sits at this height of the portrait (top of the head)
    portraitHeightOfVh: 0.8,       // portrait is anchored to the bottom edge
    maxPortraitWidthOfVw: 1.12,    // a little of the sleeves may run off the sides
    portraitBottomBleed: 0.06,     // part of the chair runs off the bottom, as in the video
  },

  // Aspect ratio at which we switch from the portrait layout to the landscape layout.
  landscapeFromAspect: 1.05,
};
