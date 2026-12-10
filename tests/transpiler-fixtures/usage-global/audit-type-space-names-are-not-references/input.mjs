// Type-space declarations (type params, signature params, member keys, mapped keys, qualified names)
// do not inject globals (`Set`, `WeakSet`, `WeakMap`, `Symbol`, `Promise`, `Map`, `Uint8Array`, etc.);
// runtime references and class computed keys (`URL`, `DOMException`, `DisposableStack`, `AggregateError`) do.
export interface Box<Set> { v: number }
export type Fn = (WeakSet: number) => void;
export declare function ambient(WeakMap: number): void;
export class Overloaded {
  m(Symbol: number): void;
  m(Symbol: any) { return Symbol; }
}
export abstract class Base { abstract run(Promise: number): void; }
export interface Keys { [ArrayBuffer: string]: number; Reflect: number; [Map.name]: number }
export type Mapped = { [BigInt in 'a']: 1 };
declare namespace NS { type Uint8Array = number }
export type Member = NS.Uint8Array;
export function guard(WeakRef: any): WeakRef is number { return true; }
export declare const annotated: DisposableStack;
export const cast = value as AggregateError;
export const u = new URL('https://example.com');
export class Keyed { [DOMException.name] = 1; }
