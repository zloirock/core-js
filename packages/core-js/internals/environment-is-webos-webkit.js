'use strict';
var userAgent = require('../internals/environment-user-agent');

// eslint-disable-next-line redos/no-vulnerable -- only checks the browser user agent once
module.exports = /web0s(?!.*chrome)/i.test(userAgent);
