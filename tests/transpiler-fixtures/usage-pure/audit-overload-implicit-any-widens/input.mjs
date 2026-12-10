// An implicit-any overload arm (no return annotation) stays in the overload set so calls routed
// to it stay generic (`_at`, `_includes`), while a fully-annotated set selects the matching arm.
interface Parser {
  parse(x: string): string[];
  parse(x: number);
}
declare const p: Parser;
export const viaInterface = p.parse(123).at(0);

declare class Codec {
  decode(x: number);
  decode(x: string): number[];
}
declare const c: Codec;
export const viaDeclareClass = c.decode(5).includes(1);

// a fully-annotated set still arg-narrows to the matching second arm (`number[]`, not `string`)
interface Parser2 {
  parse(x: string): string;
  parse(x: number): number[];
}
declare const p2: Parser2;
export const viaAnnotatedPair = p2.parse(123).at(0);
