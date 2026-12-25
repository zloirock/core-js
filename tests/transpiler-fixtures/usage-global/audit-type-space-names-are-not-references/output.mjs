import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.own-keys";
import "core-js/modules/es.error.cause";
import "core-js/modules/es.aggregate-error.constructor";
import "core-js/modules/es.aggregate-error.cause";
import "core-js/modules/es.suppressed-error.constructor";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.sort";
import "core-js/modules/es.disposable-stack.constructor";
import "core-js/modules/es.function.name";
import "core-js/modules/es.iterator.dispose";
import "core-js/modules/es.string.from-code-point";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.string.to-well-formed";
import "core-js/modules/web.dom-exception.constructor";
import "core-js/modules/web.dom-exception.to-string-tag";
import "core-js/modules/web.dom-collections.iterator";
import "core-js/modules/web.url.constructor";
import "core-js/modules/web.url-search-params.constructor";
// Type-space declarations (type params, signature params, member keys, mapped keys, qualified names)
// do not inject globals (`Set`, `WeakSet`, `WeakMap`, `Symbol`, `Promise`, `Map`, `Uint8Array`, etc.);
// runtime references and class computed keys (`URL`, `DOMException`, `DisposableStack`, `AggregateError`) do.
export interface Box<Set> {
  v: number;
}
export type Fn = (WeakSet: number) => void;
export declare function ambient(WeakMap: number): void;
export class Overloaded {
  m(Symbol: number): void;
  m(Symbol: any) {
    return Symbol;
  }
}
export abstract class Base {
  abstract run(Promise: number): void;
}
export interface Keys {
  [ArrayBuffer: string]: number;
  Reflect: number;
  [Map.name]: number;
}
export type Mapped = { [BigInt in 'a']: 1 };
declare namespace NS {
  type Uint8Array = number;
}
export type Member = NS.Uint8Array;
export function guard(WeakRef: any): WeakRef is number {
  return true;
}
export declare const annotated: DisposableStack;
export const cast = value as AggregateError;
export const u = new URL('https://example.com');
export class Keyed {
  [DOMException.name] = 1;
}