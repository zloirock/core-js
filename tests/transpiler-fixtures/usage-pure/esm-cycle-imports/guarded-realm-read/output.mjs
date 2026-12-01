import _self from "@core-js/pure/actual/self";
// The optional chain probes the authored realm for self and skips its tail if absent.
// A separate terminal read of self in the same function still needs the pure entry.
import './back.mjs';
import realm from '@core-js/pure/actual/global-this';
export function read(mark) {
  const guarded = (mark(), realm.self)?.self.window;
  return [guarded, typeof ({} = realm, _self)];
}