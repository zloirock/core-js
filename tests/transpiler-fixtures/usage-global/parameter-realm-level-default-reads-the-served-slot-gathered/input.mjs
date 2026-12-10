// A parameter pattern beside a rest element reads `URL.canParse` through `= globalThis` and keeps `= SuppressedError` live.
export function gathered({ URL: { canParse, ...others } = SuppressedError } = globalThis) {
  return [canParse, others];
}
