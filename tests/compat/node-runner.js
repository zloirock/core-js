'use strict';
/* eslint-disable no-console -- output */
require('./tests');
require('./compat-data');
require('./common-runner');

var results = global.runTests();
if (process.argv.indexOf('json') !== -1) {
  // eslint-disable-next-line es/no-json -- safe
  console.log(JSON.stringify(results, null, '  '));
} else global.showResults('node', console.log, results);
