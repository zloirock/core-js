import "core-js/modules/es.array.at";
// ReturnType<typeof getItems> reads the declared `: number[]` return annotation over an opaque body.
declare const raw: any;
function getItems(): number[] {
  return raw;
}
function foo(x: ReturnType<typeof getItems>) {
  x.at(-1);
}