// Destructured methods, function properties, tuple callables, and fields retain their return/value
// types; distinct multi-family methods keep every narrowed path independently observable.
interface Api {
  list(): number[];
  text: () => string;
  xs: number[];
}
declare const api: Api;
declare const pair: [() => number[], string];
const { list, text } = api;
const { xs } = api;
const [made] = pair;
export const a = list().at(0);
export const b = text().includes('a');
export const c = xs.find(Boolean);
export const d = made().flatMap(x => [x]);
