'use strict';
var globalThis = require('../internals/global-this');
var ENVIRONMENT = require('../internals/environment');

// NodeJS 21 and 22.0-22.3 and Deno 1.33-1.43 crash when native transfer cannot allocate the result
// https://github.com/nodejs/node/pull/52910
// The environment can be detected by a user agent in a context without the global of this runtime, like a `vm` context
var process = ENVIRONMENT === 'NODE' && globalThis.process;
var Deno = ENVIRONMENT === 'DENO' && globalThis.Deno;
var nodeVersions = process && process.versions;
var denoVersion = Deno && Deno.version;

module.exports = !!nodeVersions && /^(?:21\.|22\.[0-3]\.)/.test(nodeVersions.node)
  || !!denoVersion && /^1\.(?:3[3-9]|4[0-3])\./.test(denoVersion.deno);
