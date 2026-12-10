import "core-js/modules/es.global-this";
// An IIFE whose body ignores its parameter (`(arg => globalThis)(Array)`) resolves `Result` to
// `globalThis`, so `{ from } = Result` injects only `es.global-this` and not `es.array.from`.
const Result = (arg => globalThis)(Array);
const {
  from
} = Result;
from([1, 2]);