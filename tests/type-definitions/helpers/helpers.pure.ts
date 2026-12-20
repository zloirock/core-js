interface CoreJSPromiseLike<T> {
  then<TResult1 = T, TResult2 = never>(
    onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null,
  ): PromiseLike<TResult1 | TResult2>;

  finally(onfinally?: (() => void) | undefined | null): PromiseLike<T>;
}
export function assertCoreJSPromiseLike<T>(value: CoreJSPromiseLike<T>): asserts value is CoreJSPromiseLike<T> {}

export interface CoreJSMapLike<K, V> extends Map<K, V> {
  getOrInsert(key: K, defaultValue: V): V;

  getOrInsertComputed(key: K, callback: (key: K) => V): V;
}
export function assertCoreJSMapLike<K, V>(value: CoreJSMapLike<K, V>): asserts value is CoreJSMapLike<K, V> {}

export interface CoreJSWeakMapLike<K extends WeakKey, V> extends WeakMap<K, V> {
  getOrInsert(key: K, defaultValue: V): V;

  getOrInsertComputed(key: K, callback: (key: K) => V): V;
}
export function assertCoreJSWeakMapLike<K extends WeakKey, V>(value: CoreJSWeakMapLike<K, V>): asserts value is CoreJSWeakMapLike<K, V> {}

export interface CoreJSSetLike<T> extends Set<T> {
  union<U>(...args: any[]): CoreJSSetLike<T | U>;
  intersection<U>(...args: any[]): CoreJSSetLike<T & U>;
  difference(...args: any[]): CoreJSSetLike<T>;
  symmetricDifference<U>(...args: any[]): CoreJSSetLike<T | U>;
  isSubsetOf(...args: any[]): boolean;
  isSupersetOf(...args: any[]): boolean;
  isDisjointFrom(...args: any[]): boolean;
}
export function assertCoreJSSetLike<T>(value: CoreJSSetLike<T>): asserts value is CoreJSSetLike<T> {}

export interface CoreJSWeakSetLike<T extends WeakKey> extends WeakSet<T> {}
export function assertCoreJSWeakSetLike<T extends WeakKey>(value: CoreJSWeakSetLike<T>): asserts value is CoreJSWeakSetLike<T> {}

// TNext undefined added because of until TS 5.6 Iterator used undefined as TNext defaults
export interface CoreJSIteratorLike<T, TReturn = any, TNext = any | undefined> extends Iterator<T, TReturn, TNext> {
  chunks(...args: any[]): CoreJSIteratorLike<T[]>;
  windows(...args: any[]): CoreJSIteratorLike<T[]>;
  map<U>(...args: any[]): CoreJSIteratorLike<U>;
  filter<S extends T>(...args: any[]): CoreJSIteratorLike<S>;
  take(...args: any[]): CoreJSIteratorLike<T>;
  drop(...args: any[]): CoreJSIteratorLike<T>;
  flatMap<U>(...args: any[]): CoreJSIteratorLike<U>;
  reduce<U>(...args: any[]): U;
  toArray(): T[];
  forEach(...args: any[]): void;
  some(...args: any[]): boolean;
  every(...args: any[]): boolean;
  find(...args: any[]): T | undefined;
  join(...args: any[]): string;
}
export function assertCoreJSIteratorLike<T>(value: CoreJSIteratorLike<T>): asserts value is CoreJSIteratorLike<T> {}

interface CoreJSAsyncIteratorLike<T, TReturn = any, TNext = any> {
  drop(...args: any[]): CoreJSAsyncIteratorLike<T>;
  every(...args: any[]): Promise<boolean>;
  filter<S extends T>(...args: any[]): CoreJSAsyncIteratorLike<S>;
  find(...args: any[]): Promise<T | undefined>;
  flatMap<U>(...args: any[]): CoreJSAsyncIteratorLike<U>;
  forEach(...args: any[]): Promise<void>;
  map<U>(callbackfn: (value: T, index: number) => U): CoreJSAsyncIteratorLike<Awaited<U>>;
  reduce<U>(...args: any[]): Promise<U>;
  some(...args: any[]): Promise<boolean>;
  take(...args: any[]): CoreJSAsyncIteratorLike<T>;
  toArray(): Promise<T[]>;
}
export function assertCoreJSAsyncIteratorLike<T>(value: CoreJSAsyncIteratorLike<T>): asserts value is CoreJSAsyncIteratorLike<T> {}

type HasCause<T> = 'cause' extends keyof T ? T : never;
export function assertHasCause<T extends object>(value: T): asserts value is HasCause<T> & { cause: unknown } {}
