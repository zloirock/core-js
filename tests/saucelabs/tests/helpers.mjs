import { deepEqual, doesNotMatch, equal, match, notEqual, ok, rejects } from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { evaluate } from '../evaluate.mjs';

const sauceEnv = { SAUCE_USERNAME: 'test', SAUCE_ACCESS_KEY: 'test', SAUCE_REGION: 'us-west-1' };

const pass = { done: true, failed: 0, total: 1, failures: [] };
const fail = { ...pass, failed: 1, failures: [{ test: 'compare', message: 'first assertion' }] };

async function runFake({
  firstResult = pass,
  marker = 404,
  tunnelName,
  w3c = false,
  expectedError,
  hangs = 0,
  sessionNull = false,
  dynamicQueue = false,
  navigationErrors = 0,
  wrongPage = false,
  pageUrl,
  commits,
  bundleCount,
  pages = ['unit-browser/global.html'],
  retryPage = pages[0],
  unwritableSessions = false,
  noReporter = false,
  quirks = false,
  limits = { organization: 1, team: 1 },
  limitStatus = 200,
  platforms,
  polling = { pollInterval: 0 },
  latePage = false,
  blankPolls = [],
  pendingFailures = [],
  wrongDialect = false,
  limitOutages = 0,
  quitOutages = 0,
  base = 'http://EXAMPLE.test:80/branch/?from=pages#readme',
} = {}) {
  const previous = {
    username: process.env.SAUCE_USERNAME,
    region: process.env.SAUCE_REGION,
    sessionsFile: process.env.SAUCE_SESSIONS_FILE,
    tunnelName: process.env.SAUCE_TUNNEL_NAME,
    accessKey: process.env.SAUCE_ACCESS_KEY,
    fetch: globalThis.fetch,
    $: globalThis.$,
    argv: globalThis.argv,
    chalk: globalThis.chalk,
    echo: globalThis.echo,
    now: Date.now,
  };
  const output = [];
  let sessions = 0;
  const limitRequests = [];
  let annotationRequests = 0;
  let markerRequests = 0;
  let quits = 0;
  let open = 0;
  let peak = 0;
  const openPools = {};
  const poolPeaks = {};
  let listedWhileOpen;
  let exitCodeWhileRunning;
  const navigations = [];
  const annotations = [];
  const pollDelays = [];
  let navigated;
  let awaitingPoll = false;
  let polls = 0;
  let hungPage;
  let nextResult = firstResult;
  const started = [];
  const { promise: slow, resolve: releaseSlow } = Promise.withResolvers();
  const { promise: next, resolve: nextStarted } = Promise.withResolvers();
  let fastFinished = false;
  const sessionsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'saucelabs-'));
  const sessionsFile = path.join(sessionsDir, 'sessions');
  // The runner and workflow cleanup start in fresh processes for each run.
  const runId = encodeURIComponent(sessionsDir);
  try {
    Object.assign(process.env, sauceEnv, { SAUCE_SESSIONS_FILE: sessionsFile });
    if (tunnelName) process.env.SAUCE_TUNNEL_NAME = tunnelName;
    else delete process.env.SAUCE_TUNNEL_NAME;
    if (unwritableSessions) await fs.mkdir(sessionsFile);
    globalThis.$ = {};
    globalThis.argv = { _: [base, 'a'.repeat(40)] };
    globalThis.chalk = { cyan: String, green: String, red: String, yellow: String };
    globalThis.echo = message => output.push(message);
    const start = Date.now();
    globalThis.fetch = async (url, options) => {
      const path = new URL(url).pathname;
      if (path.endsWith('/commit.txt')) {
        markerRequests++;
        const sha = Array.isArray(marker) ? marker[markerRequests - 1] : marker;
        return sha === 404 ? { ok: false, status: 404 } : { ok: true, text: async () => sha };
      }
      if (path === '/rest/v1.2/users/test/concurrency') {
        equal(new URL(url).host, 'api.us-west-1.saucelabs.com', 'reads the limit from the REST API of the region');
        equal(options.headers.authorization, `Basic ${ btoa('test:test') }`, 'reads the limit with the hub credentials');
        exitCodeWhileRunning = process.exitCode;
        limitRequests.push(Date.now());
        if (limitRequests.length <= limitOutages) return { ok: false, status: 503 };
        return { ok: limitStatus === 200, status: limitStatus, json: async () => limits ? { concurrency: {
          organization: { allowed: { vms: limits.organization, mac_vms: 15, ...limits.pools } },
          team: { allowed: { vms: limits.team, mac_vms: 15, ...limits.pools } },
        } } : JSON.parse('<html>') };
      }
      let payload;
      if (path === '/wd/hub/session') {
        sessions++;
        peak = Math.max(peak, ++open);
        hungPage = undefined;
        const body = JSON.parse(options.body);
        const capabilities = w3c ? body.capabilities.alwaysMatch['sauce:options'] : body.desiredCapabilities;
        equal(capabilities.tunnelName, tunnelName, 'passes the selected tunnel to the session');
        doesNotMatch(capabilities.build, /@a{40}/, 'the build name carries no commit');
        equal(capabilities.maxDuration, pages.length * 1080 + 600, 'maxDuration outlives the page timeouts');
        const { name } = capabilities;
        if (dynamicQueue) started.push(name);
        if (name === 'next') nextStarted(true);
        const pool = platforms?.find(platform => platform.name === name)?.pool;
        if (pool) poolPeaks[pool] = Math.max(poolPeaks[pool] ?? 0, openPools[pool] = (openPools[pool] ?? 0) + 1);
        payload = sessionNull ? null : { sessionId: dynamicQueue || platforms ? name : `test-session-${ sessions }` };
        if (w3c || wrongDialect && sessions === 1) payload = { value: payload };
      } else if (options.method === 'DELETE') {
        quits++;
        if (quits <= quitOutages) return quits === 1
          ? { ok: false, status: 503, text: async () => '{}' }
          : { ok: true, status: 200, text: async () => '{"status":13,"value":{"message":"unable to close session"}}' };
        open--;
        const pool = platforms?.find(platform => path.includes(`/${ platform.name }`))?.pool;
        if (pool) openPools[pool]--;
        if (dynamicQueue && path.includes('/fast')) fastFinished = true;
        payload = {};
      } else if (path.endsWith('/url')) {
        const { url: page } = JSON.parse(options.body);
        navigations.push(new URL(page).href);
        const retry = page === `http://example.test/branch/${ retryPage }`;
        if (retry && sessions <= hangs) hungPage = page;
        navigated = performance.now();
        awaitingPoll = true;
        if (!unwritableSessions) listedWhileOpen = await fs.readFile(sessionsFile, 'utf8');
        payload = retry && sessions <= navigationErrors ? { status: 6, value: { message: 'session has ended' } } : {};
      } else {
        const { script } = JSON.parse(options.body);
        // not only the poll, any command waits for the interval after a navigation
        if (navigated !== undefined) {
          pollDelays.push(performance.now() - navigated);
          navigated = undefined;
        }
        const firstPoll = awaitingPoll && script.startsWith('var results = ');
        if (firstPoll) awaitingPoll = false;
        if (script.startsWith('sauce:job-result=')) {
          annotationRequests++;
          annotations.push(script);
          payload = { status: 13, value: { message: 'annotation unavailable' } };
        } else if (script.startsWith('var results = ')) {
          if (dynamicQueue && path.includes('/slow')) await slow;
          if (hungPage) {
            const now = start + sessions * 16 * 6e4;
            Date.now = () => now;
          }
          const blank = blankPolls.includes(++polls);
          if (wrongPage || noReporter || blank) {
            // two blank polls in a row exceed the reporter timeout
            const now = Date.now() + (blank ? 35e3 : 2 * 6e4);
            Date.now = () => now;
          }
          // a busy browser stays on the hung page, a slow one shows another page at the first poll
          const href = blank ? 'about:blank' : pageUrl || (wrongPage || latePage && firstPoll ? 'http://example.test/branch/unit-browser/other.html' : hungPage || navigations.at(-1));
          const window = { location: { href }, bundleCommits: blank ? [] : commits, ...!noReporter && !blank && { QUnit: {} } };
          if (!noReporter && !blank) window.qunitResults = hungPage
            ? { done: false, failures: pendingFailures, currentTest: { module: 'Promises', test: 'pending callback' } }
            : nextResult;
          const document = {
            readyState: 'complete',
            title: 'core-js',
            ...!quirks && { querySelectorAll: () => ({ length: bundleCount ?? (href.endsWith('/pure.html') ? 2 : 3) }) },
          };
          const context = quirks === 'no-json' ? { window, document, JSON: undefined } : { window, document };
          payload = { value: runInNewContext(`(function () { ${ script } })()`, context) };
          if (!hungPage && !blank) nextResult = pass;
        } else payload = { value: null };
      }
      return { ok: true, text: async () => JSON.stringify(payload) };
    };
    const { run } = await import(`../helpers.mjs?run=${ runId }`);
    const suite = {
      name: 'unit',
      pages,
      platforms: [{
        name: 'test browser',
        w3c,
        capabilities: { browserName: 'firefox', version: '7' },
      }],
      reporter: 'qunitResults',
      ...polling,
      evaluate,
    };
    if (dynamicQueue) {
      suite.platforms = ['slow', 'fast', 'next', 'last'].map(name => ({
        name,
        w3c: false,
        capabilities: { browserName: 'firefox', version: '7' },
      }));
      const running = run(suite);
      // the runner writes the session list in between, so wait for the request, not a tick
      const nextStartedWhileSlow = await Promise.race([next, new Promise(resolve => setTimeout(resolve, 5e3, false))]);
      releaseSlow();
      await running;
      return { started, nextStartedWhileSlow, fastFinished, peak };
    }
    if (platforms) suite.platforms = platforms.map(platform => ({ ...platform, w3c: false, capabilities: { browserName: 'firefox', version: '7' } }));
    const foreignBundles = commits?.some(commit => commit !== 'a'.repeat(40));
    const emptyPool = platforms?.some(({ pool }) => pool && !(limits.pools?.[pool] ?? (pool === 'mac_vms' ? 15 : 0)));
    if (limitStatus !== 200 || !limits?.team) {
      await rejects(run(suite), /could not read the Sauce Labs concurrency limit: (?:HTTP 401|.*JSON)|no Sauce Labs virtual machine sessions available, the limit is 0/, 'the run fails');
      return { sessions, limitRequests, output: output.join('\n') };
    }
    if (quitOutages >= 3) {
      await rejects(run(suite), /Sauce Labs run stopped: .*DELETE \/session\/\S+: unable to close session/s, 'the run stops when a session stays open');
      const listedAfter = await fs.readFile(sessionsFile, 'utf8');
      const attempts = quits;
      await import(`../close-sessions.mjs?run=${ runId }`);
      return { output: output.join('\n'), sessions, quits: attempts, listedAfter, open };
    }
    if (expectedError) {
      await rejects(run(suite), expectedError);
      return { output: output.join('\n'), sessions, quits, markerRequests, annotations, navigations };
    }
    if (foreignBundles) await rejects(run(suite), new RegExp(`Sauce Labs run stopped: unit-browser/global\\.html: bundles of .* instead of ${ 'a'.repeat(40) }`), 'the run stops on foreign bundles');
    else if (emptyPool || !evaluate(firstResult).passed || noReporter || hangs === 3 || sessionNull || navigationErrors === 3 || wrongPage) await rejects(run(suite), /Sauce Labs run failed/, 'the run fails');
    else await run(suite);
    if (sessionNull) {
      await rejects(fs.readFile(sessionsFile), { code: 'ENOENT' }, 'does not list a session that returned no id');
      return { output: output.join('\n'), sessions };
    }
    return {
      output: output.join('\n'),
      exitCodeWhileRunning,
      navigations,
      annotations,
      sessions,
      peak,
      poolPeaks,
      quits,
      annotationRequests,
      markerRequests,
      listedWhileOpen,
      pollDelays,
      limitRequests,
      listedAfter: unwritableSessions ? undefined : await fs.readFile(sessionsFile, 'utf8'),
    };
  } finally {
    Date.now = previous.now;
    for (const [name, value] of Object.entries({
      SAUCE_USERNAME: previous.username,
      SAUCE_ACCESS_KEY: previous.accessKey,
      SAUCE_REGION: previous.region,
      SAUCE_SESSIONS_FILE: previous.sessionsFile,
      SAUCE_TUNNEL_NAME: previous.tunnelName,
    })) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    for (const name of ['fetch', '$', 'argv', 'chalk', 'echo']) globalThis[name] = previous[name];
    try {
      await fs.remove(sessionsDir);
    } catch (error) {
      console.error(error);
    }
  }
}

{
  const { output, sessions, annotationRequests, markerRequests } = await runFake({ firstResult: fail });
  equal(sessions, 1, 'reports failed pages and survives a replaced deployment marker #1');
  equal(annotationRequests, 1, 'reports failed pages and survives a replaced deployment marker #2');
  equal(markerRequests, 2, 'reports failed pages and survives a replaced deployment marker #3');
  match(output, /unit-browser\/global\.html: 1 of 1 assertions failed/, 'reports failed pages and survives a replaced deployment marker #4');
  match(output, /commit\.txt shows HTTP 404.*testing the currently served pages/, 'reports failed pages and survives a replaced deployment marker #5');
  match(output, /commit\.txt shows HTTP 404.*after the run/, 'reports failed pages and survives a replaced deployment marker #6');
}

{
  const { output, sessions, markerRequests } = await runFake();
  equal(sessions, 1, 'passes served pages despite a missing deployment marker #1');
  equal(markerRequests, 2, 'passes served pages despite a missing deployment marker #2');
  match(output, /all the browsers passed/, 'passes served pages despite a missing deployment marker #3');
  match(output, /commit\.txt shows HTTP 404.*after the run/, 'passes served pages despite a missing deployment marker #4');
  match(output, /^test browser: https:\/\/app\.saucelabs\.com\/tests\/test-session-1$/m, 'passes served pages despite a missing deployment marker #5');
}

{
  const { output, sessions } = await runFake({ sessionNull: true });
  equal(sessions, 3, 'retries an invalid WebDriver response for a platform #1');
  match(output, /invalid WebDriver response.*retrying \(2 of 3\)/, 'retries an invalid WebDriver response for a platform #2');
  match(output, /invalid WebDriver response.*retrying \(3 of 3\)/, 'retries an invalid WebDriver response for a platform #3');
  doesNotMatch(output, /saucelabs\.com\/tests\//, 'retries an invalid WebDriver response for a platform #4');
}

{
  const { started, nextStartedWhileSlow, fastFinished } = await runFake({ dynamicQueue: true, limits: { organization: 2, team: 2 } });
  equal(fastFinished, true, 'assigns the next waiting platform to the available worker #1');
  equal(nextStartedWhileSlow, true, 'assigns the next waiting platform to the available worker #2');
  deepEqual(started, ['slow', 'fast', 'next', 'last'], 'assigns the next waiting platform to the available worker #3');
}

{
  const { output, sessions, navigations } = await runFake({ pageUrl: 'https://example.test/branch/unit-browser/global.html' });
  deepEqual(navigations, ['http://example.test/branch/unit-browser/global.html'], 'accepts the canonical browser URL for EXAMPLE.test:80');
  equal(sessions, 1, 'accepts HTTPS redirects to the same published page #1');
  match(output, /all the browsers passed/, 'accepts HTTPS redirects to the same published page #2');
}

{
  const { output, sessions } = await runFake({ wrongPage: true });
  equal(sessions, 3, 'rejects results from a different page #1');
  match(output, /unexpected page.*other\.html/, 'rejects results from a different page #2');
}

{
  const { output, sessions } = await runFake({ latePage: true, pages: ['unit-browser/global.html', 'unit-browser/pure.html'] });
  equal(sessions, 1, 'waits for a page that the browser opens late #1');
  doesNotMatch(output, /retrying|unexpected page/, 'waits for a page that the browser opens late #2');
  match(output, /all the browsers passed/, 'waits for a page that the browser opens late #3');
}

{
  const pages = ['unit-browser/global.html', 'unit-browser/pure.html'];
  const [global, pure] = pages;
  const reopened = /test browser: https:\/\/app\.saucelabs\.com\/tests\/test-session-\d: \S+ did not open, navigating again/;
  const failed = /Sauce Labs run failed/;
  for (const { name, expected, warns, sessions: expectedSessions = 1, ...options } of [
    { name: 'waits for a blank tab', blankPolls: [1], expected: [global, pure] },
    { name: 'navigates again from a blank tab', blankPolls: [1, 2, 3], expected: [global, global, pure], warns: true },
    { name: 'navigates again only once', blankPolls: [1, 2, 3, 4], expected: [global, global, pure], warns: true, expectedError: failed },
    { name: 'does not reopen a page that was lost', firstResult: { ...fail, done: false }, blankPolls: [2, 3], expected: [global, pure], expectedError: failed },
    { name: 'does not reopen a later page of the session', blankPolls: [2, 3], expected: [global, pure], expectedError: failed },
    { name: 'reopens the first page of a retry', retryPage: pure, navigationErrors: 1, blankPolls: [2, 3], expected: [global, pure, pure, pure], warns: true, sessions: 2 },
  ]) {
    const { output, sessions, navigations } = await runFake({ pages, ...options });
    deepEqual(navigations.map(url => url.replace('http://example.test/branch/', '')), expected, `${ name } #1`);
    equal(sessions, expectedSessions, `${ name } #2`);
    equal(reopened.test(output), !!warns, `${ name } #3`);
    equal(output.includes('all the browsers passed'), !options.expectedError, `${ name } #4`);
  }
}

{
  const { output, sessions } = await runFake({ navigationErrors: 3 });
  equal(sessions, 3, 'includes a session link when a page fails after session creation #1');
  match(output, /test browser: https:\/\/app\.saucelabs\.com\/tests\/test-session-3.*session has ended$/m, 'includes a session link when a page fails after session creation #2');
  match(output, /test browser: https:\/\/app\.saucelabs\.com\/tests\/test-session-1: .*session has ended, retrying \(2 of 3\)/, 'includes a session link when a page fails after session creation #3');
}

{
  const pages = ['unit-browser/global.html', 'unit-browser/pure.html'];
  const { output, sessions, annotationRequests } = await runFake({ pages, firstResult: fail, retryPage: pages[1], navigationErrors: 3 });
  equal(sessions, 3, 'marks a session failed when navigation fails #1');
  equal(annotationRequests, 3, 'marks a session failed when navigation fails #2');
  match(output, /test-session-3: unit-browser\/pure\.html: .*session has ended$/m, 'reports the final navigation error');
  match(output, /global\.html: 1 of 1 assertions failed \(https:\/\/app\.saucelabs\.com\/tests\/test-session-1\)/, 'keeps completed results when every retry fails');
}

{
  const { output, sessions } = await runFake({ hangs: 1, pendingFailures: fail.failures });
  equal(sessions, 2, 'restarts a platform whose page does not finish and passes if it recovers #1');
  match(output, /test browser: https:\/\/app\.saucelabs\.com\/tests\/test-session-1: unit-browser\/global\.html: not finished in 3 minutes.*retrying \(2 of 3\)/, 'restarts a platform whose page does not finish and passes if it recovers #2');
  match(output, /all the browsers passed/, 'a successful retry passes a page that logged an assertion failure before hanging');
}

{
  const { output, sessions } = await runFake({ hangs: 3, pendingFailures: fail.failures, marker: 'a'.repeat(40) });
  equal(sessions, 3, 'reports the active QUnit test when every attempt times out #1');
  match(output, /retrying \(3 of 3\)/, 'reports the active QUnit test when every attempt times out #2');
  match(output, /\n {2}unit-browser\/global\.html: not finished in 3 minutes; current test: Promises > pending callback/, 'reports the active QUnit test when every attempt times out #3');
  match(output, /\n {4}compare: first assertion/, 'reports assertions from the final attempt when the page never finishes');
}

{
  const { listedWhileOpen, listedAfter } = await runFake();
  equal(listedWhileOpen, 'test-session-1\n', 'lists open sessions for the cleanup of a cancelled run #1');
  equal(listedAfter, '', 'lists open sessions for the cleanup of a cancelled run #2');
}

{
  const { output, sessions, quits } = await runFake({ unwritableSessions: true });
  equal(sessions, 1, 'tests and closes the session when the session list cannot be written #1');
  equal(quits, 1, 'tests and closes the session when the session list cannot be written #2');
  match(output, /could not list the open sessions/, 'tests and closes the session when the session list cannot be written #3');
  match(output, /all the browsers passed/, 'tests and closes the session when the session list cannot be written #4');
}

{
  const { output, navigations } = await runFake({ noReporter: true });
  equal(navigations.length, 1, 'does not reopen a page without a reporter');
  match(output, /global\.html: no results reporter on the page/, 'does not report bundle commits of a page whose reporter is missing #1');
  doesNotMatch(output, /bundles of/, 'does not report bundle commits of a page whose reporter is missing #2');
}

{
  const commit = 'a'.repeat(40);
  const other = 'b'.repeat(40);
  for (const noReporter of [false, true]) {
    const { output, sessions, navigations, annotations, quits, markerRequests, listedAfter } = await runFake({
      marker: commit,
      commits: [commit, other],
      noReporter,
      pages: ['unit-browser/global.html', 'unit-browser/pure.html'],
      platforms: [{ name: 'first' }, { name: 'next' }],
    });
    match(output, new RegExp(`unit-browser/global\\.html: bundles of ${ other } instead of ${ commit }`), 'stops on foreign bundles before waiting for QUnit #1');
    equal(sessions, 1, 'stops on foreign bundles before waiting for QUnit #2');
    equal(navigations.length, 1, 'stops on foreign bundles before waiting for QUnit #3');
    deepEqual(annotations, ['sauce:job-result=failed'], 'stops on foreign bundles before waiting for QUnit #4');
    equal(quits, 1, 'stops on foreign bundles before waiting for QUnit #5');
    equal(listedAfter, '', 'stops on foreign bundles before waiting for QUnit #6');
    equal(markerRequests, 1, 'stops on foreign bundles before waiting for QUnit #7');
    doesNotMatch(output, /all the browsers passed|assertions passed|retrying/, 'stops on foreign bundles before waiting for QUnit #8');
  }
  const pinned = { tunnelName: 'test-tunnel', marker: commit, commits: [commit, commit, commit] };
  for (const w3c of [false, true]) {
    const { output } = await runFake({ ...pinned, w3c });
    match(output, /all the browsers passed/);
  }
  const { output: empty } = await runFake({ ...pinned, firstResult: { ...pass, total: 0 } });
  match(empty, /global\.html: no assertions ran/);
  match(empty, /\n {4}page: http:\/\/example\.test\/branch\/unit-browser\/global\.html \(readyState: complete, title: "core-js", QUnit: loaded\)/);
  for (const commits of [[], [commit, commit], [commit, commit, commit, commit]]) {
    const { output, quits, annotations } = await runFake({ ...pinned, commits, expectedError: /Sauce Labs run failed/ });
    match(output, new RegExp(`${ commits.length } of 3 bundles reported their commit`));
    equal(quits, 1, 'closes the session when the number of bundle markers differs from the finished page');
    deepEqual(annotations, ['sauce:job-result=failed']);
  }
  const reopened = await runFake({ ...pinned, w3c: true, firstResult: fail, blankPolls: [1, 2, 3], expectedError: /Sauce Labs run failed/ });
  equal(reopened.sessions, 1, 'keeps the failures of a page opened by the second navigation #1');
  equal(reopened.navigations.length, 2, 'keeps the failures of a page opened by the second navigation #2');
  match(reopened.output, /\n {4}compare: first assertion/, 'keeps the failures of a page opened by the second navigation #3');
  const noScripts = await runFake({ ...pinned, bundleCount: 0, commits: [], expectedError: /Sauce Labs run failed/ });
  match(noScripts.output, /no bundle scripts on the page/);
  const pages = ['unit-browser/global.html', 'unit-browser/pure.html'];
  const broken = await runFake({
    ...pinned,
    commits: [commit, commit],
    pages,
    platforms: [{ name: 'first' }, { name: 'next' }],
    firstResult: { ...fail, failures: [{ test: 'global failure', message: 'Uncaught SyntaxError in unit-global.js' }] },
  });
  match(broken.output, /global\.html: 1 of 1 assertions failed/);
  match(broken.output, /global failure: Uncaught SyntaxError in unit-global\.js/);
  match(broken.output, /2 of 3 bundles reported their commit/);
  deepEqual(broken.navigations.map(url => new URL(url).pathname.replace('/branch/', '')), [...pages, ...pages]);
  equal(broken.markerRequests, 2, 'a failed bundle still allows the full run and its final commit check');
  for (const [marker, expectedSessions] of [[404, 0], [other, 0], [[commit, other], 1]]) {
    const { sessions, markerRequests } = await runFake({ ...pinned, marker, expectedError: /commit\.txt shows .* instead of/ });
    equal(sessions, expectedSessions, 'checks the artifact SHA before and after testing');
    equal(markerRequests, expectedSessions + 1);
  }
  const { output: matching } = await runFake({ marker: commit, commits: [commit, commit, commit] });
  doesNotMatch(matching, /bundles of|bundles reported their commit|no commit marker/, 'passes a page that executed bundles of the tested commit #1');
  match(matching, /all the browsers passed/, 'passes a page that executed bundles of the tested commit #2');
  const { output: unmarked } = await runFake({ marker: commit, commits: [] });
  match(unmarked, /unit-browser\/global\.html: no commit marker in the bundles/, 'only warns about bundles without a commit marker #1');
  match(unmarked, /all the browsers passed/, 'only warns about bundles without a commit marker #2');
  const { output: partial } = await runFake({ marker: commit, commits: [commit, commit], pages: ['unit-browser/global.html', 'unit-browser/pure.html'] });
  match(partial, /global\.html: only 2 of 3 bundles reported their commit/);
  doesNotMatch(partial, /pure\.html: .*bundles/);
  match(partial, /all the browsers passed/);
  const { output: missingReporter } = await runFake({ noReporter: true, marker: commit, commits: [commit] });
  match(missingReporter, /global\.html: only 1 of 3 bundles reported their commit/);
  match(missingReporter, /global\.html: no results reporter on the page/);
  match(missingReporter, /\n {4}page: http:\/\/example\.test\/branch\/unit-browser\/global\.html \(readyState: complete, title: "core-js", QUnit: missing\)/);
  const { output: blankPage, sessions: blankSessions } = await runFake({ noReporter: true, pageUrl: 'about:blank', marker: commit, commits: [] });
  equal(blankSessions, 1, 'reports an unloaded page without retrying it as an unexpected page #1');
  doesNotMatch(blankPage, /no commit marker|unexpected page/, 'reports an unloaded page without retrying it as an unexpected page #2');
  match(blankPage, /\n {4}page: about:blank \(readyState: complete, title: "core-js", QUnit: missing\)/);
  const { output: emptyPartial } = await runFake({ ...pinned, commits: [commit, commit], firstResult: { ...pass, total: 0 } });
  match(emptyPartial, /global\.html: no assertions ran \(2 of 3 bundles reported their commit\)/);
  match(emptyPartial, /\n {4}page: http:\/\/example\.test\/branch\/unit-browser\/global\.html \(readyState: complete, title: "core-js", QUnit: loaded\)/);
  const { output: noQsa, sessions: noQsaSessions, navigations: noQsaNavigations } = await runFake({ noReporter: true, quirks: 'no-qsa', pageUrl: 'res://ieframe.dll/dnserrordiagoff.htm', commits: [] });
  equal(noQsaSessions, 1, 'handles IE quirks error pages without querySelectorAll #1');
  equal(noQsaNavigations.length, 1, 'does not reopen an error page of the browser');
  match(noQsa, /\n {4}page: res:\/\/ieframe\.dll\/dnserrordiagoff\.htm \(readyState: complete, title: "core-js", QUnit: missing\)/, 'handles IE quirks error pages without querySelectorAll #2');
  const { output: noJson, sessions: noJsonSessions, navigations: noJsonNavigations } = await runFake({ noReporter: true, quirks: 'no-json', pageUrl: 'res://ieframe.dll/dnserrordiagoff.htm', commits: [] });
  equal(noJsonSessions, 1, 'handles IE quirks error pages without JSON #1');
  equal(noJsonNavigations.length, 1, 'does not reopen a page without JSON');
  match(noJson, /global\.html: no results reporter on the page/, 'handles IE quirks error pages without JSON #2');
  doesNotMatch(noJson, /\n {4}page: /, 'handles IE quirks error pages without JSON #3');
  await runFake({
    platforms: [{ name: 'safari 15' }, { name: 'firefox 140' }],
    firstResult: fail,
    expectedError: /Sauce Labs run failed \(safari 15\)/,
  });
}

{
  const pages = ['unit-browser/global.html', 'unit-browser/pure.html'];
  const { output, sessions, navigations } = await runFake({ hangs: 1, pages });
  equal(sessions, 2, 'restarts a hung platform without navigating the busy browser to the next page #1');
  deepEqual(navigations.map(url => url.replace('http://example.test/branch/', '')), [pages[0], ...pages], 'restarts a hung platform without navigating the busy browser to the next page #2');
  match(output, /global\.html: not finished in 3 minutes.*retrying \(2 of 3\)/, 'restarts a hung platform without navigating the busy browser to the next page #3');
  doesNotMatch(output, /unexpected page/, 'restarts a hung platform without navigating the busy browser to the next page #4');
  match(output, /all the browsers passed/, 'restarts a hung platform without navigating the busy browser to the next page #5');
}

{
  const { output } = await runFake({ hangs: 3, pages: ['unit-browser/global.html', 'unit-browser/pure.html'] });
  match(output, /\n {2}unit-browser\/pure\.html: not run, the session stopped at unit-browser\/global\.html/, 'reports the pages after a hung page as not run');
}

{
  const pages = ['unit-browser/global.html', 'unit-browser/pure.html'];
  for (const { firstResult, interruption, summary } of [
    { firstResult: fail, interruption: { navigationErrors: 1 }, summary: '1 of 1 assertions failed' },
    { firstResult: { ...fail, failed: 0 }, interruption: { hangs: 1 }, summary: '1 of 1 assertions failed' },
    { firstResult: { ...pass, total: 0 }, interruption: { navigationErrors: 1 }, summary: 'no assertions ran' },
    { firstResult: pass, interruption: { hangs: 1 }, summary: '1 assertions passed' },
  ]) {
    const { output, navigations, annotations } = await runFake({ pages, firstResult, retryPage: pages[1], ...interruption });
    deepEqual(navigations.map(url => url.replace('http://example.test/branch/', '')), [...pages, pages[1]], 'retries only the interrupted page');
    ok(output.includes(`  ${ pages[0] }: ${ summary } (https://app.saucelabs.com/tests/test-session-1)`), 'keeps the completed result and the session that reported it');
    if (firstResult.failures.length) match(output, /\n {4}compare: first assertion/, 'keeps the original assertion details');
    match(output, /pure\.html: 1 assertions passed/, 'reports the recovered page');
    equal(output.includes('all the browsers passed'), firstResult === pass, 'keeps the platform verdict across retries');
    deepEqual(annotations, ['sauce:job-result=failed', 'sauce:job-result=passed'], 'marks each Sauce job with its own result');
  }
}

{
  const platforms = [{ name: 'arm1', pool: 'mac_arm_vms' }, { name: 'arm2', pool: 'mac_arm_vms' }, { name: 'intel', pool: 'mac_vms' }, { name: 'linux' }];
  const { sessions, peak, poolPeaks } = await runFake({ platforms, limits: { organization: 3, team: 3, pools: { mac_arm_vms: 1 } } });
  equal(sessions, 4, 'keeps the sessions of a pool within its limit #1');
  equal(poolPeaks.mac_arm_vms, 1, 'keeps the sessions of a pool within its limit #2');
  equal(peak, 3, 'keeps the sessions of a pool within its limit #3');
}

{
  const platforms = [{ name: 'arm', pool: 'android_arm_vms' }, { name: 'linux' }];
  const { output, sessions } = await runFake({ platforms, limits: { organization: 2, team: 2, pools: { android_arm_vms: 0 } } });
  equal(sessions, 1, 'fails a platform of a pool the plan lacks without opening its session #1');
  match(output, /arm: no Sauce Labs android_arm_vms sessions available, the limit is 0/, 'fails a platform of a pool the plan lacks without opening its session #2');
}

{
  const platforms = [{ name: 'arm', pool: 'mac_arm_vms' }, { name: 'linux' }];
  const { output, sessions } = await runFake({ platforms, limits: { organization: 2, team: 2 } });
  equal(sessions, 1, 'fails a platform of a pool missing from the limit response without opening its session #1');
  match(output, /arm: no Sauce Labs mac_arm_vms sessions available, the limit is NaN/, 'fails a platform of a pool missing from the limit response without opening its session #2');
}

{
  const { exitCode, stderr } = await $({ nothrow: true, quiet: true, timeout: '1m', env: { ...process.env, ...sauceEnv } })`npm run -s test-saucelabs -- http://example.test/branch --all=false`;
  notEqual(exitCode, 0, 'test-saucelabs passes its options to the suite literally #1');
  match(stderr, /unknown option --all=false/, 'test-saucelabs passes its options to the suite literally #2');
}

{
  const { exitCode, stderr } = await $({ nothrow: true, quiet: true, timeout: '1m', env: { ...process.env, ...sauceEnv } })`npm run -s test-saucelabs -- http://example.test/branch ${ 'a'.repeat(40) } extra`;
  notEqual(exitCode, 0, 'test-saucelabs rejects an argument after the commit #1');
  match(stderr, /unexpected arguments extra/, 'test-saucelabs rejects an argument after the commit #2');
}

{
  // a step of the cancelled job kills the runner by the path of its entry
  const workflow = await fs.readFile('.github/workflows/pages-and-sauce.yml', 'utf8');
  const { scripts } = await fs.readJson('package.json');
  const pattern = /pkill -KILL -f (?<pattern>\S+)/.exec(workflow)?.groups.pattern;
  ok(pattern && scripts['test-saucelabs'].includes(pattern), 'the cancelled job kills the runner that the test-saucelabs script starts');
}

for (const limits of [{ organization: 2, team: 3 }, { organization: 3, team: 2 }]) {
  const { peak } = await runFake({ dynamicQueue: true, limits });
  equal(peak, 2, `opens no more sessions than the organization and team limits allow, ${ JSON.stringify(limits) }`);
}

{
  const { pollDelays } = await runFake({ pages: ['unit-browser/global.html', 'unit-browser/pure.html'], polling: { pollInterval: 100 } });
  equal(pollDelays.length, 2, 'sends no command to a page before the polling interval passes #1');
  // a timer may fire a little early
  ok(pollDelays.every(delay => delay > 90), 'sends no command to a page before the polling interval passes #2');
  const [byDefault] = (await runFake({ polling: {} })).pollDelays;
  ok(byDefault > 4900, 'sends no command to a page before the polling interval passes #3');
}

{
  const { sessions, limitRequests, output } = await runFake({ limitStatus: 401 });
  equal(sessions, 0, 'opens no session without the concurrency limit #1');
  equal(limitRequests.length, 3, 'opens no session without the concurrency limit #2');
  match(output, /concurrency limit: HTTP 401, retrying \(2 of 3\)\n.*concurrency limit: HTTP 401, retrying \(3 of 3\)$/, 'opens no session without the concurrency limit #3');
  // the pause between the requests is the polling interval of the suite, zero here
  ok(limitRequests[2] - limitRequests[0] < 4000, 'opens no session without the concurrency limit #4');
  const { sessions: none, limitRequests: answered } = await runFake({ limits: { organization: 10, team: 0 } });
  equal(none, 0, 'opens no session when the plan allows none #1');
  equal(answered.length, 1, 'opens no session when the plan allows none #2');
  const { sessions: unread, limitRequests: unparsed } = await runFake({ limits: null });
  equal(unread, 0, 'opens no session when the limit response is not JSON #1');
  equal(unparsed.length, 3, 'opens no session when the limit response is not JSON #2');
}

{
  const { sessions, limitRequests, output } = await runFake({ limitOutages: 2, polling: { pollInterval: 100 } });
  equal(sessions, 1, 'reads the concurrency limit again after a failed request #1');
  equal(limitRequests.length, 3, 'reads the concurrency limit again after a failed request #2');
  match(output, /concurrency limit: HTTP 503, retrying \(3 of 3\)/, 'reads the concurrency limit again after a failed request #3');
  match(output, /all the browsers passed/, 'reads the concurrency limit again after a failed request #4');
  // a timer may fire a little early
  ok(limitRequests[1] - limitRequests[0] > 90, 'waits before the first concurrency limit retry');
  ok(limitRequests[2] - limitRequests[1] > 90, 'waits before the second concurrency limit retry');
}

{
  const { exitCode } = process;
  const { exitCodeWhileRunning } = await runFake();
  equal(exitCodeWhileRunning, 1, 'fails the process if the run never settles #1');
  equal(process.exitCode, exitCode, 'fails the process if the run never settles #2');
  await runFake({ firstResult: fail });
  equal(process.exitCode, exitCode, 'fails the process if the run never settles #3');
}

{
  const { sessions, quits, peak, listedAfter } = await runFake({ navigationErrors: 1, quitOutages: 1 });
  equal(sessions, 2);
  equal(quits, 3);
  equal(peak, 1, 'closes the first session before retrying the page');
  equal(listedAfter, '');
}

{
  const { output } = await runFake({ wrongDialect: true });
  match(output, /https:\/\/app\.saucelabs\.com\/tests\/test-session-1: POST \/session: expected a JSON Wire session id.*retrying \(2 of 3\)/, 'links the session created in the other dialect');
}

for (const navigationErrors of [0, 1]) {
  const name = navigationErrors ? 'navigation-error' : 'completed';
  const pages = ['unit-browser/global.html', 'unit-browser/pure.html'];
  const { output, sessions, quits, listedAfter, open } = await runFake({
    platforms: [{ name }, { name: 'next' }],
    pages,
    retryPage: pages[1],
    navigationErrors,
    quitOutages: 3,
  });
  equal(sessions, 1, 'keeps the occupied slot after the last failed DELETE');
  equal(quits, 3);
  equal(listedAfter, `${ name }\n`, 'keeps the session id for workflow cleanup');
  equal(open, 0, 'workflow cleanup closes the listed session');
  if (navigationErrors) ok(output.includes(`unit-browser/pure.html: POST /session/${ name }/url: session has ended`), 'reports the page failure when closing its session also fails');
}

await rejects(() => runFake({ base: 'http://example.test:bad/branch' }), /pass the http\(s\) URL/, 'rejects an invalid branch URL before opening a session');

echo(chalk.green('Sauce Labs run tested'));
