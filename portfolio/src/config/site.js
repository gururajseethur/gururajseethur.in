/**
 * SITE — routes and first-visit behaviour.
 */
export const site = {
  name: 'Gururaj Seethur',

  routes: {
    home: '/',
    cyber: '/cybersecurity',
    creative: '/creative',
    archive: '/archive',
    contact: '/contact',
  },

  // 'auto' uses clean paths (/cybersecurity) on a web server and #/cybersecurity when
  // the page is opened straight from disk (file://). Force one with 'history' or 'hash'.
  routingMode: 'auto',

  // Play the full 25 s main intro only once per browser session.
  // Refreshing the homepage afterwards opens straight onto the live portrait.
  // The "Replay intro" button always plays it again.
  mainIntroOncePerSession: true,

  // Development helpers (?calibrate in the URL turns on eye calibration).
  calibrationParam: 'calibrate',
  debugParam: 'debug',
};
