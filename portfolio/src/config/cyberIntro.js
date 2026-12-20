/**
 * CYBERSECURITY INTRO — timings measured from "My cybersecurity intro.mp4"
 * (18.875 s, 24 fps). All values in seconds from the moment the eye zoom hands over.
 */
export const cyberIntro = {
  totalDuration: 18.9,

  // On repeat visits in the same browser session, play only the short logo-resolve ending.
  shortOnRepeat: true,
  shortVersionFrom: 12.0,

  // Name plates. NOTE: the reference video spells the surname "SEETHURU";
  // the brief and domain use "Seethur". Change here if you prefer the video spelling.
  firstName: 'GURURAJ',
  surname: 'SEETHUR',

  segments: {
    // Blue holographic point-cloud of the portrait, HUD rings, connector line and orb.
    hologram: [0.0, 3.6],
    orbZoom: [2.7, 3.6],         // camera flies into the glowing orb
    // Dark-blue breath between scenes.
    gap: [3.6, 4.0],
    // Identification scan: wireframe silhouettes, labels, light beams, data panels.
    scan: [4.0, 6.8],
    target: [5.95, 6.8],          // red targeting circle with running timecode
    // Glitch collage and name reveal.
    glitch: [6.7, 9.2],
    nameFirst: 7.05,
    nameSurname: 7.65,
    // Red/cyan energy vortex collapsing to the centre.
    energy: [9.1, 12.1],
    // White flash: oversized, over-exposed logo.
    flash: [12.1, 12.5],
    // Logo resolves out of smoke and particles, shrinking to its resting size.
    resolve: [12.4, 15.0],
    // Resting logo on the navy dot-grid. Final frame becomes the dashboard's starting point.
    hold: [15.0, 18.9],
  },

  // Labels shown during the identification scan. These are visual effect labels only.
  scanLabels: ['SCAN 01 · FACE', 'SCAN 02 · IRIS', 'SCAN 03 · POSTURE', 'SCAN 04 · VOICE'],

  // Hand-over to the dashboard (seconds).
  toDashboard: 1.4,
};
