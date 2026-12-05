'use strict';
var globalThis = require('../internals/global-this');
var ENVIRONMENT = require('../internals/environment');

// NodeJS 21 and 22.0-22.3 and Deno 1.33-1.43 crash when native transfer cannot allocate the result
// https://github.com/nodejs/node/pull/52910
module.exports = ENVIRONMENT === 'NODE' && /^(?:21\.|22\.[0-3]\.)/.test(globalThis.process.versions.node)
  || ENVIRONMENT === 'DENO' && /^1\.(?:3[3-9]|4[0-3])\./.test(globalThis.Deno.version.deno);
