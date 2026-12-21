import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
// A retained computed read needs ordered extraction in the called function.
// Keep both prologues intact. The idle function reads includes from its default.
function read({
  at,
  [(effect(), "length")]: size
} = [1, 2]) {
  "use client";
  "use x";

  return [at, size];
}
function idle({
  includes,
  [(effect(), "length")]: size
} = [1, 2]) {
  "use client";

  return [includes, size];
}
read();