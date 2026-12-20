/**
 * CENTRAL ANIMATION STATE MACHINE
 *
 * BOOT → LOGO_FORMATION → LOGO_REVEAL → PORTRAIT_REVEAL → EYE_TRANSFORMATION → HOME_IDLE
 *      → EYE_ZOOM → PORTFOLIO_INTRO → PORTFOLIO_CONTENT → RETURN_HOME → HOME_IDLE
 *
 * Only the transitions listed in ALLOWED may happen. Anything else is ignored and logged,
 * which is what prevents overlapping animations and conflicting navigation events.
 */
export const S = Object.freeze({
  LOADING: 'LOADING',
  BOOT: 'BOOT',
  LOGO_FORMATION: 'LOGO_FORMATION',
  LOGO_REVEAL: 'LOGO_REVEAL',
  PORTRAIT_REVEAL: 'PORTRAIT_REVEAL',
  EYE_TRANSFORMATION: 'EYE_TRANSFORMATION',
  HOME_IDLE: 'HOME_IDLE',
  EYE_ZOOM: 'EYE_ZOOM',
  PORTFOLIO_INTRO: 'PORTFOLIO_INTRO',
  PORTFOLIO_CONTENT: 'PORTFOLIO_CONTENT',
  RETURN_HOME: 'RETURN_HOME',
});

const INTRO = [S.BOOT, S.LOGO_FORMATION, S.LOGO_REVEAL, S.PORTRAIT_REVEAL];

const ALLOWED = {
  [S.LOADING]: [S.BOOT, S.HOME_IDLE, S.EYE_TRANSFORMATION, S.PORTFOLIO_CONTENT],
  [S.BOOT]: [S.LOGO_FORMATION, S.EYE_TRANSFORMATION, S.HOME_IDLE],
  [S.LOGO_FORMATION]: [S.LOGO_REVEAL, S.EYE_TRANSFORMATION, S.HOME_IDLE],
  [S.LOGO_REVEAL]: [S.PORTRAIT_REVEAL, S.EYE_TRANSFORMATION, S.HOME_IDLE],
  [S.PORTRAIT_REVEAL]: [S.EYE_TRANSFORMATION, S.HOME_IDLE],
  [S.EYE_TRANSFORMATION]: [S.HOME_IDLE, S.BOOT],
  [S.HOME_IDLE]: [S.EYE_ZOOM, S.BOOT, S.PORTFOLIO_CONTENT],
  // EYE_ZOOM → HOME_IDLE is the "cancel before commit" path.
  [S.EYE_ZOOM]: [S.PORTFOLIO_INTRO, S.PORTFOLIO_CONTENT, S.HOME_IDLE],
  [S.PORTFOLIO_INTRO]: [S.PORTFOLIO_CONTENT, S.RETURN_HOME],
  [S.PORTFOLIO_CONTENT]: [S.RETURN_HOME, S.PORTFOLIO_CONTENT],
  [S.RETURN_HOME]: [S.HOME_IDLE],
};

export function createStateMachine({ debug = false } = {}) {
  let state = S.LOADING;
  const listeners = new Set();

  return {
    get state() { return state; },
    is: (...names) => names.includes(state),
    inIntro: () => INTRO.includes(state),
    can: (next) => (ALLOWED[state] || []).includes(next),
    /** Returns true if the transition happened. */
    go(next, detail = {}) {
      if (next === state) return true;
      if (!(ALLOWED[state] || []).includes(next)) {
        if (debug) console.warn(`[state] blocked ${state} → ${next}`);
        return false;
      }
      const prev = state;
      state = next;
      document.documentElement.dataset.state = next;
      if (debug) console.info(`[state] ${prev} → ${next}`, detail);
      listeners.forEach((fn) => fn(next, prev, detail));
      return true;
    },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}
