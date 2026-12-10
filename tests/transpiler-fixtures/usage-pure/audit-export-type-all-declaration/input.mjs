// `export type * as Set from './types'` uses a polyfillable global name (`Set`) as the
// namespace export identifier; no runtime polyfill import should be injected for it.
export type * as Set from './types';
