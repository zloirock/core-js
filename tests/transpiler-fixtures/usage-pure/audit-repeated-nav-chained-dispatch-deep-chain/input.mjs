// A dispatch chained over another memoizes the inner result, so the receiver text holding the navs
// lives in the outer emission. Five chained dispatch levels keep the nav placement arithmetic pinned
// across nested compositions (nested argument calls live in `-deep-nest`).
globalThis.chainBox = { n: 4, list: ['ab', 'cd'] };
export const deepChain = (globalThis.window?.self.chainBox.list, globalThis.window?.self.chainBox.list)
  ?.at(0)?.slice(1).slice(1).slice(1).includes('a');
