import "core-js/modules/es.string.at";
// Branded intersection `string & { __tag: 'safe' }` narrows `s.at(0)` strictly to `es.string.at`.
declare const s: string & {
  __tag: 'safe';
};
s.at(0);