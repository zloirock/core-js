// Function return annotation `: string` narrows an opaque body.
declare const raw: any;
function getStr(): string {
  return raw;
}
getStr().at(-1);
