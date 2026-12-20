/**
 * PARTICLES — counts adapt to device capability. The renderer picks a tier on load.
 */
export const particles = {
  tiers: {
    high: { logo: 7000, dust: 220, maxDpr: 2 },    // large desktop, good GPU
    medium: { logo: 4200, dust: 140, maxDpr: 1.75 },
    low: { logo: 2200, dust: 80, maxDpr: 1.5 },     // phones, low-core devices
  },
  // Particle sprite radius in design pixels (1080p). Scaled with the scene.
  beadRadius: 2.6,
  // Background ambient dust (stars) on the homepage.
  ambientStars: 90,
  // Colour sampling: particles take the logo's own pixel colour, lifted by this amount.
  colourLift: 0.12,
};
