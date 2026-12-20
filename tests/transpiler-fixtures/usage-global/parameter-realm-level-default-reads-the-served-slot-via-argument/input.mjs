// An IIFE handed `globalThis` directly serves `Promise.reject`; its inner `= Reflect` default is dead.
export const viaArgument = (function ({ Promise: { reject } = Reflect }) {
  return reject;
})(globalThis);
