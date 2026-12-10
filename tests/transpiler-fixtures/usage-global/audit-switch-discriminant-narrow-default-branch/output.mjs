import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// `switch (box.kind)` with `default:` narrows `case 'a'` (`es.string.includes` only) and excludes
// explicit cases in `default:` (`es.array.at` only).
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
    default:
      box.v.at(-1);
      break;
  }
}