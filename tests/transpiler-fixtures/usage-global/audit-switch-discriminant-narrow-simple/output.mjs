import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// `switch (box.kind)` narrows each case body: `case 'a'` narrows `box.v.includes('a')` strictly
// to `es.string.includes` and `case 'b'` narrows `box.v.at(-1)` strictly to `es.array.at`.
type Box = {
  kind: 'a';
  v: string;
} | {
  kind: 'b';
  v: number[];
};
function probe(box: Box) {
  switch (box.kind) {
    case 'a':
      box.v.includes('a');
      break;
    case 'b':
      box.v.at(-1);
      break;
  }
}