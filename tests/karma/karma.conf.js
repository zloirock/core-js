'use strict';
const { existsSync } = process.getBuiltinModule('node:fs');
const { delimiter, join } = process.getBuiltinModule('node:path');
const findInternetExplorer = require('./internet-explorer');
const playwrightLauncher = require('./playwright-launcher');
const createEchoMiddleware = require('./echo');

const customLaunchers = {
  IE_NFM: {
    base: 'IE',
    // prevents crash on launch of multiple IE11 instances
    flags: ['-noframemerging'],
  },
};

const browsers = [
  'Chromium',
  'Firefox',
  'WebKit',
];

// on CI IE is not optional: if the image ever drops it, the run has to fail on a missing binary
// instead of quietly skipping the only engine that covers the bottom of the supported baseline
const { ci, binary: ie } = findInternetExplorer(process.env);
// karma-ie-launcher does not search PATH itself.
if (ie) process.env.IE_BIN = ie;
if (ci || ie) browsers.push('IE_NFM');

const LADYBIRD_BIN = process.env.LADYBIRD_BIN || [
  ...(process.env.PATH ?? '').split(delimiter).filter(Boolean).map(directory => join(directory, 'ladybird')),
  '/Applications/Ladybird.app/Contents/MacOS/Ladybird',
  // eslint-disable-next-line node/no-sync -- karma resolves its configuration synchronously
].find(binary => existsSync(binary));

if (LADYBIRD_BIN) browsers.push('Ladybird');

function LadybirdBrowser(baseBrowserDecorator) {
  baseBrowserDecorator(this);
  // prevents ua-parser-js from reporting Ladybird as Chrome via its spoofed UA
  this.name = 'Ladybird';
  this.displayName = 'Ladybird';
  this.DEFAULT_CMD = { [process.platform]: LADYBIRD_BIN };
  this.ENV_CMD = 'LADYBIRD_BIN';
  // eslint-disable-next-line no-underscore-dangle -- Karma ProcessLauncher hook
  this._getOptions = url => [
    '--headless=manual',
    // eslint-disable-next-line no-underscore-dangle -- Karma ProcessLauncher temp dir
    `--profile-path=${ this._tempDir }`,
    ...process.platform === 'linux' ? ['--force-cpu-painting'] : [],
    ...process.platform === 'linux' && ci ? ['--disable-sandbox'] : [],
    url,
  ];
}

function SummaryReporter(baseReporterDecorator) {
  baseReporterDecorator(this);
  this.onBrowserComplete = browser => this.write('%s\n', this.renderBrowser(browser));
}

module.exports = config => {
  const target = process.argv.find(it => it.startsWith('-f='));

  // the only input this configuration takes, and karma reports a thrown error as a red config
  // line, where reading `slice` of nothing gives a stack trace pointing here
  if (!target) throw new Error('no bundles to run: start karma as `karma start -f=<comma separated paths>`');

  return config.set({
    plugins: [
      'karma-*',
      playwrightLauncher,
      { 'launcher:Ladybird': ['type', LadybirdBrowser] },
      { 'middleware:echo': ['factory', createEchoMiddleware] },
      { 'reporter:summary': ['type', SummaryReporter] },
    ],
    files: [
      '../unit-browser/qunit-dump.js',
      // Subscribe before loading the bundles. QUnit replays only the last error to late listeners.
      'qunit-errors.js',
      ...target.slice(3).split(','),
    ],
    middleware: ['echo'],
    frameworks: ['qunit'],
    basePath: '.',
    customLaunchers,
    browsers,
    // the defaults assume an idle machine: on a CI runner, starting a browser, loading a megabyte
    // of polyfills and getting the first result out of IE11 all take multiples of them. every
    // deadline karma exposes is raised together - a single one left at its default is enough to
    // lose the run, and `pingTimeout` is the one a browser busy inside a test cannot answer
    captureTimeout: 12e4,
    browserNoActivityTimeout: 12e4,
    browserDisconnectTimeout: 1e4,
    // Restarting a disconnected browser resets its QUnit failures. Only the runner
    // can decide whether to retry after checking the results already reported.
    browserDisconnectTolerance: 0,
    browserSocketTimeout: 6e4,
    pingTimeout: 6e4,
    processKillTimeout: 1e4,
    retryLimit: 3,
    // A synchronous write per passing test can stall the echo server on Windows CI.
    reporters: [ci ? 'summary' : 'dots'],
    logLevel: ci ? config.LOG_INFO : config.LOG_ERROR,
    singleRun: true,
  });
};
