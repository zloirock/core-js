'use strict';
/* eslint-disable es/no-json -- safe */
var fails = require('../internals/fails');
var enforceInternalState = require('../internals/internal-state').enforce;

module.exports = !fails(function () {
  var unsafeInt = '9007199254740993';
  // eslint-disable-next-line es/no-json-rawjson -- feature detection
  var raw = JSON.rawJSON(unsafeInt);
  // eslint-disable-next-line es/no-json-israwjson -- feature detection
  if (!JSON.isRawJSON(raw) || JSON.stringify(raw) !== unsafeInt) return true;
  // JavaScriptCore in Bun 1.1.43 - 1.2.2 frees the structure of raw JSON objects on a GC that finds no such object alive,
  // the next raw JSON object is broken or crashes the engine, https://bugs.webkit.org/show_bug.cgi?id=286154
  // so the checked object stays alive in the state of `JSON`
  enforceInternalState(JSON).raw = raw;
});
