// Every overload call-return site selects the matching second arm by argument type rather than
// defaulting to the first signature: call signature, `typeof fn` alias, ambient chain, and interface method.
interface Make {
  (x: number): number[];
  (x: string): string;
}
declare const make: Make;
export const viaCallSignature = make('x').at(0);

declare function fn(x: number): number[];
declare function fn(x: string): string;
declare const aliased: typeof fn;
export const viaTypeofCall = aliased('x').includes('x');

declare function pick(x: string): { m: number[]; };
declare function pick(x: number): { m: string; };
export const viaAmbientChain = pick(0).m.at(0);

interface Wrap {
  m(x: string): { v: number[]; };
  m(x: number): { v: string; };
}
declare const w: Wrap;
export const viaMemberChain = w.m(0).v.includes('a');
