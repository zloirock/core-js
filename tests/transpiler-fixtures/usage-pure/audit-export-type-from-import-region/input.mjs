// Type-only re-exports are erased by TypeScript, yet stay in the leading import
// header so injected `var _ref;` declarations are placed after them.
import { foo } from './lib-foo.mjs';
export type { Bar } from './types-bar.mjs';
export type * from './types-baz.mjs';
declare function getArr(): unknown[];
const a = getArr().at(0);
const b = getArr().flat();
