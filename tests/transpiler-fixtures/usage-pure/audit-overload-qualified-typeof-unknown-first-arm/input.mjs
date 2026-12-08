// Qualified `typeof NS2.w`: the first overload takes `unknown`, so a string argument matches it
// first and returns `number[]`, narrowing `.at(0)` to `array/instance/at`.
declare namespace NS2 {
  function w(x: unknown): number[];
  function w(x: string): string;
}
declare const call: typeof NS2.w;
call('ab').at(0);
