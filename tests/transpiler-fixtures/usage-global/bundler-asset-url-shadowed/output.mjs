// A locally shadowed `URL` parameter must not inject URL polyfill modules.
export function shadow(URL) {
  return new URL('./logo.svg', import.meta.url);
}