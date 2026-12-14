'use strict';
require('./tests');
require('./compat-data');
require('./common-runner');

/* global runTests, showResults -- safe */
// eslint-disable-next-line no-console -- output
showResults('bun', console.log, runTests());
