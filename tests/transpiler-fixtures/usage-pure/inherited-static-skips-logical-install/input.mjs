// Skipping the logical assignment leaves the optional RangeError.isError call dependent on its ponyfill.
export function read(install) {
  if (install) Error.isError ??= () => 17;
  return globalThis?.RangeError.isError(0);
}
export const result = read(false);
