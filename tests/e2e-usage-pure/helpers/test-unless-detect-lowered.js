// Skip source-shape assertions when detection runs on Babel-lowered code (`unplugin-post`).
export function testUnlessDetectLowered(name, callback) {
  return typeof E2E_DETECT_LOWERED === 'undefined' ? QUnit.test(name, callback) : QUnit.skip(name, callback);
}
