/**
 * MAIN INTRO — timings measured from "Main Intro when the main page enters.mp4"
 * (25.15 s, 23.976 fps). Every value is in seconds from the start of the intro.
 *
 * To make a stage longer or shorter, change its start/end here. Stages that follow
 * are NOT shifted automatically, so keep the order consistent.
 */
export const mainIntro = {
  totalDuration: 25.15,

  // ---- Stage A: terminal boot (reference 0.00 – 5.90 s) ----
  boot: {
    start: 0,
    end: 5.9,
    title: 'TERMINAL // ROOT@CORE',
    pidChangeEvery: 0.5,          // the PID in the header changes about twice a second
    typeSpeed: 0.013,             // seconds per character while typing a label
    // Each line: label is typed from `at`, the dots fill, then `status` appears at `doneAt`.
    lines: [
      { label: 'BOOT SEQUENCE INITIATED', at: 0.3, doneAt: null, dots: 0 },
      { label: 'LOADING KERNEL', at: 0.7, doneAt: 0.88, status: 'OK', dots: 10 },
      { label: 'MOUNTING DRIVES', at: 1.0, doneAt: 1.6, status: 'OK', dots: 9 },
      { label: 'NEURAL LINK', at: 2.05, doneAt: 2.5, status: 'OK', dots: 13 },
      { label: 'DECRYPTING CORE', at: 2.55, doneAt: 3.1, status: 'OK', dots: 9 },
      { label: 'FIREWALL', at: 3.1, doneAt: 4.0, status: 'ACTIVE', dots: 17 },
      { label: 'SYNCING NODES', at: 4.1, doneAt: 4.55, status: 'OK', dots: 11 },
      { label: 'SYSTEM CHECK', at: 4.55, doneAt: 4.75, status: '100%', dots: 12, statusClass: 'is-magenta' },
    ],
    // Progress-bar keyframes [time, percent] read off the reference frames.
    progress: [
      [0.25, 0], [0.75, 12], [0.9, 23], [1.25, 30], [1.75, 33], [2.25, 38], [2.75, 53],
      [3.25, 61], [3.75, 64], [4.25, 72], [4.75, 91], [5.25, 95], [5.75, 100],
    ],
    powerOff: { start: 5.75, end: 6.2 }, // terminal flickers and collapses to black
  },

  // ---- Stage B: particles swarm and assemble into the GS logo (6.40 – 12.2 s) ----
  particles: {
    appear: 6.4,          // first particles drift in from darkness
    burst: [8.2, 11.0],     // window in which beads leave the swarm and fly to their logo position
    wireframe: [8.3, 10.6], // cyan outline of the logo draws on
    settle: [11.4, 13.0],   // particles fade as the solid metallic logo takes over
    // 3D camera: the logo is seen close-up and tilted, then straightens and pulls back.
    camera: {
      from: { rotX: 24, rotY: -38, rotZ: -6, scale: 2.35 },
      to: { rotX: 0, rotY: 0, rotZ: 0, scale: 1.24 }, // 1.24 = logo size at ~14.5 s
      start: 6.4,
      hold: 9.6,   // until here the camera only drifts
      end: 14.3,
    },
  },

  // ---- Stage C: metallic logo reveal and hold (12.2 – 16.0 s) ----
  logo: {
    solidIn: [11.2, 13.0],
    sheen: [13.0, 15.6],      // a light sweep across the metallic surface
    settleToFinal: [15.0, 16.6], // logo eases from close-up size down to homepage size
  },

  // ---- Stage D: portrait assembles in front of the logo (16.0 – 18.7 s) ----
  portrait: {
    reveal: [16.1, 18.9],     // bottom-to-top particle dissolve, as in the reference
    dustLife: 1.1,            // seconds each dust particle lives
  },

  // 18.7 – 25.15 s: final composition holds (this is the live homepage).

  // ---- Eye transformation (new, not in reference). Runs after totalDuration. ----
  eyes: {
    duration: 3.2,
  },

  // Reduced-motion version: everything above collapses into simple fades of this length.
  reducedMotionDuration: 3.0,
};
