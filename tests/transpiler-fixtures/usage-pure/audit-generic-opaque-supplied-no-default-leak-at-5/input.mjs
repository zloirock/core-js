// Omitting the type argument on `interface Box<T = number[]>` applies the generic parameter's
// default `number[]`, so `defaultedBox.v.at(0)` narrows to `_atMaybeArray`.
interface Box<T = number[]> { v: T; }
declare const defaultedBox: Box;
defaultedBox.v.at(0);
