import "core-js/modules/es.string.includes";
// Declared return type `: string` narrows `getStr().includes('test')` to `es.string.includes` despite an opaque body.
declare const raw: any;
function getStr(): string {
  return raw;
}
getStr().includes('test');