import "core-js/modules/es.array.at";
// ReturnType<typeof getItems> reads the arrow `: number[]` return annotation over an opaque body.
declare const raw: any;
const getItems = (): number[] => raw;
function foo(x: ReturnType<typeof getItems>) {
  x.at(-1);
}