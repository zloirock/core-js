// Usage-global parity for user bindings colliding with injector-minted names (`_globalThis`, `_self`);
// disjoint methods (`at`, `find`, `flatMap`, `toReversed`) keep each row observable alongside narrowed `includes`.
globalThis.collideBox = { list: ['ab', 'cd'] };
const _globalThis = { window: { self: { collideBox: { list: [9] } } } };
const _globalThis2 = { window: { self: { collideBox: { list: [8] } } } };
const _self = { collideBox: { list: [7] } };
export const ownedHeadName = (_globalThis.window?.self.collideBox.list, globalThis.window?.self.collideBox.list)?.at(0);
export const ownedDedupName = (_globalThis2.window?.self.collideBox.list, globalThis.window?.self.collideBox.list)?.find(Boolean);
export const ownedLeafName = (_self.collideBox.list, globalThis.window?.self.collideBox.list)?.flatMap(x => [x]);
export const separateStatements = ('x', _globalThis2.window?.self.collideBox.list)?.toReversed();
export { _globalThis, _globalThis2, _self };
export const typedNarrowing = ['ab', 'cd'].at(globalThis.window?.self.collideBox.list ? 0 : 1)?.includes('a');
