'use strict';
require('./tests.js');
require('./compat-data.js');
require('./common-runner.js');

/* global runTests, showResults -- safe */
/* eslint-disable-next-line no-restricted-globals -- output */
showResults('hermes', print, runTests());
